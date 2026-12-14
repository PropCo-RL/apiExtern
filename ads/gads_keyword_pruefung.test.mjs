// Goldene Fälle für gads_keyword_pruefung.mjs (reine Logik, ohne Netzwerk)
// Alltagsfall: Inhaber 14.12.2026 „Keywords prüfen, ob alles ok ist“ – Lauf liest nur, schreibt nichts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pruefung_baue_zeitraum, pruefung_fasse_zeile } from './gads_keyword_pruefung.mjs';

test('Zeitraum: letzte 90 Tage bis gestern als GAQL-Bedingung', () => {
  assert.equal(pruefung_baue_zeitraum(new Date('2026-12-14T10:00:00Z')),
    "segments.date BETWEEN '2026-09-15' AND '2026-12-13'");
});

test('Zeile: Kosten aus Mikro-Euro, Keyword ohne Anfrage bei Kosten wird markiert', () => {
  const zeile = pruefung_fasse_zeile({ metrics: { costMicros: '45120000', clicks: '9', impressions: '120', conversions: 0 } });
  assert.deepEqual(zeile, { kosten: 45.12, klicks: 9, impressionen: 120, conversions: 0, ohne_anfrage: true });
});

test('Zeile ohne Kennzahlen: alles 0, nicht markiert', () => {
  assert.deepEqual(pruefung_fasse_zeile({}), { kosten: 0, klicks: 0, impressionen: 0, conversions: 0, ohne_anfrage: false });
});
