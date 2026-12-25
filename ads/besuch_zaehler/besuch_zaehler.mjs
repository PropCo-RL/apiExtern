// =================================================================
// BESUCH-ZÄHLER (Cloud Run Dienst 'besuch-zaehler', Inhaber 07.12.)
// Zählt Seitenaufrufe auf a.l8street.com OHNE Cookies und ohne Kennung: Seite, Einstieg ja/nein,
// über Google-Anzeige ja/nein, Herkunft (nur Domain), Gerät (Handy/Computer aus dem Browser-Typ).
// Keine IP, keine Klick-ID, nichts auf dem Gerät gespeichert. Läuft zusätzlich zu GA4 (das bleibt nur nach Zustimmung).
// Schreibt je Aufruf eine Zeile nach BigQuery google_ads.website_besuche.
// =================================================================
import http from 'node:http';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { ANFRAGE_TABELLE, anfrage_baue_zeile } from './website_anfrage.mjs';
import { ki_anfrage_baue_zeile, ki_grenze_erreicht } from './ki_anfrage.mjs';
import { mail_sende } from './anfrage_mail.mjs';

const KI_ZEITEN = []; // Annahme-Zeitpunkte der KI-Anfragen (Schutz vor Flut, je laufendem Dienst)
const MAIL_ZEITEN = []; // Versand-Zeitpunkte der Benachrichtigungen (Formular + KI zusammen, gleiche Grenze je Stunde)

export const KONFIG = {
  projekt: 'l8-datenspeicherung-langzeit', datensatz: 'google_ads', tabelle: 'website_besuche',
  herkunftErlaubt: ['https://a.l8street.com', 'https://www.l8street.com'], maxBytes: 1024, maxSeite: 200, mailWarteMs: 8000
};

// ---------- Orchestrator ----------
// Pfad /anfrage = Formular „Angebot anfordern“, /ki-anfrage = KI-Assistent (beide kommunikation.website_anfragen, mit Mail an uns),
// sonst Besuch (google_ads.website_besuche). /ki-anfrage kommt von fremden Servern (ohne Origin), dafür mit Grenze je Stunde.
export async function besuch_bearbeite_anfrage(methode, kopf, text, jetzt, schreibe, pfad = '/', melde = null, kiZeiten = KI_ZEITEN, mailZeiten = MAIL_ZEITEN) {
  if (methode === 'OPTIONS') return 204;
  const route = String(pfad).split('?')[0];
  const istKi = route === '/ki-anfrage', istFormular = route === '/anfrage';
  if (methode !== 'POST' || (!istKi && !KONFIG.herkunftErlaubt.includes(kopf.origin))) return 403;
  if (istKi && ki_grenze_erreicht(kiZeiten, jetzt)) return 429;
  const daten = besuch_lies_json(text);
  const zeile = istKi ? ki_anfrage_baue_zeile(daten, jetzt) : istFormular ? anfrage_baue_zeile(daten, jetzt) : besuch_baue_zeile(daten, kopf['user-agent'], jetzt);
  if (!zeile) return 400;
  if (!istKi && !istFormular) { await schreibe(zeile, { datensatz: KONFIG.datensatz, tabelle: KONFIG.tabelle }); return 204; }
  if (istKi) kiZeiten.push(jetzt.getTime()); // Platz vor dem Schreiben belegen (gleichzeitige Anfragen), bei Fehler wieder freigeben
  try {
    await schreibe(zeile, ANFRAGE_TABELLE);
  } catch (fehler) {
    if (istKi) kiZeiten.splice(kiZeiten.lastIndexOf(jetzt.getTime()), 1);
    throw fehler;
  }
  await besuch_melde_anfrage(zeile, melde, mailZeiten, jetzt);
  return 201; // 201 = Anfrage gespeichert; nur dann zeigt das Formular „Danke“ (sonst WhatsApp)
}

// Mail an uns; ein Fehler darf die gespeicherte Anfrage nicht als gescheitert melden
// Höchstens 30 Mails je Stunde (Schutz des Postfachs support@ bei Spam über das Formular); die Anfrage selbst bleibt gespeichert
async function besuch_melde_anfrage(zeile, melde, mailZeiten, jetzt) {
  if (!melde) return;
  if (ki_grenze_erreicht(mailZeiten, jetzt)) return console.error(`Benachrichtigung ${zeile.anfrage_id}: Grenze je Stunde erreicht, keine Mail.`);
  mailZeiten.push(jetzt.getTime());
  let wecker;
  try { // höchstens 8 Sekunden warten, damit das Formular nicht bei „Wird gesendet …“ hängt
    await Promise.race([melde(zeile), new Promise((_, ab) => { wecker = setTimeout(() => ab(new Error('keine Antwort in der Wartezeit')), KONFIG.mailWarteMs); })]);
  } catch (fehler) {
    console.error(`Benachrichtigung ${zeile.anfrage_id}: ${String(fehler.message || fehler).slice(0, 300)}`);
  } finally {
    clearTimeout(wecker);
  }
}

// Antwort an den Assistenten (nur /ki-anfrage); Formular und Besuch bleiben ohne Inhalt
export function besuch_ki_antwort(status) {
  const hinweis = { 201: 'Anfrage eingegangen. Das ist keine Buchung – L8 Street meldet sich beim Kunden mit einem Angebot.',
    400: 'Angaben unvollständig: stadt, von (JJJJ-MM-TT), bis oder unbefristet, personen (1–50), kontakt (Handy oder E-Mail), einverstanden = true.',
    403: 'Nur POST mit JSON.', 429: 'Zu viele Anfragen – bitte später erneut oder per Telefon/WhatsApp +49 176 8480 1295.' }[status];
  return JSON.stringify({ ok: status === 201, hinweis: hinweis || 'Fehler – bitte per Telefon/WhatsApp +49 176 8480 1295 anfragen.' });
}

// ---------- reine Logik (getestet) ----------
// Browser verlangen in der Antwort genau eine Adresse (Umzug auf www.l8street.com, Inhaber 23.12.): immer der eigene Eintrag aus KONFIG, nie der Wert des Besuchers
export function besuch_erlaubte_herkunft(origin) {
  return KONFIG.herkunftErlaubt.find(adresse => adresse === origin) || KONFIG.herkunftErlaubt[0];
}

export function besuch_lies_json(text) {
  if (!text || text.length > KONFIG.maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch (fehler) {
    return null;
  }
}

// Zeile für BigQuery oder null (nur eigene Seiten, nur bekannte Felder)
export function besuch_baue_zeile(daten, browser, jetzt) {
  const seite = besuch_pruefe_seite(daten?.seite);
  if (!seite) return null;
  return { zeit: jetzt.toISOString(), datum: jetzt.toISOString().slice(0, 10), seite, stadt: besuch_stadt_aus_seite(seite),
    aktion: besuch_pruefe_aktion(daten.aktion), anzeige: daten.anzeige === true, einstieg: daten.einstieg === true,
    herkunft: besuch_pruefe_herkunft(daten.herkunft), geraet: besuch_geraet(browser) };
}

// nur Pfad, ohne Adresszusatz (?gclid=… wird nie gespeichert)
export function besuch_pruefe_seite(seite) {
  if (typeof seite !== 'string' || !seite.startsWith('/') || seite.length > KONFIG.maxSeite) return null;
  const pfad = seite.split(/[?#]/)[0];
  return /^[\w\-/.%]+$/.test(pfad) ? pfad : null;
}

// Stadtseite „/heilbronn/“ -> „heilbronn“; Wohnungs-, Start- und Rechtsseiten -> null
export function besuch_stadt_aus_seite(seite) {
  const treffer = /^\/([a-z\-]+)\/$/.exec(seite);
  if (!treffer || ['a', 'impressum', 'datenschutz', 'agb'].includes(treffer[1])) return null;
  return treffer[1];
}

// Aufruf einer Seite oder Anfrage (Knopf WhatsApp / Buchung / Formular abgeschickt); Unbekanntes zählt als Aufruf
export function besuch_pruefe_aktion(aktion) {
  return ['whatsapp', 'buchung', 'formular'].includes(aktion) ? aktion : 'aufruf';
}

export function besuch_pruefe_herkunft(herkunft) {
  if (typeof herkunft !== 'string' || !herkunft) return null;
  return /^[a-z0-9.\-]{1,100}$/i.test(herkunft) ? herkunft.toLowerCase() : null;
}

export function besuch_geraet(browser) {
  if (!browser) return null;
  return /Mobile|Android|iPhone|iPad/i.test(browser) ? 'handy' : 'computer';
}

// ---------- BigQuery (Zugang aus Secret, Token selbst signiert) ----------
export function besuch_baue_jwt(zugang, jetztSek) {
  const teil = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const inhalt = `${teil({ alg: 'RS256', typ: 'JWT' })}.${teil({ iss: zugang.client_email, scope: 'https://www.googleapis.com/auth/bigquery.insertdata',
    aud: 'https://oauth2.googleapis.com/token', iat: jetztSek, exp: jetztSek + 3600 })}`;
  return `${inhalt}.${crypto.sign('RSA-SHA256', Buffer.from(inhalt), zugang.private_key).toString('base64url')}`;
}

const SPEICHER = { token: null, bis: 0 };
async function besuch_hole_token() {
  const jetztSek = Math.floor(Date.now() / 1000);
  if (SPEICHER.token && SPEICHER.bis > jetztSek + 60) return SPEICHER.token;
  const zugang = JSON.parse(process.env.GAPPSCRIPT_SA_CREDENTIALS_WRITE || '{}');
  const antwort = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: besuch_baue_jwt(zugang, jetztSek) }) });
  const daten = await antwort.json();
  if (!daten.access_token) throw new Error(`Token: ${antwort.status}`);
  Object.assign(SPEICHER, { token: daten.access_token, bis: jetztSek + (daten.expires_in || 3600) });
  return SPEICHER.token;
}

async function besuch_schreibe_bigquery(zeile, ziel) {
  const url = `https://bigquery.googleapis.com/bigquery/v2/projects/${KONFIG.projekt}/datasets/${ziel.datensatz}/tables/${ziel.tabelle}/insertAll`;
  const antwort = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${await besuch_hole_token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ rows: [{ insertId: zeile.anfrage_id, json: zeile }] }) });
  const daten = await antwort.json();
  if (!antwort.ok || daten.insertErrors) throw new Error(`BigQuery: ${antwort.status} ${JSON.stringify(daten.insertErrors || daten.error || '').slice(0, 300)}`);
}

// ---------- HTTP ----------
export function besuch_baue_kopf(origin) {
  return { 'Access-Control-Allow-Origin': besuch_erlaubte_herkunft(origin), Vary: 'Origin', 'Access-Control-Allow-Methods': 'POST',
    'Access-Control-Allow-Headers': 'Content-Type', 'Content-Type': 'application/json; charset=utf-8' };
}

function besuch_starte_dienst() {
  http.createServer((anfrage, antwort) => {
    let text = '';
    anfrage.on('data', (stueck) => { text += stueck; if (text.length > KONFIG.maxBytes) anfrage.destroy(); });
    anfrage.on('end', async () => {
      let status = 500;
      try {
        status = await besuch_bearbeite_anfrage(anfrage.method, anfrage.headers, text, new Date(), besuch_schreibe_bigquery, anfrage.url, mail_sende);
      } catch (fehler) {
        console.error(String(fehler.message || fehler).slice(0, 400));
      }
      antwort.writeHead(status, besuch_baue_kopf(anfrage.headers.origin));
      antwort.end(String(anfrage.url).split('?')[0] === '/ki-anfrage' ? besuch_ki_antwort(status) : '');
    });
  }).listen(Number(process.env.PORT) || 8080);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) besuch_starte_dienst();
