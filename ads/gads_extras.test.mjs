// Goldene Fälle für gads_extras.mjs (reine Logik, ohne Netzwerk)
// Echter Stand 07.12.2026 (Lauf „lesen“ auf Branch claude/ads-heilbronn-maps-bilder): Anzeigengruppen
// „Heilbronn“ (Search, 205738582227) und „Nähe Heilbronn“ (202168760306), noch keine Bilder an Anzeigengruppen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BILDER, extras_baue_plan, extras_gruppen_der_stadt, extras_asset_name } from './gads_extras.mjs';

const K = 'customers/4086957872';
const GRUPPEN_07_12 = [
  { kampagne: 'Search', name: 'Heilbronn', resourceName: `${K}/adGroups/205738582227` },
  { kampagne: 'Nähe Heilbronn', name: 'Nähe Heilbronn', resourceName: `${K}/adGroups/202168760306` }
];
const bilder = BILDER.Heilbronn.map(d => ({ stadt: 'Heilbronn', name: extras_asset_name('Heilbronn', d), daten: 'QUJD' }));

test('Alltagsfall 07.12.: 8 Heilbronn-Fotos neu, je an „Heilbronn“ (Search) und „Nähe Heilbronn“ gehängt', () => {
  const plan = extras_baue_plan({ gruppen: GRUPPEN_07_12, assets: {}, links: [] }, bilder);
  const neu = plan.filter(o => o.assetOperation).map(o => o.assetOperation.create);
  assert.equal(neu.length, 8);
  assert.ok(neu.every(a => a.type === 'IMAGE' && a.name.startsWith('L8 Heilbronn ') && a.imageAsset.data === 'QUJD'));
  const links = plan.filter(o => o.adGroupAssetOperation).map(o => o.adGroupAssetOperation.create);
  assert.equal(links.length, 16);
  assert.ok(links.every(l => l.fieldType === 'AD_IMAGE'));
  assert.deepEqual([...new Set(links.map(l => l.adGroup))].sort(), GRUPPEN_07_12.map(g => g.resourceName).sort());
  assert.ok(plan.indexOf(plan.find(o => o.assetOperation)) < plan.indexOf(plan.find(o => o.adGroupAssetOperation))); // Asset vor Verknüpfung
});

test('Zweiter Lauf: vorhandene Bilder und Verknüpfungen werden nicht doppelt angelegt; fehlende Verknüpfung wird ergänzt', () => {
  const assets = Object.fromEntries(bilder.map((b, i) => [b.name, `${K}/assets/${500 + i}`]));
  const alle = GRUPPEN_07_12.flatMap(g => Object.values(assets).map(a => `${g.resourceName}|${a}`));
  assert.equal(extras_baue_plan({ gruppen: GRUPPEN_07_12, assets, links: alle }, bilder).length, 0);
  const ohneEine = alle.filter(l => l !== alle[0]);
  assert.deepEqual(extras_baue_plan({ gruppen: GRUPPEN_07_12, assets, links: ohneEine }, bilder),
    [{ adGroupAssetOperation: { create: { adGroup: GRUPPEN_07_12[0].resourceName, asset: `${K}/assets/500`, fieldType: 'AD_IMAGE' } } }]);
});

test('Zuordnung eindeutig: nur „Heilbronn“ in Search und „Nähe Heilbronn“; fremde Städte und Teiltreffer nicht', () => {
  const gruppen = [...GRUPPEN_07_12, { kampagne: 'Search', name: 'Pforzheim', resourceName: 'p' },
    { kampagne: 'Monteurwohnungen in Heilbronn', name: 'Heilbronn', resourceName: 'alt' }, { kampagne: 'Search', name: 'Heilbronn Nord', resourceName: 'teil' }];
  assert.deepEqual(extras_gruppen_der_stadt(gruppen, 'Heilbronn').map(g => g.resourceName), GRUPPEN_07_12.map(g => g.resourceName));
  assert.equal(extras_baue_plan({ gruppen: [], assets: {}, links: [] }, bilder).length, 0); // ohne Anzeigengruppe keine Bilder
});

// Inhaber 13.12.: neue Kampagne „Search Heilbronn“ (eigenes Budget) bekommt dieselben Fotos; „Search Pforzheim“ zählt nicht für Heilbronn
test('Alltagsfall 13.12.: Gruppe „Heilbronn“ in „Search Heilbronn“ gehört zu Heilbronn, nicht zu anderen Städten', () => {
  const gruppen = [...GRUPPEN_07_12, { kampagne: 'Search Heilbronn', name: 'Heilbronn', resourceName: 'neu' },
    { kampagne: 'Search Pforzheim', name: 'Heilbronn', resourceName: 'fremd' }];
  assert.deepEqual(extras_gruppen_der_stadt(gruppen, 'Heilbronn').map(g => g.resourceName), [...GRUPPEN_07_12.map(g => g.resourceName), 'neu']);
  assert.deepEqual(extras_gruppen_der_stadt(gruppen, 'Pforzheim'), []);
});

// Inhaber 07.12. abends: „gleich für Pforzheim und alle anderen umsetzen“. Anzeigengruppen laut Lauf „extras“ 07.12. (Branch claude/ads-alle-staedte)
const ALLE_07_12 = { Pforzheim: ['192140250216', '206189829081'], Karlsruhe: ['199423026181', '206189826601'], Gera: ['206189817801', '206294108047'],
  Heidelberg: ['203600313778', '204225553884'] };
// Ludwigsburg (Inhaber 08.12.): Fotos aus Besigheim Friedrichstraße 9 (besigheim0, besigheim2), nur Einzelbetten; Anzeigengruppen entstehen erst beim Merge
const MOTIVE = { Pforzheim: ['zimmer', 'schlafzimmer', 'kueche'], Karlsruhe: ['zimmer', 'schlafzimmer', 'kueche'], Gera: ['zimmer', 'schlafzimmer', 'kueche'], Heidelberg: ['zimmer', 'kueche'],
  Ludwigsburg: ['zimmer', 'schlafzimmer', 'kueche'] };

// JPEG-Maße aus dem SOF-Abschnitt lesen (ohne Fremd-Bibliothek)
function jpeg_masse(datei) {
  const b = readFileSync(datei);
  for (let i = 2; i < b.length;) {
    const art = b[i + 1], laenge = b.readUInt16BE(i + 2);
    if (art >= 0xC0 && art <= 0xC2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + laenge;
  }
  return [0, 0];
}

test('Alltagsfall alle Städte: je Motiv ein Quer- und ein Quadrat-Foto, Dateien liegen im Repo und haben Googles Maße', () => {
  assert.deepEqual(Object.keys(BILDER), ['Heilbronn', 'Pforzheim', 'Karlsruhe', 'Gera', 'Heidelberg', 'Ludwigsburg']);
  for (const [stadt, motive] of Object.entries(MOTIVE)) {
    assert.deepEqual(BILDER[stadt], motive.flatMap(m => [`${m}_quer`, `${m}_quadrat`]), stadt);
    assert.ok(!BILDER[stadt].some(d => d.startsWith('aussen')), stadt); // keine fremden Street-View-Bilder
  }
  for (const [stadt, dateien] of Object.entries(BILDER)) for (const d of dateien) {
    const datei = new URL(`./bilder/${stadt.toLowerCase()}/${d}.jpg`, import.meta.url);
    assert.ok(existsSync(datei), `${stadt}/${d}.jpg fehlt`);
    assert.deepEqual(jpeg_masse(datei), d.endsWith('_quer') ? [1200, 628] : [1200, 1200], `${stadt}/${d}`);
  }
});

test('Alltagsfall Plan alle Städte: Fotos nur an die zwei Gruppen der eigenen Stadt, Namen je Stadt eindeutig', () => {
  const gruppen = [...GRUPPEN_07_12, ...Object.entries(ALLE_07_12).flatMap(([stadt, [search, naehe]]) => [
    { kampagne: 'Search', name: stadt, resourceName: `${K}/adGroups/${search}` }, { kampagne: `Nähe ${stadt}`, name: `Nähe ${stadt}`, resourceName: `${K}/adGroups/${naehe}` }])];
  const alle = Object.entries(BILDER).flatMap(([stadt, dateien]) => dateien.map(d => ({ stadt, name: extras_asset_name(stadt, d), daten: 'QUJD' })));
  const plan = extras_baue_plan({ gruppen, assets: {}, links: [] }, alle);
  const neu = Object.fromEntries(plan.filter(o => o.assetOperation).map(o => [o.assetOperation.create.resourceName, o.assetOperation.create.name]));
  assert.equal(Object.keys(neu).length, 8 + 6 + 6 + 6 + 4);
  assert.equal(new Set(Object.values(neu)).size, 30);
  for (const [stadt, ids] of Object.entries(ALLE_07_12)) {
    const ziele = ids.map(id => `${K}/adGroups/${id}`);
    const links = plan.filter(o => o.adGroupAssetOperation && neu[o.adGroupAssetOperation.create.asset].startsWith(`L8 ${stadt} `)).map(o => o.adGroupAssetOperation.create);
    assert.equal(links.length, BILDER[stadt].length * 2, stadt);
    assert.ok(links.every(l => ziele.includes(l.adGroup) && l.fieldType === 'AD_IMAGE'), stadt);
  }
});
