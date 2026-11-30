// Goldene Fälle für bewertungslinks.mjs (reine Logik). Aufruf: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { bw_links_finde, bw_links_zaehle } from './bewertungslinks.mjs';

test('Links finden: g.page/r und writereview, Satzzeichen am Ende weg', () => {
  assert.deepEqual(bw_links_finde('Bitte bewerten: g.page/r/CabcDEF123/review. Danke'), ['https://g.page/r/CabcDEF123/review']);
  assert.deepEqual(bw_links_finde('https://search.google.com/local/writereview?placeid=ChIJxyz_12),'),
    ['https://search.google.com/local/writereview?placeid=ChIJxyz_12']);
  assert.deepEqual(bw_links_finde('kein Link'), []);
});

test('Zählen: häufigster zuerst', () => {
  assert.deepEqual(bw_links_zaehle(['a', 'b', 'a']), [{ link: 'a', anzahl: 2 }, { link: 'b', anzahl: 1 }]);
});
