// Goldene Fälle für gads_ziel_a_seite.mjs (reine Logik, ohne Netzwerk)
// Echter Stand 07.12.2026 (Lauf „lesen“ 47812655248 auf Branch claude/ads-klick-id): alle 10 Anzeigen zeigen schon auf
// a.l8street.com; noch auf Wix: Sitelinks „4-Zimmer Monteurwohnung“ (/a/kf6), „2-Zimmer Monteurwohnung“ (/a/cs3),
// „Angebot anfordern“ (www.l8street.com) und das Preis-Asset 419640558240 (kf6, bsf4r, cs3) der Kampagne Search.
// Regel (Inhaber 07.12.: „alle Google Ads auf a-Seite umstellen“): gleiche Seite auf a.l8street.com, Texte bleiben.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ziel_melde_unklare, ziel_wandle_url, ziel_baue_sitelink_operationen, ziel_baue_preis_operationen } from './gads_ziel_a_seite.mjs';

const K = 'customers/4086957872', SEARCH = `${K}/campaigns/23468824534`;
const sitelink = (id, linkText, url) => ({ kampagne: SEARCH, link: `${SEARCH.replace('campaigns', 'campaignAssets')}~${id}~SITELINK`,
  linkText, description1: 'Alle freien Monteurwohnungen', description2: 'Verfügbarkeit live prüfen', urls: [url] });
const SITELINKS_07_12 = [
  sitelink(1, '4-Zimmer Monteurwohnung', 'https://www.l8street.com/a/kf6'),
  sitelink(2, '2-Zimmer Monteurwohnung', 'https://www.l8street.com/a/cs3'),
  sitelink(3, 'Wohnungen in Pforzheim', 'https://a.l8street.com/pforzheim/'),
  sitelink(4, 'Wohnungen in Karlsruhe', 'https://a.l8street.com/karlsruhe/'),
  sitelink(5, 'Angebot anfordern', 'https://www.l8street.com')
];
const angebot = (header, euro, url) => ({ header, description: 'Min. 2 Personen, 6 Nächte',
  price: { currencyCode: 'EUR', amountMicros: String(euro * 1e6) }, unit: 'PER_NIGHT', finalUrl: url });
const PREIS_07_12 = { kampagne: SEARCH, link: `${K}/campaignAssets/23468824534~419640558240~PRICE`,
  priceAsset: { type: 'LOCATIONS', languageCode: 'de', priceOfferings: [
    angebot('4-Zimmer, 8 Betten', 12.5, 'https://www.l8street.com/a/kf6'),
    angebot('3-Zimmer, 6 Betten', 14, 'https://www.l8street.com/a/bsf4r'),
    angebot('2-Zimmer, 4 Betten', 15, 'https://www.l8street.com/a/cs3')] } };

test('Wix-Adressen -> gleiche Seite auf a.l8street.com (Wohnung /a/<kürzel>/, Start /), a-Seite und Unbekanntes bleiben', () => {
  assert.equal(ziel_wandle_url('https://www.l8street.com/a/kf6'), 'https://a.l8street.com/a/kf6/');
  assert.equal(ziel_wandle_url('https://www.l8street.com/a/bsf4r/'), 'https://a.l8street.com/a/bsf4r/');
  assert.equal(ziel_wandle_url('https://www.l8street.com'), 'https://a.l8street.com/');
  assert.equal(ziel_wandle_url('https://l8street.com/'), 'https://a.l8street.com/');
  assert.equal(ziel_wandle_url('https://a.l8street.com/pforzheim/'), null);
  assert.equal(ziel_wandle_url('https://www.l8street.com/agb'), null); // keine passende a-Seite -> nicht raten
  assert.equal(ziel_wandle_url(''), null);
});

test('Sitelinks 07.12.: 3 auf Wix neu anlegen (gleiche Texte, a-Adresse), an dieselbe Kampagne hängen, alte Verknüpfung lösen', () => {
  const ops = ziel_baue_sitelink_operationen(SITELINKS_07_12);
  const neu = ops.filter(o => o.assetOperation).map(o => o.assetOperation.create);
  assert.deepEqual(neu.map(a => [a.sitelinkAsset.linkText, a.finalUrls[0]]), [
    ['4-Zimmer Monteurwohnung', 'https://a.l8street.com/a/kf6/'],
    ['2-Zimmer Monteurwohnung', 'https://a.l8street.com/a/cs3/'],
    ['Angebot anfordern', 'https://a.l8street.com/']]);
  assert.ok(neu.every(a => a.sitelinkAsset.description1 === 'Alle freien Monteurwohnungen' && a.sitelinkAsset.description2 === 'Verfügbarkeit live prüfen'));
  const links = ops.filter(o => o.campaignAssetOperation?.create).map(o => o.campaignAssetOperation.create);
  assert.ok(links.every(l => l.campaign === SEARCH && l.fieldType === 'SITELINK'));
  assert.deepEqual(links.map(l => l.asset), neu.map(a => a.resourceName));
  assert.deepEqual(ops.filter(o => o.campaignAssetOperation?.remove).map(o => o.campaignAssetOperation.remove),
    [SITELINKS_07_12[0].link, SITELINKS_07_12[1].link, SITELINKS_07_12[4].link]);
  assert.equal(new Set(neu.map(a => a.resourceName)).size, 3); // eigene vorläufige IDs
});

test('Preis-Asset 07.12.: neu mit a-Adressen je Angebot (Preise/Texte gleich), alte Verknüpfung lösen; schon umgestellt -> nichts', () => {
  const ops = ziel_baue_preis_operationen([PREIS_07_12]);
  const neu = ops[0].assetOperation.create;
  assert.deepEqual(neu.priceAsset.priceOfferings.map(p => p.finalUrl),
    ['https://a.l8street.com/a/kf6/', 'https://a.l8street.com/a/bsf4r/', 'https://a.l8street.com/a/cs3/']);
  assert.deepEqual(neu.priceAsset.priceOfferings.map(p => [p.header, p.price.amountMicros]),
    [['4-Zimmer, 8 Betten', '12500000'], ['3-Zimmer, 6 Betten', '14000000'], ['2-Zimmer, 4 Betten', '15000000']]);
  assert.equal(neu.priceAsset.languageCode, 'de');
  assert.deepEqual(ops[1].campaignAssetOperation.create, { campaign: SEARCH, asset: neu.resourceName, fieldType: 'PRICE' });
  assert.deepEqual(ops[2], { campaignAssetOperation: { remove: PREIS_07_12.link } });
  const fertig = { ...PREIS_07_12, priceAsset: neu.priceAsset };
  assert.deepEqual(ziel_baue_preis_operationen([fertig]), []);
  assert.deepEqual(ziel_baue_sitelink_operationen(SITELINKS_07_12.slice(2, 4)), []);
});

test('Preis-Asset mit einem Angebot ohne passende a-Seite: nicht anfassen (Manuell prüfen statt halb umstellen)', () => {
  const gemischt = { ...PREIS_07_12, priceAsset: { ...PREIS_07_12.priceAsset,
    priceOfferings: [...PREIS_07_12.priceAsset.priceOfferings, angebot('Sonstiges', 20, 'https://www.l8street.com/agb')] } };
  assert.deepEqual(ziel_baue_preis_operationen([gemischt]), []);
});

test('Wix-Adresse ohne a-Seite (Sitelink oder Preis): Warnung „Manuell prüfen“; umstellbare und a-Adressen ohne Warnung', () => {
  const log = [], alt = console.log;
  const agb = { ...sitelink(9, 'AGB', 'https://www.l8street.com/agb') };
  const preis = { ...PREIS_07_12, priceAsset: { ...PREIS_07_12.priceAsset, priceOfferings: [angebot('Sonstiges', 20, 'https://l8street.com/kontakt')] } };
  console.log = t => log.push(String(t));
  try { ziel_melde_unklare([...SITELINKS_07_12, agb], [PREIS_07_12, preis]); } finally { console.log = alt; }
  assert.deepEqual(log, [
    '::warning::Google Ads a-Seite: https://www.l8street.com/agb hat keine passende a-Seite – Manuell prüfen.',
    '::warning::Google Ads a-Seite: https://l8street.com/kontakt hat keine passende a-Seite – Manuell prüfen.']);
});
