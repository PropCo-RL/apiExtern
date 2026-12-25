// =================================================================
// GADS STADT-ANZEIGE – Feinschliff je Stadt (Inhaber 07.12.2026, Vorschau Heilbronn)
// - Titel: Preis-Titel an Stelle 1, „Monteurzimmer <Stadt>“ an Stelle 2 (häufigster Suchbegriff der letzten 30 Tage:
//   „monteurzimmer <stadt>“; „parkplatz“, „preis“, „günstig“ kommen praktisch nicht vor). „Rechnung mit MwSt.“ raus.
// - Seit 07.12. abends alle Städte wie Heilbronn (Inhaber: immer „Ab 14 €“): Pforzheim, Karlsruhe, Heidelberg, Gera.
// - Zusatzlinks, Preise und Maps-Standorte an den Anzeigengruppen der Stadt – sie ersetzen dort die allgemeinen der
//   Kampagne „Search“ (dort u. a. Pforzheim/Karlsruhe/Mannheim und Göppingen). Die Kampagne „Search“ bleibt eine.
// - Preis-Asset der Kampagne „Search“: „Min. 3 Personen“ -> „Min. 2 Personen“ (Inhaber: allgemein ab 2 Personen).
// - Legt nur an, was fehlt – ein zweiter Lauf ändert nichts. NUR_PRUEFEN=1: Google prüft nur (Arbeits-Branches).
// Aufruf: node gads_stadt_anzeige.mjs  (Workflow gads.yml, nach dem Merge automatisch)
// =================================================================
import { GADS, gads_hole_token, gads_frage_ab, gads_rufe_auf, gads_url } from './gads_api.mjs';

const HB = 'https://www.l8street.com';
export const STAEDTE = {
  Heilbronn: {
    preisTitel: 'Ab 14 € pro Person/Nacht', stadtTitel: 'Monteurzimmer Heilbronn', // Preis: Inhaber 07.12. („a“)
    ersetze: { 'Ganze Wohnung in Heilbronn direkt vom Eigentümer – Rechnung mit MwSt.':
      'Ganze Wohnung in Heilbronn direkt vom Eigentümer – ab 14 € pro Person und Nacht.' },
    sitelinks: [ // freie Wohnungen laut 0.1_API_Calendar 'cal_advertise' am 06.12.
      { text: 'Freie Wohnungen Heilbronn', url: `${HB}/heilbronn/` },
      { text: 'Keilstraße 15', url: `${HB}/a/ks15f1/` },
      { text: 'Großgartacher Str. 23', url: `${HB}/a/gg23f2l/` },
      { text: 'Sichererstraße 82/1', url: `${HB}/a/s82f1/` }],
    preise: [
      { header: 'Keilstraße 15', url: `${HB}/a/ks15f1/` },
      { header: 'Großgartacher Str. 23', url: `${HB}/a/gg23f2l/` },
      { header: 'Sichererstraße 82/1', url: `${HB}/a/s82f1/` }],
    preisMicros: '14000000', preisText: 'Pro Person, ab 2 Personen',
    // Listing-IDs Keilstraße 15, Großgartacher Str. 21 (Lauf „extras“ 07.12.). Besigheim (3195210641965441869) bewusst nicht hier:
    // Inhaber 08.12. „lieber als Ludwigsburg und dort Werbung starten“. Merke: Google lässt den Filter einer vorhandenen
    // Standort-Gruppe nicht ändern (Prüfläufe 08.12.: REQUIRED business_name_filter / FIELD_HAS_SUBFIELDS) -> neue Einträge = neue Gruppe
    maps: ['395575086086628346', '33684312793750643']
  }
};
// Inhaber 07.12. (Vorschau Heilbronn mit Mannheim/Kaiserslautern-Links): übrige Städte haben eigene Zusatzlinks an ihren Anzeigengruppen.
// Kein WhatsApp-Link mehr: Google hat „Anfrage per WhatsApp“ (Ziel wa.me) am 08.12. abgelehnt („Abweichendes Ziel“ – Zusatzlinks
// müssen auf die eigene Website führen). Inhaber 08.12.: vorsichtig sein, keine Sperre riskieren.
// Ludwigsburg: keine Wohnung in der Stadt selbst (Besigheim, Vaihingen) -> „bei“ statt „in“ (Claude-Review #52)
const LINK_TEXTE = { Ludwigsburg: 'Wohnungen bei Ludwigsburg' };
export function stadt_links_fuer(stadt, pfad) {
  return [{ text: LINK_TEXTE[stadt] || `Wohnungen in ${stadt}`, url: `${HB}/${pfad}/` }, { text: 'Angebot anfordern', url: `${HB}/${pfad}/#angebot` },
    { text: 'Alle Standorte', url: `${HB}/` }];
}
// Abgelehnte WhatsApp-Zusatzlinks (Lauf „extras“ 08.12., DESTINATION_MISMATCH): von den Anzeigengruppen lösen – ebenso jeden
// weiteren Zusatzlink zu wa.me (Vorschau 08.12.: hängt noch an 6 Gruppen, von Google nur noch nicht geprüft)
export const ABGELEHNTE_LINKS = ['446756163553', '446756702281'];
const WHATSAPP_ZIEL = /^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i;
// Inhaber 07.12. abends („Heilbronn perfekt, gleich für Pforzheim und alle anderen – immer 14 €“): Anzeige wie Heilbronn.
// Adressen von den Stadtseiten a.l8street.com/<stadt>/ am 07.12. Preise an der Gruppe nur ab 3 Adressen (Google-Minimum) –
// daher nur Pforzheim. Heidelberg: Wohnungen der Stadtseite liegen in Ketsch/Ladenburg -> Ort steht im Link.
// Maps-Einträge (Inhaber 08.12., Maps-Links je Stadt; Zuordnung über die Place-ID im Lauf „extras“ 08.12.):
// Pforzheim = Kaiser-Friedrich-Straße 131 + Bahnhofstraße 64 Birkenfeld. Übrige Städte: kein Eintrag genannt -> keine Standort-Gruppe.
// Ludwigsburg (Inhaber 08.12. „lieber als Ludwigsburg und dort Werbung starten“) = Besigheim Friedrichstraße 9.
export const MAPS = { Pforzheim: ['3152288481461488190', '-401911574759704045'], Ludwigsburg: ['3195210641965441869'] };
export const STADT_PFADE = { Pforzheim: 'pforzheim', Karlsruhe: 'karlsruhe', Heidelberg: 'heidelberg', Gera: 'gera', Ludwigsburg: 'ludwigsburg' };
const ADRESSEN = {
  Pforzheim: [['Hohenzollernstraße 35', 'hz35'], ['Belremstraße 62', 'bel1'], ['Calwer Straße 112', 'cs1']],
  Karlsruhe: [['Zähringerstraße 49', 'zs49'], ['Elsa-Brändström-Str. 13A', 'eb13']],
  Heidelberg: [['Arndtstraße 5, Ketsch', 'ketsch1'], ['An d. Beint 13, Ladenburg', 'ladenburg']],
  Gera: [['Gagarinstraße 123', 'gera4']],
  // Stadtseite a.l8street.com/ludwigsburg/ am 08.12.: keine Wohnung in Ludwigsburg selbst -> Ort steht im Link (wie Heidelberg)
  Ludwigsburg: [['Friedrichstr. 9 Besigheim', 'besigheim0'], ['Stephanstr. 3, Vaihingen', 's3']]
};
// Alte Texte mit eigenem Preis/MwSt. der Anzeigen 792916672225 (Pforzheim) und 833052975533/833452556070 (Karlsruhe), Lauf „extras“ 07.12.
const ALTE_TEXTE = { Pforzheim: 'Ab €14 pro Person/Nacht – ganze Wohnung direkt vom Eigentümer, Rechnung mit MwSt.',
  Karlsruhe: 'Getrennte Einzelbetten, eigene Küche, schnelles WLAN & Rechnung mit ausgewiesener MwSt.' };
// Ludwigsburg: Wohnungen liegen in Besigheim/Vaihingen -> „im Raum“ statt „in“ (Inhaber 08.12.: vorsichtig, keine irreführenden Angaben)
// Heidelberg: Wohnungen liegen in Ketsch/Ladenburg -> ebenso „im Raum“ (Vorschau #57 KRITISCH, Inhaber 13.12.)
const NEUE_TEXTE = { Ludwigsburg: 'Ganze Wohnung im Raum Ludwigsburg (Besigheim) – ab 14 € pro Person und Nacht.',
  Heidelberg: 'Ganze Wohnung im Raum Heidelberg (Ketsch, Ladenburg) – ab 14 € pro Person und Nacht.' };
// Text aus der Karlsruhe-Vorlage (gads_standorte) sagt „in Ludwigsburg“ -> ebenfalls „im Raum“ (Claude-Review #52)
const WEITERE_TEXTE = { Ludwigsburg: { 'Komplette Monteurwohnungen in Ludwigsburg für Firmen & Bautrupps. Jetzt Angebot anfordern!':
  'Komplette Monteurwohnungen im Raum Ludwigsburg für Firmen & Bautrupps. Jetzt anfragen!' },
  Heidelberg: { 'Komplette Monteurwohnungen in Heidelberg für Firmen & Bautrupps. Jetzt Angebot anfordern!':
    'Komplette Monteurwohnungen im Raum Heidelberg für Firmen & Bautrupps. Jetzt anfragen!',
    'Ganze Wohnung in Heidelberg direkt vom Eigentümer – ab 14 € pro Person und Nacht.': NEUE_TEXTE.Heidelberg } }; // Text live seit 07.12.
export function stadt_konfig_fuer(stadt) {
  const pfad = STADT_PFADE[stadt], adressen = ADRESSEN[stadt].map(([text, kuerzel]) => ({ text, header: text, url: `${HB}/a/${kuerzel}/` }));
  const neu = NEUE_TEXTE[stadt] || `Ganze Wohnung in ${stadt} direkt vom Eigentümer – ab 14 € pro Person und Nacht.`;
  return { preisTitel: 'Ab 14 € pro Person/Nacht', stadtTitel: `Monteurzimmer ${stadt}`, raus: [`${stadt} sofort ab €14 buchen`], // alter Preis-Titel doppelt
    ersetze: { [`Ganze Wohnung in ${stadt} direkt vom Eigentümer – Rechnung mit MwSt.`]: neu, ...(ALTE_TEXTE[stadt] ? { [ALTE_TEXTE[stadt]]: neu } : {}), ...(WEITERE_TEXTE[stadt] || {}) },
    sitelinks: [...stadt_links_fuer(stadt, pfad), ...adressen], preise: adressen.length >= 3 ? adressen : [],
    preisMicros: '14000000', preisText: 'Pro Person, ab 2 Personen', maps: MAPS[stadt] || [] };
}
Object.keys(STADT_PFADE).forEach(stadt => { STAEDTE[stadt] = stadt_konfig_fuer(stadt); });
// Alte Zusatzlinks am ganzen Konto (Wix-Zeit: Mannheim L8 Q2 Nr. 16, Kaiserslautern L8 Eisenbahnstr. 51, www-Link Pforzheim):
// erschienen bei allen Anzeigen ohne eigene Links -> vom Konto lösen (Asset selbst bleibt erhalten)
export const ALTE_KONTO_LINKS = ['329532802151', '329532802154', '329532802157'];
// Stadt-Links der Kampagne „Search“ (Wohnungen in Pforzheim/Karlsruhe, 4-Zimmer kf6, 2-Zimmer cs3 – beide Pforzheim): Google mischt sie
// auch zu Heilbronn/Heidelberg/Gera (Vorschau Inhaber 07.12. inkognito). Jede Stadt hat jetzt eigene Gruppen-Links; „Angebot anfordern“ bleibt.
export const ALTE_KAMPAGNEN_LINKS = ['443668737352', '443668737370', '446802788787', '446802848040'];
// Google-Mail 14.12.: Bild an „Search“ abgelehnt („Text oder Grafik im Bild“) -> von der Kampagne lösen (Bild selbst bleibt)
export const ABGELEHNTE_BILDER = ['317931021485'];
const MWST = /mwst/i;

// ---------- Orchestrator ----------
export async function stadt_starte_lauf() {
  stadt_pruefe_secrets(process.env);
  const token = await gads_hole_token(), nurPruefen = process.env.NUR_PRUEFEN === '1';
  const alles = stadt_baue_plan(await stadt_lies_stand(token));
  if (alles.length === 0) return console.log('Google Ads Stadt-Anzeige: alles schon so – nichts zu tun.');
  const plan = alles.filter(o => !o.adGroupAssetSetOperation), kopf = { 'developer-token': process.env.G_ADS_KEY };
  const antwort = plan.length ? await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: plan, validateOnly: nurPruefen }, kopf) : {};
  await stadt_haenge_orte_an(token, alles, stadt_echte_namen(plan, antwort), nurPruefen, kopf);
  const zahl = (art) => plan.filter(o => o[art]).length;
  console.log(`Google Ads Stadt-Anzeige: ${zahl('adOperation')} Anzeige(n), ${zahl('assetOperation')} Asset(s), ` +
    `${zahl('customerAssetOperation')} alte Konto-Link(s) und ${zahl('campaignAssetOperation')} Link(s)/Bild(er) der Kampagne gelöst, ` +
    `${zahl('adGroupAssetOperation')} Verknüpfung(en) neu/gelöst, ${zahl('assetSetOperation') + zahl('assetSetAssetOperation')} ` +
    `Standort-Änderung(en) ${nurPruefen ? 'von Google geprüft (nichts geändert)' : 'gesendet'}.`);
}

// Beide Secrets nötig, sonst Abbruch vor jeder Änderung (reine Logik, getestet)
export function stadt_pruefe_secrets(env) {
  if (!env.G_ADS_KEY || !env.GCP_SA_KEY) throw new Error('Secrets G_ADS_KEY und/oder Dienstkonto-Schlüssel fehlen – nichts geändert.');
}

// Standort-Gruppen an Anzeigengruppen gibt es nur über den eigenen Dienst (nicht in googleAds:mutate):
// temporäre Namen durch die echten aus der Antwort ersetzen; im Prüflauf fehlt die neue Gruppe noch -> nur melden
async function stadt_haenge_orte_an(token, alles, echte, nurPruefen, kopf) {
  const ops = alles.filter(o => o.adGroupAssetSetOperation).map(o => ({ create: { ...o.adGroupAssetSetOperation.create,
    assetSet: echte[o.adGroupAssetSetOperation.create.assetSet] || o.adGroupAssetSetOperation.create.assetSet } }));
  const offen = ops.filter(o => /\/-\d+$/.test(o.create.assetSet));
  if (offen.length) return console.log(`Standort-Gruppe ist neu: ${offen.length} Anzeigengruppe(n) werden im echten Lauf verknüpft.`);
  if (ops.length) await gads_rufe_auf(gads_url('adGroupAssetSets:mutate'), token, { operations: ops, validateOnly: nurPruefen }, kopf);
  console.log(`Maps-Standorte: ${ops.length} Anzeigengruppe(n) ${nurPruefen ? 'von Google geprüft' : 'verknüpft'}.`);
}

// Antwort von googleAds:mutate -> { temporärer Name: echter Name } für neue Standort-Gruppen (reine Logik, getestet)
export function stadt_echte_namen(plan, antwort) {
  const ergebnisse = antwort?.mutateOperationResponses || [];
  return Object.fromEntries(plan.map((o, i) => [o.assetSetOperation?.create?.resourceName, ergebnisse[i]?.assetSetResult?.resourceName])
    .filter(([tmp, echt]) => tmp && echt));
}

export async function stadt_lies_stand(token) {
  const namen = Object.keys(STAEDTE).flatMap(s => [`'${s}'`, `'Nähe ${s}'`]).join(', ');
  const frage = (gaql) => gads_frage_ab(token, gaql);
  const anzeigen = await frage(`SELECT campaign.name, ad_group.name, ad_group.resource_name, ad_group_ad.ad.id,
    ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.ad.responsive_search_ad.descriptions FROM ad_group_ad
    WHERE ad_group.name IN (${namen}) AND ad_group_ad.status != 'REMOVED' AND campaign.status != 'REMOVED'`);
  const links = await frage(`SELECT ad_group_asset.ad_group, ad_group_asset.resource_name, ad_group_asset.field_type, asset.id, asset.final_urls, asset.sitelink_asset.link_text,
    asset.price_asset.price_offerings FROM ad_group_asset WHERE ad_group_asset.status = 'ENABLED'
    AND ad_group_asset.field_type IN ('SITELINK', 'PRICE')`);
  const orte = await frage(`SELECT asset.location_asset.business_profile_locations FROM asset WHERE asset.type = 'LOCATION'`);
  const sets = await frage(`SELECT asset_set.id, asset_set.resource_name, asset_set.name, asset_set.type FROM asset_set
    WHERE asset_set.status = 'ENABLED'`);
  const setLinks = await frage(`SELECT ad_group_asset_set.ad_group, ad_group_asset_set.asset_set FROM ad_group_asset_set
    WHERE ad_group_asset_set.status = 'ENABLED'`);
  const preis = await frage(`SELECT campaign.id, asset.resource_name, asset.price_asset.type, asset.price_asset.price_qualifier,
    asset.price_asset.language_code, asset.price_asset.price_offerings FROM campaign_asset
    WHERE campaign.id = ${GADS.KAMPAGNE} AND campaign_asset.field_type = 'PRICE' AND campaign_asset.status = 'ENABLED'`);
  const konto = await frage(`SELECT customer_asset.resource_name, asset.id FROM customer_asset
    WHERE customer_asset.field_type = 'SITELINK' AND customer_asset.status = 'ENABLED'`);
  const kampagne = await frage(`SELECT campaign.id, campaign_asset.resource_name, asset.id FROM campaign_asset
    WHERE campaign.id = ${GADS.KAMPAGNE} AND campaign_asset.field_type IN ('SITELINK', 'AD_IMAGE') AND campaign_asset.status = 'ENABLED'`);
  return { kontoLinks: konto.map(r => ({ resourceName: r.customerAsset?.resourceName, id: String(r.asset?.id) })),
    kampagnenLinks: kampagne.map(r => ({ resourceName: r.campaignAsset?.resourceName, id: String(r.asset?.id) })),
    anzeigen: anzeigen.map(r => ({ kampagne: r.campaign?.name, gruppe: r.adGroup?.name, gruppeRes: r.adGroup?.resourceName, ad: r.adGroupAd?.ad })),
    links: links.map(r => ({ gruppe: r.adGroupAsset?.adGroup, art: r.adGroupAsset?.fieldType, text: r.asset?.sitelinkAsset?.linkText,
      resourceName: r.adGroupAsset?.resourceName, id: String(r.asset?.id), url: (r.asset?.finalUrls || [])[0] || '' })),
    orte: orte.flatMap(r => (r.asset?.locationAsset?.businessProfileLocations || []).map(b => String(b.listingId))),
    sets: Object.fromEntries(sets.map(r => [r.assetSet?.name, r.assetSet?.resourceName])),
    syncId: stadt_sync_id(sets),
    setLinks: setLinks.map(r => `${r.adGroupAssetSet?.adGroup}|${r.adGroupAssetSet?.assetSet}`),
    preisAssets: preis.map(r => ({ resourceName: r.asset?.resourceName, ...r.asset?.priceAsset })) };
}

// Unternehmensprofil-Abgleich des Kontos (LOCATION_SYNC); fehlt er -> null, dann keine Standort-Gruppe
export function stadt_sync_id(sets) {
  return (sets || []).find(r => r.assetSet?.type === 'LOCATION_SYNC')?.assetSet?.id || null;
}

// ---------- Plan (reine Logik, getestet) ----------
export function stadt_baue_plan(stand) {
  const zaehler = { n: 0 }, ops = [];
  for (const [stadt, k] of Object.entries(STAEDTE)) {
    const gruppen = stadt_gruppen(stand.anzeigen, stadt);
    stand.anzeigen.filter(a => gruppen.includes(a.gruppeRes)).forEach(a => ops.push(...[stadt_baue_texte(a.ad, k)].filter(Boolean)));
    gruppen.forEach(g => ops.push(...stadt_baue_sitelinks(g, k, stand.links, zaehler), ...stadt_baue_preise(g, k, stand.links, zaehler)));
    ops.push(...stadt_baue_orte(stadt, gruppen, k, stand, zaehler));
  }
  return [...ops, ...stadt_baue_abgelehnte_links(stand.links), ...stadt_baue_konto_links(stand.kontoLinks), ...stadt_baue_kampagnen_links(stand.kampagnenLinks), ...stand.preisAssets.map(stadt_baue_personen_preis).filter(Boolean)];
}

// Von Google abgelehnte Zusatzlinks und alle WhatsApp-Ziele von den Anzeigengruppen lösen (alles andere bleibt)
export function stadt_baue_abgelehnte_links(links) {
  return (links || []).filter(l => l.resourceName && l.art === 'SITELINK' && (ABGELEHNTE_LINKS.includes(l.id) || WHATSAPP_ZIEL.test(l.url || '')))
    .map(l => ({ adGroupAssetOperation: { remove: l.resourceName } }));
}

// Stadt-Links und abgelehnte Bilder der Kampagne „Search“ lösen (nur die bekannten IDs, „Angebot anfordern“ und andere bleiben)
export function stadt_baue_kampagnen_links(kampagnenLinks) {
  return (kampagnenLinks || []).filter(k => k.resourceName && [...ALTE_KAMPAGNEN_LINKS, ...ABGELEHNTE_BILDER].includes(k.id))
    .map(k => ({ campaignAssetOperation: { remove: k.resourceName } }));
}

// Alte Konto-Zusatzlinks lösen (nur die bekannten IDs, andere bleiben)
export function stadt_baue_konto_links(kontoLinks) {
  return (kontoLinks || []).filter(k => k.resourceName && ALTE_KONTO_LINKS.includes(k.id))
    .map(k => ({ customerAssetOperation: { remove: k.resourceName } }));
}

// Anzeigengruppen der Stadt: „<Stadt>“ in „Search“ bzw. „Search <Stadt>“ (13.12.) und „Nähe <Stadt>“ (keine Teiltreffer)
export function stadt_gruppen(anzeigen, stadt) {
  return [...new Set((anzeigen || []).filter(a => ([`Search`, `Search ${stadt}`].includes(a.kampagne) && a.gruppe === stadt) ||
    (a.kampagne === `Nähe ${stadt}` && a.gruppe === `Nähe ${stadt}`)).map(a => a.gruppeRes))];
}

// Titel: MwSt raus, Preis-Titel fest an 1, Stadt-Titel fest an 2 (fehlt er, kommt er dazu); Texte ersetzen; null wenn schon so
export function stadt_baue_texte(ad, k) {
  const rsa = ad?.responsiveSearchAd;
  if (!ad?.id || !rsa) return null;
  const pin = (t) => (t.text === k.preisTitel ? 'HEADLINE_1' : t.text === k.stadtTitel ? 'HEADLINE_2'
    : ['HEADLINE_1', 'HEADLINE_2'].includes(t.pinnedField) ? undefined : t.pinnedField); // andere Pins bleiben
  const alt = (rsa.headlines || []).filter(t => !MWST.test(t.text) && t.text !== k.preisTitel && !(k.raus || []).includes(t.text));
  const titel = [{ text: k.preisTitel }, ...(alt.some(t => t.text === k.stadtTitel) ? [] : [{ text: k.stadtTitel }]), ...alt]
    .map(t => (pin(t) ? { text: t.text, pinnedField: pin(t) } : { text: t.text }));
  while (titel.length > 15) { // zu viele: letzten Titel ohne Pin streichen, nie einen festen
    const weg = titel.findLastIndex(t => !t.pinnedField);
    if (weg < 0) return null;
    titel.splice(weg, 1);
  }
  const texte = (rsa.descriptions || []).map(t => ({ text: k.ersetze[t.text] || t.text, ...(t.pinnedField ? { pinnedField: t.pinnedField } : {}) }))
    .filter(t => !MWST.test(t.text));
  const form = (h, d) => JSON.stringify([h, d].map(l => (l || []).map(t => [t.text, t.pinnedField || null])));
  if (form(rsa.headlines, rsa.descriptions) === form(titel, texte) || texte.length < 2) return null;
  return { adOperation: { update: { resourceName: `customers/${GADS.KUNDE}/ads/${ad.id}`, responsiveSearchAd: { headlines: titel, descriptions: texte } },
    updateMask: 'responsive_search_ad.headlines,responsive_search_ad.descriptions' } };
}

function stadt_neu(zaehler) {
  zaehler.n += 1;
  return `customers/${GADS.KUNDE}/assets/-${zaehler.n}`;
}

// Zusatzlinks an der Anzeigengruppe (fehlende Texte anlegen)
export function stadt_baue_sitelinks(gruppe, k, links, zaehler) {
  const da = links.filter(l => l.gruppe === gruppe && l.art === 'SITELINK').map(l => l.text);
  return k.sitelinks.filter(s => !da.includes(s.text)).flatMap(s => {
    const asset = stadt_neu(zaehler);
    return [{ assetOperation: { create: { resourceName: asset, finalUrls: [s.url], sitelinkAsset: { linkText: s.text } } } },
      { adGroupAssetOperation: { create: { adGroup: gruppe, asset, fieldType: 'SITELINK' } } }];
  });
}

// Preise an der Anzeigengruppe (ein Preis-Asset mit den Wohnungen der Stadt), nur wenn noch keins dran ist
export function stadt_baue_preise(gruppe, k, links, zaehler) {
  if (k.preise.length < 3 || links.some(l => l.gruppe === gruppe && l.art === 'PRICE')) return []; // Google verlangt mindestens 3 Preise
  const asset = stadt_neu(zaehler);
  const angebote = k.preise.map(p => ({ header: p.header, description: k.preisText, finalUrl: p.url, unit: 'PER_NIGHT',
    price: { currencyCode: 'EUR', amountMicros: k.preisMicros } }));
  return [{ assetOperation: { create: { resourceName: asset, priceAsset: { type: 'LOCATIONS', priceQualifier: 'FROM', languageCode: 'de',
    priceOfferings: angebote } } } }, { adGroupAssetOperation: { create: { adGroup: gruppe, asset, fieldType: 'PRICE' } } }];
}

// Maps-Standorte: Gruppe „L8 <Stadt> Standorte“ (nur die Einträge der Stadt aus dem Unternehmensprofil, per Listing-ID),
// an die Anzeigengruppen gehängt
export function stadt_baue_orte(stadt, gruppen, k, stand, zaehler) {
  const name = `L8 ${stadt} Standorte`, ids = k.maps;
  if (gruppen.length === 0 || ids.length === 0 || !stand.syncId || ids.some(id => !stand.orte.includes(id))) return []; // fehlt etwas -> nichts raten
  const vorhanden = stand.sets[name];
  const set = vorhanden || `customers/${GADS.KUNDE}/assetSets/-${(zaehler.n += 1)}`;
  const anlegen = vorhanden ? [] : [{ assetSetOperation: { create: { resourceName: set, name, type: 'BUSINESS_PROFILE_DYNAMIC_LOCATION_GROUP',
    locationGroupParentAssetSetId: stand.syncId, businessProfileLocationGroup: { dynamicBusinessProfileLocationGroupFilter: { listingIdFilters: ids } } } } }];
  return [...anlegen, ...gruppen.filter(g => !stand.setLinks.includes(`${g}|${set}`))
    .map(adGroup => ({ adGroupAssetSetOperation: { create: { adGroup, assetSet: set } } }))];
}

// Preis-Asset der Kampagne: „Min. 3 Personen“ -> „Min. 2 Personen“; null wenn nichts zu tun
export function stadt_baue_personen_preis(preis) {
  const angebote = preis?.priceOfferings || [];
  if (!preis?.resourceName || !angebote.some(a => /Min\. 3 Personen/.test(a.description || ''))) return null;
  return { assetOperation: { update: { resourceName: preis.resourceName, priceAsset: { type: preis.type,
    ...(preis.priceQualifier ? { priceQualifier: preis.priceQualifier } : {}), languageCode: preis.languageCode,
    priceOfferings: angebote.map(a => ({ ...a, description: a.description.replace('Min. 3 Personen', 'Min. 2 Personen') })) } },
  updateMask: 'price_asset.price_offerings' } };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  stadt_starte_lauf().catch(fehler => {
    console.error(`Google Ads Stadt-Anzeige: ${fehler.message}`);
    process.exit(1);
  });
}
