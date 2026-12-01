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
  const ops = standorte_baue_naehe('customers/1/campaignBudgets/-1', gera, VORLAGE, zaehler);
  const kampagne = ops[0].campaignOperation.create;
  assert.equal(kampagne.name, 'Nähe Gera');
  assert.equal(kampagne.geoTargetTypeSetting.positiveGeoTargetType, 'PRESENCE');
  assert.equal(kampagne.networkSettings.targetSearchNetwork, false);
  assert.equal(kampagne.campaignBudget, 'customers/1/campaignBudgets/-1');
  const naehe = ops.map(o => o.campaignCriterionOperation?.create?.proximity).find(Boolean);
  assert.equal(naehe.radius, 25);
  assert.equal(naehe.radiusUnits, 'KILOMETERS');
  const keywords = ops.filter(o => o.adGroupCriterionOperation).map(o => o.adGroupCriterionOperation.create.keyword.text);
  assert.ok(keywords.includes('monteurzimmer in der nähe') && keywords.every(k => !/gera/.test(k)));
});

test('Plan: nichts doppelt anlegen – vorhandene Gruppen/Kampagnen überspringen, Budget 30 €/Tag nur einmal', () => {
  const plan = standorte_baue_plan({ kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Pforzheim', 'Karlsruhe'], kampagnen: ['Search'] });
  const namen = plan.filter(o => o.adGroupOperation).map(o => o.adGroupOperation.create.name);
  assert.ok(namen.includes('Gera') && namen.includes('Heidelberg') && !namen.includes('Karlsruhe'));
  const budget = plan.filter(o => o.campaignBudgetOperation);
  assert.equal(budget.length, 1);
  assert.equal(budget[0].campaignBudgetOperation.create.amountMicros, '30000000');
  const fertig = standorte_baue_plan({ kampagne: 'customers/1/campaigns/2', vorlage: VORLAGE, gruppen: ['Gera', 'Heidelberg'],
    kampagnen: STANDORTE.map(s => `Nähe ${s.stadt}`) });
  assert.equal(fertig.length, 0);
  const ids = plan.map(o => JSON.stringify(o).match(/\/-\d+"/g) || []).flat();
  assert.ok(ids.length > 0);
  const nurGruppen = standorte_baue_plan({ kampagne: 'k', vorlage: VORLAGE, gruppen: [], kampagnen: STANDORTE.map(s => `Nähe ${s.stadt}`) });
  assert.equal(nurGruppen.filter(o => o.campaignBudgetOperation).length, 0); // kein Budget ohne neue Kampagne (Claude-Prüfer #34)
});
