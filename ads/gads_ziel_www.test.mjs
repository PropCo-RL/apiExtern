// Goldene Fälle für gads_ziel_www.mjs (reine Logik, ohne Netzwerk)
// Echter Stand 25.12.2026 (Desktop-Lesung Google Ads, Konto 408-695-7872): alle 16 Anzeigen und alle Zusatzlinks/Preise zeigen auf
// a.l8street.com. Beispiele mit echten Kennungen: Anzeige 792916672225 (Pforzheim), Kampagne Search 23468824534 mit
// „Angebot anfordern“ (446731478296), Gruppe Pforzheim 192140250216 mit „Angebot anfordern“ (446756163550, …/pforzheim/#angebot)
// und Preisen Hohenzollernstraße 35 / Belremstraße 62 / Calwer Straße 112 (je 14 €, gads_stadt_anzeige.mjs).
// Regel (Inhaber 25.12.: Website zieht auf www.l8street.com, „im Anschluss fix in den Google Ads“): gleiche Seite, nur die Adresse davor wechselt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ziel_wandle_url, ziel_baue_asset_operationen, ziel_baue_anzeigen_operationen, ziel_lies_zeile, EBENEN } from './gads_ziel_www.mjs';

const K = 'customers/4086957872', SEARCH = `${K}/campaigns/23468824534`, G_PF = `${K}/adGroups/192140250216`;
const [KAMPAGNE, GRUPPE, KONTO] = EBENEN;
const link = (ebene, eltern, res, linkText, url, description1) => ({ ebene, eltern, link: res, art: 'SITELINK', urls: [url],
  sitelinkAsset: { linkText, ...(description1 ? { description1, description2: 'Verfügbarkeit live prüfen' } : {}) } });
const LINKS_25_12 = [
  link(KAMPAGNE, SEARCH, `${K}/campaignAssets/23468824534~446731478296~SITELINK`, 'Angebot anfordern', 'https://a.l8street.com/', 'Für Firmen und Bautrupps'),
  link(GRUPPE, G_PF, `${K}/adGroupAssets/192140250216~446756163550~SITELINK`, 'Angebot anfordern', 'https://a.l8street.com/pforzheim/#angebot'),
  link(GRUPPE, G_PF, `${K}/adGroupAssets/192140250216~446756163551~SITELINK`, 'Belremstraße 62', 'https://a.l8street.com/a/bel1/')];
const angebot = (header, kuerzel, adresse = 'https://a.l8street.com') => ({ header, description: 'Pro Person, ab 2 Personen', unit: 'PER_NIGHT',
  price: { currencyCode: 'EUR', amountMicros: '14000000' }, finalUrl: `${adresse}/a/${kuerzel}/` });
const PREIS_PF = { ebene: GRUPPE, eltern: G_PF, link: `${K}/adGroupAssets/192140250216~446760000001~PRICE`, art: 'PRICE', urls: [],
  priceAsset: { type: 'LOCATIONS', priceQualifier: 'FROM', languageCode: 'de',
    priceOfferings: [angebot('Hohenzollernstraße 35', 'hz35'), angebot('Belremstraße 62', 'bel1'), angebot('Calwer Straße 112', 'cs1')] } };

test('Adresse a.l8street.com -> www.l8street.com: Seite, Klick-Angaben und Sprungmarke bleiben; www und Fremdes bleiben, wie sie sind', () => {
  assert.equal(ziel_wandle_url('https://a.l8street.com/pforzheim/'), 'https://www.l8street.com/pforzheim/');
  assert.equal(ziel_wandle_url('https://a.l8street.com/pforzheim/#angebot'), 'https://www.l8street.com/pforzheim/#angebot');
  assert.equal(ziel_wandle_url('https://a.l8street.com/a/bel1/?von=2026-12-01'), 'https://www.l8street.com/a/bel1/?von=2026-12-01');
  assert.equal(ziel_wandle_url('https://a.l8street.com'), 'https://www.l8street.com/');
  assert.equal(ziel_wandle_url('http://A.L8Street.com/gera/'), 'https://www.l8street.com/gera/');
  assert.equal(ziel_wandle_url('https://www.l8street.com/pforzheim/'), null); // schon umgestellt
  assert.equal(ziel_wandle_url('https://a.l8street.com.example.org/'), null); // fremde Adresse, die nur ähnlich heißt
  assert.equal(ziel_wandle_url('https://wa.me/4915100000000'), null);
  assert.equal(ziel_wandle_url(''), null);
});

test('Zusatzlinks 25.12.: je Ebene neu anlegen (gleiche Texte, www-Adresse), an dieselbe Kampagne/Gruppe hängen, alte Verknüpfung lösen', () => {
  const ops = ziel_baue_asset_operationen(LINKS_25_12);
  const neu = ops.filter(o => o.assetOperation).map(o => o.assetOperation.create);
  assert.deepEqual(neu.map(a => [a.sitelinkAsset.linkText, a.finalUrls[0]]), [
    ['Angebot anfordern', 'https://www.l8street.com/'],
    ['Angebot anfordern', 'https://www.l8street.com/pforzheim/#angebot'],
    ['Belremstraße 62', 'https://www.l8street.com/a/bel1/']]);
  assert.deepEqual(neu[0].sitelinkAsset, { linkText: 'Angebot anfordern', description1: 'Für Firmen und Bautrupps', description2: 'Verfügbarkeit live prüfen' });
  assert.deepEqual(ops[1], { campaignAssetOperation: { create: { campaign: SEARCH, asset: neu[0].resourceName, fieldType: 'SITELINK' } } });
  assert.deepEqual(ops[2], { campaignAssetOperation: { remove: LINKS_25_12[0].link } });
  assert.deepEqual(ops[4], { adGroupAssetOperation: { create: { adGroup: G_PF, asset: neu[1].resourceName, fieldType: 'SITELINK' } } });
  assert.deepEqual(ops[5], { adGroupAssetOperation: { remove: LINKS_25_12[1].link } });
  assert.equal(new Set(neu.map(a => a.resourceName)).size, 3); // eigene vorläufige IDs
});

test('Preise Gruppe Pforzheim: neues Preis-Asset mit www je Wohnung, Preise und Texte gleich; zweiter Lauf ändert nichts', () => {
  const ops = ziel_baue_asset_operationen([PREIS_PF]);
  const neu = ops[0].assetOperation.create;
  assert.deepEqual(neu.priceAsset.priceOfferings.map(p => [p.header, p.finalUrl, p.price.amountMicros, p.description]), [
    ['Hohenzollernstraße 35', 'https://www.l8street.com/a/hz35/', '14000000', 'Pro Person, ab 2 Personen'],
    ['Belremstraße 62', 'https://www.l8street.com/a/bel1/', '14000000', 'Pro Person, ab 2 Personen'],
    ['Calwer Straße 112', 'https://www.l8street.com/a/cs1/', '14000000', 'Pro Person, ab 2 Personen']]);
  assert.deepEqual([neu.priceAsset.type, neu.priceAsset.priceQualifier, neu.priceAsset.languageCode], ['LOCATIONS', 'FROM', 'de']);
  assert.deepEqual(ops.slice(1), [{ adGroupAssetOperation: { create: { adGroup: G_PF, asset: neu.resourceName, fieldType: 'PRICE' } } },
    { adGroupAssetOperation: { remove: PREIS_PF.link } }]);
  const fertig = [{ ...PREIS_PF, priceAsset: neu.priceAsset }, { ...LINKS_25_12[2], urls: ['https://www.l8street.com/a/bel1/'] }];
  assert.deepEqual(ziel_baue_asset_operationen(fertig), []);
});

test('Konto-Ebene und Fremdes: Konto-Link wird am Konto ersetzt; WhatsApp-Link und Zeile ohne Verknüpfung bleiben unberührt', () => {
  const konto = link(KONTO, null, `${K}/customerAssets/446700000009~SITELINK`, 'Alle Standorte', 'https://a.l8street.com/');
  const ops = ziel_baue_asset_operationen([konto, link(GRUPPE, G_PF, `${K}/adGroupAssets/192140250216~446756163553~SITELINK`, 'Anfrage per WhatsApp', 'https://wa.me/4917684801295'),
    { ...LINKS_25_12[1], link: undefined }]);
  assert.equal(ops.length, 3);
  assert.deepEqual(ops[1], { customerAssetOperation: { create: { asset: ops[0].assetOperation.create.resourceName, fieldType: 'SITELINK' } } });
  assert.deepEqual(ops[2], { customerAssetOperation: { remove: konto.link } });
});

test('Anzeigen: Ziel-Adresse a. -> www (Anzeige Pforzheim 792916672225); schon www oder ohne Kennung -> nichts', () => {
  const ops = ziel_baue_anzeigen_operationen([{ id: '792916672225', finalUrls: ['https://a.l8street.com/pforzheim/'] },
    { id: '833052975533', finalUrls: ['https://www.l8street.com/karlsruhe/'] }, { finalUrls: ['https://a.l8street.com/gera/'] }, null]);
  assert.deepEqual(ops, [{ adOperation: { update: { resourceName: `${K}/ads/792916672225`, finalUrls: ['https://www.l8street.com/pforzheim/'] }, updateMask: 'final_urls' } }]);
});

test('Antwort von Google lesen: Kampagnen-, Gruppen- und Konto-Zeile ergeben Ebene, Eltern, Verknüpfung und Art', () => {
  const z = ziel_lies_zeile(GRUPPE, { adGroup: { resourceName: G_PF }, adGroupAsset: { resourceName: LINKS_25_12[1].link, fieldType: 'SITELINK' },
    asset: { finalUrls: ['https://a.l8street.com/pforzheim/#angebot'], sitelinkAsset: { linkText: 'Angebot anfordern' } } });
  assert.deepEqual([z.eltern, z.link, z.art, z.urls, z.sitelinkAsset.linkText], [G_PF, LINKS_25_12[1].link, 'SITELINK', ['https://a.l8street.com/pforzheim/#angebot'], 'Angebot anfordern']);
  assert.equal(ziel_lies_zeile(KONTO, { customerAsset: { resourceName: 'x', fieldType: 'PRICE' }, asset: { priceAsset: PREIS_PF.priceAsset } }).eltern, null);
});

// gads_standorte.mjs hängt die Zusatzlinks der Kampagne „Search“ als DASSELBE Asset auch an „Search Heilbronn“ (24626757041 = „Search Heilbronn“, Stand 13.12.)
test('Dasselbe Asset an zwei Kampagnen: ein neues Asset, an beide gehängt, beide alten Verknüpfungen gelöst', () => {
  const HN = `${K}/campaigns/24626757041`, altesAsset = `${K}/assets/446731478296`;
  const zeilen = [{ ...LINKS_25_12[0], asset: altesAsset }, { ...LINKS_25_12[0], asset: altesAsset, eltern: HN, link: `${K}/campaignAssets/24626757041~446731478296~SITELINK` },
    { ...LINKS_25_12[2], asset: `${K}/assets/446756163551` }];
  const ops = ziel_baue_asset_operationen(zeilen);
  const neu = ops.filter(o => o.assetOperation).map(o => o.assetOperation.create.resourceName);
  assert.equal(neu.length, 2);
  assert.deepEqual(ops.filter(o => o.campaignAssetOperation?.create).map(o => [o.campaignAssetOperation.create.campaign, o.campaignAssetOperation.create.asset]), [[SEARCH, neu[0]], [HN, neu[0]]]);
  assert.equal(ops.filter(o => o.campaignAssetOperation?.remove).length, 2);
  assert.equal(ops.find(o => o.adGroupAssetOperation?.create).adGroupAssetOperation.create.asset, neu[1]);
});

// Copilot-Review PR 107: Google nimmt für Handy-Klicks die eigene mobile Adresse, wenn eine gesetzt ist – die muss mit umziehen
test('Mobile Adressen ziehen mit um: Preis-Angebot, Zusatzlink und Anzeige; nur mobil alt -> trotzdem umstellen', () => {
  const preis = { ...PREIS_PF, priceAsset: { ...PREIS_PF.priceAsset, priceOfferings: PREIS_PF.priceAsset.priceOfferings.map(o =>
    ({ ...o, finalUrl: o.finalUrl.replace('https://a.', 'https://www.'), finalMobileUrl: 'https://a.l8street.com/a/bel1/' })) } };
  const neu = ziel_baue_asset_operationen([preis])[0].assetOperation.create;
  assert.ok(neu.priceAsset.priceOfferings.every(o => o.finalMobileUrl === 'https://www.l8street.com/a/bel1/' && o.finalUrl.startsWith('https://www.l8street.com/')));
  const link = ziel_baue_asset_operationen([{ ...LINKS_25_12[0], mobileUrls: ['https://a.l8street.com/pforzheim/#angebot'] }])[0].assetOperation.create;
  assert.deepEqual(link.finalMobileUrls, ['https://www.l8street.com/pforzheim/#angebot']);
  assert.equal(ziel_baue_asset_operationen([LINKS_25_12[0]])[0].assetOperation.create.finalMobileUrls, undefined);
  const [op] = ziel_baue_anzeigen_operationen([{ id: '792916672225', finalUrls: ['https://www.l8street.com/pforzheim/'], finalMobileUrls: ['https://a.l8street.com/pforzheim/'] }]);
  assert.deepEqual(op.adOperation.update.finalMobileUrls, ['https://www.l8street.com/pforzheim/']);
  assert.equal(op.adOperation.updateMask, 'final_urls,final_mobile_urls');
});
