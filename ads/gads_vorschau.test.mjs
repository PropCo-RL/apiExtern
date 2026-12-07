// Goldene Fälle für gads_vorschau.mjs – echter Stand aus Google Ads 07.12.2026 (Lauf „extras“ auf claude/ads-sitelinks-gebote):
// Anlass Inhaber 07.12.: Vorschau „monteurzimmer heilbronn“ zeigte L8 Q2 Nr. 16 (Mannheim), L8 Eisenbahnstr. 51 (Kaiserslautern),
// „Monteurwohnung Pforzheim“ (www.l8street.com). Gruppe „Pforzheim“ (Search) hatte keine eigenen Links -> Kampagnen-Links inkl. Karlsruhe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { vorschau_baue_karten, vorschau_pruefe, vorschau_wende_plan_an, vorschau_stadt, vorschau_ist_wix } from './gads_vorschau.mjs';

const K = 'customers/4086957872';
const SEARCH = `${K}/campaigns/23468824534`, NAEHE_PF = `${K}/campaigns/24594270856`, NAEHE_HN = `${K}/campaigns/24598428132`;
const G_PF = `${K}/adGroups/192140250216`, G_NPF = `${K}/adGroups/206189829081`, G_NHN = `${K}/adGroups/202168760306`;
const anzeige = (kampagne, kampagneRes, gruppe, gruppeRes, id, stadt) => ({ kampagne, kampagneRes, gruppe, gruppeRes, id, ziel: `https://a.l8street.com/${stadt.toLowerCase()}/`,
  titel: [{ text: `Monteurzimmer ${stadt}` }, { text: 'Ganze Wohnungen ab 2 Pers.' }], texte: [`Komplette Monteurwohnungen in ${stadt} für Firmen & Bautrupps. Jetzt Angebot anfordern!`] });
const L = (ebene, text, url, beschreibung = '') => ({ ebene, asset: `${K}/assets/${text}`, text, url, beschreibung });
const STAND_07_12 = {
  anzeigen: [anzeige('Search', SEARCH, 'Pforzheim', G_PF, '792916672225', 'Pforzheim'), anzeige('Nähe Pforzheim', NAEHE_PF, 'Nähe Pforzheim', G_NPF, '1', 'Pforzheim'),
    anzeige('Nähe Heilbronn', NAEHE_HN, 'Nähe Heilbronn', G_NHN, '833849339451', 'Heilbronn')],
  gruppenLinks: [L(G_NHN, 'Freie Wohnungen Heilbronn', 'https://a.l8street.com/heilbronn/'), L(G_NHN, 'Keilstraße 15', 'https://a.l8street.com/a/ks15f1/')],
  kampagnenLinks: [L(SEARCH, 'Wohnungen in Pforzheim', 'https://a.l8street.com/pforzheim/'), L(SEARCH, 'Wohnungen in Karlsruhe', 'https://a.l8street.com/karlsruhe/'),
    L(SEARCH, 'Angebot anfordern', 'https://a.l8street.com/'), L(SEARCH, '4-Zimmer Monteurwohnung', 'https://a.l8street.com/a/kf6/')],
  kontoLinks: [L(`${K}/customerAssets/329532802151~SITELINK`, 'Monteurwohnung Pforzheim', 'https://www.l8street.com/a/kf6', 'Kaiser-Friedrich-Str. 131'),
    L(`${K}/customerAssets/329532802154~SITELINK`, 'L8 Q2 Nr. 16', 'https://www.l8street.com/#:~:text=L8%20Q2', '68161 Mannheim'),
    L(`${K}/customerAssets/329532802157~SITELINK`, 'L8 Eisenbahnstr. 51', 'https://www.l8street.com/#:~:text=Eisenbahnstr', '67655, Kaiserslautern')]
};

test('Alltagsfall 07.12. vor PR #46: Pforzheim zeigt Karlsruhe-Link (Kampagne), Nähe Pforzheim zeigt Mannheim/Kaiserslautern/Wix (Konto) -> rot', () => {
  const karten = vorschau_baue_karten(STAND_07_12);
  assert.deepEqual(karten.map(k => [k.gruppe, k.herkunft, k.links.length]), [['Pforzheim', 'Kampagne', 4], ['Nähe Pforzheim', 'Konto', 3], ['Nähe Heilbronn', 'Anzeigengruppe', 2]]);
  const fehler = vorschau_pruefe(karten);
  assert.ok(fehler.some(f => f.startsWith('Search › Pforzheim') && f.includes('Wohnungen in Karlsruhe') && f.includes('Karlsruhe')));
  assert.ok(fehler.some(f => f.startsWith('Nähe Pforzheim') && f.includes('L8 Q2 Nr. 16') && f.includes('Mannheim')));
  assert.ok(fehler.some(f => f.includes('L8 Eisenbahnstr. 51') && f.includes('Kaiserslautern')));
  assert.ok(fehler.some(f => f.includes('Monteurwohnung Pforzheim') && f.includes('Wix')));
  assert.ok(!fehler.some(f => f.startsWith('Nähe Heilbronn')), fehler.join('\n'));
  assert.ok(!fehler.some(f => f.includes('„Wohnungen in Pforzheim“') && f.startsWith('Search › Pforzheim')));
});

test('Alltagsfall nach PR #46: Plan hängt eigene Links an die Gruppen und löst Konto-Links -> grün', () => {
  const plan = [
    { assetOperation: { create: { resourceName: `${K}/assets/-1`, finalUrls: ['https://a.l8street.com/pforzheim/'], sitelinkAsset: { linkText: 'Wohnungen in Pforzheim' } } } },
    { adGroupAssetOperation: { create: { adGroup: G_PF, asset: `${K}/assets/-1`, fieldType: 'SITELINK' } } },
    { adGroupAssetOperation: { create: { adGroup: G_NPF, asset: `${K}/assets/-1`, fieldType: 'SITELINK' } } },
    ...STAND_07_12.kontoLinks.map(l => ({ customerAssetOperation: { remove: l.ebene } }))];
  const nachher = vorschau_wende_plan_an(STAND_07_12, plan);
  assert.equal(nachher.kontoLinks.length, 0);
  const karten = vorschau_baue_karten(nachher);
  assert.deepEqual(karten.map(k => k.herkunft), ['Anzeigengruppe', 'Anzeigengruppe', 'Anzeigengruppe']);
  assert.deepEqual(vorschau_pruefe(karten), []);
  assert.equal(STAND_07_12.kontoLinks.length, 3); // Stand selbst bleibt unverändert
});

test('Neue Anzeigentexte aus dem Plan erscheinen in der Vorschau; zu lange Texte und fehlende Stadt im Titel -> rot', () => {
  const plan = [{ adOperation: { update: { resourceName: `${K}/ads/833849339451`, responsiveSearchAd: {
    headlines: [{ text: 'Ab 14 € pro Person/Nacht', pinnedField: 'HEADLINE_1' }, { text: 'Monteurzimmer Heilbronn', pinnedField: 'HEADLINE_2' }],
    descriptions: [{ text: 'Ganze Wohnung in Heilbronn direkt vom Eigentümer – ab 14 € pro Person und Nacht.' }] } } } }];
  const karte = vorschau_baue_karten(vorschau_wende_plan_an(STAND_07_12, plan))[2];
  assert.deepEqual(karte.titel[0], { text: 'Ab 14 € pro Person/Nacht', pin: 'HEADLINE_1' });
  assert.deepEqual(vorschau_pruefe([karte]), []);
  const schlecht = { ...karte, titel: [{ text: 'Ganze Wohnungen für Monteure und Bautrupps' }], texte: ['x'.repeat(91)],
    links: [{ text: 'Freie Wohnungen in Heilbronn jetzt', url: 'https://a.l8street.com/heilbronn/', beschreibung: '' }] };
  const f = vorschau_pruefe([schlecht]);
  assert.equal(f.length, 4, f.join('\n'));
  assert.ok(f.some(x => x.includes('länger als 30')) && f.some(x => x.includes('länger als 90')) && f.some(x => x.includes('länger als 25')) && f.some(x => x.includes('kein Titel mit „Heilbronn“')));
  assert.deepEqual(vorschau_pruefe([{ ...karte, titel: [{ text: 'x'.repeat(30) }, { text: 'Heilbronn' }], texte: ['y'.repeat(90)],
    links: [{ text: 'z'.repeat(25), url: 'https://wa.me/4917684801295', beschreibung: '' }] }]), []); // genau an der Grenze ist erlaubt
});

test('Ziel der Anzeige: Wix-Seite oder andere Stadt -> rot; Gruppe ohne bekannte Stadt prüft keine Fremd-Orte', () => {
  const karte = vorschau_baue_karten(STAND_07_12)[2];
  assert.ok(vorschau_pruefe([{ ...karte, links: [], ziel: 'https://www.l8street.com/' }]).some(f => f.includes('Anzeige führt auf die alte Wix-Seite')));
  assert.ok(vorschau_pruefe([{ ...karte, links: [], ziel: 'https://a.l8street.com/pforzheim/' }]).some(f => f.includes('andere Stadt')));
  const allgemein = { kampagne: 'Search', gruppe: 'Monteurzimmer allgemein', stadt: vorschau_stadt('Monteurzimmer allgemein'), ziel: 'https://a.l8street.com/',
    titel: [{ text: 'Monteurzimmer' }], texte: ['ok'], links: [{ text: 'Wohnungen in Karlsruhe', url: 'https://a.l8street.com/karlsruhe/', beschreibung: '' }], herkunft: 'Kampagne' };
  assert.deepEqual(vorschau_pruefe([allgemein]), []);
});

test('Hilfen: Stadt aus Gruppennamen, Wix-Adressen erkennen, Göppingen auch als „goeppingen“ in der Adresse', () => {
  assert.equal(vorschau_stadt('Nähe Heilbronn'), 'Heilbronn');
  assert.equal(vorschau_stadt('Heidelberg'), 'Heidelberg');
  assert.equal(vorschau_stadt('Search'), '');
  assert.ok(vorschau_ist_wix('https://www.l8street.com/a/kf6') && vorschau_ist_wix('http://l8street.com') && vorschau_ist_wix('https://www.l8street.com#x'));
  assert.ok(!vorschau_ist_wix('https://a.l8street.com/') && !vorschau_ist_wix('https://wa.me/4917684801295') && !vorschau_ist_wix(''));
  const karte = { kampagne: 'Search', gruppe: 'Heilbronn', stadt: 'Heilbronn', ziel: 'https://a.l8street.com/heilbronn/', titel: [{ text: 'Monteurzimmer Heilbronn' }], texte: [],
    links: [{ text: 'Weitere Wohnungen', url: 'https://a.l8street.com/goeppingen/', beschreibung: '' }], herkunft: 'Anzeigengruppe' };
  assert.ok(vorschau_pruefe([karte]).some(f => f.includes('Göppingen')));
});
