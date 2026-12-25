// Goldene Fälle für gads_standorte.mjs (reine Logik, ohne Netzwerk)
import test from 'node:test';
import assert from 'node:assert/strict';
import { STANDORTE, standorte_ersetze_texte, standorte_baue_gruppe, standorte_baue_naehe, standorte_baue_plan, standorte_ordne_search } from './gads_standorte.mjs';

const VORLAGE = {
  headlines: [{ text: 'Monteurwohnung Karlsruhe', pinnedField: 'HEADLINE_1' }, { text: 'Monteurzimmer Ettlingen' }, { text: 'Eigene Küche & Bad' },
    { text: 'Ab 2 Personen' }, { text: 'Anfrage per WhatsApp' }],
  descriptions: [{ text: 'Ganze Wohnung in Karlsruhe direkt vom Eigentümer, Rechnung mit MwSt.' }, { text: 'Self-Check-in mit Türcode, WLAN, Waschmaschine.' },
    { text: 'Für Monteure und Firmen – unverbindlich anfragen.' }]
};
const gera = STANDORTE.find(s => s.stadt === 'Gera');

test('Alltagsfall Texte: Karlsruhe -> Gera, fremde Orte raus, Pins bleiben, Längen eingehalten', () => {
  const t = standorte_ersetze_texte(VORLAGE, 'Gera');
  assert.deepEqual(t.headlines[0], { text: 'Monteurwohnung Gera', pinnedField: 'HEADLINE_1' });
  assert.ok(!t.headlines.some(h => /Ettlingen|Karlsruhe/.test(h.text)));
  assert.equal(t.descriptions[0].text, 'Ganze Wohnung in Gera direkt vom Eigentümer, Rechnung mit MwSt.');
  assert.ok(t.headlines.every(h => h.text.length <= 30) && t.descriptions.every(d => d.text.length <= 90));
  assert.ok(!t.descriptions.some(d => /Türcode|WLAN/.test(d.text))); // Objekt-Aussagen nur für Karlsruhe belegt (Claude-Prüfer #34)
  assert.ok(standorte_ersetze_texte(VORLAGE, 'Karlsruhe').descriptions.some(d => /Türcode/.test(d.text)));
  const knapp = standorte_ersetze_texte({ headlines: [], descriptions: [] }, 'Heidelberg'); // Vorlage leer -> belegbare Grund-Texte reichen
  assert.ok(knapp.headlines.length >= 3 && knapp.descriptions.length >= 2);
  assert.equal(knapp.headlines[0].text, 'Monteurwohnung Heidelberg');
});

test('Alltagsfall Anzeigengruppe Gera in „Search“: Gruppe, Stadt-Suchbegriffe (Wortgruppe), Anzeige mit Stadtseite', () => {
  const zaehler = { n: 0 };
  const ops = standorte_baue_gruppe('customers/1/campaigns/2', gera, VORLAGE, zaehler);
  const gruppe = ops[0].adGroupOperation.create;
  assert.equal(gruppe.name, 'Gera');
  assert.equal(gruppe.campaign, 'customers/1/campaigns/2');
  const keywords = ops.filter(o => o.adGroupCriterionOperation).map(o => o.adGroupCriterionOperation.create.keyword);
  assert.ok(keywords.some(k => k.text === 'monteurzimmer gera' && k.matchType === 'PHRASE'));
  const anzeige = ops.find(o => o.adGroupAdOperation).adGroupAdOperation.create;
  assert.deepEqual(anzeige.ad.finalUrls, ['https://www.l8street.com/gera/']);
  assert.equal(anzeige.adGroup, gruppe.resourceName);
});

test('Alltagsfall „Nähe Gera“: eigene Kampagne, nur Personen im Gebiet, 25 km um Gera, Suchbegriffe ohne Ort, geteiltes Budget', () => {
  const zaehler = { n: 0 };
  const ops = standorte_baue_naehe('customers/1/campaignBudgets/-1', 'customers/1/biddingStrategies/-2', gera, VORLAGE, zaehler);
  const kampagne = ops[0].campaignOperation.create;
  assert.equal(kampagne.name, 'Nähe Gera');
  assert.equal(kampagne.biddingStrategy, 'customers/1/biddingStrategies/-2'); // gemeinsame Strategie statt eigener (geteiltes Budget)
  assert.equal(kampagne.targetSpend, undefined);
  assert.equal(kampagne.geoTargetTypeSetting.positiveGeoTargetType, 'PRESENCE');
  assert.equal(kampagne.networkSettings.targetSearchNetwork, false);
  assert.equal(kampagne.campaignBudget, 'customers/1/campaignBudgets/-1');
  const naehe = ops.map(o => o.campaignCriterionOperation?.create?.proximity).find(Boolean);
  assert.equal(naehe.radius, 25);
  assert.equal(naehe.radiusUnits, 'KILOMETERS');
  const keywords = ops.filter(o => o.adGroupCriterionOperation).map(o => o.adGroupCriterionOperation.create.keyword.text);
  assert.ok(keywords.includes('monteurzimmer in der nähe') && keywords.every(k => !/gera/.test(k)));
});

test('Plan: nichts doppelt anlegen – vorhandene Gruppen/Kampagnen überspringen, gemeinsames Budget (30 €/Tag seit 13.12.) nur einmal', () => {
  const plan = standorte_baue_plan({ kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Pforzheim', 'Karlsruhe'], kampagnen: ['Search'] });
  const namen = plan.filter(o => o.adGroupOperation).map(o => o.adGroupOperation.create.name);
  assert.ok(namen.includes('Gera') && namen.includes('Heidelberg') && !namen.includes('Karlsruhe'));
  const budget = plan.filter(o => o.campaignBudgetOperation?.create?.explicitlyShared); // „Search Heilbronn“ hat ein eigenes (13.12.)
  assert.equal(budget.length, 1);
  assert.equal(budget[0].campaignBudgetOperation.create.amountMicros, '30000000');
  const fertig = standorte_baue_plan({ kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Gera', 'Heidelberg', 'Heilbronn'],
    kampagnen: [...STANDORTE.map(s => `Nähe ${s.stadt}`), 'Search Heilbronn'] });
  assert.deepEqual(fertig.filter(o => o.adGroupOperation).map(o => o.adGroupOperation.create.name), ['Ludwigsburg']); // seit 08.12. fehlt dann nur Ludwigsburg
  assert.equal(standorte_baue_plan({ kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Gera', 'Heidelberg', 'Heilbronn', 'Ludwigsburg'],
    kampagnen: [...STANDORTE.map(s => `Nähe ${s.stadt}`), 'Search Heilbronn'] }).length, 0);
  const ids = plan.map(o => JSON.stringify(o).match(/\/-\d+"/g) || []).flat();
  assert.ok(ids.length > 0);
  const nurGruppen = standorte_baue_plan({ kampagne: 'k', vorlage: VORLAGE, gruppen: [], kampagnen: [...STANDORTE.map(s => `Nähe ${s.stadt}`), 'Search Heilbronn'] });
  assert.equal(nurGruppen.filter(o => o.campaignBudgetOperation).length, 0); // kein Budget ohne neue Kampagne (Claude-Prüfer #34)
});

// Echter Fall: Google-Ads-Kontodiagnose 03.12.2026 (Screenshot Inhaber, Status per API gelesen): die 4 Kampagnen „Nähe …“
// teilen das Budget „Nähe (gemeinsam) …“, haben aber je eigenes „Klicks maximieren“ -> „Aktiv (falsch konfiguriert)“.
// Regel (Google-Hinweis): alle Kampagnen mit gemeinsamem Budget in EINE Portfolio-Gebotsstrategie.
const STAEDTE_03_12 = ['Gera', 'Heidelberg', 'Karlsruhe', 'Pforzheim']; // Stand 03.12. fest (Heilbronn kam erst am 06.12.)
const NAEHE_IST = STAEDTE_03_12.map((s, i) => ({ name: `Nähe ${s}`, resourceName: `customers/1/campaigns/${100 + i}`, biddingStrategy: '' }));
const STAND_03_12 = { kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Pforzheim', 'Karlsruhe', 'Heidelberg', 'Gera'],
  kampagnen: ['Search', ...NAEHE_IST.map(k => k.name)], naehe: NAEHE_IST, strategie: null };
// Heilbronn (ab 06.12. in STANDORTE) und Ludwigsburg (ab 08.12.) als schon vorhanden markieren, damit der Fall nur den Stand vom 03.12. prüft
const OHNE_HEILBRONN = (stand) => ({ ...stand, gruppen: [...stand.gruppen, 'Heilbronn', 'Ludwigsburg'], kampagnen: [...stand.kampagnen, 'Nähe Heilbronn', 'Nähe Ludwigsburg', 'Search Heilbronn'] }); // „Search Heilbronn“ ab 13.12.

test('Echter Fall 03.12.: 4 „Nähe“-Kampagnen falsch konfiguriert -> eine gemeinsame Strategie (max. 12 €/Klick), alle 4 umgestellt', () => {
  const plan = standorte_baue_plan(OHNE_HEILBRONN(STAND_03_12));
  const anlegen = plan.filter(o => o.biddingStrategyOperation);
  assert.equal(anlegen.length, 1);
  const strategie = anlegen[0].biddingStrategyOperation.create;
  assert.equal(strategie.targetSpend.cpcBidCeilingMicros, '12000000');
  const umgestellt = plan.filter(o => o.campaignOperation?.update);
  assert.deepEqual(umgestellt.map(o => o.campaignOperation.update.resourceName).sort(), NAEHE_IST.map(k => k.resourceName).sort());
  assert.ok(umgestellt.every(o => o.campaignOperation.update.biddingStrategy === strategie.resourceName && o.campaignOperation.updateMask === 'bidding_strategy'));
  assert.ok(plan.indexOf(anlegen[0]) < plan.indexOf(umgestellt[0])); // Strategie vor den Kampagnen anlegen
  assert.equal(plan.filter(o => o.campaignBudgetOperation || o.campaignOperation?.create || o.adGroupOperation).length, 0); // Budget/Anzeigen bleiben
});

test('Nach der Umstellung: zweiter Lauf ändert nichts; vorhandene Strategie wird wiederverwendet statt neu angelegt', () => {
  const s = 'customers/1/biddingStrategies/7';
  const fertig = { ...OHNE_HEILBRONN(STAND_03_12), strategie: s, naehe: NAEHE_IST.map(k => ({ ...k, biddingStrategy: s })) };
  assert.equal(standorte_baue_plan(fertig).length, 0);
  const eineFalsch = { ...fertig, naehe: fertig.naehe.map((k, i) => (i === 0 ? { ...k, biddingStrategy: '' } : k)) };
  const plan = standorte_baue_plan(eineFalsch);
  assert.equal(plan.filter(o => o.biddingStrategyOperation).length, 0);
  assert.deepEqual(plan.map(o => o.campaignOperation.update), [{ resourceName: NAEHE_IST[0].resourceName, biddingStrategy: s }]);
  const neu = standorte_baue_plan({ ...fertig, kampagnen: ['Search', 'Search Heilbronn'], naehe: [] }); // neue Kampagnen bekommen direkt die vorhandene Strategie
  assert.ok(neu.filter(o => o.campaignOperation?.create?.name.startsWith('Nähe')).every(o => o.campaignOperation.create.biddingStrategy === s));
});

// Alltagsfall Inhaber 06.12.2026: 5 Wohnungen in Heilbronn leer (Sheet 0.1_API_Calendar, Tab 'cal_advertise') ->
// Heilbronn neu in „Search“ und als „Nähe Heilbronn“ im VORHANDENEN gemeinsamen Budget, das von 30 auf 50 €/Tag steigt.
test('Alltagsfall 06.12.: Heilbronn neu (Search + Nähe) im vorhandenen gemeinsamen Budget, Budget 30 -> 50 €/Tag', () => {
  const s = 'customers/1/biddingStrategies/7', b = 'customers/1/campaignBudgets/9';
  const alt = STANDORTE.filter(x => x.stadt !== 'Heilbronn').map((x, i) => ({ name: `Nähe ${x.stadt}`, resourceName: `customers/1/campaigns/${100 + i}`,
    biddingStrategy: s, campaignBudget: b, budgetBetrag: '30000000' }));
  const stand = { kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Pforzheim', 'Karlsruhe', 'Heidelberg', 'Gera', 'Ludwigsburg'], // Ludwigsburg (08.12.) hier schon da
    kampagnen: ['Search', 'Search Heilbronn', ...alt.map(k => k.name)], naehe: alt, strategie: s }; // „Search Heilbronn“ (13.12.) hier schon da
  const plan = standorte_baue_plan(stand);
  assert.deepEqual(plan.filter(o => o.adGroupOperation).map(o => o.adGroupOperation.create.name), ['Heilbronn', 'Nähe Heilbronn']);
  const kampagne = plan.find(o => o.campaignOperation?.create).campaignOperation.create;
  assert.equal(kampagne.name, 'Nähe Heilbronn');
  assert.equal(kampagne.campaignBudget, b); // kein zweites Budget
  assert.equal(plan.filter(o => o.campaignBudgetOperation?.create).length, 0);
  const umkreis = plan.map(o => o.campaignCriterionOperation?.create).find(c => c?.proximity); // 25 km um Heilbronn (49.1427, 9.2109)
  assert.equal(umkreis.campaign, kampagne.resourceName);
  assert.deepEqual(umkreis.proximity, { radius: 25, radiusUnits: 'KILOMETERS', geoPoint: { latitudeInMicroDegrees: 49142700, longitudeInMicroDegrees: 9210900 } });
  assert.equal(plan.filter(o => o.campaignBudgetOperation?.update).length, 0); // gemeinsamer Topf seit 13.12. wieder 30 €/Tag (06.12.: 30 -> 50)
  const anzeige = plan.filter(o => o.adGroupAdOperation).map(o => o.adGroupAdOperation.create.ad);
  assert.ok(anzeige.every(a => a.finalUrls[0] === 'https://www.l8street.com/heilbronn/'));
  assert.ok(anzeige.every(a => !a.responsiveSearchAd.headlines.some(h => /Karlsruhe|Gera|Pforzheim/.test(h.text))));
  const fertig = { ...stand, gruppen: [...stand.gruppen, 'Heilbronn'], kampagnen: [...stand.kampagnen, 'Nähe Heilbronn'],
    naehe: alt };
  assert.equal(standorte_baue_plan(fertig).length, 0); // zweiter Lauf: nichts doppelt, Budget nicht erneut
});

// Alltagsfall Inhaber 08.12.2026: Maps-Eintrag Besigheim (Friedrichstraße 9) „lieber als Ludwigsburg und dort Werbung starten“.
// Stand laut Lauf „extras“ 08.12.: 5 Städte in „Search“, 5 „Nähe“-Kampagnen im gemeinsamen Budget 16140182382 (50 €/Tag),
// Strategie 12370099821; Vorlage = Karlsruhe-Anzeige 833052975533 wie sie am 08.12. bei Google steht.
const VORLAGE_08_12 = { headlines: [{ text: 'Ab 14 € pro Person/Nacht', pinnedField: 'HEADLINE_1' }, { text: 'Monteurzimmer Karlsruhe', pinnedField: 'HEADLINE_2' }, { text: 'Monteurwohnung Karlsruhe' }, { text: 'Monteurunterkunft Karlsruhe' }, { text: 'Ganze Wohnungen ab 2 Pers.' }, { text: '4–8 Einzelbetten pro Wohnung' }, { text: 'Direkt vom Anbieter L8 Street' }, { text: 'Volle Küche, WLAN & Parkplatz' }, { text: 'Für Firmen & Bautrupps' }, { text: 'Schnelles Angebot für Teams' }, { text: 'Jetzt Angebot anfordern' }, { text: '4,4/5 aus über 600 Bewertungen' }, { text: 'Anfrage per WhatsApp' }, { text: 'Self-Check-in mit Türcode' }],
  descriptions: [{ text: 'Komplette Monteurwohnungen in Karlsruhe für Firmen & Bautrupps. Jetzt Angebot anfordern!' }, { text: 'Ganze Wohnung in Karlsruhe direkt vom Eigentümer – ab 14 € pro Person und Nacht.' }, { text: 'Ganze Wohnung mit eigenem Bad, eigener Küche und Waschmaschine – ohne geteilte Bereiche.' }, { text: 'Self-Check-in mit Türcode, Parkplatz und WLAN. Ganze Wohnungen ab 2 Personen.' }] };
test('Alltagsfall 08.12.: Ludwigsburg neu (Search + „Nähe Ludwigsburg“) im vorhandenen Budget, ohne Budget-Änderung, Texte ohne fremde Stadt', () => {
  const b = 'customers/4086957872/campaignBudgets/16140182382', s = 'customers/4086957872/biddingStrategies/12370099821';
  const alt = ['Heidelberg', 'Karlsruhe', 'Gera', 'Pforzheim', 'Heilbronn'].map((stadt, i) => ({ name: `Nähe ${stadt}`, resourceName: `customers/4086957872/campaigns/${24583156242 + i}`,
    biddingStrategy: s, campaignBudget: stadt === 'Heilbronn' ? 'customers/4086957872/campaignBudgets/1' : b, budgetBetrag: stadt === 'Heilbronn' ? '35000000' : '30000000' })); // Budgets Stand ab 13.12.
  const stand = { kampagne: 'customers/4086957872/campaigns/23468824534', vorlage: VORLAGE_08_12, gruppen: ['Pforzheim', 'Karlsruhe', 'Heidelberg', 'Heilbronn', 'Gera'],
    kampagnen: ['Search', 'Search Heilbronn', ...alt.map(k => k.name)], naehe: alt, strategie: s };
  const plan = standorte_baue_plan(stand);
  assert.deepEqual(plan.filter(o => o.adGroupOperation).map(o => [o.adGroupOperation.create.name, o.adGroupOperation.create.campaign === stand.kampagne]),
    [['Ludwigsburg', true], ['Nähe Ludwigsburg', false]]);
  const neu = plan.filter(o => o.campaignOperation?.create).map(o => o.campaignOperation.create);
  assert.deepEqual(neu.map(k => [k.name, k.campaignBudget, k.biddingStrategy]), [['Nähe Ludwigsburg', b, s]]);
  assert.equal(plan.filter(o => o.campaignBudgetOperation || o.biddingStrategyOperation || o.campaignOperation?.update).length, 0); // Budget bleibt, kein zweites Budget
  const umkreis = plan.map(o => o.campaignCriterionOperation?.create).find(c => c?.proximity); // 25 km um Ludwigsburg (48.8975, 9.1916) – Besigheim liegt darin
  assert.deepEqual(umkreis.proximity, { radius: 25, radiusUnits: 'KILOMETERS', geoPoint: { latitudeInMicroDegrees: 48897500, longitudeInMicroDegrees: 9191600 } });
  const begriffe = plan.filter(o => o.adGroupCriterionOperation).map(o => o.adGroupCriterionOperation.create.keyword.text);
  assert.ok(begriffe.includes('monteurzimmer ludwigsburg') && begriffe.includes('monteurzimmer in der nähe'));
  const anzeigen = plan.filter(o => o.adGroupAdOperation).map(o => o.adGroupAdOperation.create.ad);
  assert.equal(anzeigen.length, 2);
  for (const a of anzeigen) {
    assert.deepEqual(a.finalUrls, ['https://www.l8street.com/ludwigsburg/']);
    const titel = a.responsiveSearchAd.headlines.map(h => h.text), texte = a.responsiveSearchAd.descriptions.map(d => d.text);
    assert.deepEqual(a.responsiveSearchAd.headlines[0], { text: 'Monteurzimmer Ludwigsburg', pinnedField: 'HEADLINE_2' });
    assert.ok(titel.includes('Monteurwohnung Ludwigsburg') && titel.length <= 15 && titel.every(t => t.length <= 30));
    assert.ok(texte.length >= 2 && texte.every(t => t.length <= 90));
    assert.ok(![...titel, ...texte].some(t => /Karlsruhe|Heilbronn|Pforzheim|Gera|Heidelberg|Türcode|Parkplatz|€/.test(t))); // keine fremde Stadt, keine Objekt-Aussagen aus Karlsruhe
  }
  const fertig = { ...stand, gruppen: [...stand.gruppen, 'Ludwigsburg'], kampagnen: [...stand.kampagnen, 'Nähe Ludwigsburg'] };
  assert.equal(standorte_baue_plan(fertig).length, 0); // zweiter Lauf: nichts doppelt
});

// Alltagsfall Inhaber 13.12.2026: Pforzheim/Karlsruhe weniger, Heilbronn stark mehr (viele leere Wohnungen).
// Stand wie 08.12. (Lauf „extras“) plus Ludwigsburg: 6 „Nähe“-Kampagnen im gemeinsamen Budget 16140182382 (50 €/Tag).
// Regel (Inhaber 13.12.): „Nähe Heilbronn“ eigenes Budget 35 €/Tag, gemeinsamer Topf 30 €/Tag; neue Kampagne
// „Search Heilbronn“ mit eigenem Budget 30 €/Tag zusätzlich, „Search“ (60 €/Tag) bleibt unverändert. Inhaber 13.12. (2. Nachricht):
// „Search Heilbronn“ übernimmt Gebiet („Search hat Europa ganz“), Sprache, Hinweise, Preis-Block und Kampagnen-Zusatzlinks von „Search“
// 1:1 – nur den Hinweis „Rechnung mit MwSt.“ nicht („interessiert keinen“).
const SEARCH_VORLAGE = { geoTyp: 'PRESENCE_OR_INTEREST',
  kriterien: [{ location: { geoTargetConstant: 'geoTargetConstants/2276' } }, { location: { geoTargetConstant: 'geoTargetConstants/2040' } },
    { location: { geoTargetConstant: 'geoTargetConstants/2616' }, negative: true }, { language: { languageConstant: 'languageConstants/1001' } }],
  assets: [{ asset: 'customers/4086957872/assets/1', fieldType: 'CALLOUT', text: 'Rechnung mit MwSt' },
    { asset: 'customers/4086957872/assets/2', fieldType: 'CALLOUT', text: 'Eigene Küche & Bad' },
    // Preis-Block und Zusatzlink „Angebot anfordern“: echte Assets von „Search“ (Lauf „extras“ 13.12.); Hinweis-Texte aus GOOGLE_ADS.md (Callouts Stand 27.11.)
    { asset: 'customers/4086957872/assets/446802848070', fieldType: 'PRICE' }, { asset: 'customers/4086957872/assets/446731478296', fieldType: 'SITELINK' }] };
// Stand vor dem 2. Auftrag (13.12.): nur Heilbronn fehlt, die anderen „Search <Stadt>“ gelten hier als vorhanden und gleich
const NUR_HEILBRONN = (vorlage) => ({ gruppen: {}, kampagnen: Object.fromEntries([['Search', vorlage],
  ...['Heidelberg', 'Gera', 'Ludwigsburg'].map(st => [`Search ${st}`, { resourceName: st, kriterien: vorlage.kriterien, assets: vorlage.assets }])]) });
test('Alltagsfall 13.12.: Heilbronn eigenes Budget (Nähe 35 €, neue „Search Heilbronn“ 30 €), gemeinsamer Topf 50 -> 30 €', () => {
  const b = 'customers/4086957872/campaignBudgets/16140182382', s = 'customers/4086957872/biddingStrategies/12370099821';
  const naehe = ['Heidelberg', 'Karlsruhe', 'Gera', 'Pforzheim', 'Heilbronn', 'Ludwigsburg'].map((stadt, i) => ({ name: `Nähe ${stadt}`,
    resourceName: `customers/4086957872/campaigns/${24583156242 + i}`, biddingStrategy: s, campaignBudget: b, budgetBetrag: '50000000' }));
  const stand = { kampagne: 'customers/4086957872/campaigns/23468824534', vorlage: VORLAGE_08_12, strategie: s, naehe,
    gruppen: ['Pforzheim', 'Karlsruhe', 'Heidelberg', 'Heilbronn', 'Gera', 'Ludwigsburg'], kampagnen: ['Search', ...naehe.map(k => k.name)], search: NUR_HEILBRONN(SEARCH_VORLAGE) };
  const plan = standorte_baue_plan(stand);
  const budgets = plan.filter(o => o.campaignBudgetOperation).map(o => o.campaignBudgetOperation);
  assert.deepEqual(budgets.filter(o => o.update), [{ update: { resourceName: b, amountMicros: '30000000' }, updateMask: 'amount_micros' }]);
  const neueBudgets = budgets.filter(o => o.create).map(o => o.create);
  assert.deepEqual(neueBudgets.map(x => [x.name, x.amountMicros, x.explicitlyShared]), [['Nähe Heilbronn', '35000000', false], ['Search Heilbronn', '30000000', false]]);
  const umzug = plan.filter(o => o.campaignOperation?.update).map(o => o.campaignOperation);
  assert.deepEqual(umzug, [{ update: { resourceName: naehe[4].resourceName, campaignBudget: neueBudgets[0].resourceName }, updateMask: 'campaign_budget' }]);
  const neu = plan.filter(o => o.campaignOperation?.create).map(o => o.campaignOperation.create);
  assert.deepEqual(neu.map(k => [k.name, k.campaignBudget, k.targetSpend?.cpcBidCeilingMicros]), [['Search Heilbronn', neueBudgets[1].resourceName, '12000000']]);
  assert.ok(plan.indexOf(plan.find(o => o.campaignBudgetOperation?.create)) < plan.indexOf(plan.find(o => o.campaignOperation?.update)));
  const gruppen = plan.filter(o => o.adGroupOperation).map(o => o.adGroupOperation.create);
  assert.deepEqual(gruppen.map(g => [g.name, g.campaign]), [['Heilbronn', neu[0].resourceName]]);
  const begriffe = plan.filter(o => o.adGroupCriterionOperation).map(o => o.adGroupCriterionOperation.create.keyword.text);
  assert.ok(begriffe.includes('monteurzimmer heilbronn') && begriffe.every(t => t.endsWith('heilbronn')));
  const anzeige = plan.find(o => o.adGroupAdOperation).adGroupAdOperation.create.ad;
  assert.deepEqual(anzeige.finalUrls, ['https://www.l8street.com/heilbronn/']);
  assert.ok(!anzeige.responsiveSearchAd.headlines.some(h => /Karlsruhe|Pforzheim/.test(h.text)));
  const kriterien = plan.filter(o => o.campaignCriterionOperation).map(o => o.campaignCriterionOperation.create);
  assert.ok(kriterien.every(k => k.campaign === neu[0].resourceName));
  assert.deepEqual(kriterien.map(({ campaign, ...k }) => k), SEARCH_VORLAGE.kriterien); // Gebiet + Sprache 1:1 wie „Search“
  assert.equal(neu[0].geoTargetTypeSetting.positiveGeoTargetType, 'PRESENCE_OR_INTEREST');
  const assets = plan.filter(o => o.campaignAssetOperation).map(o => o.campaignAssetOperation.create);
  assert.deepEqual(assets.map(a => [a.asset, a.fieldType, a.campaign === neu[0].resourceName]), [['customers/4086957872/assets/2', 'CALLOUT', true],
    ['customers/4086957872/assets/446802848070', 'PRICE', true], ['customers/4086957872/assets/446731478296', 'SITELINK', true]]); // ohne „Rechnung mit MwSt“
  const mitHb = NUR_HEILBRONN(SEARCH_VORLAGE);
  mitHb.kampagnen['Search Heilbronn'] = { resourceName: 'hb', kriterien: SEARCH_VORLAGE.kriterien, assets: SEARCH_VORLAGE.assets };
  const fertig = { ...stand, search: mitHb, kampagnen: [...stand.kampagnen, 'Search Heilbronn'], naehe: naehe.map(k => (k.name === 'Nähe Heilbronn'
    ? { ...k, campaignBudget: 'customers/4086957872/campaignBudgets/1', budgetBetrag: '35000000' } : { ...k, budgetBetrag: '30000000' })) };
  assert.equal(standorte_baue_plan(fertig).length, 0); // zweiter Lauf: nichts doppelt
  const ohneGebiet = standorte_baue_plan({ ...stand, search: NUR_HEILBRONN({ ...SEARCH_VORLAGE, kriterien: SEARCH_VORLAGE.kriterien.filter(k => !k.location) }) });
  assert.equal(ohneGebiet.filter(o => o.campaignOperation?.create).length, 0); // Gebiet von „Search“ nicht gelesen -> keine weltweite Kampagne
});

// Alltagsfall Inhaber 13.12.2026 (2. Auftrag): „Heidelberg, Gera, Ludwigsburg auch lieber ganz raus und je eine eigene Search“ –
// „alle Keywords und ausgeschlossenen Keywords der aktuellen Search-Kampagne einlesen und genau so machen“.
// Stand = Lauf „extras“ 13.12. (Branch claude/ads-search-staedte): „Search“ 80 €/Tag, max. 20 €/Klick, 14 Länder, 16 ausgeschlossene
// Suchbegriffe, keine Sprache; „Search Heilbronn“ (am 13.12. angelegt) ohne Ausschlüsse und mit 12 €/Klick.
// Regel: neue „Search <Stadt>“ = Kopie von „Search“ (Gebiet, Ausschlüsse, Höchstgebot, Assets ohne MwSt) + Gruppe 1:1 (Suchbegriffe, Anzeige);
// alte Gruppe in „Search“ pausiert; Budgets Heidelberg/Gera/Ludwigsburg je 10 €, „Search“ 40 €/Tag (Plan vom 13.12., vom Inhaber bestätigt).
const LAENDER_13_12 = [2040, 2100, 2191, 2203, 2276, 2348, 2440, 2528, 2616, 2642, 2688, 2703, 2705, 2756].map(n => ({ location: { geoTargetConstant: `geoTargetConstants/${n}` } }));
const AUSSCHLUESSE_13_12 = [['livingboxx', 'EXACT'], ...['1 Person', 'Airbnb', 'Booking.com', 'Einzelzimmer', 'FeWo', 'Ferienhaus', 'Ferienwohnung', 'Hotel',
  'Mietwohnung', 'Urlaub', 'Wohnung Mieten', 'Zimmer Mieten', 'haubenkopfstraße 6', 'montelio', 'pension'].map(t => [t, 'PHRASE'])]
  .map(([text, matchType]) => ({ keyword: { text, matchType }, negative: true }));
const SEARCH_13_12 = { resourceName: 'customers/4086957872/campaigns/23468824534', cpcMax: '20000000', geoTyp: 'PRESENCE_OR_INTEREST',
  budget: 'customers/4086957872/campaignBudgets/15289327169', budgetBetrag: '80000000', kriterien: [...LAENDER_13_12, ...AUSSCHLUESSE_13_12],
  assets: [{ asset: 'customers/4086957872/assets/446802848070', fieldType: 'PRICE' }, { asset: 'customers/4086957872/assets/446731478296', fieldType: 'SITELINK' }] };
const GERA_ANZEIGE = { finalUrls: ['https://www.l8street.com/gera/'],
  headlines: [{ text: 'Ab 14 € pro Person/Nacht', pinnedField: 'HEADLINE_1', assetPerformanceLabel: 'PENDING' }, { text: 'Monteurzimmer Gera', pinnedField: 'HEADLINE_2' },
    { text: 'Monteurwohnung Gera' }, { text: 'Rechnung mit MwSt.' }, { text: 'Eigene Küche & Bad' }],
  descriptions: [{ text: 'Komplette Monteurwohnungen in Gera für Firmen & Bautrupps. Jetzt Angebot anfordern!' },
    { text: 'Ganze Wohnung in Gera direkt vom Eigentümer – ab 14 € pro Person und Nacht.' }] };
const GRUPPE = (id, stadt, anzeige) => ({ resourceName: `customers/4086957872/adGroups/${id}`, status: 'ENABLED', anzeige,
  begriffe: ['monteurunterkunft', 'monteurwohnung', 'monteurzimmer', 'unterkunft monteure'].map(b => ({ text: `${b} ${stadt.toLowerCase()}`, matchType: 'PHRASE', status: 'ENABLED' })) });
const STAND_SEARCH_13_12 = () => ({ kampagnen: { Search: SEARCH_13_12, 'Search Heilbronn': { resourceName: 'customers/4086957872/campaigns/24626757041',
  cpcMax: '12000000', kriterien: LAENDER_13_12, assets: SEARCH_13_12.assets } },
gruppen: { Gera: GRUPPE(206189817801, 'Gera', GERA_ANZEIGE), Heidelberg: GRUPPE(203600313778, 'Heidelberg', null),
  Heilbronn: GRUPPE(205738582227, 'Heilbronn', null), Ludwigsburg: GRUPPE(202756516797, 'Ludwigsburg', null) } });

test('Alltagsfall 13.12. (2): eigene „Search“ für Heidelberg, Gera, Ludwigsburg als Kopie von „Search“, alte Gruppen pausiert, „Search Heilbronn“ angeglichen', () => {
  const b = 'customers/4086957872/campaignBudgets/16140182382', s = 'customers/4086957872/biddingStrategies/12370099821';
  const naehe = ['Heidelberg', 'Karlsruhe', 'Gera', 'Pforzheim', 'Heilbronn', 'Ludwigsburg'].map((stadt, i) => ({ name: `Nähe ${stadt}`,
    resourceName: `customers/4086957872/campaigns/${24583156242 + i}`, biddingStrategy: s, campaignBudget: stadt === 'Heilbronn' ? 'customers/4086957872/campaignBudgets/16179349675' : b,
    budgetBetrag: stadt === 'Heilbronn' ? '35000000' : '30000000' }));
  const stand = { kampagne: SEARCH_13_12.resourceName, vorlage: VORLAGE_08_12, strategie: s, naehe, search: STAND_SEARCH_13_12(),
    gruppen: ['Pforzheim', 'Karlsruhe', 'Heidelberg', 'Heilbronn', 'Gera', 'Ludwigsburg'], kampagnen: ['Search', 'Search Heilbronn', ...naehe.map(k => k.name)] };
  const plan = standorte_baue_plan(stand);
  const neu = plan.filter(o => o.campaignOperation?.create).map(o => o.campaignOperation.create);
  assert.deepEqual(neu.map(k => [k.name, k.targetSpend.cpcBidCeilingMicros, k.geoTargetTypeSetting.positiveGeoTargetType]),
    [['Search Heidelberg', '20000000', 'PRESENCE_OR_INTEREST'], ['Search Gera', '20000000', 'PRESENCE_OR_INTEREST'], ['Search Ludwigsburg', '20000000', 'PRESENCE_OR_INTEREST']]);
  const budgets = plan.filter(o => o.campaignBudgetOperation).map(o => o.campaignBudgetOperation);
  assert.deepEqual(budgets.filter(x => x.create).map(x => [x.create.name, x.create.amountMicros]),
    [['Search Heidelberg', '10000000'], ['Search Gera', '10000000'], ['Search Ludwigsburg', '10000000']]);
  assert.deepEqual(budgets.filter(x => x.update), [{ update: { resourceName: SEARCH_13_12.budget, amountMicros: '40000000' }, updateMask: 'amount_micros' }]);
  const gera = neu[1].resourceName;
  const kriterien = plan.filter(o => o.campaignCriterionOperation?.create.campaign === gera).map(o => { const { campaign, ...k } = o.campaignCriterionOperation.create; return k; });
  assert.deepEqual(kriterien, SEARCH_13_12.kriterien); // 14 Länder + 16 Ausschlüsse 1:1
  const gruppe = plan.find(o => o.adGroupOperation?.create?.campaign === gera).adGroupOperation.create;
  assert.equal(gruppe.name, 'Gera');
  const begriffe = plan.filter(o => o.adGroupCriterionOperation?.create.adGroup === gruppe.resourceName).map(o => o.adGroupCriterionOperation.create);
  assert.deepEqual(begriffe.map(k => [k.keyword.text, k.keyword.matchType, k.status]), STAND_SEARCH_13_12().gruppen.Gera.begriffe.map(k => [k.text, k.matchType, k.status]));
  const anzeige = plan.find(o => o.adGroupAdOperation?.create.adGroup === gruppe.resourceName).adGroupAdOperation.create.ad;
  assert.deepEqual(anzeige.finalUrls, ['https://www.l8street.com/gera/']);
  assert.deepEqual(anzeige.responsiveSearchAd.headlines, [{ text: 'Ab 14 € pro Person/Nacht', pinnedField: 'HEADLINE_1' }, { text: 'Monteurzimmer Gera', pinnedField: 'HEADLINE_2' },
    { text: 'Monteurwohnung Gera' }, { text: 'Eigene Küche & Bad' }]); // Anzeige 1:1, ohne „Rechnung mit MwSt.“
  assert.deepEqual(anzeige.responsiveSearchAd.descriptions, GERA_ANZEIGE.descriptions);
  const pausiert = plan.filter(o => o.adGroupOperation?.update).map(o => o.adGroupOperation);
  assert.deepEqual(pausiert.map(o => [o.update.resourceName.split('/').pop(), o.update.status, o.updateMask]),
    [['205738582227', 'PAUSED', 'status'], ['203600313778', 'PAUSED', 'status'], ['206189817801', 'PAUSED', 'status'], ['202756516797', 'PAUSED', 'status']]);
  const hb = 'customers/4086957872/campaigns/24626757041'; // „Search Heilbronn“: 16 Ausschlüsse nachgetragen, 12 -> 20 €/Klick
  assert.equal(plan.filter(o => o.campaignCriterionOperation?.create.campaign === hb).length, 16);
  assert.deepEqual(plan.find(o => o.campaignOperation?.update?.resourceName === hb).campaignOperation,
    { update: { resourceName: hb, targetSpend: { cpcBidCeilingMicros: '20000000' } }, updateMask: 'target_spend.cpc_bid_ceiling_micros' });
  assert.equal(plan.filter(o => o.campaignAssetOperation?.create.campaign === hb).length, 0); // Assets hat sie schon
  const id = (o) => JSON.stringify(o).match(/campaigns\/-\d+/)?.[0];
  assert.ok(plan.indexOf(plan.find(o => o.campaignOperation?.create)) < plan.findIndex(o => o.campaignCriterionOperation && id(o)));
  // zweiter Lauf: alles angelegt, angeglichen und pausiert -> nichts mehr
  const fertigSearch = STAND_SEARCH_13_12();
  for (const stadt of ['Heidelberg', 'Gera', 'Ludwigsburg', 'Heilbronn']) {
    fertigSearch.kampagnen[`Search ${stadt}`] = { resourceName: `x/${stadt}`, cpcMax: '20000000', kriterien: SEARCH_13_12.kriterien, assets: SEARCH_13_12.assets };
    fertigSearch.gruppen[stadt].status = 'PAUSED';
  }
  fertigSearch.kampagnen.Search = { ...SEARCH_13_12, budgetBetrag: '40000000' };
  assert.equal(standorte_baue_plan({ ...stand, search: fertigSearch, kampagnen: [...stand.kampagnen, 'Search Heidelberg', 'Search Gera', 'Search Ludwigsburg'] }).length, 0);
  // Copilot #57: pausierte „Search Heilbronn“ ist kein Ersatz -> alte Gruppe bleibt aktiv, „Search“-Budget bleibt 80 €
  const pausiertHb = STAND_SEARCH_13_12();
  pausiertHb.kampagnen['Search Heilbronn'].status = 'PAUSED';
  const ohneErsatz = standorte_baue_plan({ ...stand, search: pausiertHb });
  assert.ok(!ohneErsatz.some(o => o.adGroupOperation?.update?.resourceName.endsWith('205738582227')));
  assert.equal(ohneErsatz.filter(o => o.campaignBudgetOperation?.update?.resourceName === SEARCH_13_12.budget).length, 0);
  // Anzeige nicht kopierbar (zu wenige Titel nach „Rechnung mit MwSt.“) -> keine Kampagne, Gruppe bleibt, Budget bleibt
  const kurz = STAND_SEARCH_13_12();
  kurz.gruppen.Gera.anzeige = { ...GERA_ANZEIGE, headlines: [{ text: 'Monteurzimmer Gera' }, { text: 'Monteurwohnung Gera' }, { text: 'Rechnung mit MwSt.' }] };
  const ohneGera = standorte_baue_plan({ ...stand, search: kurz });
  assert.ok(!ohneGera.some(o => o.campaignOperation?.create?.name === 'Search Gera'));
  assert.ok(!ohneGera.some(o => o.adGroupOperation?.update?.resourceName.endsWith('206189817801')));
  assert.equal(ohneGera.filter(o => o.campaignBudgetOperation?.update?.resourceName === SEARCH_13_12.budget).length, 0);
});

test('Ist-Stand „Search“ aus den Google-Antworten ordnen (Zeilen wie Lauf „extras“ 13.12.)', () => {
  const c = { resourceName: SEARCH_13_12.resourceName, name: 'Search', status: 'ENABLED', targetSpend: { cpcBidCeilingMicros: '20000000' }, geoTargetTypeSetting: { positiveGeoTargetType: 'PRESENCE_OR_INTEREST' }, campaignBudget: SEARCH_13_12.budget };
  const ist = standorte_ordne_search(
    [{ campaign: c, campaignBudget: { amountMicros: '80000000' } }],
    [{ campaign: c, campaignCriterion: { type: 'LOCATION', location: { geoTargetConstant: 'geoTargetConstants/2040' }, negative: false } },
      { campaign: c, campaignCriterion: { type: 'KEYWORD', keyword: { matchType: 'EXACT', text: 'livingboxx' }, negative: true } },
      { campaign: c, campaignCriterion: { type: 'DEVICE', device: { type: 'MOBILE' }, negative: false } }],
    [{ campaign: c, campaignAsset: { asset: 'customers/4086957872/assets/446731478296', fieldType: 'SITELINK' } },
      { campaign: c, campaignAsset: { asset: 'a/1', fieldType: 'CALLOUT' }, asset: { calloutAsset: { calloutText: 'Rechnung mit MwSt' } } }],
    [{ adGroup: { name: 'Gera' }, adGroupCriterion: { keyword: { text: 'monteurzimmer gera', matchType: 'PHRASE' }, status: 'ENABLED' } },
      { adGroup: { name: 'Pforzheim' }, adGroupCriterion: { keyword: { text: 'worker apartment Pforzheim', matchType: 'PHRASE' }, status: 'PAUSED' } }],
    [{ adGroup: { name: 'Gera', resourceName: 'customers/4086957872/adGroups/206189817801', status: 'ENABLED' }, adGroupAd: { ad: { finalUrls: GERA_ANZEIGE.finalUrls, responsiveSearchAd: GERA_ANZEIGE } } }]);
  assert.deepEqual(ist.kampagnen.Search, { resourceName: SEARCH_13_12.resourceName, status: 'ENABLED', cpcMax: '20000000', geoTyp: 'PRESENCE_OR_INTEREST', budget: SEARCH_13_12.budget, budgetBetrag: '80000000',
    kriterien: [LAENDER_13_12[0], AUSSCHLUESSE_13_12[0]], assets: [{ asset: 'customers/4086957872/assets/446731478296', fieldType: 'SITELINK', text: undefined },
      { asset: 'a/1', fieldType: 'CALLOUT', text: 'Rechnung mit MwSt' }] }); // Geräte ohne Gebotsanpassung werden nicht kopiert
  assert.deepEqual(ist.gruppen.Gera.begriffe, [{ text: 'monteurzimmer gera', matchType: 'PHRASE', status: 'ENABLED' }]);
  assert.deepEqual(ist.gruppen.Pforzheim.begriffe[0].status, 'PAUSED'); // pausierte Suchbegriffe bleiben pausiert
  assert.equal(ist.gruppen.Gera.resourceName, 'customers/4086957872/adGroups/206189817801');
  assert.deepEqual(ist.gruppen.Gera.anzeige.finalUrls, GERA_ANZEIGE.finalUrls);
});
