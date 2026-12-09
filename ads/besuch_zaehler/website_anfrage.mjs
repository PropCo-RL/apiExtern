// =================================================================
// WEBSITE-ANFRAGE (Route /anfrage im Dienst besuch-zaehler, Inhaber 07.12.: Formular statt Wix, 4 Felder)
// Prüft die Angaben (gleiche Regel wie im Browser, anfrage_formular.js) und baut die Zeile für
// BigQuery kommunikation.website_anfragen. Weiterverarbeitung: ads/anfragen_sync.mjs (Google Ads)
// und 07.2 Tab 'Anfragen' (AppScripts_Write). Keine Buchung, nichts an den Kunden.
// =================================================================
import crypto from 'node:crypto';

export const ANFRAGE_TABELLE = { datensatz: 'kommunikation', tabelle: 'website_anfragen' };

// Handy = mind. 7 Ziffern (nur Ziffern, Leerzeichen, + / ( ) -), E-Mail = etwas@etwas.tld
export function anfrage_kontakt_art(kontakt) {
  const k = String(kontakt || '').trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(k) && k.length <= 120) return 'email';
  return /^\+?[\d\s/()-]{7,25}$/.test(k) && k.replace(/\D/g, '').length >= 7 ? 'telefon' : '';
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

// JJJJ-MM-TT und echter Kalendertag (30.02. gibt es nicht – BigQuery würde die Zeile sonst ablehnen)
export function anfrage_ist_datum(wert) {
  if (!ISO.test(String(wert || ''))) return false;
  const tag = new Date(`${wert}T12:00:00Z`);
  return !Number.isNaN(tag.getTime()) && tag.toISOString().slice(0, 10) === wert;
}

// Zeile oder null (ungültig oder Spam-Falle ausgefüllt)
export function anfrage_baue_zeile(daten, jetzt, id = crypto.randomUUID()) {
  if (!daten || daten.falle) return null;
  const art = anfrage_kontakt_art(daten.kontakt), personen = Number(daten.personen);
  const stadt = typeof daten.stadt === 'string' ? daten.stadt.trim().slice(0, 60) : '';
  if (!art || !stadt || !Number.isInteger(personen) || personen < 1 || personen > 50) return null;
  const zeitraum = anfrage_pruefe_zeitraum(daten.von, daten.bis, daten.unbefristet === true);
  if (!zeitraum) return null;
  const kontakt = String(daten.kontakt).trim();
  return { anfrage_id: `web:${id}`, eingang: jetzt.toISOString(), stadt, seite: typeof daten.seite === 'string' ? daten.seite.slice(0, 200) : null,
    ...zeitraum, personen, email: art === 'email' ? kontakt.toLowerCase() : null, telefon: art === 'telefon' ? kontakt : null,
    gclid: typeof daten.gclid === 'string' && /^[\w-]{10,200}$/.test(daten.gclid) ? daten.gclid : null };
}

// Anreise Pflicht; Abreise nach Anreise oder „unbefristet“
export function anfrage_pruefe_zeitraum(von, bis, unbefristet) {
  if (!anfrage_ist_datum(von)) return null;
  if (unbefristet) return { von, bis: null, unbefristet: true };
  if (!anfrage_ist_datum(bis) || bis <= von) return null;
  return { von, bis, unbefristet: false };
}
