// =================================================================
// GOOGLE ADS: AUSSCHLÜSSE FÜR DIE KAMPAGNEN „Nähe <Stadt>“ (Inhaber 14.12.)
// - Lese-Lauf 14.12.: alle 6 „Nähe“-Kampagnen hatten keinen Ausschluss; bezahlt wurde u. a. für „monteurzimmer brilon“,
//   „monteurzimmer vermieten ohne gewerbe“. Kern („monteurzimmer“ ohne Zusatz, Orte im Umkreis) bleibt unberührt.
// - Inhaber 14.12.: „Pension“ und Konkurrenz-Namen bleiben drin (richtige Kunden, Test nicht einschränken);
//   ferne Städte nur, wenn sie im Lese-Lauf wirklich Geld gekostet haben – keine endlose Städteliste.
// - Ein zweiter Lauf legt nichts doppelt an. NUR_PRUEFEN=1: Google prüft nur (Arbeits-Branches), nach dem Merge echt.
// AUFRUF: gads.yml (push auf diese Datei; per Hand Aktion „naehe“)
// =================================================================
import { gads_hole_token, gads_rufe_auf, gads_url, gads_frage_ab } from './gads_api.mjs';

export const KONFIG = {
  KAMPAGNE: /^Nähe /,
  // Wortgruppe (PHRASE). Schreibweise wie in „Search“; unten: falsche Absicht, dann ferne Städte aus dem Lese-Lauf 14.12.
  AUSSCHLUESSE: ['Hotel', 'Ferienwohnung', 'FeWo', 'Ferienhaus', 'Urlaub', 'Airbnb', 'Booking.com', 'Mietwohnung',
    'Wohnung Mieten', 'Zimmer Mieten', 'Einzelzimmer', '1 Person',
    'vermieten', 'ohne gewerbe', 'definition',
    'Brilon', 'Hückelhoven']
};
const ABFRAGE_KAMPAGNEN = `SELECT campaign.name, campaign.resource_name, campaign.status FROM campaign WHERE campaign.status != 'REMOVED'`;
const ABFRAGE_VORHANDEN = `SELECT campaign.resource_name, campaign_criterion.keyword.text FROM campaign_criterion
  WHERE campaign_criterion.negative = TRUE AND campaign_criterion.type = 'KEYWORD' AND campaign_criterion.status != 'REMOVED'`;
const ABFRAGE_SUCHBEGRIFFE = `SELECT search_term_view.search_term, metrics.cost_micros FROM search_term_view
  WHERE segments.date DURING LAST_30_DAYS AND campaign.name LIKE 'Nähe %'`;

// ---------- Orchestrator ----------
export async function naehe_starte_lauf() {
  if (!process.env.G_ADS_KEY || !process.env.GCP_SA_KEY) throw new Error('Secrets G_ADS_KEY und/oder Dienstkonto-Schlüssel fehlen – nichts geändert.');
  const token = await gads_hole_token(), nurPruefen = process.env.NUR_PRUEFEN === '1';
  const kampagnen = naehe_filtere_kampagnen(await gads_frage_ab(token, ABFRAGE_KAMPAGNEN));
  const vorhanden = (await gads_frage_ab(token, ABFRAGE_VORHANDEN))
    .map(z => ({ kampagne: z.campaign?.resourceName, text: z.campaignCriterion?.keyword?.text }));
  try { naehe_melde_wirkung(await gads_frage_ab(token, ABFRAGE_SUCHBEGRIFFE)); } catch (fehler) { console.log(`::warning::Google Ads Nähe: Wirkung nicht lesbar (${fehler.message.slice(0, 200)}) – Ausschlüsse werden trotzdem angelegt.`); }
  const plan = naehe_baue_plan(kampagnen, vorhanden);
  if (plan.length === 0) return console.log(`Google Ads Nähe: ${kampagnen.length} Kampagne(n), alle Ausschlüsse vorhanden – nichts zu tun.`);
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: plan, validateOnly: nurPruefen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads Nähe: ${plan.length} Ausschluss/Ausschlüsse in ${kampagnen.length} Kampagne(n) ` +
    `${nurPruefen ? 'von Google geprüft (nichts geändert)' : 'angelegt'}.`);
}

// Zeigt im Protokoll, wie viel die Liste bei den echten Suchbegriffen der letzten 30 Tage sperrt.
// Nur Anzahl und Summe – das Repo ist öffentlich, Suchbegriffe können Namen enthalten (Claude-Review #61).
function naehe_melde_wirkung(zeilen) {
  const summe = (liste) => liste.reduce((s, z) => s + Number(z.metrics?.costMicros || 0) / 1e6, 0).toFixed(2);
  const gesperrt = zeilen.filter(z => naehe_trifft_ausschluss(z.searchTermView?.searchTerm));
  console.log(`Google Ads Nähe: Liste sperrt ${gesperrt.length} von ${zeilen.length} Suchbegriffen (${summe(gesperrt)} € von ${summe(zeilen)} €, 30 Tage).`);
}

// ---------- Reine Logik (getestet) ----------
export function naehe_filtere_kampagnen(zeilen) {
  return zeilen.map(z => z.campaign || {})
    .filter(k => KONFIG.KAMPAGNE.test(k.name || '') && k.resourceName && k.status !== 'REMOVED')
    .map(k => ({ name: k.name, resourceName: k.resourceName }));
}

export function naehe_baue_plan(kampagnen, vorhanden) {
  const hat = new Set(vorhanden.map(v => `${v.kampagne}|${String(v.text || '').toLowerCase()}`));
  return kampagnen.flatMap(k => KONFIG.AUSSCHLUESSE
    .filter(text => !hat.has(`${k.resourceName}|${text.toLowerCase()}`))
    .map(text => ({ campaignCriterionOperation: { create: { campaign: k.resourceName, negative: true, keyword: { text, matchType: 'PHRASE' } } } })));
}

function naehe_zerlege(text) {
  return String(text || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

// Wie Googles Wortgruppen-Ausschluss: alle Wörter des Ausschlusses als ganze Wörter direkt hintereinander im Suchbegriff
export function naehe_trifft_ausschluss(suchbegriff) {
  const woerter = naehe_zerlege(suchbegriff);
  const passt = (teile) => woerter.some((_, i) => teile.every((teil, j) => woerter[i + j] === teil));
  return KONFIG.AUSSCHLUESSE.find(a => passt(naehe_zerlege(a))) || null;
}

if (process.argv[1] && process.argv[1].endsWith('gads_naehe_ausschluesse.mjs')) {
  naehe_starte_lauf().catch(fehler => { console.error(`FEHLER: ${fehler.message}`); process.exit(1); });
}
