// Goldene Fälle für gads_standorte.mjs (reine Logik, ohne Netzwerk)
import test from 'node:test';
import assert from 'node:assert/strict';
import { STANDORTE, standorte_ersetze_texte, standorte_baue_gruppe, standorte_baue_naehe, standorte_baue_plan } from './gads_standorte.mjs';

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
  assert.deepEqual(anzeige.ad.finalUrls, ['https://a.l8street.com/gera/']);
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

test('Plan: nichts doppelt anlegen – vorhandene Gruppen/Kampagnen überspringen, Budget 50 €/Tag nur einmal', () => {
  const plan = standorte_baue_plan({ kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Pforzheim', 'Karlsruhe'], kampagnen: ['Search'] });
  const namen = plan.filter(o => o.adGroupOperation).map(o => o.adGroupOperation.create.name);
  assert.ok(namen.includes('Gera') && namen.includes('Heidelberg') && !namen.includes('Karlsruhe'));
  const budget = plan.filter(o => o.campaignBudgetOperation);
  assert.equal(budget.length, 1);
  assert.equal(budget[0].campaignBudgetOperation.create.amountMicros, '50000000');
  const fertig = standorte_baue_plan({ kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Gera', 'Heidelberg', 'Heilbronn'],
    kampagnen: STANDORTE.map(s => `Nähe ${s.stadt}`) });
  assert.equal(fertig.length, 0);
  const ids = plan.map(o => JSON.stringify(o).match(/\/-\d+"/g) || []).flat();
  assert.ok(ids.length > 0);
  const nurGruppen = standorte_baue_plan({ kampagne: 'k', vorlage: VORLAGE, gruppen: [], kampagnen: STANDORTE.map(s => `Nähe ${s.stadt}`) });
  assert.equal(nurGruppen.filter(o => o.campaignBudgetOperation).length, 0); // kein Budget ohne neue Kampagne (Claude-Prüfer #34)
});

// Echter Fall: Google-Ads-Kontodiagnose 03.12.2026 (Screenshot Inhaber, Status per API gelesen): die 4 Kampagnen „Nähe …“
// teilen das Budget „Nähe (gemeinsam) …“, haben aber je eigenes „Klicks maximieren“ -> „Aktiv (falsch konfiguriert)“.
// Regel (Google-Hinweis): alle Kampagnen mit gemeinsamem Budget in EINE Portfolio-Gebotsstrategie.
const STAEDTE_03_12 = ['Gera', 'Heidelberg', 'Karlsruhe', 'Pforzheim']; // Stand 03.12. fest (Heilbronn kam erst am 06.12.)
const NAEHE_IST = STAEDTE_03_12.map((s, i) => ({ name: `Nähe ${s}`, resourceName: `customers/1/campaigns/${100 + i}`, biddingStrategy: '' }));
const STAND_03_12 = { kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Pforzheim', 'Karlsruhe', 'Heidelberg', 'Gera'],
  kampagnen: ['Search', ...NAEHE_IST.map(k => k.name)], naehe: NAEHE_IST, strategie: null };
// Heilbronn (ab 06.12. in STANDORTE) als schon vorhanden markieren, damit der Fall nur den Stand vom 03.12. prüft
const OHNE_HEILBRONN = (stand) => ({ ...stand, gruppen: [...stand.gruppen, 'Heilbronn'], kampagnen: [...stand.kampagnen, 'Nähe Heilbronn'] });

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
  const neu = standorte_baue_plan({ ...fertig, kampagnen: ['Search'], naehe: [] }); // neue Kampagnen bekommen direkt die vorhandene Strategie
  assert.ok(neu.filter(o => o.campaignOperation?.create).every(o => o.campaignOperation.create.biddingStrategy === s));
});

// Alltagsfall Inhaber 06.12.2026: 5 Wohnungen in Heilbronn leer (Sheet 0.1_API_Calendar, Tab 'cal_advertise') ->
// Heilbronn neu in „Search“ und als „Nähe Heilbronn“ im VORHANDENEN gemeinsamen Budget, das von 30 auf 50 €/Tag steigt.
test('Alltagsfall 06.12.: Heilbronn neu (Search + Nähe) im vorhandenen gemeinsamen Budget, Budget 30 -> 50 €/Tag', () => {
  const s = 'customers/1/biddingStrategies/7', b = 'customers/1/campaignBudgets/9';
  const alt = STANDORTE.filter(x => x.stadt !== 'Heilbronn').map((x, i) => ({ name: `Nähe ${x.stadt}`, resourceName: `customers/1/campaigns/${100 + i}`,
    biddingStrategy: s, campaignBudget: b, budgetBetrag: '30000000' }));
  const stand = { kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Pforzheim', 'Karlsruhe', 'Heidelberg', 'Gera'],
    kampagnen: ['Search', ...alt.map(k => k.name)], naehe: alt, strategie: s };
  const plan = standorte_baue_plan(stand);
  assert.deepEqual(plan.filter(o => o.adGroupOperation).map(o => o.adGroupOperation.create.name), ['Heilbronn', 'Nähe Heilbronn']);
  const kampagne = plan.find(o => o.campaignOperation?.create).campaignOperation.create;
  assert.equal(kampagne.name, 'Nähe Heilbronn');
  assert.equal(kampagne.campaignBudget, b); // kein zweites Budget
  assert.equal(plan.filter(o => o.campaignBudgetOperation?.create).length, 0);
  const umkreis = plan.map(o => o.campaignCriterionOperation?.create).find(c => c?.proximity); // 25 km um Heilbronn (49.1427, 9.2109)
  assert.equal(umkreis.campaign, kampagne.resourceName);
  assert.deepEqual(umkreis.proximity, { radius: 25, radiusUnits: 'KILOMETERS', geoPoint: { latitudeInMicroDegrees: 49142700, longitudeInMicroDegrees: 9210900 } });
  const erhoehung = plan.filter(o => o.campaignBudgetOperation?.update);
  assert.deepEqual(erhoehung.map(o => o.campaignBudgetOperation), [{ update: { resourceName: b, amountMicros: '50000000' }, updateMask: 'amount_micros' }]);
  const anzeige = plan.filter(o => o.adGroupAdOperation).map(o => o.adGroupAdOperation.create.ad);
  assert.ok(anzeige.every(a => a.finalUrls[0] === 'https://a.l8street.com/heilbronn/'));
  assert.ok(anzeige.every(a => !a.responsiveSearchAd.headlines.some(h => /Karlsruhe|Gera|Pforzheim/.test(h.text))));
  const fertig = { ...stand, gruppen: [...stand.gruppen, 'Heilbronn'], kampagnen: [...stand.kampagnen, 'Nähe Heilbronn'],
    naehe: alt.map(k => ({ ...k, budgetBetrag: '50000000' })) };
  assert.equal(standorte_baue_plan(fertig).length, 0); // zweiter Lauf: nichts doppelt, Budget nicht erneut
});
