// =================================================================
// PORTAL MELDUNG SPEICHERN (Inhaber 20.12., Entscheidung 2a): Gast meldet im Portal per Knopf ein Problem oder bittet um eine Änderung.
// Nur zu eigenen Buchungen (Stand aus Portal_Stand_Bauen.mjs). Ziel: BigQuery kommunikation.portal_meldungen (insertAll, insertId = Meldungsnummer
// -> Doppelklick ergibt keine zweite Zeile). Weiter nach 01.15 'Threads': Portal_Meldung_Threads.mjs. Kein Senden, keine Änderung an der Buchung.
// =================================================================
import crypto from 'node:crypto';
import { zugang_hole_token } from './Portal_Google_Zugang.mjs';

export const MELDUNG_KONFIG = { projekt: 'l8-datenspeicherung-langzeit', datensatz: 'kommunikation', tabelle: 'portal_meldungen',
  scope: 'https://www.googleapis.com/auth/bigquery', maxText: 1000, maxJeTag: 10 };

// Haken = passender Haken im Threads-Orchestrator (ORCHESTRATOR.md), damit der Ablauf die Meldung ohne Raten übernimmt
export const MELDUNG_KATEGORIEN = {
  zugang: { art: 'PROBLEM', titel: 'Zugang / Code funktioniert nicht', haken: 'zugang_problem' },
  heizung_wasser: { art: 'PROBLEM', titel: 'Heizung / Warmwasser', haken: 'mangel' },
  strom_internet: { art: 'PROBLEM', titel: 'Strom / Internet', haken: 'mangel' },
  defekt: { art: 'PROBLEM', titel: 'Gerät oder Möbel defekt', haken: 'mangel' },
  sauberkeit: { art: 'PROBLEM', titel: 'Sauberkeit', haken: 'mangel' },
  verlaengern: { art: 'AENDERUNG', titel: 'Aufenthalt verlängern', haken: 'verlaengerung' },
  umbuchen: { art: 'AENDERUNG', titel: 'Datum oder Personen ändern', haken: 'umbuchung' },
  storno: { art: 'AENDERUNG', titel: 'Buchung stornieren', haken: 'storno' },
  sonstiges: { art: 'PROBLEM', titel: 'Sonstiges', haken: '' }
};

// ---------- Prüfen (rein) ----------
export function meldung_pruefe(daten, stand, schluessel, jetzt) {
  const kategorie = MELDUNG_KATEGORIEN[daten.kategorie];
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
