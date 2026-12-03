// =================================================================
// GADS API – eigener Zugang zur Google Ads API (ersetzt Adspirer)
// Aufruf: node gads_api.mjs bericht    -> Kosten/Klicks/Conversions je Tag + Anzeigengruppe (30 Tage) nach BigQuery
//         node gads_api.mjs sitelinks  -> Stadt-Sitelinks (Pforzheim, Karlsruhe) anlegen, falls noch nicht vorhanden
//         node gads_api.mjs personen   -> „ab 3 Personen“ in Anzeigen, Callouts und Sitelinks auf „ab 2“ umstellen
//         node gads_api.mjs texte      -> Text-Nachbesserung (GADS.TEXTE) in beiden Anzeigen
//         node gads_api.mjs titel      -> Bewertungs-Titel „4,4/5 aus über 600 Bewertungen“ in beide Anzeigen
//         node gads_api.mjs conversions -> Conversion-Aktionen nur auflisten (Name, Status, Typ, primär)
//         node gads_api.mjs zielseite  -> Ziel-URL je Anzeige auf GADS.ZIELSEITE umstellen (nur wo abweichend)
// Zugang: Dienstkonto (Secret GAPPSCRIPT_SA_CREDENTIALS_WRITE bzw. GCP_SA_KEY, in Google Ads als Nutzer „Standard“)
//         + Developer-Token (Secret G_ADS_KEY). Ziel BigQuery: google_ads.kosten_taeglich (EU)
// Lauf: .github/workflows/gads.yml (täglich Bericht; Sitelinks nur von Hand)
// =================================================================
export const GADS = {
  VERSION: 'v26',
  KUNDE: '4086957872', // Werbekonto L8 Street Gmbh
  KAMPAGNE: '23468824534', // Search
  PROJEKT: 'l8-datenspeicherung-langzeit',
  DATASET: 'google_ads',
  TABELLE: 'kosten_taeglich',
  SITELINKS: [
    { linkText: 'Wohnungen in Pforzheim', url: 'https://a.l8street.com/pforzheim/' },
    { linkText: 'Wohnungen in Karlsruhe', url: 'https://a.l8street.com/karlsruhe/' }
  ],
  SITELINK_TEXT1: 'Alle freien Monteurwohnungen',
  SITELINK_TEXT2: 'Verfügbarkeit live prüfen',
  // Bewertungs-Titel (Inhaber 29.11.): muss auf der Zielseite belegt sein (Elfsight 4,4 / 639), ohne Sternsymbol
  BEWERTUNG_TITEL: '4,4/5 aus über 600 Bewertungen',
  // Ziel-URL (Inhaber 30.11.): Pforzheim auf die Stadtseite (Bewertungen jetzt dort), Karlsruhe bleibt zum Vergleich auf Wix
  ZIELSEITE: { '792916672225': 'https://a.l8street.com/pforzheim/' },
  // Text-Nachbesserung (Inhaber 29.11.): nur belegbare Aussagen; je Anzeige zusätzliche Titel + ersetzte Texte
  TEXTE: {
    '792916672225': { // Pforzheim
      titel: ['Anfrage per WhatsApp'],
      ersetze: { 'Ab €14 Monteurzimmer direkt vom Eigentümer':
        'Ab €14 pro Person/Nacht – ganze Wohnung direkt vom Eigentümer, Rechnung mit MwSt.' }
    },
    '833052975533': { // Karlsruhe
      titel: ['Anfrage per WhatsApp', 'Self-Check-in mit Türcode'],
      ersetze: {}
    }
  },
  ANZEIGEN: [
    { anzeigengruppe: '192140250216', anzeige: '792916672225' }, // Pforzheim
    { anzeigengruppe: '199423026181', anzeige: '833052975533' } // Karlsruhe
  ]
};

// -----------------------------------------------------------------
// 1. ORCHESTRATOR
// -----------------------------------------------------------------
export async function gads_starte_lauf(aktion) {
  if (!process.env.G_ADS_KEY || !process.env.GCP_SA_KEY) {
    throw new Error('Secrets G_ADS_KEY und/oder Dienstkonto-Schlüssel fehlen – nichts nach BigQuery geschrieben.');
  }
  const token = await gads_hole_token();
  if (aktion === 'sitelinks') return gads_lege_sitelinks_an(token);
  if (aktion === 'titel') return gads_ergaenze_bewertungstitel(token);
  if (aktion === 'personen') return gads_stelle_personen_um(token);
  if (aktion === 'texte') return gads_bessere_texte_nach(token);
  if (aktion === 'conversions') return gads_liste_conversions(token);
  if (aktion === 'zielseite') return gads_stelle_zielseite_um(token);
  if (aktion === 'status') return gads_zeige_status(token);
  return gads_schreibe_bericht(token);
}

// -----------------------------------------------------------------
// 2. ZUGANG
// -----------------------------------------------------------------
export async function gads_hole_token() {
  let schluessel;
  try {
    schluessel = JSON.parse(process.env.GCP_SA_KEY);
  } catch (fehler) {
    throw new Error('Secret mit Dienstkonto-Schlüssel ist kein gültiges JSON.');
  }
  console.log(`Google Ads: Dienstkonto ${schluessel.client_email}`); // muss in Google Ads als Nutzer eingetragen sein
  const { GoogleAuth } = await import('google-auth-library');
  const auth = new GoogleAuth({
    credentials: schluessel,
    scopes: ['https://www.googleapis.com/auth/adwords', 'https://www.googleapis.com/auth/bigquery']
  });
  return auth.getAccessToken();
}

export async function gads_rufe_auf(url, token, body, extraHeader = {}) {
  let antwort;
  try {
    antwort = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...extraHeader },
      body: JSON.stringify(body)
    });
  } catch (fehler) {
    throw new Error(`Nicht erreichbar: ${url} (${fehler.message})`);
  }
  const text = await antwort.text();
  if (!antwort.ok) throw new Error(`${url} antwortet ${antwort.status}: ${text.slice(0, 600)}`);
  try {
    return JSON.parse(text);
  } catch (fehler) {
    throw new Error(`Antwort von ${url} ist kein JSON.`);
  }
}

export function gads_url(pfad) {
  return `https://googleads.googleapis.com/${GADS.VERSION}/customers/${GADS.KUNDE}/${pfad}`;
}

export async function gads_frage_ab(token, gaql) {
  const stapel = await gads_rufe_auf(gads_url('googleAds:searchStream'), token, { query: gaql },
    { 'developer-token': process.env.G_ADS_KEY });
  return (Array.isArray(stapel) ? stapel : [stapel]).flatMap(s => s.results || []);
}

// -----------------------------------------------------------------
// 3. BERICHT -> BIGQUERY
// -----------------------------------------------------------------
async function gads_schreibe_bericht(token) {
  const ergebnisse = await gads_frage_ab(token, `SELECT segments.date, campaign.id, campaign.name, ad_group.id,
    ad_group.name, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions
    FROM ad_group WHERE segments.date DURING LAST_30_DAYS`);
  const zeilen = gads_baue_berichtszeilen(ergebnisse, new Date().toISOString());
  await gads_bq(token, `CREATE TABLE IF NOT EXISTS ${gads_tabelle()} (datum DATE, kampagne_id STRING, kampagne STRING,
    anzeigengruppe_id STRING, anzeigengruppe STRING, impressionen INT64, klicks INT64, kosten_eur FLOAT64,
    conversions FLOAT64, geladen_am TIMESTAMP)`);
  if (zeilen.length) await gads_bq(token, gads_baue_merge(), JSON.stringify(zeilen));
  const kosten = zeilen.reduce((s, z) => s + z.kosten_eur, 0);
  console.log(`Google Ads: ${zeilen.length} Tageszeilen (30 Tage, ${kosten.toFixed(2)} €) nach BigQuery.`);
}

// API-Ergebnis -> flache Zeilen (reine Logik, getestet)
export function gads_baue_berichtszeilen(ergebnisse, jetzt) {
  return ergebnisse.map(r => ({
    datum: r.segments?.date,
    kampagne_id: String(r.campaign?.id ?? ''),
    kampagne: r.campaign?.name ?? '',
    anzeigengruppe_id: String(r.adGroup?.id ?? ''),
    anzeigengruppe: r.adGroup?.name ?? '',
    impressionen: Number(r.metrics?.impressions ?? 0),
    klicks: Number(r.metrics?.clicks ?? 0),
    kosten_eur: Math.round(Number(r.metrics?.costMicros ?? 0) / 10000) / 100,
    conversions: Number(r.metrics?.conversions ?? 0),
    geladen_am: jetzt
  })).filter(z => z.datum && z.anzeigengruppe_id);
}

function gads_tabelle() {
  return `\`${GADS.PROJEKT}.${GADS.DATASET}.${GADS.TABELLE}\``;
}

function gads_baue_merge() {
  return `MERGE ${gads_tabelle()} z USING (
    SELECT DATE(JSON_VALUE(x, '$.datum')) datum, JSON_VALUE(x, '$.kampagne_id') kampagne_id, JSON_VALUE(x, '$.kampagne') kampagne,
      JSON_VALUE(x, '$.anzeigengruppe_id') anzeigengruppe_id, JSON_VALUE(x, '$.anzeigengruppe') anzeigengruppe,
      CAST(JSON_VALUE(x, '$.impressionen') AS INT64) impressionen, CAST(JSON_VALUE(x, '$.klicks') AS INT64) klicks,
      CAST(JSON_VALUE(x, '$.kosten_eur') AS FLOAT64) kosten_eur, CAST(JSON_VALUE(x, '$.conversions') AS FLOAT64) conversions,
      TIMESTAMP(JSON_VALUE(x, '$.geladen_am')) geladen_am
    FROM UNNEST(JSON_QUERY_ARRAY(@daten)) x) n
  ON z.datum = n.datum AND z.anzeigengruppe_id = n.anzeigengruppe_id
  WHEN MATCHED THEN UPDATE SET kampagne = n.kampagne, anzeigengruppe = n.anzeigengruppe, impressionen = n.impressionen,
    klicks = n.klicks, kosten_eur = n.kosten_eur, conversions = n.conversions, geladen_am = n.geladen_am
  WHEN NOT MATCHED THEN INSERT (datum, kampagne_id, kampagne, anzeigengruppe_id, anzeigengruppe, impressionen, klicks,
    kosten_eur, conversions, geladen_am) VALUES (n.datum, n.kampagne_id, n.kampagne, n.anzeigengruppe_id, n.anzeigengruppe,
    n.impressionen, n.klicks, n.kosten_eur, n.conversions, n.geladen_am)`;
}

async function gads_bq(token, sql, daten) {
  const abfrage = { query: sql, useLegacySql: false, location: 'EU', timeoutMs: 120000 };
  if (daten !== undefined) abfrage.queryParameters = [{ name: 'daten', parameterType: { type: 'STRING' }, parameterValue: { value: daten } }];
  const antwort = await gads_rufe_auf(`https://bigquery.googleapis.com/bigquery/v2/projects/${GADS.PROJEKT}/queries`, token, abfrage);
  if (!antwort.jobComplete) throw new Error('BigQuery: Abfrage nicht rechtzeitig fertig.');
}

// -----------------------------------------------------------------
// 4. SITELINKS (einmalig, nur fehlende anlegen)
// -----------------------------------------------------------------
async function gads_lege_sitelinks_an(token) {
  const vorhanden = await gads_frage_ab(token, `SELECT campaign.id, asset.sitelink_asset.link_text FROM campaign_asset
    WHERE campaign.id = ${GADS.KAMPAGNE} AND campaign_asset.field_type = 'SITELINK' AND campaign_asset.status = 'ENABLED'`);
  const operationen = gads_baue_sitelink_operationen(vorhanden.map(r => r.asset?.sitelinkAsset?.linkText));
  if (operationen.length === 0) {
    console.log('Google Ads: Stadt-Sitelinks sind schon vorhanden – nichts zu tun.');
    return;
  }
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: operationen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads: ${operationen.length / 2} Stadt-Sitelink(s) angelegt.`);
}

// Fehlende Sitelinks -> Asset anlegen + an Kampagne hängen (temporäre IDs -1, -2, …; reine Logik, getestet)
export function gads_baue_sitelink_operationen(vorhandeneTexte) {
  const fehlend = GADS.SITELINKS.filter(s => !vorhandeneTexte.includes(s.linkText));
  return fehlend.flatMap((s, i) => {
    const asset = `customers/${GADS.KUNDE}/assets/-${i + 1}`;
    return [
      { assetOperation: { create: { resourceName: asset, finalUrls: [s.url],
        sitelinkAsset: { linkText: s.linkText, description1: GADS.SITELINK_TEXT1, description2: GADS.SITELINK_TEXT2 } } } },
      { campaignAssetOperation: { create: { campaign: `customers/${GADS.KUNDE}/campaigns/${GADS.KAMPAGNE}`,
        asset, fieldType: 'SITELINK' } } }
    ];
  });
}

// -----------------------------------------------------------------
// 5. BEWERTUNGS-TITEL IN DIE ANZEIGEN (einmalig, nur wo er fehlt)
// -----------------------------------------------------------------
async function gads_ergaenze_bewertungstitel(token) {
  const ids = GADS.ANZEIGEN.map(a => a.anzeige).join(', ');
  const ergebnisse = await gads_frage_ab(token, `SELECT ad_group_ad.ad.id, ad_group_ad.ad.responsive_search_ad.headlines
    FROM ad_group_ad WHERE ad_group_ad.ad.id IN (${ids})`);
  const operationen = ergebnisse.map(r => gads_baue_titel_operation(r.adGroupAd?.ad)).filter(Boolean);
  if (operationen.length === 0) {
    console.log('Google Ads: Bewertungs-Titel ist schon in allen Anzeigen (oder kein Platz) – nichts zu tun.');
    return;
  }
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: operationen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads: Bewertungs-Titel in ${operationen.length} Anzeige(n) ergänzt (wird von Google geprüft).`);
}

// Anzeige -> Update-Operation mit angehängtem Titel; null wenn schon vorhanden oder 15 Titel voll (reine Logik, getestet)
export function gads_baue_titel_operation(anzeige) {
  const titel = anzeige?.responsiveSearchAd?.headlines || [];
  if (!anzeige?.id || titel.length >= 15 || titel.some(t => t.text === GADS.BEWERTUNG_TITEL)) return null;
  const neu = titel.map(t => (t.pinnedField ? { text: t.text, pinnedField: t.pinnedField } : { text: t.text }));
  neu.push({ text: GADS.BEWERTUNG_TITEL });
  return { adOperation: { update: { resourceName: `customers/${GADS.KUNDE}/ads/${anzeige.id}`,
    responsiveSearchAd: { headlines: neu } }, updateMask: 'responsive_search_ad.headlines' } };
}

// -----------------------------------------------------------------
// 6. „ab 3 Personen“ -> „ab 2 Personen“ (Inhaber 29.11.: 2 Personen ganzjährig ok) – Anzeigentexte, Callouts, Sitelinks
// -----------------------------------------------------------------
async function gads_stelle_personen_um(token) {
  const ids = GADS.ANZEIGEN.map(a => a.anzeige).join(', ');
  const anzeigen = await gads_frage_ab(token, `SELECT ad_group_ad.ad.id, ad_group_ad.ad.responsive_search_ad.headlines,
    ad_group_ad.ad.responsive_search_ad.descriptions FROM ad_group_ad WHERE ad_group_ad.ad.id IN (${ids})`);
  const callouts = await gads_frage_ab(token, `SELECT campaign.id, campaign_asset.resource_name, asset.callout_asset.callout_text
    FROM campaign_asset WHERE campaign.id = ${GADS.KAMPAGNE} AND campaign_asset.field_type = 'CALLOUT' AND campaign_asset.status = 'ENABLED'`);
  const sitelinks = await gads_frage_ab(token, `SELECT campaign.id, campaign_asset.resource_name, asset.sitelink_asset.link_text,
    asset.sitelink_asset.description1, asset.sitelink_asset.description2, asset.final_urls
    FROM campaign_asset WHERE campaign.id = ${GADS.KAMPAGNE} AND campaign_asset.field_type = 'SITELINK' AND campaign_asset.status = 'ENABLED'`);
  const operationen = [
    ...anzeigen.map(r => gads_baue_personen_operation(r.adGroupAd?.ad)).filter(Boolean),
    ...gads_baue_callout_operationen(callouts.map(r => ({ link: r.campaignAsset?.resourceName, text: r.asset?.calloutAsset?.calloutText }))),
    ...gads_baue_sitelink_personen_operationen(sitelinks.map(r => ({ link: r.campaignAsset?.resourceName,
      ...r.asset?.sitelinkAsset, urls: r.asset?.finalUrls })))
  ];
  if (operationen.length === 0) {
    console.log('Google Ads: kein „ab 3“ mehr in Anzeigen, Callouts und Sitelinks – nichts zu tun.');
    return;
  }
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: operationen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads: ${operationen.length} Änderung(en) „ab 3“ -> „ab 2“ gesendet (wird von Google geprüft).`);
}

export function gads_ersetze_personen(text) {
  return String(text).replace(/\b(ab|Ab) 3(?=\s?(P|Pers|Personen)\b)/g, '$1 2');
}

// Anzeige -> Update mit „ab 2“ in Titeln und Texten; null wenn nichts zu ändern (reine Logik, getestet)
export function gads_baue_personen_operation(anzeige) {
  const rsa = anzeige?.responsiveSearchAd;
  if (!anzeige?.id || !rsa) return null;
  const umbauen = (liste) => (liste || []).map(t => {
    const neu = { text: gads_ersetze_personen(t.text) };
    if (t.pinnedField) neu.pinnedField = t.pinnedField;
    return neu;
  });
  const titel = umbauen(rsa.headlines);
  const texte = umbauen(rsa.descriptions);
  const geaendert = titel.some((t, i) => t.text !== rsa.headlines[i].text) || texte.some((t, i) => t.text !== rsa.descriptions[i].text);
  if (!geaendert) return null;
  return { adOperation: { update: { resourceName: `customers/${GADS.KUNDE}/ads/${anzeige.id}`,
    responsiveSearchAd: { headlines: titel, descriptions: texte } },
  updateMask: 'responsive_search_ad.headlines,responsive_search_ad.descriptions' } };
}

// Callouts mit „ab 3“: neuen Callout anlegen + verknüpfen, alte Verknüpfung entfernen (reine Logik, getestet)
export function gads_baue_callout_operationen(callouts) {
  const alt = callouts.filter(c => c.link && c.text && gads_ersetze_personen(c.text) !== c.text);
  return alt.flatMap((c, i) => {
    const asset = `customers/${GADS.KUNDE}/assets/-${100 + i}`;
    return [
      { assetOperation: { create: { resourceName: asset, calloutAsset: { calloutText: gads_ersetze_personen(c.text) } } } },
      { campaignAssetOperation: { create: { campaign: `customers/${GADS.KUNDE}/campaigns/${GADS.KAMPAGNE}`, asset, fieldType: 'CALLOUT' } } },
      { campaignAssetOperation: { remove: c.link } }
    ];
  });
}

// Sitelinks mit „ab 3“ in Text/Beschreibung: neu anlegen (gleicher Link) + verknüpfen, alte Verknüpfung entfernen (reine Logik, getestet)
export function gads_baue_sitelink_personen_operationen(sitelinks) {
  const felder = ['linkText', 'description1', 'description2'];
  const alt = sitelinks.filter(s => s.link && s.urls?.length && felder.some(f => s[f] && gads_ersetze_personen(s[f]) !== s[f]));
  return alt.flatMap((s, i) => {
    const asset = `customers/${GADS.KUNDE}/assets/-${200 + i}`;
    const sitelinkAsset = Object.fromEntries(felder.filter(f => s[f]).map(f => [f, gads_ersetze_personen(s[f])]));
    return [
      { assetOperation: { create: { resourceName: asset, finalUrls: s.urls, sitelinkAsset } } },
      { campaignAssetOperation: { create: { campaign: `customers/${GADS.KUNDE}/campaigns/${GADS.KAMPAGNE}`, asset, fieldType: 'SITELINK' } } },
      { campaignAssetOperation: { remove: s.link } }
    ];
  });
}

// -----------------------------------------------------------------
// 7. TEXT-NACHBESSERUNG (einmalig, nur was fehlt)
// -----------------------------------------------------------------
async function gads_bessere_texte_nach(token) {
  const ids = Object.keys(GADS.TEXTE).join(', ');
  const anzeigen = await gads_frage_ab(token, `SELECT ad_group_ad.ad.id, ad_group_ad.ad.responsive_search_ad.headlines,
    ad_group_ad.ad.responsive_search_ad.descriptions FROM ad_group_ad WHERE ad_group_ad.ad.id IN (${ids})`);
  const operationen = anzeigen.map(r => gads_baue_texte_operation(r.adGroupAd?.ad, GADS.TEXTE[r.adGroupAd?.ad?.id])).filter(Boolean);
  if (operationen.length === 0) {
    console.log('Google Ads: Texte sind schon nachgebessert – nichts zu tun.');
    return;
  }
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: operationen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads: Texte in ${operationen.length} Anzeige(n) nachgebessert (wird von Google geprüft).`);
}

// Anzeige + Vorgabe -> Update (fehlende Titel anhängen bis 15, Texte ersetzen); null wenn nichts zu tun (reine Logik, getestet)
export function gads_baue_texte_operation(anzeige, vorgabe) {
  const rsa = anzeige?.responsiveSearchAd;
  if (!anzeige?.id || !rsa || !vorgabe) return null;
  const kopie = (t) => (t.pinnedField ? { text: t.text, pinnedField: t.pinnedField } : { text: t.text });
  const titel = (rsa.headlines || []).map(kopie);
  for (const neu of vorgabe.titel || []) {
    if (titel.length < 15 && neu.length <= 30 && !titel.some(t => t.text === neu)) titel.push({ text: neu });
  }
  const texte = (rsa.descriptions || []).map(t => {
    const ersatz = (vorgabe.ersetze || {})[t.text];
    return ersatz && ersatz.length <= 90 ? { ...kopie(t), text: ersatz } : kopie(t);
  });
  const geaendert = titel.length !== (rsa.headlines || []).length || texte.some((t, i) => t.text !== rsa.descriptions[i].text);
  if (!geaendert) return null;
  return { adOperation: { update: { resourceName: `customers/${GADS.KUNDE}/ads/${anzeige.id}`,
    responsiveSearchAd: { headlines: titel, descriptions: texte } },
  updateMask: 'responsive_search_ad.headlines,responsive_search_ad.descriptions' } };
}

// Nur lesen (Diagnose-Branch, wird nicht gemergt)
async function gads_zeige_status(token) {
  const abfragen = {
    kampagnen: `SELECT campaign.id, campaign.name, campaign.status, campaign.serving_status, campaign.primary_status, campaign.primary_status_reasons,
      campaign.bidding_strategy_type, campaign.target_spend.cpc_bid_ceiling_micros, campaign_budget.amount_micros, campaign_budget.explicitly_shared,
      campaign.geo_target_type_setting.positive_geo_target_type, campaign.start_date, campaign.end_date, campaign.advertising_channel_type,
      campaign.network_settings.target_google_search FROM campaign WHERE campaign.status != 'REMOVED'`,
    orte: `SELECT campaign.name, campaign_criterion.type, campaign_criterion.negative, campaign_criterion.location.geo_target_constant,
      campaign_criterion.proximity.radius, campaign_criterion.proximity.geo_point.latitude_in_micro_degrees, campaign_criterion.status
      FROM campaign_criterion WHERE campaign_criterion.type IN ('LOCATION', 'PROXIMITY', 'LANGUAGE') AND campaign.status != 'REMOVED'`,
    gruppen: `SELECT campaign.name, ad_group.name, ad_group.status, ad_group.primary_status, ad_group.primary_status_reasons, ad_group.cpc_bid_micros
      FROM ad_group WHERE ad_group.status != 'REMOVED' AND campaign.status != 'REMOVED'`,
    anzeigen: `SELECT campaign.name, ad_group.name, ad_group_ad.ad.id, ad_group_ad.status, ad_group_ad.primary_status, ad_group_ad.primary_status_reasons,
      ad_group_ad.policy_summary.approval_status, ad_group_ad.policy_summary.review_status, ad_group_ad.policy_summary.policy_topic_entries,
      ad_group_ad.ad.final_urls, ad_group_ad.ad_strength FROM ad_group_ad WHERE ad_group_ad.status != 'REMOVED' AND campaign.status != 'REMOVED'`,
    begriffe: `SELECT campaign.name, ad_group.name, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status,
      ad_group_criterion.primary_status, ad_group_criterion.primary_status_reasons, ad_group_criterion.system_serving_status,
      ad_group_criterion.approval_status FROM keyword_view WHERE ad_group_criterion.status != 'REMOVED' AND campaign.status != 'REMOVED'`,
    zahlen: `SELECT campaign.name, ad_group.name, segments.date, metrics.impressions, metrics.clicks, metrics.cost_micros FROM ad_group
      WHERE segments.date DURING LAST_7_DAYS AND metrics.impressions > 0`
  };
  for (const [name, gaql] of Object.entries(abfragen)) {
    try {
      console.log(`=== ${name} ===\n${JSON.stringify(await gads_frage_ab(token, gaql))}`);
    } catch (fehler) {
      console.log(`=== ${name} FEHLER: ${fehler.message}`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  gads_starte_lauf(process.argv[2] || 'bericht').catch(fehler => {
    console.error(`Google Ads: ${fehler.message}`);
    process.exit(1);
  });
}

// -----------------------------------------------------------------
// 8. CONVERSIONS (nur lesen) + ZIEL-URL
// -----------------------------------------------------------------
async function gads_liste_conversions(token) {
  const zeilen = await gads_frage_ab(token, `SELECT conversion_action.name, conversion_action.status, conversion_action.type,
    conversion_action.primary_for_goal, conversion_action.category, conversion_action.tag_snippets
    FROM conversion_action WHERE conversion_action.status != 'REMOVED'`);
  zeilen.forEach(r => { const c = r.conversionAction || {};
    console.log(`Conversion: ${c.name} | ${c.status} | ${c.type} | ${c.category} | primär=${c.primaryForGoal} | ${gads_lies_send_to(c.tagSnippets)}`); });
  console.log(`Google Ads: ${zeilen.length} Conversion-Aktion(en).`);
  const ziele = await gads_frage_ab(token, `SELECT campaign.id, campaign_conversion_goal.category, campaign_conversion_goal.origin,
    campaign_conversion_goal.biddable FROM campaign_conversion_goal WHERE campaign.id = ${GADS.KAMPAGNE}`);
  ziele.forEach(r => { const z = r.campaignConversionGoal || {};
    console.log(`Kampagnen-Ziel: ${z.category} | ${z.origin} | zählt für Gebote=${z.biddable}`); });
}

async function gads_stelle_zielseite_um(token) {
  const ids = Object.keys(GADS.ZIELSEITE).join(', ');
  const anzeigen = await gads_frage_ab(token, `SELECT ad_group_ad.ad.id, ad_group_ad.ad.final_urls FROM ad_group_ad WHERE ad_group_ad.ad.id IN (${ids})`);
  const gefunden = anzeigen.map(r => String(r.adGroupAd?.ad?.id));
  const fehlend = Object.keys(GADS.ZIELSEITE).filter(id => !gefunden.includes(id));
  if (fehlend.length) throw new Error(`Anzeige(n) ${fehlend.join(', ')} nicht gefunden – Ziel-URL nicht umgestellt.`);
  const operationen = anzeigen.map(r => gads_baue_zielseite_operation(r.adGroupAd?.ad, GADS.ZIELSEITE[r.adGroupAd?.ad?.id])).filter(Boolean);
  if (operationen.length === 0) return console.log('Google Ads: Ziel-URLs stimmen schon – nichts zu tun.');
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: operationen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads: Ziel-URL in ${operationen.length} Anzeige(n) umgestellt (wird von Google geprüft).`);
}

// Tag-Snippets -> „send_to: AW-…/…“ (öffentliche Tag-ID, kein Geheimnis); ohne Webseiten-Tag -> leer (reine Logik, getestet)
export function gads_lies_send_to(snippets) {
  const text = (snippets || []).map(t => t.eventSnippet || '').join(' ');
  const treffer = text.match(/'send_to':\s*'(AW-[^']+)'/);
  return treffer ? `send_to: ${treffer[1]}` : '';
}

// Anzeige + gewünschte URL -> Update der final_urls; null wenn schon gleich oder unvollständig (reine Logik, getestet)
export function gads_baue_zielseite_operation(anzeige, url) {
  if (!anzeige?.id || !url) return null;
  if ((anzeige.finalUrls || []).length === 1 && anzeige.finalUrls[0] === url) return null;
  return { adOperation: { update: { resourceName: `customers/${GADS.KUNDE}/ads/${anzeige.id}`, finalUrls: [url] },
    updateMask: 'final_urls' } };
}
