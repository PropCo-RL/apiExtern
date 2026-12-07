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

export const KONFIG = {
  projekt: 'l8-datenspeicherung-langzeit', datensatz: 'google_ads', tabelle: 'website_besuche',
  herkunftErlaubt: 'https://a.l8street.com', maxBytes: 1024, maxSeite: 200
};

// ---------- Orchestrator ----------
// Pfad /anfrage = Formular „Angebot anfordern“ (kommunikation.website_anfragen), sonst Besuch (google_ads.website_besuche)
export async function besuch_bearbeite_anfrage(methode, kopf, text, jetzt, schreibe, pfad = '/') {
  if (methode === 'OPTIONS') return 204;
  if (methode !== 'POST' || kopf.origin !== KONFIG.herkunftErlaubt) return 403;
  const istAnfrage = String(pfad).split('?')[0] === '/anfrage';
  const daten = besuch_lies_json(text);
  const zeile = istAnfrage ? anfrage_baue_zeile(daten, jetzt) : besuch_baue_zeile(daten, kopf['user-agent'], jetzt);
  if (!zeile) return 400;
  await schreibe(zeile, istAnfrage ? ANFRAGE_TABELLE : { datensatz: KONFIG.datensatz, tabelle: KONFIG.tabelle });
  return istAnfrage ? 201 : 204; // 201 = Anfrage gespeichert; nur dann zeigt das Formular „Danke“ (sonst WhatsApp)
}

// ---------- reine Logik (getestet) ----------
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
function besuch_starte_dienst() {
  http.createServer((anfrage, antwort) => {
    let text = '';
    anfrage.on('data', (stueck) => { text += stueck; if (text.length > KONFIG.maxBytes) anfrage.destroy(); });
    anfrage.on('end', async () => {
      let status = 500;
      try {
        status = await besuch_bearbeite_anfrage(anfrage.method, anfrage.headers, text, new Date(), besuch_schreibe_bigquery, anfrage.url);
      } catch (fehler) {
        console.error(String(fehler.message || fehler).slice(0, 400));
      }
      antwort.writeHead(status, { 'Access-Control-Allow-Origin': KONFIG.herkunftErlaubt, 'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type' });
      antwort.end();
    });
  }).listen(Number(process.env.PORT) || 8080);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) besuch_starte_dienst();
