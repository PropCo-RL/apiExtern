// =================================================================
// GADS EXTRAS – Bilder je Stadt an die Anzeigengruppen (Inhaber 07.12.2026)
// - „bilder“: echte Wohnungsfotos aus ads/bilder/<stadt>/ als Bild-Assets anlegen und an die Anzeigengruppen
//   der Stadt hängen („Search“ → <Stadt>, „Nähe <Stadt>“). Bilder an der Anzeigengruppe ersetzen dort die
//   allgemeinen Bilder der Kampagne „Search“. Seit 07.12. abends alle Städte (Pforzheim, Karlsruhe, Gera, Heidelberg). Legt nur an, was fehlt (Name des Assets) – ein zweiter Lauf ändert nichts.
// - „lesen“: zeigt nur, welche Maps-Standorte und Bilder mit welchen Kampagnen verknüpft sind (ändert nichts).
//   Stand 07.12.: beide Heilbronner Maps-Einträge (Keilstraße 15, Großgartacher Str. 21) sind über die
//   Standort-Sammlung am Konto mit allen Kampagnen verknüpft – dafür ist nichts zu tun.
// - NUR_PRUEFEN=1: Google prüft alles (validateOnly), angelegt wird nichts (Lauf auf Arbeits-Branches).
// Aufruf: node gads_extras.mjs bilder|lesen  (Workflow gads.yml, nach dem Merge automatisch „bilder“)
// =================================================================
import { readFileSync } from 'node:fs';
import { GADS, gads_hole_token, gads_frage_ab, gads_rufe_auf, gads_url } from './gads_api.mjs';

export const BILDER = {
  Heilbronn: ['aussen_quer', 'aussen_quadrat', 'kueche_quer', 'kueche_quadrat', 'zimmer_quer', 'zimmer_quadrat',
    'schlafzimmer_quer', 'schlafzimmer_quadrat'], // Fotos vom Inhaber 07.12. (Keilstraße 15), 1200×628 und 1200×1200
  // Inhaber 07.12. abends (alle Städte wie Heilbronn): Fotos der Wohnungsseiten a.l8street.com/a/<kürzel>/, zugeschnitten.
  // Inhaber 08.12.: nie Fotos mit Doppelbett (nur Einzelbetten zeigen). Keine Außenfotos: auf den Wohnungsseiten gibt es nur Street-View-Bildschirmfotos (fremde Bilder).
  Pforzheim: stadt_bilder(['zimmer', 'schlafzimmer', 'kueche']), // cs1 (Calwer Straße 112)
  Karlsruhe: stadt_bilder(['zimmer', 'schlafzimmer', 'kueche']), // zs49, eb13 (Schlafzimmer)
  Gera: stadt_bilder(['zimmer', 'schlafzimmer', 'kueche']), // gera4
  Heidelberg: stadt_bilder(['zimmer', 'kueche']), // ketsch1 (Stadtseite Heidelberg zeigt die Wohnungen in Ketsch)
  Ludwigsburg: stadt_bilder(['zimmer', 'schlafzimmer', 'kueche']) // Inhaber 08.12.: besigheim0 (Zimmer), besigheim2 – nur Einzelbetten
};
function stadt_bilder(motive) {
  return motive.flatMap(m => [`${m}_quer`, `${m}_quadrat`]);
}

const ABFRAGEN = {
  'Maps-Standorte': `SELECT asset.id, asset.location_asset.place_id, asset.location_asset.business_profile_locations FROM asset WHERE asset.type = 'LOCATION'`,
  'Standort-Sammlungen am Konto': 'SELECT customer_asset_set.asset_set, customer_asset_set.status FROM customer_asset_set',
  'Bilder an Kampagnen': `SELECT campaign.name, campaign_asset.asset, campaign_asset.status FROM campaign_asset
    WHERE campaign_asset.field_type = 'AD_IMAGE' AND campaign_asset.status = 'ENABLED'`,
  'Bilder an Anzeigengruppen': `SELECT ad_group.name, ad_group_asset.asset, ad_group_asset.status FROM ad_group_asset
    WHERE ad_group_asset.field_type = 'AD_IMAGE' AND ad_group_asset.status = 'ENABLED'`,
  'Suchbegriffe 30 Tage': `SELECT search_term_view.search_term, metrics.impressions, metrics.clicks, metrics.conversions FROM search_term_view
    WHERE segments.date DURING LAST_30_DAYS AND metrics.impressions > 0 ORDER BY metrics.clicks DESC LIMIT 150`,
  'Preis-Assets': `SELECT campaign.name, asset.id, asset.price_asset.type, asset.price_asset.price_offerings FROM campaign_asset
    WHERE campaign_asset.field_type = 'PRICE' AND campaign_asset.status = 'ENABLED'`,
  'Anzeigen aller Städte': `SELECT campaign.name, ad_group.name, ad_group_ad.ad.id, ad_group_ad.status, ad_group_ad.ad.final_urls, ad_group_ad.ad.responsive_search_ad.headlines,
    ad_group_ad.ad.responsive_search_ad.descriptions FROM ad_group_ad WHERE ad_group_ad.status != 'REMOVED' AND campaign.status != 'REMOVED'`,
  // Inhaber 08.12.: Mail „Richtlinienverstöße (2)“ (Abweichendes Ziel) – welche Assets sind abgelehnt?
  'Abgelehnte Assets': `SELECT asset.id, asset.type, asset.name, asset.final_urls, asset.sitelink_asset.link_text, asset.policy_summary.approval_status,
    asset.policy_summary.policy_topic_entries FROM asset WHERE asset.policy_summary.approval_status IN ('DISAPPROVED', 'APPROVED_LIMITED', 'AREA_OF_INTEREST_ONLY')`,
  'Anzeigen-Freigabe': `SELECT ad_group.name, ad_group_ad.ad.id, ad_group_ad.policy_summary.approval_status, ad_group_ad.policy_summary.policy_topic_entries
    FROM ad_group_ad WHERE ad_group_ad.status != 'REMOVED' AND campaign.status != 'REMOVED'`,
  'Preise an Anzeigengruppen': `SELECT ad_group.name, asset.id, asset.price_asset.price_offerings FROM ad_group_asset
    WHERE ad_group_asset.field_type = 'PRICE' AND ad_group_asset.status = 'ENABLED'`,
  'Standort-Gruppen an Anzeigengruppen': `SELECT ad_group.name, asset_set.name, asset_set.id FROM ad_group_asset_set WHERE ad_group_asset_set.status = 'ENABLED'`,
  'Sitelinks Search': `SELECT campaign.id, asset.id, asset.sitelink_asset.link_text, asset.final_urls FROM campaign_asset
    WHERE campaign.id = ${GADS.KAMPAGNE} AND campaign_asset.field_type = 'SITELINK' AND campaign_asset.status = 'ENABLED'`,
  // Inhaber 07.12.: „Nähe“-Kampagnen „MISCONFIGURED“ und Heilbronn-Anzeige mit Zusatzlinks anderer Städte
  'Gebote je Kampagne': `SELECT campaign.name, campaign.id, campaign.status, campaign.bidding_strategy_type, campaign.bidding_strategy_system_status,
    campaign.bidding_strategy, campaign.campaign_budget, campaign_budget.explicitly_shared, campaign_budget.amount_micros FROM campaign
    WHERE campaign.status != 'REMOVED'`,
  'Gebotsstrategien': `SELECT bidding_strategy.name, bidding_strategy.resource_name, bidding_strategy.type, bidding_strategy.status,
    bidding_strategy.campaign_count, bidding_strategy.target_spend.cpc_bid_ceiling_micros FROM bidding_strategy`,
  'Sitelinks aller Kampagnen': `SELECT campaign.name, asset.id, asset.sitelink_asset.link_text, asset.final_urls FROM campaign_asset
    WHERE campaign_asset.field_type = 'SITELINK' AND campaign_asset.status = 'ENABLED'`,
  'Sitelinks am Konto': `SELECT asset.id, asset.sitelink_asset.link_text, asset.final_urls FROM customer_asset
    WHERE customer_asset.field_type = 'SITELINK' AND customer_asset.status = 'ENABLED'`,
  'Sitelinks an Anzeigengruppen': `SELECT campaign.name, ad_group.name, asset.id, asset.sitelink_asset.link_text, asset.final_urls FROM ad_group_asset
    WHERE ad_group_asset.field_type = 'SITELINK' AND ad_group_asset.status = 'ENABLED'`,
  'Anzeigengruppen': `SELECT campaign.name, ad_group.name, ad_group.id, ad_group.status FROM ad_group WHERE ad_group.status != 'REMOVED'`,
  // Inhaber 13.12.: eigene „Search <Stadt>“ genau wie „Search“ – alle Suchbegriffe, Ausschlüsse und Einstellungen lesen
  'Suchbegriffe je Gruppe': `SELECT campaign.name, ad_group.name, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.negative,
    ad_group_criterion.status, ad_group_criterion.cpc_bid_micros FROM ad_group_criterion WHERE ad_group_criterion.type = 'KEYWORD'
    AND ad_group_criterion.status != 'REMOVED' AND campaign.status != 'REMOVED'`,
  'Kriterien je Kampagne': `SELECT campaign.name, campaign_criterion.type, campaign_criterion.negative, campaign_criterion.status, campaign_criterion.keyword.text,
    campaign_criterion.keyword.match_type, campaign_criterion.location.geo_target_constant, campaign_criterion.language.language_constant,
    campaign_criterion.ad_schedule.day_of_week, campaign_criterion.ad_schedule.start_hour, campaign_criterion.ad_schedule.end_hour,
    campaign_criterion.device.type, campaign_criterion.bid_modifier, campaign_criterion.shared_set.shared_set FROM campaign_criterion
    WHERE campaign.status != 'REMOVED' AND campaign_criterion.status != 'REMOVED'`,
  'Ausschlusslisten': `SELECT shared_set.name, shared_set.type, shared_set.resource_name, shared_criterion.keyword.text, shared_criterion.keyword.match_type
    FROM shared_criterion WHERE shared_set.status = 'ENABLED'`,
  'Kampagnen-Einstellungen': `SELECT campaign.name, campaign.id, campaign.status, campaign.network_settings.target_google_search,
    campaign.network_settings.target_search_network, campaign.network_settings.target_content_network, campaign.geo_target_type_setting.positive_geo_target_type,
    campaign.geo_target_type_setting.negative_geo_target_type, campaign.bidding_strategy_type, campaign.target_spend.cpc_bid_ceiling_micros,
    campaign.maximize_conversions.target_cpa_micros, campaign.url_expansion_opt_out, campaign_budget.amount_micros FROM campaign WHERE campaign.status != 'REMOVED'`,
  'Assets je Kampagne': `SELECT campaign.name, campaign_asset.field_type, campaign_asset.asset, asset.callout_asset.callout_text, asset.structured_snippet_asset.header,
    asset.structured_snippet_asset.values, asset.sitelink_asset.link_text FROM campaign_asset WHERE campaign_asset.status = 'ENABLED' AND campaign.status != 'REMOVED'`,
  'Wohnungen (Sitelink-Ziele)': `SELECT asset.id, asset.name, asset.sitelink_asset.link_text, asset.sitelink_asset.description1, asset.final_urls FROM asset
    WHERE asset.type = 'SITELINK'`
};

// ---------- Orchestrator ----------
export async function extras_starte_lauf(aktion) {
  if (!process.env.G_ADS_KEY || !process.env.GCP_SA_KEY) throw new Error('Secrets G_ADS_KEY und/oder Dienstkonto-Schlüssel fehlen – nichts geändert.');
  const token = await gads_hole_token();
  if (aktion === 'lesen') return extras_lies_alles(token);
  const nurPruefen = process.env.NUR_PRUEFEN === '1';
  const plan = extras_baue_plan(await extras_lies_stand(token), extras_lies_bilder());
  if (plan.length === 0) return console.log('Google Ads Bilder: alles schon angelegt – nichts zu tun.');
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: plan, validateOnly: nurPruefen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads Bilder: ${plan.filter(o => o.assetOperation).length} Bild(er) neu, ` +
    `${plan.filter(o => o.adGroupAssetOperation).length} Verknüpfung(en) ${nurPruefen ? 'von Google geprüft (nichts angelegt)' : 'gesendet'}.`);
}

async function extras_lies_alles(token) {
  for (const [titel, gaql] of Object.entries(ABFRAGEN)) {
    try {
      const zeilen = await gads_frage_ab(token, gaql);
      console.log(`\n== ${titel} (${zeilen.length})\n${zeilen.map(z => JSON.stringify(z)).join('\n')}`);
    } catch (fehler) {
      console.log(`\n== ${titel}: Abfrage nicht möglich (${fehler.message.slice(0, 200)})`);
    }
  }
}

// Ist-Stand: Anzeigengruppen der Städte, vorhandene Bild-Assets (Name), vorhandene Verknüpfungen
async function extras_lies_stand(token) {
  const namen = Object.keys(BILDER).flatMap(s => [`'${s}'`, `'Nähe ${s}'`]).join(', ');
  const gruppen = (await gads_frage_ab(token, `SELECT campaign.name, ad_group.name, ad_group.resource_name FROM ad_group
    WHERE ad_group.name IN (${namen}) AND ad_group.status != 'REMOVED' AND campaign.status != 'REMOVED'`))
    .map(r => ({ kampagne: r.campaign?.name, name: r.adGroup?.name, resourceName: r.adGroup?.resourceName }));
  const assets = await gads_frage_ab(token, `SELECT asset.name, asset.resource_name FROM asset WHERE asset.type = 'IMAGE'`);
  const links = await gads_frage_ab(token, `SELECT ad_group_asset.ad_group, ad_group_asset.asset FROM ad_group_asset
    WHERE ad_group_asset.field_type = 'AD_IMAGE' AND ad_group_asset.status = 'ENABLED'`);
  return { gruppen, assets: Object.fromEntries(assets.map(r => [r.asset?.name, r.asset?.resourceName])),
    links: links.map(r => `${r.adGroupAsset?.adGroup}|${r.adGroupAsset?.asset}`) };
}

function extras_lies_bilder() {
  return Object.entries(BILDER).flatMap(([stadt, dateien]) => dateien.map(datei => {
    try {
      const daten = readFileSync(new URL(`./bilder/${stadt.toLowerCase()}/${datei}.jpg`, import.meta.url)).toString('base64');
      return { stadt, name: extras_asset_name(stadt, datei), daten };
    } catch (fehler) {
      throw new Error(`Bild ${stadt}/${datei}.jpg fehlt – nichts geändert.`);
    }
  }));
}

// ---------- Plan (reine Logik, getestet) ----------
export function extras_asset_name(stadt, datei) {
  return `L8 ${stadt} ${datei}`;
}

// Stand + Bilder -> fehlende Bild-Assets und Verknüpfungen; Stadt ohne Anzeigengruppe -> nichts
export function extras_baue_plan(stand, bilder) {
  const zaehler = { n: 0 }, ops = [], vorhanden = { ...stand.assets };
  bilder.filter(b => extras_gruppen_der_stadt(stand.gruppen, b.stadt).length > 0).forEach(b => {
    if (!vorhanden[b.name]) {
      zaehler.n += 1;
      vorhanden[b.name] = `customers/${GADS.KUNDE}/assets/-${zaehler.n}`;
      ops.push({ assetOperation: { create: { resourceName: vorhanden[b.name], name: b.name, type: 'IMAGE', imageAsset: { data: b.daten } } } });
    }
    extras_gruppen_der_stadt(stand.gruppen, b.stadt)
      .filter(g => !stand.links.includes(`${g.resourceName}|${vorhanden[b.name]}`))
      .forEach(g => ops.push({ adGroupAssetOperation: { create: { adGroup: g.resourceName, asset: vorhanden[b.name], fieldType: 'AD_IMAGE' } } }));
  });
  return ops;
}

// Anzeigengruppen einer Stadt: „<Stadt>“ in „Search“ bzw. „Search <Stadt>“ (13.12.) und „Nähe <Stadt>“ in „Nähe <Stadt>“ (keine Teiltreffer)
export function extras_gruppen_der_stadt(gruppen, stadt) {
  return (gruppen || []).filter(g => ([`Search`, `Search ${stadt}`].includes(g.kampagne) && g.name === stadt) || (g.kampagne === `Nähe ${stadt}` && g.name === `Nähe ${stadt}`));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  extras_starte_lauf(process.argv[2] || 'bilder').catch(fehler => {
    console.error(`Google Ads Extras: ${fehler.message}`);
    process.exit(1);
  });
}
