// Goldene Fälle für gads_conversions_einmal.mjs (reine Logik, ohne Netzwerk)
// Quelle: echter Lese-Lauf 14.12.2026 (Google Ads API, nur lesen): „Nähe Gera“ 1 Formular-Anfrage = 2 Conversions,
// weil „Angebot anfordern (Website-Formular)“ UND „google_ads_anfragen - Alle Datensätze …“ primär zählen.
// Sollwert: GOOGLE_ADS.md „Conversions in Google Ads“ – Angebot anfordern = primär, Alle Datensätze = Beobachtung.
import test from 'node:test';
import assert from 'node:assert/strict';
import { KONFIG, einmal_baue_plan } from './gads_conversions_einmal.mjs';

const K = 'customers/4086957872/conversionActions';
const aktion = (id, name, primaer = true, status = 'ENABLED') => ({ resourceName: `${K}/${id}`, name, primaryForGoal: primaer, status });
const STAND_14_12 = [
  aktion(1, 'Anrufe über Anzeigen'), aktion(2, 'Conversation started'), aktion(3, 'WhatsApp Click'),
  aktion(7919934190, 'Angebot anfordern (Website-Formular)'),
  aktion(5, 'google_ads_anfragen - Alle Datensätze aus google_ads_anfragen')
];

test('Alltagsfall 14.12.: nur „Alle Datensätze“ wird auf Beobachtung gestellt, alles andere bleibt', () => {
  const { plan, hinweis } = einmal_baue_plan(STAND_14_12);
  assert.equal(hinweis, null);
  assert.deepEqual(plan, [{ conversionActionOperation: { update: { resourceName: `${K}/5`, primaryForGoal: false }, updateMask: 'primary_for_goal' } }]);
});

test('Zweiter Lauf: schon auf Beobachtung -> nichts zu tun', () => {
  const stand = STAND_14_12.map(a => a.name === KONFIG.BEOBACHTUNG ? { ...a, primaryForGoal: false } : a);
  assert.deepEqual(einmal_baue_plan(stand), { plan: [], hinweis: null });
});

test('Formular-Aktion fehlt, ist pausiert oder nicht primär -> nichts ändern, Manuell prüfen (sonst zählt keine Formular-Anfrage mehr)', () => {
  for (const stand of [
    STAND_14_12.filter(a => a.name !== KONFIG.PRIMAER),
    STAND_14_12.map(a => a.name === KONFIG.PRIMAER ? { ...a, status: 'HIDDEN' } : a),
    STAND_14_12.map(a => a.name === KONFIG.PRIMAER ? { ...a, primaryForGoal: false } : a)
  ]) {
    const { plan, hinweis } = einmal_baue_plan(stand);
    assert.deepEqual(plan, []);
    assert.match(hinweis, /Manuell prüfen/);
  }
});

test('„Alle Datensätze“ nicht gefunden (umbenannt) -> nichts ändern, Manuell prüfen statt raten', () => {
  const { plan, hinweis } = einmal_baue_plan(STAND_14_12.filter(a => a.name !== KONFIG.BEOBACHTUNG));
  assert.deepEqual(plan, []);
  assert.match(hinweis, /Manuell prüfen/);
});

test('Entfernte oder pausierte „Alle Datensätze“ wird nicht angefasst', () => {
  const stand = STAND_14_12.map(a => a.name === KONFIG.BEOBACHTUNG ? { ...a, status: 'REMOVED' } : a);
  assert.deepEqual(einmal_baue_plan(stand).plan, []);
});

test('Folgelauf: „Alle Datensätze“ schon auf Beobachtung, aber Formular-Aktion nicht mehr primär -> Warnung Manuell prüfen (Copilot #62)', () => {
  const stand = STAND_14_12.map(a => ({ ...a, primaryForGoal: a.name === KONFIG.BEOBACHTUNG || a.name === KONFIG.PRIMAER ? false : a.primaryForGoal }));
  const { plan, hinweis } = einmal_baue_plan(stand);
  assert.deepEqual(plan, []);
  assert.match(hinweis, /Angebot anfordern.*Manuell prüfen/);
});
