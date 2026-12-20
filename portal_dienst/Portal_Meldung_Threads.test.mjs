// Alltagsfall (Inhaber 20.12.): Gast meldet „Heizung kalt“ – die Meldung landet genau EINMAL in 01.15 'Threads',
// auch wenn der 90-s-Takt sich überschneidet (langsames Sheet; Claude-Prüfer #88).
import test from 'node:test';
import assert from 'node:assert';
import { meldung_uebertrage } from './Portal_Meldung_Threads.mjs';

const MELDUNG = { meldung_id: 'P-7K2Q9XWA', eingang: '2026-12-20T08:14:00Z', email: 'kunde2@beispiel.de', firma: 'Beispiel GmbH', buchung: '24671550',
  wohnung: 'besigheim0', anreise: '06.01.2027', abreise: '20.01.2027', art: 'PROBLEM', kategorie: 'heizung_wasser', text: 'Heizung im Bad bleibt kalt.' };

test('zwei gleichzeitige Läufe hängen die Meldung nur einmal an', async () => {
  const sheet = [];
  const dienste = { lies: async () => [MELDUNG], ids: async () => sheet.map(z => [z[11]]),
    haenge: async zeilen => { await new Promise(r => setTimeout(r, 20)); sheet.push(...zeilen); } };
  const [a, b] = await Promise.all([meldung_uebertrage(new Date(), dienste), meldung_uebertrage(new Date(), dienste)]);
  assert.strictEqual(sheet.length, 1);
  assert.strictEqual(a + b, 1);
  assert.strictEqual(await meldung_uebertrage(new Date(), dienste), 0, 'nächster Lauf: schon da');
});
