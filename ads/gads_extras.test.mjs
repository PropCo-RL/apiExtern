// Goldene Fälle für gads_extras.mjs (reine Logik, ohne Netzwerk)
// Echter Stand 07.12.2026 (Lauf „lesen“ auf Branch claude/ads-heilbronn-maps-bilder): Anzeigengruppen
// „Heilbronn“ (Search, 205738582227) und „Nähe Heilbronn“ (202168760306), noch keine Bilder an Anzeigengruppen.
import test from 'node:test';
import assert from 'node:assert/strict';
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
