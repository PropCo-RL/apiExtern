// Alltagsfall Daten (Inhaber 20.12.): live aus den Sheets, höchstens 60 Sekunden alt; fällt 07.2 aus, zeigt das Portal trotzdem RE.
import test from 'node:test';
import assert from 'node:assert';
import { daten_lies_tabellen, DATEN_KONFIG } from './Portal_Daten_Lesen.mjs';

function holer(log, fehlerBei = '') {
  return async (id, bereiche) => {
    log.push(id);
    if (id === fehlerBei) throw new Error('403');
    return bereiche.map(b => [[b], ['wert']]);
  };
}

test('liest 01.1 und 07.2 und merkt sich den Stand 60 Sekunden', async () => {
  const log = [], merker = {};
  const t1 = await daten_lies_tabellen(holer(log), 1000, merker);
  assert.deepStrictEqual(t1.re[0], [DATEN_KONFIG.quellen[0].bereiche[0]]);
  assert.ok(t1.output && t1.archiv && t1.vl && t1.d);
  await daten_lies_tabellen(holer(log), 1000 + 59000, merker);
  assert.strictEqual(log.length, 2, 'aus dem Merker');
  await daten_lies_tabellen(holer(log), 1000 + 61000, merker);
  assert.strictEqual(log.length, 4, 'nach 60 s neu gelesen');
});

test('07.2 nicht lesbar -> RE trotzdem, Beleg-Tabellen leer, Hinweis', async () => {
  const t = await daten_lies_tabellen(holer([], DATEN_KONFIG.quellen[1].id), 0, {});
  assert.ok(t.re.length);
  assert.deepStrictEqual(t.output, []);
  assert.match(t.hinweise.join(' '), /07\.2/);
});

test('01.1 nicht lesbar -> Fehler (ohne Buchungen kein Portal)', async () => {
  await assert.rejects(daten_lies_tabellen(holer([], DATEN_KONFIG.quellen[0].id), 0, {}));
});

test('Gleichzeitige Abrufe teilen sich einen laufenden Lesevorgang (Copilot #88)', async () => {
  const { daten_lies_tabellen } = await import('./Portal_Daten_Lesen.mjs');
  let aufrufe = 0;
  const hole = async () => { aufrufe++; await new Promise(r => setTimeout(r, 5)); return [[], [], []]; };
  const merker = {};
  await Promise.all(Array.from({ length: 10 }, () => daten_lies_tabellen(hole, 1000, merker)));
  assert.strictEqual(aufrufe, 2, 'je Quelle einmal');
});
