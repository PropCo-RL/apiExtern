// =================================================================
// KI-ANFRAGE (Route /ki-anfrage im Dienst besuch-zaehler, Inhaber 09.12., Stufe 2)
// KI-Assistenten (ChatGPT, Gemini, Claude) schicken für einen Kunden eine unverbindliche Anfrage – nie eine Buchung.
// Gleiche Regeln und gleiche Tabelle wie das Formular (website_anfrage.mjs), erkennbar an anfrage_id „ki:…“.
// Pflicht: einverstanden = true (Kunde hat der Weitergabe seines Kontakts zugestimmt). Schutz vor Flut: 30 je Stunde.
// Beschreibung für Assistenten: https://a.l8street.com/openapi.json und /llms.txt (ki_schnittstelle.js).
// =================================================================
import crypto from 'node:crypto';
import { anfrage_baue_zeile } from './website_anfrage.mjs';

export const KI_GRENZE = { jeStunde: 30, fensterMs: 3600000 };

// Zeile für kommunikation.website_anfragen oder null (ungültig oder ohne Einverständnis)
export function ki_anfrage_baue_zeile(daten, jetzt, id = crypto.randomUUID()) {
  if (!daten || daten.einverstanden !== true) return null;
  const zeile = anfrage_baue_zeile({ stadt: daten.stadt, von: daten.von, bis: daten.bis, unbefristet: daten.unbefristet === true,
    personen: daten.personen, kontakt: daten.kontakt }, jetzt, id);
  if (!zeile) return null;
  return { ...zeile, anfrage_id: `ki:${id}`, seite: ki_quelle(daten.assistent, daten.wohnung) };
}

// „ki:chatgpt /a/eb13/“ – Name des Assistenten (nur a–z, 0–9) und, falls genannt, die eigene Wohnungsseite
export function ki_quelle(assistent, wohnung) {
  const name = String(assistent || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'unbekannt';
  const treffer = /^https:\/\/a\.l8street\.com(\/a\/[\w-]{1,40}\/)$/.exec(String(wohnung || ''));
  return treffer ? `ki:${name} ${treffer[1]}` : `ki:${name}`;
}

// true = in der letzten Stunde schon 30 KI-Anfragen angenommen (zeiten = Liste der Annahme-Zeitpunkte in ms)
export function ki_grenze_erreicht(zeiten, jetzt) {
  const ab = jetzt.getTime() - KI_GRENZE.fensterMs;
  return zeiten.filter(zeit => zeit > ab).length >= KI_GRENZE.jeStunde;
}
