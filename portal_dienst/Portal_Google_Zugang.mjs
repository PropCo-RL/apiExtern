// =================================================================
// PORTAL GOOGLE ZUGANG (Inhaber 20.12.): Zugangsschlüssel für Sheets (Dienstkonto selbst, nur lesen) und Gmail
// (im Namen von support@l8street.com, gmail.modify – dieselbe Freigabe wie ads/besuch_zaehler/anfrage_mail.mjs).
// Zugang aus GAPPSCRIPT_SA_CREDENTIALS_WRITE (Secret Manager kunden-kontext-zugang). Schlüssel werden 50 Min. gemerkt.
// =================================================================
import crypto from 'node:crypto';

const MERKER = new Map();

export function zugang_lies_konto() {
  try {
    return JSON.parse(process.env.GAPPSCRIPT_SA_CREDENTIALS_WRITE || '{}');
  } catch (fehler) {
    return {};
  }
}

export function zugang_baue_jwt(konto, scope, absender, jetztSek) {
  const teil = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const inhalt = `${teil({ alg: 'RS256', typ: 'JWT' })}.${teil({ iss: konto.client_email, ...(absender ? { sub: absender } : {}), scope,
    aud: 'https://oauth2.googleapis.com/token', iat: jetztSek, exp: jetztSek + 3600 })}`;
  return `${inhalt}.${crypto.sign('RSA-SHA256', Buffer.from(inhalt), konto.private_key).toString('base64url')}`;
}

export async function zugang_hole_token(scope, absender = '') {
  const merker = MERKER.get(`${scope}|${absender}`);
  if (merker && merker.bis > Date.now()) return merker.token;
  const jwt = zugang_baue_jwt(zugang_lies_konto(), scope, absender, Math.floor(Date.now() / 1000));
  let daten = {};
  try {
    const antwort = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
    daten = await antwort.json();
  } catch (fehler) {
    throw new Error(`Google-Zugang nicht erreichbar: ${fehler.message}`);
  }
  if (!daten.access_token) throw new Error(`Google-Zugang: ${String(daten.error_description || daten.error || 'kein Schlüssel').slice(0, 200)}`);
  MERKER.set(`${scope}|${absender}`, { token: daten.access_token, bis: Date.now() + 50 * 60000 });
  return daten.access_token;
}
