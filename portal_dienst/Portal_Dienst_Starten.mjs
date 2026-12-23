// =================================================================
// PORTAL DIENST (Cloud Run Dienst 'portal-dienst', Inhaber 20.12.): Rückseite des Kundenportals a.l8street.com/portal/
//   POST /anmelden   {email}             -> Mail mit Knopf + Code (nur wenn es zu der Adresse eine Buchung gibt; Antwort immer gleich)
//   POST /bestaetigen {marke}|{email,code} -> {sitzung}
//   POST /melden  (Bearer) {buchung,kategorie,text,anfrageId} -> {nummer}: Problem melden / Änderung anfragen (BigQuery, dann 'Threads')
//   GET  /stand      (Authorization: Bearer <sitzung>) -> Buchungen, Zahlung, Code (nach Freigabe) + verlängerte Sitzung
// Daten live aus den Sheets (Portal_Daten_Lesen.mjs, ≤ 60 s alt). Kein Tracking, keine Kundendaten im Protokoll.
// =================================================================
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import * as anmeldung from './Portal_Anmeldung_Pruefen.mjs';
import { portal_stand_baue, portal_stand_als_objekte, portal_stand_hat_email } from './Portal_Stand_Bauen.mjs';
import { daten_lies_tabellen } from './Portal_Daten_Lesen.mjs';
import { mail_sende_anmeldung } from './Portal_Anmeldung_Mail.mjs';
import { zugang_lies_konto } from './Portal_Google_Zugang.mjs';
import { meldung_pruefe, meldung_erlaubt, meldung_schreibe_bigquery, meldung_fuer_gast } from './Portal_Meldung_Speichern.mjs';
import { meldung_uebertrage, meldung_lies_bigquery } from './Portal_Meldung_Threads.mjs';

export const DIENST_KONFIG = { herkunft: ['https://a.l8street.com', 'https://www.l8street.com'], maxBytes: 4096, threadsTaktMs: 90000, meldungenTage: 60, meldungenMerkerMs: 60000, mailsJeAdresse: 3, mailFensterMs: 15 * 60000, mailsJeStunde: 60 };

// ---------- Orchestrator ----------
export async function dienst_bearbeite(anfrage, u) {
  if (anfrage.methode === 'OPTIONS') return { status: 204 };
  if (!DIENST_KONFIG.herkunft.includes(anfrage.kopf.origin)) return { status: 403 };
  const route = String(anfrage.pfad || '').split('?')[0];
  if (anfrage.methode === 'GET' && route === '/stand') return dienst_stand(anfrage.kopf, u);
  if (anfrage.methode !== 'POST') return { status: 404 };
  const daten = dienst_lies_json(anfrage.text);
  if (!daten) return { status: 400 };
  if (route === '/anmelden') return dienst_anmelden(daten, u);
  if (route === '/bestaetigen') return dienst_bestaetigen(daten, u);
  if (route === '/melden') return dienst_melden(anfrage.kopf, daten, u);
  return { status: 404 };
}

async function dienst_anmelden(daten, u) {
  const email = anmeldung.anmeldung_normalisiere_email(daten.email);
  if (!email) return { status: 400, daten: { fehler: 'Bitte eine gültige E-Mail-Adresse eingeben.' } };
  const jetztMs = u.jetzt().getTime();
  if (!dienst_mail_erlaubt(u.mailZeiten, email, jetztMs)) return { status: 202 };
  const platz = { email, zeit: jetztMs };
  u.mailZeiten.push(platz); // Platz vor dem ersten await reservieren (gleichzeitige Anfragen); ohne gesendete Mail wieder frei
  dienst_versende_im_hintergrund(email, jetztMs, platz, u);
  return { status: 202 }; // sofort und immer gleich: weder Laufzeit noch Status verraten, ob die Adresse Kunde ist
}

function dienst_versende_im_hintergrund(email, jetztMs, platz, u) {
  if (!u.versaende) u.versaende = new Set();
  const versand = dienst_sende_wenn_bekannt(email, jetztMs, u)
    .catch(fehler => { console.error(`Portal: Anmelde-Mail fehlgeschlagen (${String(fehler.code || fehler.status || 'ohne Code').slice(0, 40)})`); return false; })
    .then(gesendet => { if (!gesendet) dienst_gib_platz_frei(u.mailZeiten, platz); })
    .finally(() => u.versaende.delete(versand));
  u.versaende.add(versand);
}

async function dienst_sende_wenn_bekannt(email, jetztMs, u) {
  const tabellen = await u.tabellen();
  const bekannt = portal_stand_als_objekte(tabellen.re).concat(portal_stand_als_objekte(tabellen.vl)).some(z => portal_stand_hat_email(z['e-mail'], email));
  if (!bekannt) return false;
  await u.sendeMail(email, anmeldung.anmeldung_baue_link_token(email, u.schluessel, jetztMs), anmeldung.anmeldung_baue_code(email, u.schluessel, jetztMs));
  return true;
}

function dienst_gib_platz_frei(liste, platz) {
  const stelle = liste.indexOf(platz);
  if (stelle >= 0) liste.splice(stelle, 1);
}

function dienst_mail_erlaubt(mailZeiten, email, jetztMs) {
  const stunde = mailZeiten.filter(m => jetztMs - m.zeit < 3600000);
  mailZeiten.splice(0, mailZeiten.length, ...stunde);
  const proAdresse = stunde.filter(m => m.email === email && jetztMs - m.zeit < DIENST_KONFIG.mailFensterMs).length;
  return proAdresse < DIENST_KONFIG.mailsJeAdresse && stunde.length < DIENST_KONFIG.mailsJeStunde;
}

function dienst_bestaetigen(daten, u) {
  const jetztMs = u.jetzt().getTime();
  let email = '';
  if (daten.marke) email = anmeldung.anmeldung_pruefe_link_token(daten.marke, u.schluessel, jetztMs, u.verbraucht);
  else {
    const kandidat = anmeldung.anmeldung_normalisiere_email(daten.email);
    if (kandidat && anmeldung.anmeldung_ist_gesperrt(kandidat, jetztMs, u.versuche)) {
      return { status: 429, daten: { fehler: 'Zu viele falsche Codes. Bitte den Knopf in der E-Mail nutzen oder per WhatsApp melden.' } };
    }
    if (kandidat && anmeldung.anmeldung_pruefe_code(kandidat, daten.code, u.schluessel, jetztMs, u.versuche)) email = kandidat;
  }
  if (!email) return { status: 401, daten: { fehler: 'Link oder Code ungültig oder abgelaufen. Bitte neu anfordern.' } };
  return { status: 200, daten: { sitzung: anmeldung.anmeldung_baue_sitzung(email, u.schluessel, jetztMs) } };
}

async function dienst_stand(kopf, u) {
  const jetzt = u.jetzt();
  const email = dienst_lies_sitzung(kopf, u);
  if (!email) return { status: 401 };
  const tabellen = await u.tabellen();
  const stand = portal_stand_baue(tabellen, email, jetzt);
  const meldungen = meldung_fuer_gast(await dienst_lies_meldungen(u), email);
  return { status: 200, daten: { ...stand, meldungen, gelesen: tabellen.gelesen || stand.stand, sitzung: anmeldung.anmeldung_baue_sitzung(email, u.schluessel, jetzt.getTime()) } };
}

function dienst_lies_sitzung(kopf, u) {
  return anmeldung.anmeldung_pruefe_sitzung(String(kopf.authorization || '').replace(/^Bearer\s+/i, ''), u.schluessel, u.jetzt().getTime());
}

// Meldung nur zu eigener Buchung; gleiche anfrageId -> gleiche Nummer (BigQuery insertId, 'Threads' L) -> nie doppelt
async function dienst_melden(kopf, daten, u) {
  const email = dienst_lies_sitzung(kopf, u);
  if (!email) return { status: 401 };
  const jetzt = u.jetzt();
  const ergebnis = meldung_pruefe(daten, portal_stand_baue(await u.tabellen(), email, jetzt), u.schluessel, jetzt);
  if (ergebnis.fehler) return { status: 400, daten: { fehler: ergebnis.fehler } };
  if (!meldung_erlaubt(u.meldungZeiten, email, jetzt.getTime())) return { status: 429, daten: { fehler: 'Heute schon viele Meldungen – bitte per WhatsApp schreiben.' } };
  const platz = { email, zeit: jetzt.getTime() };
  u.meldungZeiten.push(platz); // reservieren vor dem Schreiben, bei Fehler wieder frei
  try {
    await u.speichereMeldung(ergebnis.meldung);
  } catch (fehler) {
    dienst_gib_platz_frei(u.meldungZeiten, platz);
    throw fehler;
  }
  if (!u.neueMeldungen.some(m => m.meldung_id === ergebnis.meldung.meldung_id)) u.neueMeldungen.push(ergebnis.meldung); // sofort sichtbar, auch vor BigQuery
  return { status: 200, daten: { nummer: ergebnis.meldung.meldung_id } };
}

// Meldungen aus BigQuery (≤ 60 s alt) plus die in diesem Dienst eben gespeicherten; Ausfall -> nur die eigenen, Stand bleibt sichtbar
async function dienst_lies_meldungen(u) {
  const jetztMs = u.jetzt().getTime();
  if (!u.meldungMerker || jetztMs - u.meldungMerker.zeit > DIENST_KONFIG.meldungenMerkerMs) {
    try {
      u.meldungMerker = { zeit: jetztMs, liste: await u.lieseMeldungen(DIENST_KONFIG.meldungenTage) };
    } catch (fehler) {
      console.error(`Portal: Meldungen nicht lesbar: ${String(fehler.message || fehler).slice(0, 200)}`);
      u.meldungMerker = { zeit: jetztMs, liste: [] };
    }
  }
  const bekannt = new Set(u.meldungMerker.liste.map(m => m.meldung_id));
  const offen = u.neueMeldungen.filter(m => !bekannt.has(m.meldung_id));
  u.neueMeldungen.splice(0, u.neueMeldungen.length, ...offen); // in BigQuery angekommen -> hier nicht mehr merken
  return u.meldungMerker.liste.concat(offen);
}

function dienst_lies_json(text) {
  if (String(text || '').length > DIENST_KONFIG.maxBytes) return null;
  try {
    const daten = JSON.parse(text || '{}');
    return daten && typeof daten === 'object' ? daten : null;
  } catch (fehler) {
    return null;
  }
}

// ---------- HTTP ----------
// Browser verlangen genau eine Adresse (Umzug auf www.l8street.com, Inhaber 23.12.): immer der eigene Eintrag aus DIENST_KONFIG, nie der Wert des Besuchers
export function dienst_erlaubte_herkunft(origin) {
  return DIENST_KONFIG.herkunft.find(adresse => adresse === origin) || DIENST_KONFIG.herkunft[0];
}

function dienst_antworte(antwort, ergebnis, origin) {
  antwort.writeHead(ergebnis.status, { 'Access-Control-Allow-Origin': dienst_erlaubte_herkunft(origin), Vary: 'Origin', 'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  antwort.end(ergebnis.daten ? JSON.stringify(ergebnis.daten) : '');
}

export function dienst_starte(port = Number(process.env.PORT || 8080)) {
  const u = { jetzt: () => new Date(), schluessel: anmeldung.anmeldung_leite_schluessel_ab(zugang_lies_konto().private_key), tabellen: () => daten_lies_tabellen(),
    sendeMail: mail_sende_anmeldung, verbraucht: new Set(), versuche: new Map(), mailZeiten: [],
    speichereMeldung: meldung_schreibe_bigquery, meldungZeiten: [], lieseMeldungen: meldung_lies_bigquery, neueMeldungen: [] };
  setInterval(() => meldung_uebertrage().catch(fehler => console.error(`Portal -> Threads: ${String(fehler.message || fehler).slice(0, 200)}`)), DIENST_KONFIG.threadsTaktMs);
  http.createServer((anfrage, antwort) => {
    let text = '';
    anfrage.on('data', teil => { text += teil; if (text.length > DIENST_KONFIG.maxBytes) anfrage.destroy(); });
    anfrage.on('end', () => dienst_bearbeite({ methode: anfrage.method, pfad: anfrage.url, kopf: anfrage.headers, text }, u)
      .then(ergebnis => dienst_antworte(antwort, ergebnis, anfrage.headers.origin))
      .catch(fehler => { console.error(`Portal: ${String(fehler.message || fehler).slice(0, 200)}`); dienst_antworte(antwort, { status: 503, daten: { fehler: 'Gerade nicht erreichbar. Bitte in einer Minute neu laden oder per WhatsApp melden.' } }, anfrage.headers.origin); }));
  }).listen(port, () => console.log(`Portal-Dienst läuft auf Port ${port}`));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) dienst_starte();
