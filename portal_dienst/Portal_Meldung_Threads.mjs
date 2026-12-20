// =================================================================
// PORTAL MELDUNG THREADS (Inhaber 20.12., Entscheidung 2a): Meldungen aus BigQuery kommunikation.portal_meldungen alle 90 s
// als Zeile in 01.15 'Threads' (A–O wie Threads_Anrufe_Abholen.mjs in AppScripts_Write): Kanal 'Portal', Absender = Gast-E-Mail,
// Nachricht-ID 'portal:<Meldungsnummer>' in L. Ohne eigenen Merker: Doppelte verhindert die Nachricht-ID in L (auch nach Absturz).
// Nur 6 Tage zurück (thr_8_archiv verschiebt Nachrichten erst nach 7 Tagen) -> archivierte Zeilen kommen nicht zurück.
// AUFRUF: Portal_Dienst_Starten.mjs (Intervall im immer warmen Dienst, min-instances 1).
// =================================================================
import { zugang_hole_token } from './Portal_Google_Zugang.mjs';
import { MELDUNG_KONFIG, MELDUNG_KATEGORIEN } from './Portal_Meldung_Speichern.mjs';

export const THREADS_KONFIG = { sheet: '10jBjw53810Lp_Tah83HFlaFc90oEUrVKrHEd60NMYZo', tab: 'Threads', tage: 6, maxText: 45000,
  scope: 'https://www.googleapis.com/auth/spreadsheets', empfaenger: 'L8 Street (Portal)' };

// ---------- Orchestrator ----------
// Merker „läuft“: ein langsamer Lauf und der nächste 90-s-Takt überschneiden sich nicht (sonst doppelte Zeilen)
let meldungLaeuft = false;
export async function meldung_uebertrage(jetzt = new Date(), dienste = { lies: meldung_lies_bigquery, ids: meldung_lies_threads_ids, haenge: meldung_haenge_an }) {
  if (meldungLaeuft) return 0;
  meldungLaeuft = true;
  try {
    const [meldungen, imSheet] = await Promise.all([dienste.lies(), dienste.ids()]);
    const zeilen = meldung_baue_threads_zeilen(meldungen, imSheet, jetzt);
    if (zeilen.length) await dienste.haenge(zeilen);
    return zeilen.length;
  } finally {
    meldungLaeuft = false;
  }
}

// ---------- Zeilen (rein) ----------
export function meldung_baue_threads_zeilen(meldungen, imSheet, jetzt) {
  const bekannt = new Set(imSheet.map(z => String(z[0] || ''))), zeilen = [];
  meldungen.forEach(m => {
    const id = 'portal:' + m.meldung_id;
    if (bekannt.has(id)) return;
    bekannt.add(id);
    zeilen.push(meldung_baue_zeile(m, id, jetzt));
  });
  return zeilen;
}

function meldung_baue_zeile(m, id, jetzt) {
  const s = meldung_sichere_text, k = MELDUNG_KATEGORIEN[m.kategorie] || { titel: m.kategorie };
  const betreff = `Portal: ${m.art === 'AENDERUNG' ? 'Änderung' : 'Problem'} – ${k.titel}${m.buchung ? ` (Buchung ${m.buchung})` : ''}`;
  return [meldung_formatiere_zeit(new Date(m.eingang)), 'in', 'Portal', s(m.email), s(m.firma), m.wohnung ? `${m.wohnung} (bis ${m.abreise})` : '',
    'EMAIL_AKTIV', s(betreff), s(String(m.text || '').slice(0, THREADS_KONFIG.maxText)), s(m.email), THREADS_KONFIG.empfaenger, id,
    'portal:' + m.email, meldung_formatiere_zeit(jetzt), ''];
}

function meldung_formatiere_zeit(datum) {
  return datum.toLocaleString('sv-SE', { timeZone: 'Europe/Berlin' });
}

function meldung_sichere_text(wert) { // "=..."/"+49..." nicht als Formel
  const text = String(wert || '');
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

// ---------- Dienste ----------
async function meldung_google(url, optionen = {}) {
  let antwort;
  try {
    antwort = await fetch(url, { ...optionen, headers: { Authorization: `Bearer ${await zugang_hole_token(optionen.scope || THREADS_KONFIG.scope)}`, 'Content-Type': 'application/json' } });
  } catch (fehler) {
    throw new Error(`Google nicht erreichbar: ${fehler.message}`);
  }
  const daten = await antwort.json().catch(() => ({}));
  if (!antwort.ok) throw new Error(`Google ${antwort.status}: ${JSON.stringify(daten.error || '').slice(0, 200)}`);
  return daten;
}

export async function meldung_lies_bigquery(tage = THREADS_KONFIG.tage) {
  const k = MELDUNG_KONFIG;
  const sql = `SELECT meldung_id, FORMAT_TIMESTAMP('%FT%TZ', eingang), email, firma, buchung, wohnung, anreise, abreise, art, kategorie, text
    FROM \`${k.projekt}.${k.datensatz}.${k.tabelle}\` WHERE eingang >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${Number(tage) || THREADS_KONFIG.tage} DAY) ORDER BY eingang`;
  const daten = await meldung_google(`https://bigquery.googleapis.com/bigquery/v2/projects/${k.projekt}/queries`, { method: 'POST', scope: k.scope,
    body: JSON.stringify({ query: sql, useLegacySql: false, location: 'EU', timeoutMs: 30000, maxResults: 5000 }) });
  if (!daten.jobComplete || daten.pageToken) throw new Error('BigQuery portal_meldungen unvollständig – nächster Lauf versucht es erneut.');
  const namen = ['meldung_id', 'eingang', 'email', 'firma', 'buchung', 'wohnung', 'anreise', 'abreise', 'art', 'kategorie', 'text'];
  return (daten.rows || []).map(r => Object.fromEntries(namen.map((n, i) => [n, r.f[i].v || ''])));
}

export async function meldung_lies_threads_ids() {
  const k = THREADS_KONFIG;
  const daten = await meldung_google(`https://sheets.googleapis.com/v4/spreadsheets/${k.sheet}/values/${encodeURIComponent(`'${k.tab}'!L2:L`)}`);
  return daten.values || [];
}

export async function meldung_haenge_an(zeilen) {
  const k = THREADS_KONFIG, bereich = encodeURIComponent(`'${k.tab}'!A:O`);
  await meldung_google(`https://sheets.googleapis.com/v4/spreadsheets/${k.sheet}/values/${bereich}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    { method: 'POST', body: JSON.stringify({ values: zeilen }) });
}
