// =================================================================
// GOOGLE ADS: ZIEL-ADRESSEN VON WIX AUF a.l8street.com (Inhaber 07.12.: „alle Google Ads auf a-Seite umstellen“)
// - Anzeigen zeigen schon auf a.l8street.com; offen sind Sitelinks und Preis-Assets mit www.l8street.com.
// - Gleiche Seite auf der a-Seite: /a/<kürzel> -> /a/<kürzel>/, Startseite -> /. Andere Wix-Pfade: nicht raten, nur melden.
// - Assets sind nicht änderbar: neues Asset (gleiche Texte/Preise, neue Adresse) an dieselbe Kampagne, alte Verknüpfung lösen.
// - Ein zweiter Lauf ändert nichts. NUR_PRUEFEN=1: Google prüft nur (Arbeits-Branches), nach dem Merge wird umgestellt.
// AUFRUF: gads.yml (push auf diese Datei; per Hand Aktion „a_seite“)
// =================================================================
import { GADS, gads_hole_token, gads_rufe_auf, gads_url, gads_frage_ab } from './gads_api.mjs';

const KONFIG = { A_SEITE: 'https://a.l8street.com', WIX: /^https?:\/\/(www\.)?l8street\.com(\/.*)?$/i };
const ABFRAGE_SITELINKS = `SELECT campaign.resource_name, campaign.status, campaign_asset.resource_name, asset.sitelink_asset.link_text,
  asset.sitelink_asset.description1, asset.sitelink_asset.description2, asset.final_urls FROM campaign_asset
  WHERE campaign_asset.field_type = 'SITELINK' AND campaign_asset.status = 'ENABLED' AND campaign.status != 'REMOVED'`;
const ABFRAGE_PREISE = `SELECT campaign.resource_name, campaign.status, campaign_asset.resource_name, asset.price_asset.type, asset.price_asset.price_qualifier,
  asset.price_asset.language_code, asset.price_asset.price_offerings FROM campaign_asset
  WHERE campaign_asset.field_type = 'PRICE' AND campaign_asset.status = 'ENABLED' AND campaign.status != 'REMOVED'`;

// ---------- Orchestrator ----------
export async function ziel_starte_lauf() {
  if (!process.env.G_ADS_KEY || !process.env.GCP_SA_KEY) throw new Error('Secrets G_ADS_KEY und/oder Dienstkonto-Schlüssel fehlen – nichts geändert.');
  const token = await gads_hole_token(), nurPruefen = process.env.NUR_PRUEFEN === '1';
  const sitelinks = (await gads_frage_ab(token, ABFRAGE_SITELINKS)).map(ziel_lies_sitelink);
  const preise = (await gads_frage_ab(token, ABFRAGE_PREISE)).map(ziel_lies_preis);
  ziel_melde_unklare(sitelinks, preise);
  const plan = [...ziel_baue_sitelink_operationen(sitelinks), ...ziel_baue_preis_operationen(preise)];
  if (plan.length === 0) return console.log('Google Ads a-Seite: keine Sitelinks/Preise mehr auf Wix – nichts zu tun.');
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: plan, validateOnly: nurPruefen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads a-Seite: ${plan.filter(o => o.assetOperation).length} Asset(s) auf a.l8street.com ` +
    `${nurPruefen ? 'von Google geprüft (nichts geändert)' : 'umgestellt (Google prüft neu)'}.`);
}

function ziel_lies_sitelink(z) {
  return { kampagne: z.campaign?.resourceName, link: z.campaignAsset?.resourceName, urls: z.asset?.finalUrls || [], ...z.asset?.sitelinkAsset };
}
function ziel_lies_preis(z) {
  return { kampagne: z.campaign?.resourceName, link: z.campaignAsset?.resourceName, priceAsset: z.asset?.priceAsset };
}
// Wix-Adressen ohne passende a-Seite: nicht raten, im Log melden (Manuell prüfen)
export function ziel_melde_unklare(sitelinks, preise) {
  const urls = [...sitelinks.flatMap(s => s.urls), ...preise.flatMap(p => (p.priceAsset?.priceOfferings || []).map(o => o.finalUrl))];
  urls.filter(u => KONFIG.WIX.test(u || '') && !ziel_wandle_url(u))
    .forEach(u => console.log(`::warning::Google Ads a-Seite: ${u} hat keine passende a-Seite – Manuell prüfen.`));
}

// ---------- Reine Logik (getestet) ----------
export function ziel_wandle_url(url) {
  const treffer = String(url || '').match(KONFIG.WIX);
  if (!treffer) return null;
  const pfad = (treffer[2] || '/').split(/[?#]/)[0];
  if (pfad === '/' || pfad === '') return `${KONFIG.A_SEITE}/`;
  const wohnung = pfad.match(/^\/a\/([a-z0-9]+)\/?$/i);
  return wohnung ? `${KONFIG.A_SEITE}/a/${wohnung[1].toLowerCase()}/` : null;
}

export function ziel_baue_sitelink_operationen(sitelinks) {
  const alt = sitelinks.filter(s => s.link && s.kampagne && s.urls.length && s.urls.every(u => ziel_wandle_url(u)));
  return alt.flatMap((s, i) => {
    const asset = `customers/${GADS.KUNDE}/assets/-${300 + i}`;
    const sitelinkAsset = Object.fromEntries(['linkText', 'description1', 'description2'].filter(f => s[f]).map(f => [f, s[f]]));
    return [
      { assetOperation: { create: { resourceName: asset, finalUrls: s.urls.map(ziel_wandle_url), sitelinkAsset } } },
      { campaignAssetOperation: { create: { campaign: s.kampagne, asset, fieldType: 'SITELINK' } } },
      { campaignAssetOperation: { remove: s.link } }
    ];
  });
}

// Nur wenn ALLE Angebote eine a-Seite haben und mindestens eines noch auf Wix zeigt (kein halbes Umstellen)
export function ziel_baue_preis_operationen(preise) {
  const offen = preise.filter(p => {
    const angebote = p.priceAsset?.priceOfferings || [];
    const wix = angebote.filter(o => KONFIG.WIX.test(o.finalUrl || ''));
    return p.link && p.kampagne && wix.length > 0 && wix.every(o => ziel_wandle_url(o.finalUrl));
  });
  return offen.flatMap((p, i) => {
    const asset = `customers/${GADS.KUNDE}/assets/-${400 + i}`;
    const priceOfferings = p.priceAsset.priceOfferings.map(o => ({ ...o, finalUrl: ziel_wandle_url(o.finalUrl) || o.finalUrl }));
    return [
      { assetOperation: { create: { resourceName: asset, priceAsset: { ...p.priceAsset, priceOfferings } } } },
      { campaignAssetOperation: { create: { campaign: p.kampagne, asset, fieldType: 'PRICE' } } },
      { campaignAssetOperation: { remove: p.link } }
    ];
  });
}

if (process.argv[1] && process.argv[1].endsWith('gads_ziel_a_seite.mjs')) {
  ziel_starte_lauf().catch(fehler => { console.error(`FEHLER: ${fehler.message}`); process.exit(1); });
}
