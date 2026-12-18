// =================================================================
// ANFRAGE-MAIL (Inhaber 09.12.): jede neue Anfrage (Formular /anfrage und Assistent /ki-anfrage) meldet sich
// per Mail an benachrichtigung@l8street.com. Versand über Gmail im Namen von support@l8street.com
// (Dienstkonto mit Freigabe für gmail.modify – dieselbe wie die Jobs im Write-Repo; gmail.send ist nicht freigegeben). Scheitert die Mail, bleibt die Anfrage gespeichert (besuch_zaehler.mjs).
// Prüfung ohne Versand: node anfrage_mail.mjs --pruefe (holt nur den Zugang).
// =================================================================
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const MAIL_KONFIG = { an: 'benachrichtigung@l8street.com', absender: 'support@l8street.com',
  scope: 'https://www.googleapis.com/auth/gmail.modify' };

// ---------- reine Logik (getestet) ----------
// Zeile aus website_anfragen -> { betreff, text }
export function mail_baue_text(zeile) {
  const deutsch = (iso) => String(iso || '').split('-').reverse().join('.');
  const herkunft = String(zeile.anfrage_id).startsWith('ki:') ? 'KI-Assistent' : 'Website';
  const zeitraum = zeile.unbefristet ? `ab ${deutsch(zeile.von)} unbefristet` : `${deutsch(zeile.von)}–${deutsch(zeile.bis)}`;
  const personen = `${zeile.personen} ${zeile.personen === 1 ? 'Person' : 'Personen'}`;
  const text = [`Ort: ${zeile.stadt}`, `Zeitraum: ${zeitraum}`, `Personen: ${personen}`, `Kontakt: ${zeile.email || zeile.telefon}`,
    `Quelle: ${zeile.seite || herkunft}`, `Eingang: ${zeile.eingang}`, `Nummer: ${zeile.anfrage_id}`, '',
    'Unverbindliche Anfrage – keine Buchung. Bitte dem Kunden ein Angebot schicken.'].join('\n');
  return { betreff: `Neue Anfrage (${herkunft}): ${zeile.stadt}, ${zeitraum}, ${personen}`, text };
}

// { betreff, text } -> Mail im Gmail-Format (base64url); Betreff kodiert, damit Umlaute lesbar ankommen
export function mail_baue_roh({ betreff, text }) {
  const kopf = [`From: L8 Street Website <${MAIL_KONFIG.absender}>`, `To: ${MAIL_KONFIG.an}`,
    `Subject: =?UTF-8?B?${Buffer.from(betreff).toString('base64')}?=`, 'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit'];
  return Buffer.from(`${kopf.join('\r\n')}\r\n\r\n${text}`).toString('base64url');
}

// ---------- Gmail (Zugang aus Secret, im Namen des Absenders) ----------
async function mail_hole_token() {
  const zugang = JSON.parse(process.env.GAPPSCRIPT_SA_CREDENTIALS_WRITE || '{}');
  const jetztSek = Math.floor(Date.now() / 1000);
  const teil = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const inhalt = `${teil({ alg: 'RS256', typ: 'JWT' })}.${teil({ iss: zugang.client_email, sub: MAIL_KONFIG.absender, scope: MAIL_KONFIG.scope,
    aud: 'https://oauth2.googleapis.com/token', iat: jetztSek, exp: jetztSek + 600 })}`;
  const jwt = `${inhalt}.${crypto.sign('RSA-SHA256', Buffer.from(inhalt), zugang.private_key).toString('base64url')}`;
  const antwort = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  const daten = await antwort.json();
  if (!daten.access_token) throw new Error(`Mail-Zugang: ${antwort.status} ${String(daten.error_description || daten.error || '').slice(0, 200)}`);
  return daten.access_token;
}

export async function mail_sende(zeile) {
  const antwort = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { method: 'POST',
    headers: { Authorization: `Bearer ${await mail_hole_token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: mail_baue_roh(mail_baue_text(zeile)) }) });
  if (!antwort.ok) throw new Error(`Gmail: ${antwort.status} ${(await antwort.text()).slice(0, 200)}`);
}

// Vorabprüfung im Workflow: nur Zugang holen, nichts senden
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.includes('--pruefe')) {
  mail_hole_token().then(() => console.log('Mail-Zugang: OK (gmail.modify im Namen von ' + MAIL_KONFIG.absender + ')'))
    .catch((fehler) => console.log(`::warning::Benachrichtigungs-Mail nicht möglich – ${fehler.message}`));
}
