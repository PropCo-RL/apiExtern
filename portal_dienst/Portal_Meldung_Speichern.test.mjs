// Alltagsfälle Meldungen aus dem Portal (Inhaber 20.12., Entscheidung 2a): Gast meldet per Knopf ein Problem oder bittet um eine Änderung
// -> Zeile in BigQuery kommunikation.portal_meldungen -> alle 90 s als Zeile 'Portal' in 01.15 'Threads' (Nachricht-ID in L, nie doppelt).
import test from 'node:test';
import assert from 'node:assert';
import { RE, D, OUTPUT } from './Portal_Testdaten.mjs';
import { portal_stand_baue } from './Portal_Stand_Bauen.mjs';
import { meldung_pruefe, meldung_baue_id, MELDUNG_KATEGORIEN } from './Portal_Meldung_Speichern.mjs';
import { meldung_baue_threads_zeilen } from './Portal_Meldung_Threads.mjs';

const JETZT = new Date('2026-12-20T08:00:00+01:00');
const tabellen = { re: RE, vl: [RE[0]], d: D, output: OUTPUT, archiv: [OUTPUT[0]] };
const stand = email => portal_stand_baue(tabellen, email, JETZT);
const SCHLUESSEL = Buffer.alloc(32, 7);

test('Gast im Aufenthalt meldet „Heizung“ -> gültige Meldung mit Buchung und Wohnung', () => {
  const ergebnis = meldung_pruefe({ buchung: '24583061', kategorie: 'heizung_wasser', text: 'Die Heizung im Bad bleibt kalt.', anfrageId: 'a1b2c3d4' },
    stand('kunde1@beispiel.de'), SCHLUESSEL, JETZT);
  assert.strictEqual(ergebnis.fehler, undefined);
  const m = ergebnis.meldung;
  assert.strictEqual(m.art, 'PROBLEM');
  assert.strictEqual(m.buchung, '24583061');
  assert.strictEqual(m.wohnung, 'bsf4r');
  assert.strictEqual(m.email, 'kunde1@beispiel.de');
  assert.match(m.meldung_id, /^P-[0-9A-Z]{8}$/);
});

test('Doppelklick (gleiche Anfrage-ID) -> gleiche Meldungsnummer', () => {
  assert.strictEqual(meldung_baue_id('kunde1@beispiel.de', 'a1b2c3d4', SCHLUESSEL), meldung_baue_id('kunde1@beispiel.de', 'a1b2c3d4', SCHLUESSEL));
  assert.notStrictEqual(meldung_baue_id('kunde1@beispiel.de', 'a1b2c3d4', SCHLUESSEL), meldung_baue_id('kunde1@beispiel.de', 'zzzzzzzz', SCHLUESSEL));
});

test('Fremde Buchung -> abgelehnt (nur eigene Buchungen)', () => {
  const ergebnis = meldung_pruefe({ buchung: '24671550', kategorie: 'sonstiges', text: 'Test fremde Buchung', anfrageId: 'a1b2c3d5' },
    stand('kunde1@beispiel.de'), SCHLUESSEL, JETZT);
  assert.ok(ergebnis.fehler);
});

test('Unbekannte Kategorie oder leerer Text -> abgelehnt', () => {
  const s = stand('kunde1@beispiel.de');
  assert.ok(meldung_pruefe({ buchung: '24583061', kategorie: 'hack', text: 'xxxxxx', anfrageId: 'a1b2c3d6' }, s, SCHLUESSEL, JETZT).fehler);
  assert.ok(meldung_pruefe({ buchung: '24583061', kategorie: 'storno', text: '  ', anfrageId: 'a1b2c3d7' }, s, SCHLUESSEL, JETZT).fehler);
});

test('Verlängerung ohne Lodgify-Nr. (Multi-Rechnung „x“) -> Buchung über Kürzel und Anreise', () => {
  const s = stand('kunde6@beispiel.de');
  const ergebnis = meldung_pruefe({ buchung: s.buchungen[0].schluessel, kategorie: 'verlaengern', text: 'Bitte bis 20.02. verlängern', anfrageId: 'a1b2c3d8' }, s, SCHLUESSEL, JETZT);
  assert.strictEqual(ergebnis.meldung.art, 'AENDERUNG');
  assert.strictEqual(ergebnis.meldung.wohnung, 'k42a1');
  assert.strictEqual(ergebnis.meldung.buchung, '');
  assert.ok(MELDUNG_KATEGORIEN.verlaengern);
});

test('Threads-Zeile: Kanal Portal, Absender = Gast, Nachricht-ID in L, nie doppelt', () => {
  const m = meldung_pruefe({ buchung: '24583061', kategorie: 'heizung_wasser', text: '=Heizung kalt', anfrageId: 'a1b2c3d4' },
    stand('kunde1@beispiel.de'), SCHLUESSEL, JETZT).meldung;
  const [zeile] = meldung_baue_threads_zeilen([m], [], JETZT);
  assert.strictEqual(zeile.length, 15);
  assert.strictEqual(zeile[1], 'in');
  assert.strictEqual(zeile[2], 'Portal');
  assert.strictEqual(zeile[3], 'kunde1@beispiel.de');
  assert.match(zeile[5], /^bsf4r \(bis 01\.02\.2027\)$/);
  assert.match(zeile[7], /^Portal: Problem – Heizung/);
  assert.strictEqual(zeile[8], "'=Heizung kalt");
  assert.strictEqual(zeile[11], 'portal:' + m.meldung_id);
  assert.strictEqual(meldung_baue_threads_zeilen([m, m], [], JETZT).length, 1);
  assert.strictEqual(meldung_baue_threads_zeilen([m], [['portal:' + m.meldung_id]], JETZT).length, 0);
});
