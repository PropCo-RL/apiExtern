// Goldene Fälle für gads_vorschau.mjs – echter Stand aus Google Ads 07.12.2026 (Lauf „extras“ auf claude/ads-sitelinks-gebote):
// Anlass Inhaber 07.12.: Vorschau „monteurzimmer heilbronn“ zeigte L8 Q2 Nr. 16 (Mannheim), L8 Eisenbahnstr. 51 (Kaiserslautern),
// „Monteurwohnung Pforzheim“ (www.l8street.com). Gruppe „Pforzheim“ (Search) hatte keine eigenen Links -> Kampagnen-Links inkl. Karlsruhe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { vorschau_baue_karten, vorschau_pruefe, vorschau_wende_plan_an, vorschau_stadt, vorschau_ist_alte_adresse, vorschau_ist_eigene_seite, vorschau_enthaelt, vorschau_wende_umzug_an, vorschau_waehle_anzeigen } from './gads_vorschau.mjs';

const K = 'customers/4086957872';
const SEARCH = `${K}/campaigns/23468824534`, NAEHE_PF = `${K}/campaigns/24594270856`, NAEHE_HN = `${K}/campaigns/24598428132`;
const G_PF = `${K}/adGroups/192140250216`, G_NPF = `${K}/adGroups/206189829081`, G_NHN = `${K}/adGroups/202168760306`;
const anzeige = (kampagne, kampagneRes, gruppe, gruppeRes, id, stadt) => ({ kampagne, kampagneRes, gruppe, gruppeRes, id, ziel: `https://www.l8street.com/${stadt.toLowerCase()}/`,
  titel: [{ text: `Monteurzimmer ${stadt}` }, { text: 'Ganze Wohnungen ab 2 Pers.' }], texte: [`Komplette Monteurwohnungen in ${stadt} für Firmen & Bautrupps. Jetzt Angebot anfordern!`] });
const L = (ebene, text, url, beschreibung = '', verknuepfung = `${ebene}~${text}`) => ({ ebene, verknuepfung, asset: `${K}/assets/${text}`, text, url, beschreibung });
const STAND_07_12 = {
  anzeigen: [anzeige('Search', SEARCH, 'Pforzheim', G_PF, '792916672225', 'Pforzheim'), anzeige('Nähe Pforzheim', NAEHE_PF, 'Nähe Pforzheim', G_NPF, '1', 'Pforzheim'),
    anzeige('Nähe Heilbronn', NAEHE_HN, 'Nähe Heilbronn', G_NHN, '833849339451', 'Heilbronn')],
  gruppenLinks: [L(G_NHN, 'Freie Wohnungen Heilbronn', 'https://www.l8street.com/heilbronn/'), L(G_NHN, 'Keilstraße 15', 'https://www.l8street.com/a/ks15f1/')],
  kampagnenLinks: [L(SEARCH, 'Wohnungen in Pforzheim', 'https://www.l8street.com/pforzheim/', '', `${K}/campaignAssets/23468824534~443668737352~SITELINK`),
    L(SEARCH, 'Wohnungen in Karlsruhe', 'https://www.l8street.com/karlsruhe/', '', `${K}/campaignAssets/23468824534~443668737370~SITELINK`),
    L(SEARCH, 'Angebot anfordern', 'https://www.l8street.com/', 'Für Firmen und Bautrupps', `${K}/campaignAssets/23468824534~446731478296~SITELINK`),
    L(SEARCH, '4-Zimmer Monteurwohnung', 'https://www.l8street.com/a/kf6/', '8 Betten, eigene Küche und Bad', `${K}/campaignAssets/23468824534~446802788787~SITELINK`)],
  kontoLinks: [L('Konto', 'Monteurwohnung Pforzheim', 'https://www.l8street.com/a/kf6', 'Kaiser-Friedrich-Str. 131', `${K}/customerAssets/329532802151~SITELINK`),
    L('Konto', 'L8 Q2 Nr. 16', 'https://www.l8street.com/#:~:text=L8%20Q2', '68161 Mannheim', `${K}/customerAssets/329532802154~SITELINK`),
    L('Konto', 'L8 Eisenbahnstr. 51', 'https://www.l8street.com/#:~:text=Eisenbahnstr', '67655, Kaiserslautern', `${K}/customerAssets/329532802157~SITELINK`)]
};

test('Alltagsfall 07.12. inkognito: Heilbronn-Gruppe mit eigenen Links zeigt trotzdem Konto-Links Mannheim/Kaiserslautern/Wix -> rot', () => {
  const karten = vorschau_baue_karten(STAND_07_12);
  const hn = karten.find(k => k.gruppe === 'Nähe Heilbronn');
  assert.deepEqual(hn.links.map(l => [l.text, l.herkunft]), [['Freie Wohnungen Heilbronn', 'Anzeigengruppe'], ['Keilstraße 15', 'Anzeigengruppe'],
    ['Monteurwohnung Pforzheim', 'Konto'], ['L8 Q2 Nr. 16', 'Konto'], ['L8 Eisenbahnstr. 51', 'Konto']]);
  assert.equal(karten.find(k => k.gruppe === 'Pforzheim').links.length, 7); // 4 Kampagne + 3 Konto
  const fehler = vorschau_pruefe(karten);
  assert.ok(fehler.some(f => f.startsWith('Nähe Heilbronn') && f.includes('„L8 Q2 Nr. 16“ (Konto) gehört zu Mannheim')), fehler.join('\n'));
  assert.ok(fehler.some(f => f.startsWith('Nähe Heilbronn') && f.includes('L8 Eisenbahnstr. 51') && f.includes('Kaiserslautern')));
  assert.ok(fehler.some(f => f.startsWith('Nähe Heilbronn') && f.includes('„Monteurwohnung Pforzheim“ (Konto) gehört zu Pforzheim')));
  assert.ok(fehler.some(f => f.startsWith('Search › Pforzheim') && f.includes('„Wohnungen in Karlsruhe“ (Kampagne) gehört zu Karlsruhe')));
  assert.ok(!fehler.some(f => f.includes('Keilstraße 15') || f.includes('Freie Wohnungen Heilbronn') || f.includes('„Angebot anfordern“')), fehler.join('\n'));
  assert.ok(!fehler.some(f => f.startsWith('Search › Pforzheim') && f.includes('„Wohnungen in Pforzheim“')));
});

test('Gleicher Linktext auf zwei Ebenen zählt einmal (Anzeigengruppe gewinnt)', () => {
  const stand = { ...STAND_07_12, gruppenLinks: [L(G_PF, 'Angebot anfordern', 'https://www.l8street.com/pforzheim/#angebot')] };
  const pf = vorschau_baue_karten(stand)[0];
  assert.deepEqual(pf.links.filter(l => l.text === 'Angebot anfordern').map(l => [l.herkunft, l.url]), [['Anzeigengruppe', 'https://www.l8street.com/pforzheim/#angebot']]);
});

test('Alltagsfall nach PR #46: Gruppen-Links dazu, Konto- und Stadt-Links der Kampagne „Search“ gelöst -> grün', () => {
  const plan = [
    { assetOperation: { create: { resourceName: `${K}/assets/-1`, finalUrls: ['https://www.l8street.com/pforzheim/'], sitelinkAsset: { linkText: 'Wohnungen in Pforzheim' } } } },
    { adGroupAssetOperation: { create: { adGroup: G_PF, asset: `${K}/assets/-1`, fieldType: 'SITELINK' } } },
    { adGroupAssetOperation: { create: { adGroup: G_NPF, asset: `${K}/assets/-1`, fieldType: 'SITELINK' } } },
    { assetOperation: { create: { resourceName: `${K}/assets/-2`, finalUrls: ['https://www.l8street.com/'], sitelinkAsset: { linkText: 'Alle Standorte' } } } },
    { adGroupAssetOperation: { create: { adGroup: G_PF, asset: `${K}/assets/-2`, fieldType: 'SITELINK' } } },
    { adGroupAssetOperation: { create: { adGroup: G_NPF, asset: `${K}/assets/-2`, fieldType: 'SITELINK' } } },
    ...STAND_07_12.kontoLinks.map(l => ({ customerAssetOperation: { remove: l.verknuepfung } })),
    ...STAND_07_12.kampagnenLinks.filter(l => l.text !== 'Angebot anfordern').map(l => ({ campaignAssetOperation: { remove: l.verknuepfung } }))];
  const nachher = vorschau_wende_plan_an(STAND_07_12, plan);
  assert.equal(nachher.kontoLinks.length, 0);
  assert.deepEqual(nachher.kampagnenLinks.map(l => l.text), ['Angebot anfordern']);
  const karten = vorschau_baue_karten(nachher);
  assert.deepEqual(karten[0].links.map(l => [l.text, l.herkunft]), [['Wohnungen in Pforzheim', 'Anzeigengruppe'], ['Alle Standorte', 'Anzeigengruppe'], ['Angebot anfordern', 'Kampagne']]);
  assert.deepEqual(vorschau_pruefe(karten), []);
  assert.equal(STAND_07_12.kontoLinks.length, 3); // Stand selbst bleibt unverändert
});

test('Neue Anzeigentexte aus dem Plan erscheinen in der Vorschau; zu lange Texte und fehlende Stadt im Titel -> rot', () => {
  const plan = [{ adOperation: { update: { resourceName: `${K}/ads/833849339451`, responsiveSearchAd: {
    headlines: [{ text: 'Ab 14 € pro Person/Nacht', pinnedField: 'HEADLINE_1' }, { text: 'Monteurzimmer Heilbronn', pinnedField: 'HEADLINE_2' }],
    descriptions: [{ text: 'Ganze Wohnung in Heilbronn direkt vom Eigentümer – ab 14 € pro Person und Nacht.' }] } } } }];
  const alle = vorschau_baue_karten(vorschau_wende_plan_an(STAND_07_12, plan))[2];
  const karte = { ...alle, links: alle.links.slice(0, 2) }; // nur die 2 eigenen Heilbronn-Links
  assert.deepEqual(karte.titel[0], { text: 'Ab 14 € pro Person/Nacht', pin: 'HEADLINE_1' });
  assert.deepEqual(vorschau_pruefe([karte]), []);
  const schlecht = { ...karte, titel: [{ text: 'Ganze Wohnungen für Monteure und Bautrupps' }], texte: ['x'.repeat(91)],
    links: [{ text: 'Freie Wohnungen in Heilbronn jetzt', url: 'https://www.l8street.com/heilbronn/', beschreibung: '', herkunft: 'Anzeigengruppe' }] };
  const f = vorschau_pruefe([schlecht]);
  assert.equal(f.length, 5, f.join('\n')); // + nur 1 Zusatzlink
  assert.ok(f.some(x => x.includes('länger als 30')) && f.some(x => x.includes('länger als 90')) && f.some(x => x.includes('länger als 25')) && f.some(x => x.includes('kein Titel mit „Heilbronn“')));
  assert.deepEqual(vorschau_pruefe([{ ...karte, titel: [{ text: 'x'.repeat(30) }, { text: 'Heilbronn' }], texte: ['y'.repeat(90)],
    links: [{ text: 'z'.repeat(25), url: 'https://www.l8street.com/heilbronn/', beschreibung: '' }, { text: 'Zweiter Link', url: 'https://www.l8street.com/', beschreibung: '' }] }]), []); // genau an der Grenze ist erlaubt
});

test('Ziel der Anzeige: alte Adresse a.l8street.com oder andere Stadt -> rot; Gruppe ohne bekannte Stadt prüft keine Fremd-Orte', () => {
  const karte = vorschau_baue_karten(STAND_07_12)[2];
  assert.ok(vorschau_pruefe([{ ...karte, links: [], ziel: 'https://a.l8street.com/heilbronn/' }]).some(f => f.includes('Anzeige führt auf die alte Adresse')));
  assert.ok(vorschau_pruefe([{ ...karte, links: [], ziel: 'https://www.l8street.com/pforzheim/' }]).some(f => f.includes('andere Stadt')));
  const allgemein = { kampagne: 'Search', gruppe: 'Monteurzimmer allgemein', stadt: vorschau_stadt('Monteurzimmer allgemein'), ziel: 'https://www.l8street.com/',
    titel: [{ text: 'Monteurzimmer' }], texte: ['ok'], links: [{ text: 'Wohnungen in Karlsruhe', url: 'https://www.l8street.com/karlsruhe/', beschreibung: '' }], herkunft: 'Kampagne' };
  assert.deepEqual(vorschau_pruefe([allgemein]), []);
});

test('Hilfen: Stadt aus Gruppennamen, alte Adresse a.l8street.com erkennen, Göppingen auch als „goeppingen“ in der Adresse', () => {
  assert.equal(vorschau_stadt('Nähe Heilbronn'), 'Heilbronn');
  assert.equal(vorschau_stadt('Heidelberg'), 'Heidelberg');
  assert.equal(vorschau_stadt('Search'), '');
  assert.ok(vorschau_ist_alte_adresse('https://a.l8street.com/a/kf6/') && vorschau_ist_alte_adresse('http://a.l8street.com') && vorschau_ist_alte_adresse('https://a.l8street.com#x'));
  assert.ok(!vorschau_ist_alte_adresse('https://www.l8street.com/') && !vorschau_ist_alte_adresse('https://wa.me/4917684801295') && !vorschau_ist_alte_adresse(''));
  assert.ok(vorschau_ist_eigene_seite('https://www.l8street.com?gclid=abc') && vorschau_ist_alte_adresse('https://a.l8street.com?gclid=abc')); // Copilot-Review PR 107
  assert.ok(vorschau_ist_eigene_seite('https://www.l8street.com/pforzheim/#angebot') && !vorschau_ist_eigene_seite('https://a.l8street.com/') && !vorschau_ist_eigene_seite('https://www.l8street.com.example.org/'));
  const karte = { kampagne: 'Search', gruppe: 'Heilbronn', stadt: 'Heilbronn', ziel: 'https://www.l8street.com/heilbronn/', titel: [{ text: 'Monteurzimmer Heilbronn' }], texte: [],
    links: [{ text: 'Weitere Wohnungen', url: 'https://www.l8street.com/goeppingen/', beschreibung: '' }], herkunft: 'Anzeigengruppe' };
  assert.ok(vorschau_pruefe([karte]).some(f => f.includes('Göppingen')));
});

// Claude-Review #46: nach dem Lösen der Kampagnen-Links darf keine Stadt-Gruppe ohne eigene Zusatzlinks dastehen (Google zeigt erst ab 2)
test('Stadt-Gruppe mit weniger als 2 Zusatzlinks -> rot; Gruppe ohne Stadt darf ohne Links sein', () => {
  const karte = { ...vorschau_baue_karten(STAND_07_12)[2] };
  assert.ok(vorschau_pruefe([{ ...karte, links: karte.links.slice(0, 1) }]).some(f => f.includes('nur 1 Zusatzlink')));
  assert.ok(vorschau_pruefe([{ ...karte, links: [] }]).some(f => f.includes('nur 0 Zusatzlink')));
  assert.ok(!vorschau_pruefe([{ ...karte, links: karte.links.slice(0, 2) }]).some(f => f.includes('Zusatzlink(s)')));
  assert.deepEqual(vorschau_pruefe([{ ...karte, gruppe: 'Allgemein', stadt: '', links: [] }]), []);
});

test('Alltagsfall: „Geräumige Wohnung“ oder „gerade frei“ in Heilbronn ist kein Gera-Link; „Geraer Str.“ und /gera/ schon', () => {
  assert.equal(vorschau_enthaelt('Geräumige Wohnung, gerade frei', 'Gera'), false);
  assert.equal(vorschau_enthaelt('Geräte inklusive https://www.l8street.com/heilbronn/', 'Gera'), false);
  assert.equal(vorschau_enthaelt('Geraer Str. 5', 'Gera'), true);
  assert.equal(vorschau_enthaelt('https://www.l8street.com/gera/#angebot', 'Gera'), true);
  assert.equal(vorschau_enthaelt('https://www.l8street.com/goeppingen/', 'Göppingen'), true);
  assert.equal(vorschau_enthaelt('Wohnungen in Heilbronn', 'Heilbronn'), true);
});

test('Alltagsfall: zweite aktive Anzeige in der Heilbronn-Gruppe führt nach Pforzheim -> eigene Karte und rot', () => {
  const a = (id, ziel) => ({ id, kampagne: 'Search', kampagneRes: 'c/1', gruppe: 'Heilbronn', gruppeRes: 'g/1', ziel,
    titel: [{ text: 'Monteurzimmer Heilbronn' }], texte: ['Ab 14 Tagen.'] });
  const l = (text) => ({ text, beschreibung: '', url: 'https://www.l8street.com/heilbronn/', ebene: 'g/1' });
  const karten = vorschau_baue_karten({ anzeigen: [a('1', 'https://www.l8street.com/heilbronn/'), a('2', 'https://www.l8street.com/pforzheim/')],
    gruppenLinks: [l('Wohnungen in Heilbronn'), l('Angebot anfordern')], kampagnenLinks: [], kontoLinks: [] });
  assert.deepEqual(karten.map(k => k.gruppe), ['Heilbronn', 'Heilbronn (Anzeige 2)']);
  assert.equal(karten[1].stadt, 'Heilbronn');
  const fehler = vorschau_pruefe(karten);
  assert.equal(fehler.length, 1);
  assert.match(fehler[0], /Anzeige 2\): Anzeige führt auf .*pforzheim/);
});

// Inhaber 08.12.: Google-Mail „Richtlinienverstöße (2)“ – Zusatzlinks „Anfrage per WhatsApp“ (Assets 446756163553, 446756702281,
// Ziel https://wa.me/4917684801295) abgelehnt wegen „Abweichendes Ziel“ (Lauf „extras“ 08.12.).
test('Alltagsfall 08.12.: WhatsApp-Zusatzlink zu wa.me -> rot; nach dem Lösen durch den Plan -> grün', () => {
  const wa = (g, id) => L(g, 'Anfrage per WhatsApp', 'https://wa.me/4917684801295', '', `${K}/adGroupAssets/${g.split('/').pop()}~${id}~SITELINK`);
  const stand = { ...STAND_07_12, kontoLinks: [], kampagnenLinks: [], anzeigen: STAND_07_12.anzeigen.slice(0, 2),
    gruppenLinks: [wa(G_PF, '446756163553'), wa(G_NPF, '446756702281'), ...[G_PF, G_NPF].flatMap(g => [L(g, 'Wohnungen in Pforzheim', 'https://www.l8street.com/pforzheim/'),
      L(g, 'Angebot anfordern', 'https://www.l8street.com/pforzheim/#angebot')])] };
  const fehler = vorschau_pruefe(vorschau_baue_karten(stand));
  assert.equal(fehler.length, 2);
  assert.ok(fehler.every(f => f.includes('Anfrage per WhatsApp') && f.includes('wa.me') && f.includes('Abweichendes Ziel')));
  const plan = stand.gruppenLinks.filter(l => l.text === 'Anfrage per WhatsApp').map(l => ({ adGroupAssetOperation: { remove: l.verknuepfung } }));
  const nachher = vorschau_wende_plan_an(stand, plan);
  assert.deepEqual(nachher.gruppenLinks.map(l => l.text), ['Wohnungen in Pforzheim', 'Angebot anfordern', 'Wohnungen in Pforzheim', 'Angebot anfordern']);
  assert.deepEqual(vorschau_pruefe(vorschau_baue_karten(nachher)), []);
  assert.ok(vorschau_ist_eigene_seite('https://www.l8street.com/gera/#angebot') && vorschau_ist_eigene_seite('https://www.l8street.com'));
  for (const fremd of ['https://wa.me/4917684801295', 'http://www.l8street.com/', 'https://www.l8street.com.boese.de/', 'https://a.l8street.com/', '', undefined]) assert.ok(!vorschau_ist_eigene_seite(fremd), String(fremd));
  // alte Adresse a.l8street.com: nur dieser eine Fehler, nicht doppelt gemeldet
  const alt = vorschau_pruefe([{ kampagne: 'Search', gruppe: 'Gera', stadt: 'Gera', ziel: 'https://www.l8street.com/gera/', titel: [{ text: 'Monteurzimmer Gera' }], texte: [],
    links: [{ text: 'Alt', url: 'https://a.l8street.com/a/kf6/', beschreibung: '', herkunft: 'Konto' }, { text: 'Neu', url: 'https://www.l8street.com/gera/', beschreibung: '', herkunft: 'Anzeigengruppe' }] }]);
  assert.equal(alt.length, 1);
  assert.ok(alt[0].includes('alte Adresse'));
});

// Umzug 25.12.: Stand im Konto zeigt noch auf a.l8street.com; gads_ziel_www.mjs stellt im selben Lauf um -> Vorschau zeigt den Stand danach
test('Umzug auf www: Anzeigen-Ziel und Zusatzlinks aller Ebenen erscheinen mit www (Sprungmarke bleibt), danach keine „alte Adresse“ mehr', () => {
  const alt = (l) => ({ ...l, url: l.url.replace('https://www.l8street.com', 'https://a.l8street.com') });
  const vorher = { ...STAND_07_12, kontoLinks: [], anzeigen: STAND_07_12.anzeigen.map(a => ({ ...a, ziel: a.ziel.replace('https://www.', 'https://a.') })),
    gruppenLinks: [...STAND_07_12.gruppenLinks, L(G_PF, 'Angebot anfordern', 'https://www.l8street.com/pforzheim/#angebot')].map(alt), kampagnenLinks: STAND_07_12.kampagnenLinks.map(alt) };
  assert.ok(vorschau_pruefe(vorschau_baue_karten(vorher)).some(f => f.includes('alte Adresse')));
  const nachher = vorschau_wende_umzug_an(vorher);
  assert.deepEqual(nachher.anzeigen.map(a => a.ziel), STAND_07_12.anzeigen.map(a => a.ziel));
  assert.ok(nachher.gruppenLinks.some(l => l.url === 'https://www.l8street.com/pforzheim/#angebot'));
  assert.ok([...nachher.gruppenLinks, ...nachher.kampagnenLinks].every(l => l.url.startsWith('https://www.l8street.com/')));
  assert.ok(!vorschau_pruefe(vorschau_baue_karten(nachher)).some(f => f.includes('alte Adresse') || f.includes('Abweichendes Ziel')));
});

// 25.12. Umschalten der Website: alle 11 Kampagnen für die Dauer pausiert (Anzeigengruppen und Anzeigen bleiben aktiv).
// Dann zeigt die Vorschau die pausierten Kampagnen, sonst fiele die Pflicht-Prüfung genau beim Umstellen der Adressen aus.
test('Kampagnen: aktive zählen; sind ALLE pausiert (Umschalten 25.12.), zählen die pausierten – entfernte nie', () => {
  const z = (name, status) => ({ campaign: { name, status }, adGroupAd: { ad: { id: name } } });
  const namen = (zeilen) => vorschau_waehle_anzeigen(zeilen).map(r => r.campaign.name);
  assert.deepEqual(namen([z('Search', 'ENABLED'), z('Nähe Gera', 'PAUSED'), z('Alt', 'REMOVED')]), ['Search']);
  assert.deepEqual(namen([z('Search', 'PAUSED'), z('Search Heilbronn', 'PAUSED'), z('Alt', 'REMOVED')]), ['Search', 'Search Heilbronn']);
  assert.deepEqual(namen([]), []);
});
