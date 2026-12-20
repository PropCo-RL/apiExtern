// =================================================================
// PORTAL MELDUNG SPEICHERN (Inhaber 20.12., Entscheidung 2a): Gast meldet im Portal per Knopf ein Problem oder bittet um eine Änderung.
// Nur zu eigenen Buchungen (Stand aus Portal_Stand_Bauen.mjs). Ziel: BigQuery kommunikation.portal_meldungen (insertAll, insertId = Meldungsnummer
// -> Doppelklick ergibt keine zweite Zeile). Weiter nach 01.15 'Threads': Portal_Meldung_Threads.mjs. Kein Senden, keine Änderung an der Buchung.
// =================================================================
import crypto from 'node:crypto';
import { zugang_hole_token } from './Portal_Google_Zugang.mjs';
import { LABEL_TEXTE } from './Portal_Katalog.mjs';

export const MELDUNG_KONFIG = { projekt: 'l8-datenspeicherung-langzeit', datensatz: 'kommunikation', tabelle: 'portal_meldungen',
  scope: 'https://www.googleapis.com/auth/bigquery', maxText: 1000, maxJeTag: 10 };

// Haken und Label-Status 1:1 aus dem Threads-Orchestrator (Portal_Katalog.mjs): der Ablauf übernimmt die Meldung ohne Raten
const k = (art, titel, haken, label = null) => ({ art, titel, haken, label });
export const MELDUNG_KATEGORIEN = {
  zugang: k('PROBLEM', 'Zugang / Code', 'zugang_problem', ['zugang_problem', 'OFFEN']),
  heizung_wasser: k('PROBLEM', 'Heizung / Wasser', 'mangel', ['hausmeister_fall', 'GEMELDET']),
  strom: k('PROBLEM', 'Strom / Licht', 'mangel', ['hausmeister_fall', 'GEMELDET']),
  internet: k('PROBLEM', 'Internet / WLAN', 'wlan'),
  defekt: k('PROBLEM', 'Gerät oder Möbel defekt', 'mangel', ['hausmeister_fall', 'GEMELDET']),
  sauberkeit: k('PROBLEM', 'Sauberkeit', 'mangel', ['hausmeister_fall', 'GEMELDET']),
  sonstiges: k('PROBLEM', 'Sonstiges', 'unklar'),
  verlaengern: k('AENDERUNG', 'Aufenthalt verlängern', 'verlaengerung', ['verlaengerung', 'GEFRAGT']),
  umbuchen: k('AENDERUNG', 'Datum oder Wohnung ändern', 'umbuchung', ['umbuchung', 'ANGEFRAGT']),
  storno: k('AENDERUNG', 'Buchung stornieren', 'storno', ['storno', 'ANGEFRAGT']),
  rechnung: k('AENDERUNG', 'Rechnung ändern', 'rechnung_korrektur', ['rechnung', 'KORREKTUR_ANGEFRAGT'])
};

// ---------- Prüfen (rein) ----------
export function meldung_pruefe(daten, stand, schluessel, jetzt) {
  const kategorie = meldung_kategorie(daten.kategorie);
  if (!kategorie) return { fehler: 'Bitte eine Art auswählen.' };
  const text = String(daten.text || '').replace(/\s+/g, ' ').trim().slice(0, MELDUNG_KONFIG.maxText);
  if (text.length < 3) return { fehler: 'Bitte kurz beschreiben, worum es geht.' };
  const anfrageId = String(daten.anfrageId || '');
  if (!/^[A-Za-z0-9-]{8,64}$/.test(anfrageId)) return { fehler: 'Bitte Seite neu laden.' };
  const buchung = stand.buchungen.find(b => b.schluessel === String(daten.buchung || ''));
  if (!buchung) return { fehler: 'Buchung nicht gefunden. Bitte Seite neu laden.' };
  return { meldung: { meldung_id: meldung_baue_id(stand.email, anfrageId, schluessel), eingang: jetzt.toISOString(), email: stand.email,
    firma: buchung.firma, buchung: buchung.lodgify, wohnung: buchung.kuerzel, anreise: String(buchung.anreise || ''),
    abreise: String(buchung.abreise || ''), art: kategorie.art, kategorie: daten.kategorie, haken: kategorie.haken, text } };
}

// Meldungen eines Gastes für die Anzeige an seiner Buchung (neueste zuerst); Label-Status beim Eingang, bis der Orchestrator ihn fortschreibt
export function meldung_fuer_gast(meldungen, email) {
  const gesehen = new Set(); // BigQuery entdoppelt insertId nur kurz -> je Meldungsnummer einmal anzeigen
  return meldungen.filter(m => m.email === email && !gesehen.has(m.meldung_id) && gesehen.add(m.meldung_id))
    .map(m => ({ nummer: m.meldung_id, eingang: m.eingang, schluessel: m.buchung || `${m.wohnung}|${m.anreise}`, kategorie: m.kategorie,
      titel: (meldung_kategorie(m.kategorie) || { titel: m.kategorie }).titel, ...meldung_status((meldung_kategorie(m.kategorie) || {}).label || null) }))
    .sort((a, b) => String(b.eingang).localeCompare(String(a.eingang)));
}

// nur eigene Einträge (nicht constructor, toString, __proto__ …)
function meldung_kategorie(schluessel) {
  return Object.hasOwn(MELDUNG_KATEGORIEN, String(schluessel)) ? MELDUNG_KATEGORIEN[schluessel] : null;
}

function meldung_status(label) {
  return { label, statusText: (label && (LABEL_TEXTE[label[0]] || {})[label[1]]) || 'Eingegangen' };
}

// Gleiche Anfrage (Doppelklick, erneutes Senden) -> gleiche Nummer; 8 Zeichen, gut vorzulesen
export function meldung_baue_id(email, anfrageId, schluessel) {
  const roh = crypto.createHmac('sha256', schluessel).update(`meldung|${email}|${anfrageId}`).digest();
  return 'P-' + BigInt('0x' + roh.subarray(0, 8).toString('hex')).toString(36).toUpperCase().padStart(8, '0').slice(-8);
}

// Höchstens maxJeTag Meldungen je Adresse in 24 h (Schutz vor Fehlbedienung); Liste wird dabei aufgeräumt
export function meldung_erlaubt(zeiten, email, jetztMs) {
  const tag = zeiten.filter(z => jetztMs - z.zeit < 86400000);
  zeiten.splice(0, zeiten.length, ...tag);
  return tag.filter(z => z.email === email).length < MELDUNG_KONFIG.maxJeTag;
}

// ---------- Schreiben ----------
export async function meldung_schreibe_bigquery(meldung) {
  const k = MELDUNG_KONFIG;
  const url = `https://bigquery.googleapis.com/bigquery/v2/projects/${k.projekt}/datasets/${k.datensatz}/tables/${k.tabelle}/insertAll`;
  let antwort;
  try {
    antwort = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${await zugang_hole_token(k.scope)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows: [{ insertId: meldung.meldung_id, json: meldung }] }) });
  } catch (fehler) {
    throw new Error(`BigQuery nicht erreichbar: ${fehler.message}`);
  }
  const daten = await antwort.json().catch(() => ({}));
  if (!antwort.ok || (daten.insertErrors || []).length) throw new Error(`BigQuery portal_meldungen: ${antwort.status} ${JSON.stringify(daten.insertErrors || daten.error || '').slice(0, 200)}`);
}
