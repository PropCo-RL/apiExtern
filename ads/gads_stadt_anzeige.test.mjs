// Goldene Fälle für gads_stadt_anzeige.mjs (reine Logik, ohne Netzwerk)
// Echter Stand 07.12.2026 (Lauf „extras“ auf Branch claude/ads-heilbronn-standort-links): Anzeigen „Heilbronn“
// (Search, Anzeige 833849338314) und „Nähe Heilbronn“ (833849339451) mit 15 Titeln ohne Pins, darunter „Rechnung mit MwSt.“;
// Preis-Asset 419640558240 der Kampagne „Search“ mit „Min. 3 Personen“; Vorschau des Inhabers zeigte Göppingen/Pforzheim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STAEDTE, NUR_LINKS, ALTE_KONTO_LINKS, ALTE_KAMPAGNEN_LINKS, stadt_baue_kampagnen_links, stadt_baue_konto_links, stadt_baue_plan, stadt_baue_texte, stadt_baue_personen_preis, stadt_gruppen, stadt_echte_namen, stadt_pruefe_secrets, stadt_sync_id } from './gads_stadt_anzeige.mjs';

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
const ORTE = ['-6549469746701656281', '395575086086628346', '33684312793750643', '1887636473256275880']; // Auszug der 15 Listing-IDs 07.12.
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
  assert.ok(sitelinks.every(s => s.sitelinkAsset.linkText.length <= 25 && s.finalUrls[0].startsWith('https://a.l8street.com/')));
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

test('Alltagsfall 07.12.: Pforzheim, Karlsruhe, Heidelberg, Gera bekommen je Gruppe 4 eigene Zusatzlinks nur zur eigenen Stadt', () => {
  const plan = stadt_baue_plan({ ...STAND, anzeigen: [...ANZEIGEN, ...GRUPPEN_07_12], kontoLinks: KONTO_07_12 });
  const assets = Object.fromEntries(plan.filter(o => o.assetOperation?.create?.sitelinkAsset).map(o => [o.assetOperation.create.resourceName, o.assetOperation.create]));
  for (const g of GRUPPEN_07_12) {
    const stadt = g.gruppe.replace('Nähe ', ''), pfad = NUR_LINKS[stadt];
    const links = plan.filter(o => o.adGroupAssetOperation?.create?.adGroup === g.gruppeRes).map(o => assets[o.adGroupAssetOperation.create.asset]);
    assert.equal(links.length, 4, g.gruppe);
    assert.ok(links.every(l => l.sitelinkAsset.linkText.length <= 25), g.gruppe);
    assert.equal(new Set(links.map(l => l.finalUrls[0])).size, 4, `${g.gruppe}: Ziele doppelt`);
    assert.ok(links.some(l => l.sitelinkAsset.linkText === `Wohnungen in ${stadt}` && l.finalUrls[0] === `https://a.l8street.com/${pfad}/`));
    const andere = Object.keys(NUR_LINKS).filter(s => s !== stadt).concat(['Heilbronn', 'Mannheim', 'Kaiserslautern']);
    assert.ok(!links.some(l => andere.some(s => l.sitelinkAsset.linkText.includes(s) || l.finalUrls[0].toLowerCase().includes(s.toLowerCase()))), g.gruppe);
  }
  assert.equal(plan.filter(o => o.customerAssetOperation).length, 3);
  const ohne = stadt_baue_plan({ ...STAND, anzeigen: ANZEIGEN, kontoLinks: KONTO_07_12 });
  assert.deepEqual(plan.filter(o => o.adOperation), ohne.filter(o => o.adOperation)); // Anzeigen der vier Städte bleiben unverändert
  assert.equal(plan.filter(o => o.adGroupAssetOperation?.create?.fieldType === 'PRICE' && GRUPPEN_07_12.some(g => g.gruppeRes === o.adGroupAssetOperation.create.adGroup)).length, 0);
  const vorhanden = GRUPPEN_07_12.flatMap(g => plan.filter(o => o.adGroupAssetOperation?.create?.adGroup === g.gruppeRes)
    .map(o => ({ gruppe: g.gruppeRes, art: 'SITELINK', text: assets[o.adGroupAssetOperation.create.asset].sitelinkAsset.linkText })));
  const zweiter = stadt_baue_plan({ ...STAND, anzeigen: GRUPPEN_07_12, links: vorhanden, kontoLinks: [] });
  assert.equal(zweiter.filter(o => o.adGroupAssetOperation || o.customerAssetOperation).length, 0); // zweiter Lauf ändert nichts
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
