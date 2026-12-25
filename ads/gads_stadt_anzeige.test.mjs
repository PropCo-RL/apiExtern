// Goldene Fälle für gads_stadt_anzeige.mjs (reine Logik, ohne Netzwerk)
// Echter Stand 07.12.2026 (Lauf „extras“ auf Branch claude/ads-heilbronn-standort-links): Anzeigen „Heilbronn“
// (Search, Anzeige 833849338314) und „Nähe Heilbronn“ (833849339451) mit 15 Titeln ohne Pins, darunter „Rechnung mit MwSt.“;
// Preis-Asset 419640558240 der Kampagne „Search“ mit „Min. 3 Personen“; Vorschau des Inhabers zeigte Göppingen/Pforzheim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABGELEHNTE_BILDER, ABGELEHNTE_LINKS, stadt_baue_abgelehnte_links, STAEDTE, STADT_PFADE, stadt_konfig_fuer, stadt_links_fuer, ALTE_KONTO_LINKS, ALTE_KAMPAGNEN_LINKS, stadt_baue_kampagnen_links, stadt_baue_konto_links, stadt_baue_plan, stadt_baue_preise, stadt_baue_texte, stadt_baue_personen_preis, stadt_gruppen, stadt_echte_namen, stadt_pruefe_secrets, stadt_sync_id } from './gads_stadt_anzeige.mjs';

const K = 'customers/4086957872';
const TITEL_07_12 = ['Monteurzimmer Heilbronn', 'Monteurwohnung Heilbronn', 'Monteurunterkunft Heilbronn', 'Ganze Wohnungen ab 2 Pers.',
  '4–8 Einzelbetten pro Wohnung', 'Direkt vom Anbieter L8 Street', 'Für Firmen & Bautrupps', 'Schnelles Angebot für Teams',
  'Jetzt Angebot anfordern', 'Rechnung mit MwSt.', '4,4/5 aus über 600 Bewertungen', 'Anfrage per WhatsApp',
  'Ganze Wohnung für Monteure', 'Eigene Küche & Bad', 'Ab 2 Personen'].map(text => ({ text }));
const TEXTE_07_12 = ['Komplette Monteurwohnungen in Heilbronn für Firmen & Bautrupps. Jetzt Angebot anfordern!',
  'Ganze Wohnung in Heilbronn direkt vom Eigentümer – Rechnung mit MwSt.',
  'Eigene Küche & Bad, ab 2 Personen. Freie Wohnungen ansehen und unverbindlich anfragen.'].map(text => ({ text }));
const ad = (id) => ({ id, responsiveSearchAd: { headlines: TITEL_07_12, descriptions: TEXTE_07_12 } });
const ANZEIGEN = [
  { kampagne: 'Search', gruppe: 'Heilbronn', gruppeRes: `${K}/adGroups/205738582227`, ad: ad('833849338314') },
  { kampagne: 'Nähe Heilbronn', gruppe: 'Nähe Heilbronn', gruppeRes: `${K}/adGroups/202168760306`, ad: ad('833849339451') }];
// Auszug der 15 Listing-IDs 07.12.; die letzten drei laut Maps-Links des Inhabers 08.12. (Besigheim, Pforzheim Kaiser-Friedrich-Str. 131, Birkenfeld)
const ORTE = ['-6549469746701656281', '395575086086628346', '33684312793750643', '1887636473256275880', '3195210641965441869', '3152288481461488190', '-401911574759704045'];
const PREIS_07_12 = { resourceName: `${K}/assets/419640558240`, type: 'LOCATIONS', priceOfferings: [
  { header: '4-Zimmer, 8 Betten', description: 'Min. 3 Personen, 6 Nächte', price: { currencyCode: 'EUR', amountMicros: '12500000' }, unit: 'PER_NIGHT', finalUrl: 'https://www.l8street.com/a/kf6' },
  { header: '2-Zimmer, 4 Betten', description: 'Min. 2 Personen, 6 Nächte', price: { currencyCode: 'EUR', amountMicros: '15000000' }, unit: 'PER_NIGHT', finalUrl: 'https://www.l8street.com/a/cs3' }] };
const STAND = { anzeigen: ANZEIGEN, links: [], orte: ORTE, sets: {}, setLinks: [], preisAssets: [PREIS_07_12], syncId: '9107385396' }; // location_sync des Kontos

test('Alltagsfall Titel: Preis fest an 1, „Monteurzimmer Heilbronn“ fest an 2, „Rechnung mit MwSt.“ raus, höchstens 15', () => {
  const op = stadt_baue_texte(ANZEIGEN[0].ad, STAEDTE.Heilbronn).adOperation;
  const t = op.update.responsiveSearchAd.headlines;
  assert.deepEqual(t[0], { text: 'Ab 14 € pro Person/Nacht', pinnedField: 'HEADLINE_1' });
  assert.deepEqual(t.find(x => x.text === 'Monteurzimmer Heilbronn'), { text: 'Monteurzimmer Heilbronn', pinnedField: 'HEADLINE_2' });
  assert.ok(t.length <= 15 && t.every(x => x.text.length <= 30) && !t.some(x => /MwSt/.test(x.text)));
  const d = op.update.responsiveSearchAd.descriptions.map(x => x.text);
  assert.ok(d.includes('Ganze Wohnung in Heilbronn direkt vom Eigentümer – ab 14 € pro Person und Nacht.') && d.every(x => x.length <= 90));
  assert.equal(op.updateMask, 'responsive_search_ad.headlines,responsive_search_ad.descriptions');
  assert.equal(stadt_baue_texte({ id: '1', responsiveSearchAd: op.update.responsiveSearchAd }, STAEDTE.Heilbronn), null); // zweiter Lauf
  const mitPin = { id: '2', responsiveSearchAd: { headlines: TITEL_07_12.map(x => (x.text === 'Eigene Küche & Bad' ? { ...x, pinnedField: 'HEADLINE_3' } :
    x.text === 'Ab 2 Personen' ? { ...x, pinnedField: 'HEADLINE_1' } : x)), descriptions: TEXTE_07_12 } };
  const t2 = stadt_baue_texte(mitPin, STAEDTE.Heilbronn).adOperation.update.responsiveSearchAd.headlines;
  assert.equal(t2.find(x => x.text === 'Eigene Küche & Bad').pinnedField, 'HEADLINE_3'); // fremder Pin an 3 bleibt
  assert.equal(t2.find(x => x.text === 'Ab 2 Personen').pinnedField, undefined); // Stelle 1 gehört dem Preis
  const mitTextPin = { id: '3', responsiveSearchAd: { headlines: TITEL_07_12, descriptions: TEXTE_07_12.map((x, i) => (i === 0 ? { ...x, pinnedField: 'DESCRIPTION_1' } : x)) } };
  assert.equal(stadt_baue_texte(mitTextPin, STAEDTE.Heilbronn).adOperation.update.responsiveSearchAd.descriptions[0].pinnedField, 'DESCRIPTION_1');
});

test('Alltagsfall Plan 07.12.: beide Heilbronn-Gruppen bekommen 4 Zusatzlinks, Preise und nur die 2 Heilbronner Maps-Einträge', () => {
  const plan = stadt_baue_plan(STAND);
  const gruppen = ANZEIGEN.map(a => a.gruppeRes);
  const links = plan.filter(o => o.adGroupAssetOperation).map(o => o.adGroupAssetOperation.create);
  for (const g of gruppen) {
    assert.equal(links.filter(l => l.adGroup === g && l.fieldType === 'SITELINK').length, 4);
    assert.equal(links.filter(l => l.adGroup === g && l.fieldType === 'PRICE').length, 1);
  }
  const sitelinks = plan.filter(o => o.assetOperation?.create?.sitelinkAsset).map(o => o.assetOperation.create);
  assert.ok(sitelinks.every(s => s.sitelinkAsset.linkText.length <= 25 && s.finalUrls[0].startsWith('https://www.l8street.com/')));
  assert.ok(!sitelinks.some(s => /Pforzheim|Karlsruhe|Mannheim|Q2/.test(s.sitelinkAsset.linkText)));
  const preis = plan.find(o => o.assetOperation?.create?.priceAsset).assetOperation.create.priceAsset;
  assert.equal(preis.priceOfferings.length, 3);
  assert.ok(preis.priceOfferings.every(a => a.price.amountMicros === '14000000' && a.header.length <= 25 && a.description.length <= 25));
  const set = plan.find(o => o.assetSetOperation).assetSetOperation.create;
  assert.equal(set.type, 'BUSINESS_PROFILE_DYNAMIC_LOCATION_GROUP');
  assert.equal(set.locationGroupParentAssetSetId, '9107385396');
  assert.deepEqual(set.businessProfileLocationGroup.dynamicBusinessProfileLocationGroupFilter.listingIdFilters, ['395575086086628346', '33684312793750643']);
  assert.deepEqual(plan.filter(o => o.adGroupAssetSetOperation).map(o => o.adGroupAssetSetOperation.create.adGroup).sort(), gruppen.sort());
});

test('Zweiter Lauf: vorhandene Links, Preise, Standort-Gruppe ändern nichts mehr; fehlender Maps-Eintrag -> nichts raten', () => {
  const set = `${K}/assetSets/77`;
  const links = ANZEIGEN.flatMap(a => [...STAEDTE.Heilbronn.sitelinks.map(s => ({ gruppe: a.gruppeRes, art: 'SITELINK', text: s.text })),
    { gruppe: a.gruppeRes, art: 'PRICE' }]);
  const fertigeAds = ANZEIGEN.map(a => ({ ...a, ad: { id: a.ad.id, responsiveSearchAd: stadt_baue_texte(a.ad, STAEDTE.Heilbronn).adOperation.update.responsiveSearchAd } }));
  const fertig = { ...STAND, anzeigen: fertigeAds, links, sets: { 'L8 Heilbronn Standorte': set }, setLinks: ANZEIGEN.map(a => `${a.gruppeRes}|${set}`), preisAssets: [] };
  assert.equal(stadt_baue_plan(fertig).length, 0);
  assert.equal(stadt_baue_plan({ ...fertig, sets: {}, setLinks: [], orte: [] }).length, 0);
  assert.equal(stadt_baue_plan({ ...fertig, sets: {}, setLinks: [], syncId: null }).length, 0); // ohne Profil-Abgleich nichts raten
});

test('Preis-Asset „Search“: „Min. 3 Personen“ -> „Min. 2 Personen“, Rest unverändert; schon 2 -> nichts', () => {
  const op = stadt_baue_personen_preis(PREIS_07_12).assetOperation;
  assert.deepEqual(op.update.priceAsset.priceOfferings.map(a => a.description), ['Min. 2 Personen, 6 Nächte', 'Min. 2 Personen, 6 Nächte']);
  assert.equal(op.update.priceAsset.priceOfferings[0].price.amountMicros, '12500000');
  assert.equal(op.updateMask, 'price_asset.price_offerings');
  assert.equal(stadt_baue_personen_preis({ ...PREIS_07_12, priceOfferings: op.update.priceAsset.priceOfferings }), null);
});

test('Zuordnung eindeutig: andere Städte und Teiltreffer bleiben unberührt', () => {
  const fremd = [...ANZEIGEN, { kampagne: 'Search', gruppe: 'Pforzheim', gruppeRes: 'p' }, { kampagne: 'Search', gruppe: 'Heilbronn Nord', gruppeRes: 't' }];
  assert.deepEqual(stadt_gruppen(fremd, 'Heilbronn'), ANZEIGEN.map(a => a.gruppeRes));
});

// Inhaber 13.12.: neue Kampagne „Search Heilbronn“ bekommt dieselben Titel/Links wie die Gruppe in „Search“
test('Alltagsfall 13.12.: Gruppe „Heilbronn“ in „Search Heilbronn“ zählt zu Heilbronn, in „Search Pforzheim“ nicht', () => {
  const mit = [...ANZEIGEN, { kampagne: 'Search Heilbronn', gruppe: 'Heilbronn', gruppeRes: 'neu' }, { kampagne: 'Search Pforzheim', gruppe: 'Heilbronn', gruppeRes: 'f' }];
  assert.deepEqual(stadt_gruppen(mit, 'Heilbronn'), [...ANZEIGEN.map(a => a.gruppeRes), 'neu']);
});

test('Echter Name der neuen Standort-Gruppe kommt aus der Antwort an derselben Stelle; Prüflauf ohne Antwort -> leer', () => {
  const plan = stadt_baue_plan(STAND).filter(o => !o.adGroupAssetSetOperation);
  const i = plan.findIndex(o => o.assetSetOperation);
  const antwort = { mutateOperationResponses: plan.map((o, j) => (j === i ? { assetSetResult: { resourceName: `${K}/assetSets/555` } } : {})) };
  assert.deepEqual(stadt_echte_namen(plan, antwort), { [plan[i].assetSetOperation.create.resourceName]: `${K}/assetSets/555` });
  assert.deepEqual(stadt_echte_namen(plan, {}), {});
});

test('Schon 15 Titel ohne MwSt: festen Titel nie streichen, sondern den letzten ohne Pin', () => {
  // Variante von TITEL_07_12: „Rechnung mit MwSt.“ durch einen echten Titel ersetzt, letzter Titel fest an 3
  const titel = TITEL_07_12.map(x => (x.text === 'Rechnung mit MwSt.' ? { text: 'Monteurwohnungen Heilbronn' } :
    x.text === 'Ab 2 Personen' ? { ...x, pinnedField: 'HEADLINE_3' } : x));
  const t = stadt_baue_texte({ id: '4', responsiveSearchAd: { headlines: titel, descriptions: TEXTE_07_12 } }, STAEDTE.Heilbronn)
    .adOperation.update.responsiveSearchAd.headlines;
  assert.equal(t.length, 15);
  assert.equal(t.find(x => x.text === 'Ab 2 Personen').pinnedField, 'HEADLINE_3');
  assert.ok(!t.some(x => x.text === 'Eigene Küche & Bad')); // letzter ohne Pin fällt weg
  const alleFest = titel.map((x, i) => ({ text: x.text, pinnedField: "HEADLINE_3" })); // Pins an 1/2 gibt das Skript frei, daher alle an 3
  assert.equal(stadt_baue_texte({ id: '5', responsiveSearchAd: { headlines: alleFest, descriptions: TEXTE_07_12 } }, STAEDTE.Heilbronn), null);
});

test('Titel stimmen, nur Pins fehlen -> trotzdem ändern; ohne ID oder ohne Anzeige -> nichts', () => {
  const ziel = stadt_baue_texte(ANZEIGEN[0].ad, STAEDTE.Heilbronn).adOperation.update.responsiveSearchAd;
  const ohnePins = { headlines: ziel.headlines.map(x => ({ text: x.text })), descriptions: ziel.descriptions };
  assert.ok(stadt_baue_texte({ id: '6', responsiveSearchAd: ohnePins }, STAEDTE.Heilbronn));
  assert.equal(stadt_baue_texte({ id: '7' }, STAEDTE.Heilbronn), null);
  assert.equal(stadt_baue_texte({ responsiveSearchAd: ohnePins }, STAEDTE.Heilbronn), null);
});

test('Links und Preise anderer Gruppen zählen nicht für Heilbronn', () => {
  const fremd = `${K}/adGroups/111`;
  const links = [...STAEDTE.Heilbronn.sitelinks.map(s => ({ gruppe: fremd, art: 'SITELINK', text: s.text })), { gruppe: fremd, art: 'PRICE' }];
  const plan = stadt_baue_plan({ ...STAND, links }).filter(o => o.adGroupAssetOperation).map(o => o.adGroupAssetOperation.create);
  for (const a of ANZEIGEN) {
    assert.equal(plan.filter(l => l.adGroup === a.gruppeRes && l.fieldType === 'SITELINK').length, 4);
    assert.equal(plan.filter(l => l.adGroup === a.gruppeRes && l.fieldType === 'PRICE').length, 1);
  }
});

test('Secrets: beide nötig, sonst Abbruch; Profil-Abgleich fehlt -> null', () => {
  assert.throws(() => stadt_pruefe_secrets({ G_ADS_KEY: 'x' }));
  assert.throws(() => stadt_pruefe_secrets({ GCP_SA_KEY: 'x' }));
  assert.doesNotThrow(() => stadt_pruefe_secrets({ G_ADS_KEY: 'x', GCP_SA_KEY: 'y' }));
  assert.equal(stadt_sync_id([{ assetSet: { type: 'LOCATION_SYNC', id: '9107385396' } }]), '9107385396'); // Lauf „extras“ 07.12.
  assert.equal(stadt_sync_id([{ assetSet: { type: 'PAGE_FEED', id: '1' } }]), null);
  assert.equal(stadt_sync_id(undefined), null);
});

// Inhaber 07.12. (Vorschau „monteurzimmer heilbronn“): unter der Anzeige standen Zusatzlinks Mannheim (L8 Q2 Nr. 16),
// Kaiserslautern (L8 Eisenbahnstr. 51) und alter Wix-Link „Monteurwohnung Pforzheim“ – die 3 hängen am ganzen Konto (Lauf „extras“ 07.12.)
const KONTO_07_12 = [
  { resourceName: `${K}/customerAssets/329532802151~SITELINK`, id: '329532802151' },
  { resourceName: `${K}/customerAssets/329532802154~SITELINK`, id: '329532802154' },
  { resourceName: `${K}/customerAssets/329532802157~SITELINK`, id: '329532802157' }];
const GRUPPEN_07_12 = [['Search', 'Pforzheim', '192140250216'], ['Search', 'Karlsruhe', '199423026181'], ['Search', 'Heidelberg', '203600313778'],
  ['Search', 'Gera', '206189817801'], ['Nähe Pforzheim', 'Nähe Pforzheim', '206189829081'], ['Nähe Karlsruhe', 'Nähe Karlsruhe', '206189826601'],
  ['Nähe Heidelberg', 'Nähe Heidelberg', '204225553884'], ['Nähe Gera', 'Nähe Gera', '206294108047']]
  .map(([kampagne, gruppe, id]) => ({ kampagne, gruppe, gruppeRes: `${K}/adGroups/${id}`, ad: null }));

test('Alltagsfall 07.12.: alte Konto-Links Mannheim/Kaiserslautern/Wix-Pforzheim werden gelöst, andere Konto-Links bleiben', () => {
  const ops = stadt_baue_konto_links([...KONTO_07_12, { resourceName: `${K}/customerAssets/999~SITELINK`, id: '999' }]);
  assert.deepEqual(ops, KONTO_07_12.map(k => ({ customerAssetOperation: { remove: k.resourceName } })));
  assert.deepEqual(ALTE_KONTO_LINKS, ['329532802151', '329532802154', '329532802157']);
  assert.deepEqual(stadt_baue_konto_links([]), []); // zweiter Lauf: schon gelöst
});

// Inhaber 07.12. abends: „Heilbronn alles perfekt – gleich für Pforzheim und alle anderen“, „nimmt immer 14 €“.
// Echte Anzeigen laut Lauf „extras“ 07.12. (Branch claude/ads-alle-staedte): „Pforzheim“ (Search, Anzeige 792916672225) und
// „Karlsruhe“ (Search, 833052975533, 14 Titel); Adressen von a.l8street.com/<stadt>/ am 07.12.
const PF_TITEL = ['Monteurwohnung Pforzheim', 'Pforzheim sofort ab €14 buchen', 'Ab 2 Personen, ab 6 Tagen', 'Monteurwohnung ab 2 Personen',
  'Monteurzimmer Pforzheim ab 2P', 'Monteurunterkunft Pforzheim', 'Ganze Wohnungen ab 2 Pers.', 'Monteurwohnung Pforzheim ab 2P', 'Monteurzimmer ab 2 Personen',
  'Ab 2 Personen - Monteurzimmer', 'Direkt vom Anbieter L8 Street', 'Für Firmen & Bautrupps', 'Rechnung mit MwSt.', '4,4/5 aus über 600 Bewertungen', 'Anfrage per WhatsApp'];
const PF_TEXTE = ['4-8 Einzelbetten, ganze Monteurwohnung mit eigenem Bad und eigener Küche.', 'Mit Parkplatz, Waschmaschine und WLAN. Gesamte Wohnung ohne geteilte Bereiche.',
  'Ab €14 pro Person/Nacht – ganze Wohnung direkt vom Eigentümer, Rechnung mit MwSt.', 'Monteurwohnungen in Pforzheim für Firmen & Bautrupps. Jetzt Angebot anfordern!'];
const KA_TITEL = ['Monteurzimmer Karlsruhe', 'Monteurwohnung Karlsruhe', 'Monteurunterkunft Karlsruhe', 'Ganze Wohnungen ab 2 Pers.', '4–8 Einzelbetten pro Wohnung',
  'Direkt vom Anbieter L8 Street', 'Volle Küche, WLAN & Parkplatz', 'Für Firmen & Bautrupps', 'Schnelles Angebot für Teams', 'Jetzt Angebot anfordern', 'Rechnung mit MwSt.',
  '4,4/5 aus über 600 Bewertungen', 'Anfrage per WhatsApp', 'Self-Check-in mit Türcode'];
const KA_TEXTE = ['Komplette Monteurwohnungen in Karlsruhe für Firmen & Bautrupps. Jetzt Angebot anfordern!', 'Getrennte Einzelbetten, eigene Küche, schnelles WLAN & Rechnung mit ausgewiesener MwSt.',
  'Ganze Wohnung mit eigenem Bad, eigener Küche und Waschmaschine – ohne geteilte Bereiche.', 'Self-Check-in mit Türcode, Parkplatz und WLAN. Ganze Wohnungen ab 2 Personen.'];
// 14-€-Text je Stadt; „im Raum“, wo keine Wohnung in der Stadt selbst liegt (Ludwigsburg 08.12., Heidelberg 13.12.)
const TEXT_14 = (stadt) => ({ Ludwigsburg: 'Ganze Wohnung im Raum Ludwigsburg (Besigheim) – ab 14 € pro Person und Nacht.',
  Heidelberg: 'Ganze Wohnung im Raum Heidelberg (Ketsch, Ladenburg) – ab 14 € pro Person und Nacht.' })[stadt]
  || `Ganze Wohnung in ${stadt} direkt vom Eigentümer – ab 14 € pro Person und Nacht.`;
const echteAd = (id, titel, texte) => ({ id, responsiveSearchAd: { headlines: titel.map(text => ({ text })), descriptions: texte.map(text => ({ text })) } });
const ADRESSEN_07_12 = { Pforzheim: { 'Hohenzollernstraße 35': 'hz35', 'Belremstraße 62': 'bel1', 'Calwer Straße 112': 'cs1' },
  Karlsruhe: { 'Zähringerstraße 49': 'zs49', 'Elsa-Brändström-Str. 13A': 'eb13' },
  Heidelberg: { 'Arndtstraße 5, Ketsch': 'ketsch1', 'An d. Beint 13, Ladenburg': 'ladenburg' }, Gera: { 'Gagarinstraße 123': 'gera4' },
  // Stadtseite a.l8street.com/ludwigsburg/ am 08.12.: Besigheim Friedrichstraße 9 (besigheim0–2), Vaihingen an der Enz Stephanstraße 3 (s3)
  Ludwigsburg: { 'Friedrichstr. 9 Besigheim': 'besigheim0', 'Stephanstr. 3, Vaihingen': 's3' } };

test('Alltagsfall Pforzheim 07.12.: Preis-Titel fest an 1, „Monteurzimmer Pforzheim“ neu und fest an 2, alter „€14“-Titel und MwSt raus', () => {
  const rsa = stadt_baue_texte(echteAd('792916672225', PF_TITEL, PF_TEXTE), STAEDTE.Pforzheim).adOperation.update.responsiveSearchAd;
  assert.deepEqual(rsa.headlines.slice(0, 2), [{ text: 'Ab 14 € pro Person/Nacht', pinnedField: 'HEADLINE_1' }, { text: 'Monteurzimmer Pforzheim', pinnedField: 'HEADLINE_2' }]);
  assert.equal(rsa.headlines.length, 15);
  assert.ok(!rsa.headlines.some(t => /MwSt|€14/.test(t.text)) && rsa.headlines.every(t => t.text.length <= 30));
  assert.equal(rsa.headlines.filter(t => t.text === 'Monteurzimmer Pforzheim').length, 1);
  assert.ok(rsa.headlines.some(t => t.text === 'Monteurzimmer Pforzheim ab 2P')); // ähnlicher Titel bleibt
  const d = rsa.descriptions.map(t => t.text);
  assert.deepEqual(d, [PF_TEXTE[0], PF_TEXTE[1], 'Ganze Wohnung in Pforzheim direkt vom Eigentümer – ab 14 € pro Person und Nacht.', PF_TEXTE[3]]);
  assert.equal(stadt_baue_texte({ id: '1', responsiveSearchAd: rsa }, STAEDTE.Pforzheim), null); // zweiter Lauf
});

test('Alltagsfall Karlsruhe 07.12.: vorhandener Stadt-Titel wird nur angepinnt (nicht doppelt), MwSt-Text wird zum 14-€-Text', () => {
  const rsa = stadt_baue_texte(echteAd('833052975533', KA_TITEL, KA_TEXTE), STAEDTE.Karlsruhe).adOperation.update.responsiveSearchAd;
  assert.deepEqual(rsa.headlines.slice(0, 2), [{ text: 'Ab 14 € pro Person/Nacht', pinnedField: 'HEADLINE_1' }, { text: 'Monteurzimmer Karlsruhe', pinnedField: 'HEADLINE_2' }]);
  assert.equal(rsa.headlines.length, 14); // 14 + Preis − MwSt
  assert.equal(rsa.headlines.filter(t => t.text === 'Monteurzimmer Karlsruhe').length, 1);
  assert.equal(rsa.descriptions[1].text, 'Ganze Wohnung in Karlsruhe direkt vom Eigentümer – ab 14 € pro Person und Nacht.');
  assert.equal(rsa.descriptions.length, 4);
  assert.ok(rsa.descriptions.every(t => t.text.length <= 90 && !/MwSt/.test(t.text)));
});

test('Jede Stadt: immer „Ab 14 €“, eigener Stadt-Titel, 3 Stadt-Links (ohne WhatsApp) + echte Adressen der Stadtseite, alles in Googles Längen', () => {
  assert.deepEqual(Object.keys(STAEDTE), ['Heilbronn', 'Pforzheim', 'Karlsruhe', 'Heidelberg', 'Gera', 'Ludwigsburg']);
  for (const [stadt, pfad] of Object.entries(STADT_PFADE)) {
    const k = STAEDTE[stadt];
    assert.deepEqual(k, stadt_konfig_fuer(stadt));
    assert.equal(k.preisTitel, 'Ab 14 € pro Person/Nacht');
    assert.equal(k.stadtTitel, `Monteurzimmer ${stadt}`);
    assert.deepEqual(k.raus, [`${stadt} sofort ab €14 buchen`]);
    // Ludwigsburg (Besigheim/Vaihingen) und Heidelberg (Ketsch/Ladenburg, Inhaber 13.12.): „im Raum“, nicht „in <Stadt>“
    assert.equal(k.ersetze[`Ganze Wohnung in ${stadt} direkt vom Eigentümer – Rechnung mit MwSt.`], TEXT_14(stadt));
    assert.ok(Object.values(k.ersetze).every(t => t.length <= 90) && k.stadtTitel.length <= 30);
    assert.deepEqual(k.sitelinks.slice(0, 3), stadt_links_fuer(stadt, pfad));
    assert.equal(k.sitelinks[0].text, stadt === 'Ludwigsburg' ? 'Wohnungen bei Ludwigsburg' : `Wohnungen in ${stadt}`);
    assert.ok(k.sitelinks.every(l => l.url.startsWith('https://www.l8street.com/')), stadt); // Google 08.12.: Ziel nur eigene Website
    assert.deepEqual(Object.fromEntries(k.sitelinks.slice(3).map(l => [l.text, l.url])),
      Object.fromEntries(Object.entries(ADRESSEN_07_12[stadt]).map(([text, kuerzel]) => [text, `https://www.l8street.com/a/${kuerzel}/`])));
    assert.ok(k.sitelinks.every(l => l.text.length <= 25), stadt);
    assert.deepEqual(k.maps, { Pforzheim: ['3152288481461488190', '-401911574759704045'], Ludwigsburg: ['3195210641965441869'] }[stadt] || []); // nur vom Inhaber genannte Einträge
    assert.equal(k.preisMicros, '14000000');
    assert.equal(k.preisText, 'Pro Person, ab 2 Personen');
  }
  assert.deepEqual(STAEDTE.Pforzheim.preise.map(p => p.header), ['Hohenzollernstraße 35', 'Belremstraße 62', 'Calwer Straße 112']);
  for (const stadt of ['Karlsruhe', 'Heidelberg', 'Gera', 'Ludwigsburg']) assert.deepEqual(STAEDTE[stadt].preise, [], stadt); // unter 3 Adressen kein Preis-Block
});

test('Alltagsfall Plan 07.12.: 4 Städte bekommen Adress-Links nur zur eigenen Stadt, Preise nur Pforzheim, keine Standort-Gruppe geraten', () => {
  const pf = { ...GRUPPEN_07_12[0], ad: echteAd('792916672225', PF_TITEL, PF_TEXTE) }, ka = { ...GRUPPEN_07_12[1], ad: echteAd('833052975533', KA_TITEL, KA_TEXTE) };
  const anzeigen = [...ANZEIGEN, pf, ka, ...GRUPPEN_07_12.slice(2)];
  const da = GRUPPEN_07_12.flatMap(g => stadt_links_fuer('x', 'x').map(l => ({ gruppe: g.gruppeRes, art: 'SITELINK', text: l.text.replace('x', g.gruppe.replace('Nähe ', '')) }))); // seit PR #46 live
  const plan = stadt_baue_plan({ ...STAND, anzeigen, links: da, kontoLinks: KONTO_07_12 });
  const assets = Object.fromEntries(plan.filter(o => o.assetOperation?.create).map(o => [o.assetOperation.create.resourceName, o.assetOperation.create]));
  for (const g of GRUPPEN_07_12) {
    const stadt = g.gruppe.replace('Nähe ', '');
    const neu = plan.filter(o => o.adGroupAssetOperation?.create?.adGroup === g.gruppeRes).map(o => ({ art: o.adGroupAssetOperation.create.fieldType, ...assets[o.adGroupAssetOperation.create.asset] }));
    const links = neu.filter(n => n.art === 'SITELINK');
    assert.deepEqual(links.map(l => l.sitelinkAsset.linkText), Object.keys(ADRESSEN_07_12[stadt]), g.gruppe);
    assert.deepEqual(links.map(l => l.finalUrls[0]), Object.values(ADRESSEN_07_12[stadt]).map(k => `https://www.l8street.com/a/${k}/`), g.gruppe);
    const andere = Object.keys(STADT_PFADE).filter(s => s !== stadt).concat(['Heilbronn', 'Mannheim', 'Kaiserslautern']);
    assert.ok(!links.some(l => andere.some(s => l.sitelinkAsset.linkText.includes(s))), g.gruppe);
    const preise = neu.filter(n => n.art === 'PRICE');
    assert.equal(preise.length, stadt === 'Pforzheim' ? 1 : 0, g.gruppe);
    preise.forEach(p => {
      assert.deepEqual(p.priceAsset.priceOfferings.map(a => [a.header, a.finalUrl, a.price.amountMicros, a.description]),
        Object.entries(ADRESSEN_07_12.Pforzheim).map(([h, k]) => [h, `https://www.l8street.com/a/${k}/`, '14000000', 'Pro Person, ab 2 Personen']));
    });
  }
  assert.deepEqual(plan.filter(o => o.adOperation).map(o => o.adOperation.update.resourceName.split('/').pop()).sort(), ['792916672225', '833052975533', '833849338314', '833849339451']);
  assert.deepEqual(plan.filter(o => o.assetSetOperation).map(o => o.assetSetOperation.create.name), ['L8 Heilbronn Standorte', 'L8 Pforzheim Standorte']); // Karlsruhe/Heidelberg/Gera: nichts geraten
  assert.deepEqual(plan.filter(o => o.adGroupAssetSetOperation).map(o => o.adGroupAssetSetOperation.create.adGroup).sort(),
    [...ANZEIGEN, ...GRUPPEN_07_12.filter(g => g.gruppe.endsWith('Pforzheim'))].map(a => a.gruppeRes).sort());
  assert.equal(plan.filter(o => o.customerAssetOperation).length, 3);
  // zweiter Lauf: Adress-Links und Preis schon da, Anzeigen schon umgestellt -> für die 4 Städte nichts mehr
  const fertig = [pf, ka].map(a => ({ ...a, ad: { id: a.ad.id, responsiveSearchAd: stadt_baue_texte(a.ad, STAEDTE[a.gruppe]).adOperation.update.responsiveSearchAd } }));
  const alle = GRUPPEN_07_12.flatMap(g => [...STAEDTE[g.gruppe.replace('Nähe ', '')].sitelinks.map(l => ({ gruppe: g.gruppeRes, art: 'SITELINK', text: l.text })), { gruppe: g.gruppeRes, art: 'PRICE' }]);
  const pfSet = `${K}/assetSets/88`, pfGruppen = GRUPPEN_07_12.filter(g => g.gruppe.endsWith('Pforzheim'));
  assert.deepEqual(stadt_baue_plan({ ...STAND, anzeigen: [...fertig, ...GRUPPEN_07_12.slice(2)], links: alle, preisAssets: [], kontoLinks: [],
    sets: { 'L8 Pforzheim Standorte': pfSet },
    setLinks: pfGruppen.map(g => `${g.gruppeRes}|${pfSet}`) }), []);
});

test('Preis-Block und Standort-Gruppe: unter 3 Adressen bzw. ohne belegte Maps-Einträge entsteht nichts', () => {
  const gera = GRUPPEN_07_12.filter(g => g.gruppe.endsWith('Gera'));
  const plan = stadt_baue_plan({ ...STAND, anzeigen: gera, links: [], preisAssets: [] });
  assert.equal(plan.filter(o => o.assetOperation?.create?.priceAsset || o.assetSetOperation || o.adGroupAssetSetOperation).length, 0);
  assert.equal(plan.filter(o => o.adGroupAssetOperation).length, 8); // je Gruppe 3 Stadt-Links + Gagarinstraße 123
  const zwei = { ...STAEDTE.Pforzheim, preise: STAEDTE.Pforzheim.preise.slice(0, 2) }; // Grenze: 2 Adressen reichen Google nicht
  const pfGruppe = GRUPPEN_07_12[0].gruppeRes;
  const linksDa = STAEDTE.Pforzheim.sitelinks.map(l => ({ gruppe: pfGruppe, art: 'SITELINK', text: l.text }));
  assert.equal(stadt_baue_plan({ ...STAND, anzeigen: [GRUPPEN_07_12[0]], links: linksDa, preisAssets: [] }).filter(o => o.assetOperation?.create?.priceAsset).length, 1);
  assert.deepEqual(stadt_baue_preise(pfGruppe, zwei, [], { n: 0 }), []);
  assert.equal(stadt_baue_preise(pfGruppe, STAEDTE.Pforzheim, [], { n: 0 }).length, 2);
});

// Vorschau Inhaber 07.12. inkognito („monteurzimmer heilbronn“): trotz eigener Heilbronn-Links erschienen Links der Kampagne „Search“
// (2-Zimmer cs3 = Pforzheim). Stand der Kampagne laut Lauf „extras“ 07.12.: 5 Zusatzlinks.
const SEARCH_LINKS_07_12 = [['443668737352', 'Wohnungen in Pforzheim'], ['443668737370', 'Wohnungen in Karlsruhe'], ['446731478296', 'Angebot anfordern'],
  ['446802788787', '4-Zimmer Monteurwohnung'], ['446802848040', '2-Zimmer Monteurwohnung']]
  .map(([id]) => ({ id, resourceName: `${K}/campaignAssets/23468824534~${id}~SITELINK` }));

test('Alltagsfall 07.12.: Stadt-Links der Kampagne „Search“ werden gelöst, „Angebot anfordern“ bleibt; zweiter Lauf ändert nichts', () => {
  const ops = stadt_baue_kampagnen_links(SEARCH_LINKS_07_12);
  assert.deepEqual(ops.map(o => o.campaignAssetOperation.remove.split('~')[1]), ['443668737352', '443668737370', '446802788787', '446802848040']);
  assert.deepEqual(ALTE_KAMPAGNEN_LINKS, ['443668737352', '443668737370', '446802788787', '446802848040']);
  assert.deepEqual(stadt_baue_kampagnen_links(SEARCH_LINKS_07_12.filter(l => l.id === '446731478296')), []);
  assert.deepEqual(stadt_baue_kampagnen_links(undefined), []);
  const plan = stadt_baue_plan({ ...STAND, kampagnenLinks: SEARCH_LINKS_07_12 });
  assert.equal(plan.filter(o => o.campaignAssetOperation).length, 4);
});

// Copilot-Review #49: auch die übrigen sechs Gruppen mit ihren echten Anzeigen prüfen (Lauf „extras“ 07.12., Branch claude/ads-alle-staedte).
// Heidelberg, Gera und „Nähe Pforzheim“ haben dieselben 15 Titel/3 Texte wie Heilbronn vor der Umstellung (nur der Ortsname anders),
// „Nähe Karlsruhe“ die Karlsruhe-Titel plus „Ganze Wohnung für Monteure“.
const wie = (stadt, liste) => liste.map(t => t.text.replace(/Heilbronn/g, stadt));
const UEBRIGE_07_12 = [['Heidelberg', 'Search', '203600313778', '833588240573'], ['Heidelberg', 'Nähe Heidelberg', '204225553884', '833452555863'],
  ['Gera', 'Search', '206189817801', '833588240111'], ['Gera', 'Nähe Gera', '206294108047', '833588241329'], ['Pforzheim', 'Nähe Pforzheim', '206189829081', '833452556298']]
  .map(([stadt, kampagne, gruppe, id]) => ({ stadt, kampagne, gruppe: kampagne === 'Search' ? stadt : kampagne, gruppeRes: `${K}/adGroups/${gruppe}`,
    ad: echteAd(id, wie(stadt, TITEL_07_12), wie(stadt, TEXTE_07_12)) }))
  .concat([{ stadt: 'Karlsruhe', kampagne: 'Nähe Karlsruhe', gruppe: 'Nähe Karlsruhe', gruppeRes: `${K}/adGroups/206189826601`,
    ad: echteAd('833452556070', [...KA_TITEL, 'Ganze Wohnung für Monteure'], KA_TEXTE) }]);

test('Alltagsfall übrige sechs Gruppen 07.12.: Preis an 1, Stadt an 2, 14-€-Text, MwSt raus; zweiter Lauf ändert nichts', () => {
  const plan = stadt_baue_plan({ ...STAND, anzeigen: UEBRIGE_07_12, preisAssets: [] });
  const neu = Object.fromEntries(plan.filter(o => o.adOperation).map(o => [o.adOperation.update.resourceName.split('/').pop(), o.adOperation.update.responsiveSearchAd]));
  assert.deepEqual(Object.keys(neu).sort(), UEBRIGE_07_12.map(a => a.ad.id).sort());
  for (const a of UEBRIGE_07_12) {
    const rsa = neu[a.ad.id];
    assert.deepEqual(rsa.headlines.slice(0, 2), [{ text: 'Ab 14 € pro Person/Nacht', pinnedField: 'HEADLINE_1' }, { text: `Monteurzimmer ${a.stadt}`, pinnedField: 'HEADLINE_2' }], a.gruppe);
    assert.equal(rsa.headlines.length, 15, a.gruppe); // 15 + Preis − MwSt
    assert.equal(rsa.headlines.filter(t => t.pinnedField).length, 2, a.gruppe);
    assert.ok(rsa.headlines.every(t => t.text.length <= 30 && !/MwSt/.test(t.text)), a.gruppe);
    const texte = rsa.descriptions.map(t => t.text);
    assert.equal(texte.filter(t => t === TEXT_14(a.stadt)).length, 1, a.gruppe);
    assert.equal(texte.length, a.ad.responsiveSearchAd.descriptions.length, a.gruppe);
    assert.ok(texte.every(t => t.length <= 90 && !/MwSt/.test(t)), a.gruppe);
  }
  const fertig = UEBRIGE_07_12.map(a => ({ ...a, ad: { id: a.ad.id, responsiveSearchAd: neu[a.ad.id] } }));
  const links = fertig.flatMap(a => STAEDTE[a.stadt].sitelinks.map(l => ({ gruppe: a.gruppeRes, art: 'SITELINK', text: l.text })).concat([{ gruppe: a.gruppeRes, art: 'PRICE' }]));
  // nur noch die Maps-Gruppe der Gruppe „Nähe Pforzheim“ (seit 08.12.) ist offen, an Anzeigen/Links/Preisen nichts mehr
  assert.ok(stadt_baue_plan({ ...STAND, anzeigen: fertig, links, preisAssets: [] }).every(o => o.assetSetOperation || o.adGroupAssetSetOperation));
  assert.deepEqual(stadt_baue_plan({ ...STAND, anzeigen: fertig, links, preisAssets: [], orte: [] }), []);
});

// Inhaber 08.12. („vorsichtig, damit wir nicht gesperrt werden“): Google-Mail „Richtlinienverstöße (2)“, Richtlinie „Abweichendes Ziel“.
// Lauf „extras“ 08.12.: abgelehnt (DESTINATION_MISMATCH) sind die Zusatzlinks 446756163553 und 446756702281 „Anfrage per WhatsApp“ -> https://wa.me/4917684801295.
const WA_08_12 = [['446756163553', '192140250216'], ['446756702281', '206189829081']]
  .map(([id, gruppe]) => ({ gruppe: `${K}/adGroups/${gruppe}`, art: 'SITELINK', text: 'Anfrage per WhatsApp', id, resourceName: `${K}/adGroupAssets/${gruppe}~${id}~SITELINK` }));

test('Alltagsfall 08.12.: abgelehnte WhatsApp-Zusatzlinks werden von den Gruppen gelöst, andere Links bleiben, kein neuer Link führt zu wa.me', () => {
  assert.deepEqual(ABGELEHNTE_LINKS, ['446756163553', '446756702281']);
  const andere = [{ gruppe: WA_08_12[0].gruppe, art: 'SITELINK', text: 'Angebot anfordern', id: '446756163550', resourceName: `${K}/adGroupAssets/192140250216~446756163550~SITELINK` },
    { gruppe: WA_08_12[0].gruppe, art: 'PRICE', id: '446756163553', resourceName: `${K}/adGroupAssets/192140250216~446756163553~PRICE` }, // gleiche ID, andere Art: bleibt
    { gruppe: WA_08_12[0].gruppe, art: 'SITELINK', text: 'Anfrage per WhatsApp', id: '446756163553' }]; // ohne Verknüpfungsnamen: nichts raten
  assert.deepEqual(stadt_baue_abgelehnte_links([...WA_08_12, ...andere]), WA_08_12.map(l => ({ adGroupAssetOperation: { remove: l.resourceName } })));
  assert.deepEqual(stadt_baue_abgelehnte_links(andere), []);
  // Vorschau 08.12.: derselbe Link hängt mit anderer Asset-ID noch an 6 Gruppen (z. B. „Karlsruhe“ 199423026181) -> über das Ziel wa.me erkannt
  const ka = { gruppe: `${K}/adGroups/199423026181`, art: 'SITELINK', text: 'Anfrage per WhatsApp', id: '446756163999', url: 'https://wa.me/4917684801295', resourceName: `${K}/adGroupAssets/199423026181~446756163999~SITELINK` };
  const eigene = { ...ka, text: 'Angebot anfordern', id: '446756164000', url: 'https://www.l8street.com/karlsruhe/#angebot', resourceName: `${K}/adGroupAssets/199423026181~446756164000~SITELINK` };
  assert.deepEqual(stadt_baue_abgelehnte_links([ka, eigene, { ...ka, art: 'PRICE' }, { ...eigene, url: 'https://www.l8street.com/?von=https://wa.me/1' }]), [{ adGroupAssetOperation: { remove: ka.resourceName } }]);
  assert.deepEqual(stadt_baue_abgelehnte_links(undefined), []);
  const plan = stadt_baue_plan({ ...STAND, anzeigen: GRUPPEN_07_12, links: WA_08_12, preisAssets: [] });
  assert.deepEqual(plan.filter(o => o.adGroupAssetOperation?.remove).map(o => o.adGroupAssetOperation.remove), WA_08_12.map(l => l.resourceName));
  const neu = plan.filter(o => o.assetOperation?.create?.sitelinkAsset).map(o => o.assetOperation.create);
  assert.ok(neu.length > 0 && neu.every(a => a.finalUrls[0].startsWith('https://www.l8street.com/') && !/whatsapp/i.test(a.sitelinkAsset.linkText)));
  assert.equal(stadt_baue_plan({ ...STAND, anzeigen: [], links: [], preisAssets: [] }).filter(o => o.adGroupAssetOperation?.remove).length, 0); // zweiter Lauf: schon gelöst
});

// Lauf „extras“ 08.12.: „L8 Heilbronn Standorte“ = assetSets/9144669294 mit Keilstraße 15 + Großgartacher Str. 21, hängt an beiden Heilbronn-Gruppen.
// Inhaber 08.12. (Maps-Links): Pforzheim = Kaiser-Friedrich-Straße 131 + Bahnhofstraße 64 Birkenfeld; Besigheim nicht zu Heilbronn („lieber als Ludwigsburg“).
test('Maps 08.12.: Pforzheim bekommt eine Gruppe mit 2 Einträgen an beiden Pforzheim-Gruppen, Heilbronn bleibt unberührt (ohne Besigheim)', () => {
  const hbSet = `${K}/assetSets/9144669294`, pf = GRUPPEN_07_12.filter(g => g.gruppe.endsWith('Pforzheim'));
  const stand = { ...STAND, anzeigen: [...ANZEIGEN, ...pf], sets: { 'L8 Heilbronn Standorte': hbSet }, setLinks: ANZEIGEN.map(a => `${a.gruppeRes}|${hbSet}`) };
  const plan = stadt_baue_plan(stand), sets = plan.filter(o => o.assetSetOperation).map(o => o.assetSetOperation);
  assert.equal(sets.length, 1);
  assert.ok(sets[0].create && !sets[0].update && sets[0].create.type === 'BUSINESS_PROFILE_DYNAMIC_LOCATION_GROUP' && sets[0].create.locationGroupParentAssetSetId === '9107385396');
  assert.equal(sets[0].create.name, 'L8 Pforzheim Standorte');
  assert.deepEqual(sets[0].create.businessProfileLocationGroup.dynamicBusinessProfileLocationGroupFilter.listingIdFilters, ['3152288481461488190', '-401911574759704045']);
  assert.ok(!JSON.stringify(plan).includes('3195210641965441869')); // Besigheim hängt an keiner Anzeige
  const neu = plan.filter(o => o.adGroupAssetSetOperation).map(o => o.adGroupAssetSetOperation.create);
  assert.deepEqual(neu.map(o => o.adGroup).sort(), pf.map(g => g.gruppeRes).sort()); // Heilbronn wird nicht neu verknüpft
  assert.ok(neu.every(o => o.assetSet === sets[0].create.resourceName));
  // zweiter Lauf: Gruppe da und verknüpft -> keine Standort-Änderung mehr
  const ps = `${K}/assetSets/92`;
  const fertig = { ...stand, sets: { ...stand.sets, 'L8 Pforzheim Standorte': ps }, setLinks: [...stand.setLinks, ...pf.map(g => `${g.gruppeRes}|${ps}`)] };
  assert.ok(!stadt_baue_plan(fertig).some(o => o.assetSetOperation || o.adGroupAssetSetOperation));
  // ein Pforzheim-Eintrag fehlt im Konto -> nichts raten
  assert.ok(!stadt_baue_plan({ ...stand, orte: ORTE.filter(id => id !== '-401911574759704045') }).some(o => o.assetSetOperation));
});

// Inhaber 08.12.: Werbung Ludwigsburg mit Maps-Eintrag Besigheim. Die Anzeige legt gads_standorte aus der Karlsruhe-Vorlage an
// (Texte wie im Test dort: „… Rechnung mit MwSt.“ als Grund-Text); dieser Lauf stellt sie direkt danach auf „Ab 14 €“ um.
test('Alltagsfall Ludwigsburg 08.12.: neue Anzeige bekommt Preis an 1, Stadt an 2, „im Raum Ludwigsburg (Besigheim)“, Links Besigheim/Vaihingen, Maps Besigheim', () => {
  const titel = ['Monteurzimmer Ludwigsburg', 'Monteurwohnung Ludwigsburg', 'Monteurunterkunft Ludwigsburg', 'Ganze Wohnungen ab 2 Pers.', 'Rechnung mit MwSt.', 'Ab 2 Personen'];
  const texte = ['Komplette Monteurwohnungen in Ludwigsburg für Firmen & Bautrupps. Jetzt Angebot anfordern!', 'Ganze Wohnung in Ludwigsburg direkt vom Eigentümer – Rechnung mit MwSt.',
    'Eigene Küche & Bad, ab 2 Personen. Freie Wohnungen ansehen und unverbindlich anfragen.'];
  const lb = [{ kampagne: 'Search', gruppe: 'Ludwigsburg', gruppeRes: `${K}/adGroups/901`, ad: echteAd('9001', titel, texte) },
    { kampagne: 'Nähe Ludwigsburg', gruppe: 'Nähe Ludwigsburg', gruppeRes: `${K}/adGroups/902`, ad: echteAd('9002', titel, texte) }];
  const plan = stadt_baue_plan({ ...STAND, anzeigen: lb, preisAssets: [] });
  const ads = plan.filter(o => o.adOperation).map(o => o.adOperation.update.responsiveSearchAd);
  assert.equal(ads.length, 2);
  for (const rsa of ads) {
    assert.deepEqual(rsa.headlines.slice(0, 2), [{ text: 'Ab 14 € pro Person/Nacht', pinnedField: 'HEADLINE_1' }, { text: 'Monteurzimmer Ludwigsburg', pinnedField: 'HEADLINE_2' }]);
    assert.ok(!rsa.headlines.some(t => /MwSt/.test(t.text)) && rsa.headlines.filter(t => t.text === 'Monteurzimmer Ludwigsburg').length === 1);
    assert.deepEqual(rsa.descriptions.map(t => t.text), ['Komplette Monteurwohnungen im Raum Ludwigsburg für Firmen & Bautrupps. Jetzt anfragen!',
      'Ganze Wohnung im Raum Ludwigsburg (Besigheim) – ab 14 € pro Person und Nacht.', texte[2]]);
    assert.ok(!rsa.descriptions.some(t => / in Ludwigsburg/.test(t.text)) && rsa.descriptions.every(t => t.text.length <= 90)); // keine Wohnung liegt in Ludwigsburg selbst
  }
  const links = plan.filter(o => o.assetOperation?.create?.sitelinkAsset).map(o => o.assetOperation.create);
  assert.deepEqual([...new Set(links.map(a => `${a.sitelinkAsset.linkText} -> ${a.finalUrls[0]}`))], ['Wohnungen bei Ludwigsburg -> https://www.l8street.com/ludwigsburg/', // „bei“: keine Wohnung liegt in Ludwigsburg selbst
    'Angebot anfordern -> https://www.l8street.com/ludwigsburg/#angebot', 'Alle Standorte -> https://www.l8street.com/', 'Friedrichstr. 9 Besigheim -> https://www.l8street.com/a/besigheim0/',
    'Stephanstr. 3, Vaihingen -> https://www.l8street.com/a/s3/']);
  assert.equal(plan.filter(o => o.assetOperation?.create?.priceAsset).length, 0); // nur 2 Adressen -> kein Preis-Block
  const set = plan.filter(o => o.assetSetOperation).map(o => o.assetSetOperation.create);
  assert.deepEqual(set.map(c => [c.name, c.businessProfileLocationGroup.dynamicBusinessProfileLocationGroupFilter.listingIdFilters]), [['L8 Ludwigsburg Standorte', ['3195210641965441869']]]);
  assert.deepEqual(plan.filter(o => o.adGroupAssetSetOperation).map(o => o.adGroupAssetSetOperation.create.adGroup).sort(), lb.map(a => a.gruppeRes).sort());
  // Besigheim-Eintrag hängt an keiner Heilbronn-Gruppe
  assert.ok(!JSON.stringify(stadt_baue_plan({ ...STAND, preisAssets: [] })).includes('3195210641965441869'));
});

// Inhaber 13.12. (Vorschau #57 KRITISCH): Heidelberg-Wohnungen liegen in Ketsch und Ladenburg -> „im Raum Heidelberg“ wie Ludwigsburg.
// Texte wie live seit 07.12. (Vorlage Karlsruhe, schon „ab 14 €“); Gruppen „Search Heidelberg › Heidelberg“ und „Nähe Heidelberg“.
test('Alltagsfall Heidelberg 13.12.: Texte sagen „im Raum Heidelberg (Ketsch, Ladenburg)“, zweiter Lauf ändert nichts', () => {
  const titel = ['Ab 14 € pro Person/Nacht', 'Monteurzimmer Heidelberg', 'Monteurwohnung Heidelberg', 'Ganze Wohnungen ab 2 Pers.'];
  const texte = ['Komplette Monteurwohnungen in Heidelberg für Firmen & Bautrupps. Jetzt Angebot anfordern!',
    'Ganze Wohnung in Heidelberg direkt vom Eigentümer – ab 14 € pro Person und Nacht.', 'Self-Check-in mit Türcode, Parkplatz und WLAN. Ganze Wohnungen ab 2 Personen.'];
  const ad = (id) => { const a = echteAd(id, titel, texte); a.responsiveSearchAd.headlines[0].pinnedField = 'HEADLINE_1'; a.responsiveSearchAd.headlines[1].pinnedField = 'HEADLINE_2'; return a; };
  const hd = [{ kampagne: 'Search Heidelberg', gruppe: 'Heidelberg', gruppeRes: `${K}/adGroups/911`, ad: ad('9111') },
    { kampagne: 'Nähe Heidelberg', gruppe: 'Nähe Heidelberg', gruppeRes: `${K}/adGroups/912`, ad: ad('9112') }];
  const ads = stadt_baue_plan({ ...STAND, anzeigen: hd, preisAssets: [] }).filter(o => o.adOperation).map(o => o.adOperation.update.responsiveSearchAd);
  assert.equal(ads.length, 2);
  for (const rsa of ads) {
    assert.deepEqual(rsa.descriptions.map(t => t.text), ['Komplette Monteurwohnungen im Raum Heidelberg für Firmen & Bautrupps. Jetzt anfragen!',
      'Ganze Wohnung im Raum Heidelberg (Ketsch, Ladenburg) – ab 14 € pro Person und Nacht.', texte[2]]);
    assert.ok(!rsa.descriptions.some(t => / in Heidelberg/.test(t.text)) && rsa.descriptions.every(t => t.text.length <= 90));
  }
  const fertig = hd.map(a => ({ ...a, ad: { ...a.ad, responsiveSearchAd: ads[0] } }));
  assert.equal(stadt_baue_plan({ ...STAND, anzeigen: fertig, preisAssets: [] }).filter(o => o.adOperation).length, 0);
});

// Google-Mail 14.12.2026 („Assets (1) betroffen“, Richtlinienmanager): Bild 317931021485 an der Kampagne „Search“ (23468824534)
// abgelehnt – „Image extensions text or graphic overlay“. Nur dieses Bild lösen; andere Bilder und Links der Kampagne bleiben.
test('Alltagsfall 14.12.: abgelehntes Bild 317931021485 wird von „Search“ gelöst, „Angebot anfordern“ und andere Bilder bleiben', () => {
  const bild = (id) => ({ id, resourceName: `${K}/campaignAssets/23468824534~${id}~AD_IMAGE` });
  const stand = [bild('317931021485'), bild('317931021999'), { id: '446731478296', resourceName: `${K}/campaignAssets/23468824534~446731478296~SITELINK` }];
  assert.deepEqual(ABGELEHNTE_BILDER, ['317931021485']);
  assert.deepEqual(stadt_baue_kampagnen_links(stand), [{ campaignAssetOperation: { remove: `${K}/campaignAssets/23468824534~317931021485~AD_IMAGE` } }]);
  assert.deepEqual(stadt_baue_kampagnen_links(stand.slice(1)), []); // zweiter Lauf: schon gelöst -> nichts
});
