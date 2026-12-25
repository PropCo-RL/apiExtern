// =================================================================
// GOOGLE ADS: ZIEL-ADRESSEN VON a.l8street.com AUF www.l8street.com (Inhaber 25.12.: Website zieht auf www um,
// „im Anschluss fix in den Google Ads“)
// - Gleiche Seite, nur die Adresse davor wechselt: Pfad, Klick-Angaben und Sprungmarke (#angebot) bleiben.
// - Anzeigen: Ziel-Adresse wird geändert (Google prüft die Anzeige neu; Kampagne, Keywords, Gebote bleiben).
// - Zusatzlinks und Preise an Kampagne, Anzeigengruppe und Konto: Assets sind nicht änderbar -> neues Asset
//   (gleiche Texte/Preise, neue Adresse) an dieselbe Stelle hängen, alte Verknüpfung lösen.
// - Alles in einem Aufruf: geht ein Teil nicht, ändert Google nichts. Ein zweiter Lauf ändert nichts.
// - NUR_PRUEFEN=1: Google prüft nur (Arbeits-Branches), nach dem Merge wird umgestellt.
// AUFRUF: gads.yml (push auf diese Datei; per Hand Aktion „www“)
// =================================================================
import { GADS, gads_hole_token, gads_rufe_auf, gads_url, gads_frage_ab } from './gads_api.mjs';

const KONFIG = { ZIEL: 'https://www.l8street.com', ALT: /^https?:\/\/a\.l8street\.com(?=[/?#]|$)/i };
// Die drei Stellen, an denen Zusatzlinks und Preise hängen können (Google mischt alle drei in der Anzeige)
export const EBENEN = [
  { tabelle: 'campaign_asset', link: 'campaignAsset', eltern: 'campaign', op: 'campaignAssetOperation',
    wo: `AND campaign.status != 'REMOVED'` },
  { tabelle: 'ad_group_asset', link: 'adGroupAsset', eltern: 'adGroup', op: 'adGroupAssetOperation',
    wo: `AND campaign.status != 'REMOVED' AND ad_group.status != 'REMOVED'` },
  { tabelle: 'customer_asset', link: 'customerAsset', eltern: null, op: 'customerAssetOperation', wo: '' }
];
// Google verlangt jedes Feld aus WHERE auch in SELECT (Prüflauf 25.12.: EXPECTED_REFERENCED_FIELD_IN_SELECT_CLAUSE)
const ELTERN_FELD = { campaign: 'campaign.resource_name, campaign.status, ', adGroup: 'ad_group.resource_name, ad_group.status, campaign.status, ' };
const ASSET_FELDER = `asset.resource_name, asset.final_urls, asset.sitelink_asset.link_text, asset.sitelink_asset.description1, asset.sitelink_asset.description2,
  asset.price_asset.type, asset.price_asset.price_qualifier, asset.price_asset.language_code, asset.price_asset.price_offerings`;
const ABFRAGE_ANZEIGEN = `SELECT ad_group_ad.ad.id, ad_group_ad.ad.final_urls, ad_group_ad.status, ad_group.status, campaign.status FROM ad_group_ad
  WHERE ad_group_ad.status != 'REMOVED' AND ad_group.status != 'REMOVED' AND campaign.status != 'REMOVED'`;

// ---------- Orchestrator ----------
export async function ziel_starte_lauf() {
  if (!process.env.G_ADS_KEY || !process.env.GCP_SA_KEY) throw new Error('Secrets G_ADS_KEY und/oder Dienstkonto-Schlüssel fehlen – nichts geändert.');
  const token = await gads_hole_token(), nurPruefen = process.env.NUR_PRUEFEN === '1';
  const zeilen = [];
  for (const ebene of EBENEN) zeilen.push(...(await gads_frage_ab(token, ziel_abfrage(ebene))).map(r => ziel_lies_zeile(ebene, r)));
  const anzeigen = (await gads_frage_ab(token, ABFRAGE_ANZEIGEN)).map(r => r.adGroupAd?.ad);
  const plan = [...ziel_baue_anzeigen_operationen(anzeigen), ...ziel_baue_asset_operationen(zeilen)];
  if (plan.length === 0) return console.log('Google Ads www: keine Anzeige, kein Zusatzlink und kein Preis mehr auf a.l8street.com – nichts zu tun.');
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: plan, validateOnly: nurPruefen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads www: ${plan.filter(o => o.adOperation).length} Anzeige(n) und ${plan.filter(o => o.assetOperation).length} ` +
    `Zusatzlink(s)/Preis(e) auf www.l8street.com ${nurPruefen ? 'von Google geprüft (nichts geändert)' : 'umgestellt (Google prüft neu)'}.`);
}

function ziel_abfrage(ebene) {
  return `SELECT ${ELTERN_FELD[ebene.eltern] || ''}${ebene.tabelle}.resource_name, ${ebene.tabelle}.field_type, ${ebene.tabelle}.status, ${ASSET_FELDER}
  FROM ${ebene.tabelle} WHERE ${ebene.tabelle}.field_type IN ('SITELINK', 'PRICE') AND ${ebene.tabelle}.status = 'ENABLED' ${ebene.wo}`;
}

// ---------- Reine Logik (getestet) ----------
export function ziel_lies_zeile(ebene, r) {
  return { ebene, eltern: ebene.eltern ? r[ebene.eltern]?.resourceName : null, link: r[ebene.link]?.resourceName, art: r[ebene.link]?.fieldType, asset: r.asset?.resourceName,
    urls: r.asset?.finalUrls || [], sitelinkAsset: r.asset?.sitelinkAsset, priceAsset: r.asset?.priceAsset };
}

// a.l8street.com/<alles> -> www.l8street.com/<alles>; alles andere: null (nichts zu tun)
export function ziel_wandle_url(url) {
  const text = String(url || '').trim(), treffer = text.match(KONFIG.ALT);
  if (!treffer) return null;
  const rest = text.slice(treffer[0].length);
  return KONFIG.ZIEL + (rest.startsWith('/') ? rest : `/${rest}`);
}

export function ziel_baue_anzeigen_operationen(anzeigen) {
  return (anzeigen || []).filter(a => a?.id && (a.finalUrls || []).some(u => ziel_wandle_url(u))).map(a => ({ adOperation: {
    update: { resourceName: `customers/${GADS.KUNDE}/ads/${a.id}`, finalUrls: a.finalUrls.map(u => ziel_wandle_url(u) || u) }, updateMask: 'final_urls' } }));
}

// Inhalt des neuen Assets; null, wenn nichts auf a.l8street.com zeigt
function ziel_neues_asset(z) {
  if (z.art === 'SITELINK' && z.sitelinkAsset && z.urls.some(u => ziel_wandle_url(u))) {
    const sitelinkAsset = Object.fromEntries(['linkText', 'description1', 'description2'].filter(f => z.sitelinkAsset[f]).map(f => [f, z.sitelinkAsset[f]]));
    return { finalUrls: z.urls.map(u => ziel_wandle_url(u) || u), sitelinkAsset };
  }
  const angebote = z.priceAsset?.priceOfferings || [];
  if (z.art !== 'PRICE' || !angebote.some(o => ziel_wandle_url(o.finalUrl))) return null;
  return { priceAsset: { ...z.priceAsset, priceOfferings: angebote.map(o => ({ ...o, finalUrl: ziel_wandle_url(o.finalUrl) || o.finalUrl })) } };
}

// Dasselbe alte Asset an mehreren Stellen (z. B. „Search“ und „Search Heilbronn“) -> EIN neues Asset für alle,
// sonst trägt gads_standorte.mjs es beim nächsten Lauf doppelt nach (dort zählt die Asset-Kennung)
export function ziel_baue_asset_operationen(zeilen) {
  const neu = new Map();
  return (zeilen || []).filter(z => z.link && (z.eltern || !z.ebene.eltern)).flatMap(z => {
    const inhalt = ziel_neues_asset(z), bekannt = z.asset && neu.get(z.asset);
    if (!inhalt) return [];
    const asset = bekannt || `customers/${GADS.KUNDE}/assets/-${500 + neu.size + 1}`;
    neu.set(z.asset || asset, asset);
    const ort = z.ebene.eltern ? { [z.ebene.eltern]: z.eltern } : {};
    return [...(bekannt ? [] : [{ assetOperation: { create: { resourceName: asset, ...inhalt } } }]),
      { [z.ebene.op]: { create: { ...ort, asset, fieldType: z.art } } },
      { [z.ebene.op]: { remove: z.link } }];
  });
}

if (process.argv[1] && process.argv[1].endsWith('gads_ziel_www.mjs')) {
  ziel_starte_lauf().catch(fehler => { console.error(`FEHLER: ${fehler.message}`); process.exit(1); });
}
