// =================================================================
// PORTAL ANMELDUNG PRÜFEN (Inhaber 20.12.): Anmeldung ohne Passwort, ohne Speicher (signierte Marken).
//   Link-Marke (15 Min., einmal nutzbar je laufendem Dienst) steht in der Mail hinter '#' – Mail-Scanner rufen den Teil nicht ab,
//   erst der Knopf „Jetzt anmelden“ auf der Seite sendet sie per POST (Forschung: Outlook Safe Links verbrauchen sonst den Link).
//   6-stelliger Code in derselben Mail (für ein anderes Gerät), 15 Min., höchstens 5 Fehlversuche je Adresse.
//   Sitzung 60 Tage, verlängert sich bei jedem Besuch (Gäste bleiben wochenlang; häufiges Neu-Anmelden war das Problem).
// Schlüssel: abgeleitet aus dem privaten Schlüssel des Dienstkontos (kein neues Secret); Wechsel des Kontos meldet alle ab.
// =================================================================
import crypto from 'node:crypto';

export const ANMELDUNG_KONFIG = { linkMs: 15 * 60000, codeFensterMs: 15 * 60000, sitzungMs: 60 * 86400000, maxFehlversuche: 5, maxFehlversucheTag: 10, maxEintraege: 50000 };

export function anmeldung_leite_schluessel_ab(privaterSchluessel) {
  if (!privaterSchluessel) throw new Error('Kein Schlüssel für die Anmeldung');
  return crypto.createHash('sha256').update(`l8-portal-v1:${privaterSchluessel}`).digest();
}

export function anmeldung_normalisiere_email(text) {
  const email = String(text || '').trim().toLowerCase();
  return /^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/.test(email) && email.length <= 200 ? email : '';
}

// ---------- signierte Marken ----------
function anmeldung_signiere(daten, schluessel) {
  const teil = Buffer.from(JSON.stringify(daten)).toString('base64url');
  return `${teil}.${crypto.createHmac('sha256', schluessel).update(teil).digest('base64url')}`;
}

function anmeldung_lies_marke(marke, schluessel) {
  const [teil, signatur] = String(marke || '').split('.');
  if (!teil || !signatur) return null;
  const soll = crypto.createHmac('sha256', schluessel).update(teil).digest();
  const ist = Buffer.from(signatur, 'base64url');
  if (ist.length !== soll.length || !crypto.timingSafeEqual(ist, soll)) return null;
  try {
    return JSON.parse(Buffer.from(teil, 'base64url').toString('utf8'));
  } catch (fehler) {
    return null;
  }
}

export function anmeldung_baue_link_token(email, schluessel, jetztMs) {
  return anmeldung_signiere({ a: 'link', e: email, x: jetztMs + ANMELDUNG_KONFIG.linkMs, n: crypto.randomBytes(9).toString('base64url') }, schluessel);
}

// gibt die E-Mail zurück oder '' (abgelaufen, gefälscht, schon benutzt)
export function anmeldung_pruefe_link_token(marke, schluessel, jetztMs, verbraucht) {
  const daten = anmeldung_lies_marke(marke, schluessel);
  if (!daten || daten.a !== 'link' || daten.x < jetztMs || verbraucht.has(daten.n)) return '';
  verbraucht.add(daten.n);
  return daten.e;
}

export function anmeldung_baue_sitzung(email, schluessel, jetztMs) {
  return anmeldung_signiere({ a: 'sitzung', e: email, x: jetztMs + ANMELDUNG_KONFIG.sitzungMs }, schluessel);
}

export function anmeldung_pruefe_sitzung(marke, schluessel, jetztMs) {
  const daten = anmeldung_lies_marke(marke, schluessel);
  return daten && daten.a === 'sitzung' && daten.x >= jetztMs ? daten.e : '';
}

// ---------- 6-stelliger Code (aktuelles und voriges Zeitfenster) ----------
function anmeldung_code_fuer_fenster(email, schluessel, fenster) {
  const wert = crypto.createHmac('sha256', schluessel).update(`code:${email}:${fenster}`).digest().readUInt32BE(0);
  return String(wert % 1000000).padStart(6, '0');
}

// Code der Mail: gültig im eigenen und im nächsten Fenster (also 15–30 Min.)
export function anmeldung_baue_code(email, schluessel, jetztMs) {
  return anmeldung_code_fuer_fenster(email, schluessel, Math.floor(jetztMs / ANMELDUNG_KONFIG.codeFensterMs));
}

// Fehlversuche je Zeitfenster UND je Tag (sonst ~100 Rateversuche pro Tag über wechselnde Fenster)
function anmeldung_zaehler(email, jetztMs) {
  return [[`${email}:${Math.floor(jetztMs / ANMELDUNG_KONFIG.codeFensterMs)}`, ANMELDUNG_KONFIG.maxFehlversuche],
    [`${email}:tag:${Math.floor(jetztMs / 86400000)}`, ANMELDUNG_KONFIG.maxFehlversucheTag]];
}

// Speicher begrenzen: nur Zähler des aktuellen Zeitfensters und des aktuellen Tages behalten (voll -> Code-Weg zu, Link bleibt)
function anmeldung_raeume_auf(versuche, jetztMs) {
  const aktuell = new Set([String(Math.floor(jetztMs / ANMELDUNG_KONFIG.codeFensterMs)), `tag:${Math.floor(jetztMs / 86400000)}`]);
  for (const k of versuche.keys()) {
    const teil = k.match(/:((?:tag:)?\d+)$/);
    if (!teil || !aktuell.has(teil[1])) versuche.delete(k);
  }
}

export function anmeldung_ist_gesperrt(email, jetztMs, versuche) {
  return anmeldung_zaehler(email, jetztMs).some(([k, max]) => (versuche.get(k) || 0) >= max);
}

export function anmeldung_pruefe_code(email, code, schluessel, jetztMs, versuche) {
  const fenster = Math.floor(jetztMs / ANMELDUNG_KONFIG.codeFensterMs);
  const zaehler = anmeldung_zaehler(email, jetztMs);
  anmeldung_raeume_auf(versuche, jetztMs);
  if (anmeldung_ist_gesperrt(email, jetztMs, versuche) || versuche.size >= ANMELDUNG_KONFIG.maxEintraege) return false;
  const passt = [fenster, fenster - 1].some(f => anmeldung_code_fuer_fenster(email, schluessel, f) === String(code || '').trim());
  if (!passt) zaehler.forEach(([k]) => versuche.set(k, (versuche.get(k) || 0) + 1));
  return passt;
}
