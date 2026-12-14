// Goldene Fälle für gads_naehe_ausschluesse.mjs (reine Logik, ohne Netzwerk)
// Quelle: echter Lese-Lauf 14.12.2026 (gads_keyword_pruefung.mjs, Branch claude/ads-keyword-pruefung):
// Suchbegriffe der Kampagnen „Nähe <Stadt>“ 30.11.–13.12., alle 6 Kampagnen ohne einen einzigen Ausschluss.
// Sollwert aus der Regel des Inhabers 14.12.: ferne Städte und falsche Absicht raus, „Pension“ und Konkurrenz bleiben.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KONFIG, naehe_baue_plan, naehe_trifft_ausschluss, naehe_filtere_kampagnen } from './gads_naehe_ausschluesse.mjs';

const K = 'customers/4086957872/campaigns';
const NAEHE_14_12 = ['Heidelberg', 'Karlsruhe', 'Gera', 'Pforzheim', 'Heilbronn', 'Ludwigsburg']
  .map((stadt, i) => ({ name: `Nähe ${stadt}`, resourceName: `${K}/${100 + i}` }));

test('Alltagsfall 14.12.: 6 „Nähe“-Kampagnen ohne Ausschluss -> jede bekommt alle Ausschlüsse als Wortgruppe', () => {
  const plan = naehe_baue_plan(NAEHE_14_12, []);
  assert.equal(plan.length, 6 * KONFIG.AUSSCHLUESSE.length);
  const erste = plan[0].campaignCriterionOperation.create;
  assert.deepEqual(erste, { campaign: `${K}/100`, negative: true, keyword: { text: KONFIG.AUSSCHLUESSE[0], matchType: 'PHRASE' } });
  assert.ok(plan.every(o => o.campaignCriterionOperation.create.negative === true));
  assert.deepEqual([...new Set(plan.map(o => o.campaignCriterionOperation.create.campaign))], NAEHE_14_12.map(k => k.resourceName));
});

test('Zweiter Lauf: Vorhandenes wird nicht doppelt angelegt (Groß/Klein egal), Fehlendes je Kampagne ergänzt', () => {
  const alle = NAEHE_14_12.flatMap(k => KONFIG.AUSSCHLUESSE.map(text => ({ kampagne: k.resourceName, text: text.toUpperCase() })));
  assert.deepEqual(naehe_baue_plan(NAEHE_14_12, alle), []);
  const ohneEinen = alle.filter(v => !(v.kampagne === `${K}/102` && v.text === 'HOTEL'));
  const plan = naehe_baue_plan(NAEHE_14_12, ohneEinen);
  assert.equal(plan.length, 1);
  assert.deepEqual(plan[0].campaignCriterionOperation.create, { campaign: `${K}/102`, negative: true, keyword: { text: 'Hotel', matchType: 'PHRASE' } });
});

test('Nur „Nähe <Stadt>“: „Search“ und „Search Heilbronn“ bleiben unberührt, entfernte Kampagnen auch', () => {
  const zeilen = [
    { campaign: { name: 'Search', resourceName: `${K}/1`, status: 'ENABLED' } },
    { campaign: { name: 'Search Heilbronn', resourceName: `${K}/2`, status: 'ENABLED' } },
    { campaign: { name: 'Nähe Heilbronn', resourceName: `${K}/3`, status: 'ENABLED' } },
    { campaign: { name: 'Nähe Gera', resourceName: `${K}/4`, status: 'PAUSED' } },
    { campaign: { name: 'Nähe Alt', resourceName: `${K}/5`, status: 'REMOVED' } }
  ];
  assert.deepEqual(naehe_filtere_kampagnen(zeilen), [
    { name: 'Nähe Heilbronn', resourceName: `${K}/3` }, { name: 'Nähe Gera', resourceName: `${K}/4` }]);
});

test('Echte Suchbegriffe 14.12.: ferne Stadt und falsche Absicht werden gesperrt', () => {
  const gesperrt = ['monteurzimmer brilon', 'monteurzimmer hückelhoven', 'monteurzimmer vermieten ohne gewerbe',
    'monteurwohnung definition', 'monteurzimmer einzelzimmer', 'sweet home vermietung ferienwohnung & monteurzimmer',
    'hotel garni zur eisenbahn monteurzimmer fremdenzimmer crailsheim'];
  for (const begriff of gesperrt) assert.ok(naehe_trifft_ausschluss(begriff), begriff);
  assert.equal(naehe_trifft_ausschluss('monteurzimmer brilon'), 'Brilon');
});

test('Echte Suchbegriffe 14.12.: Kern der Kampagne, Umkreis, Pension und Konkurrenz bleiben (Inhaber 14.12.)', () => {
  const bleibt = ['monteurzimmer', 'monteurzimmer in der nähe', 'monteurzimmer in meiner nähe', 'unterkunft für monteure',
    'pension anna monteurzimmer', "wiella's ferien monteurwohnung", 'easyrooms 24', 'hexenhäusle kornwestheim', 'mein monteurzimmer',
    'monteurzimmer de', 'monteurzimmer jena', 'monteurzimmer stuttgart', 'monteurzimmer sinsheim', 'handwerkerzimmer mieten',
    'handwerker unterkunft', 'arbeiter wohnung', 'l8 street'];
  for (const begriff of bleibt) assert.equal(naehe_trifft_ausschluss(begriff), null, begriff);
});

test('Wortgruppe: nur ganze Wörter in Reihenfolge – „Ferien“ ist nicht „Ferienwohnung“, „1 Person“ nicht „1 bis 4 Personen“', () => {
  assert.equal(naehe_trifft_ausschluss('monteurzimmer für 1 person'), '1 Person');
  assert.equal(naehe_trifft_ausschluss('monteurzimmer 1 bis 4 personen'), null);
  assert.equal(naehe_trifft_ausschluss('zimmer zu mieten monteure'), null);
  assert.equal(naehe_trifft_ausschluss('monteur zimmer mieten'), 'Zimmer Mieten');
  assert.equal(naehe_trifft_ausschluss('booking.com monteurzimmer'), 'Booking.com');
  assert.equal(naehe_trifft_ausschluss(''), null);
});

test('Regel des Inhabers 14.12.: „Pension“ und Konkurrenz-Namen stehen nicht in der Liste', () => {
  const liste = KONFIG.AUSSCHLUESSE.map(a => a.toLowerCase());
  for (const wort of ['pension', 'montelio', 'livingboxx', 'easyrooms']) assert.ok(!liste.includes(wort), wort);
  assert.equal(new Set(liste).size, liste.length);
});
