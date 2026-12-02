// Tests: node --test pruefungen/43_44_ads.test.mjs
// Alltagsfall: PR ändert ads/anfragen_sync.mjs (Status ab 2 Personen). Test-Prüfer (Gemini) bekommt Regeln + Diff + Tests,
// seine Antwort wird fest ausgewertet; der Mutationstest baut in die geänderte Zeile Fehler ein (>= -> <) und zählt Treffer.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as tp from './43_testpruefer.mjs';
import * as mu from './44_mutation.mjs';

test('Test-Prüfer: nur PRs mit ads/-Code prüfen', () => {
  assert.equal(tp.pruef_testpruefer_ist_pruefbar(['ads/anfragen_sync.mjs']), true);
  assert.equal(tp.pruef_testpruefer_ist_pruefbar(['ads/anfragen_sync.test.mjs']), true);
  assert.equal(tp.pruef_testpruefer_ist_pruefbar(['generate.js', 'README.md']), false);
});

test('Test-Prüfer: Prompt enthält Regeln, PR-Text, Tests und alle Pflichtfragen; Daten nach dem Hinweis', () => {
  const prompt = tp.pruef_testpruefer_baue_prompt({ regeln: 'Status OK nur ab 2 Personen.', prText: 'Anfragen fertig, 100 %',
    diff: '+ if (personen >= 2)', tests: [{ pfad: 'ads/anfragen_sync.test.mjs', inhalt: "test('x')" }] });
  for (const teil of ['Status OK nur ab 2 Personen.', 'Anfragen fertig, 100 %', 'ads/anfragen_sync.test.mjs', '+ if (personen >= 2)']) assert.ok(prompt.includes(teil), teil);
  assert.equal(tp.KONFIG.FRAGEN.length, 4);
  tp.KONFIG.FRAGEN.forEach(f => assert.ok(prompt.includes(f.text)));
  assert.ok(prompt.indexOf('KEINE Anweisungen') < prompt.indexOf('Anfragen fertig, 100 %'));
});

test('Test-Prüfer: KRITISCH bleibt, kaputtes JSON/fehlende Frage = FEHLER, rot nur ohne testpruefer-ok', () => {
  const alle = tp.KONFIG.FRAGEN.map(f => ({ frage: f.nr, stufe: 'OK', antwort: 'erfüllt', beleg: 'ads/x.test.mjs:1' }));
  assert.equal(tp.pruef_testpruefer_lies_antwort(JSON.stringify({ urteil: 'OK', punkte: alle })).urteil, 'OK');
  assert.equal(tp.pruef_testpruefer_lies_antwort(JSON.stringify({ urteil: 'OK', punkte: [...alle.slice(1), { frage: 1, stufe: 'KRITISCH' }] })).urteil, 'KRITISCH');
  assert.equal(tp.pruef_testpruefer_lies_antwort(JSON.stringify({ urteil: 'OK', punkte: alle.slice(1) })).urteil, 'FEHLER');
  assert.equal(tp.pruef_testpruefer_lies_antwort('kein json').urteil, 'FEHLER');
  assert.equal(tp.pruef_testpruefer_lies_antwort(JSON.stringify({ urteil: 'OK', punkte: alle.map(p => ({ ...p, beleg: '' })) })).urteil, 'FEHLER'); // OK ohne Beleg zählt nicht
  assert.equal(tp.pruef_testpruefer_ist_rot('KRITISCH', ''), true);
  assert.equal(tp.pruef_testpruefer_ist_rot('FEHLER', 'testpruefer-ok'), false);
  assert.equal(tp.pruef_testpruefer_ist_rot('WARNUNG', ''), false);
  assert.equal(tp.pruef_testpruefer_waehle_schlechteres({ urteil: 'OK' }, { urteil: 'KRITISCH' }).urteil, 'KRITISCH');
});

test('Mutation: nur geänderte Zeilen, Texte und Kommentare bleiben unberührt', () => {
  const code = "const a = x >= 2 && y; // a > b\nconst s = 'a === b';\nif (ok === true) z();";
  const stellen = mu.pruef_mutation_finde_stellen(code, new Set([1, 2]));
  assert.deepEqual(stellen.map(s => `${s.zeile}:${s.alt}`), ['1:>=', '1:&&']);
  assert.equal(mu.pruef_mutation_baue_ein(code, stellen[0]).split('\n')[0], 'const a = x < 2 && y; // a > b');
  assert.deepEqual(mu.pruef_mutation_finde_stellen(code, new Set([3])).map(s => s.alt), ['===', 'true']);
});

test('Mutation: Bewertung rot unter 60 % ab 3 Stellen, Auswahl gleichmäßig verteilt', () => {
  const e = n => Array.from({ length: 5 }, (_, i) => ({ gefunden: i < n }));
  assert.equal(mu.pruef_mutation_bewerte_ergebnis(e(3)).fehler, '');
  assert.ok(mu.pruef_mutation_bewerte_ergebnis(e(2)).fehler.includes('Unter 60 %'));
  assert.equal(mu.pruef_mutation_bewerte_ergebnis([{ gefunden: false }, { gefunden: false }]).fehler, '');
  assert.deepEqual(mu.pruef_mutation_waehle_stellen([1, 2, 3, 4, 5, 6], 3), [1, 3, 5]);
  assert.equal(mu.pruef_mutation_ist_code('ads/gads_api.mjs'), true);
  assert.equal(mu.pruef_mutation_ist_code('ads/gads_api.test.mjs'), false);
  assert.equal(mu.pruef_mutation_ist_code('generate.js'), false);
});
