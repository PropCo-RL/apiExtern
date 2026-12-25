// Goldene Fälle für gads_api.mjs (reine Logik, ohne Netzwerk)
import test from 'node:test';
import assert from 'node:assert/strict';
import { gads_baue_berichtszeilen, gads_baue_sitelink_operationen, gads_baue_titel_operation,
  gads_ersetze_personen, gads_baue_personen_operation, gads_baue_callout_operationen, gads_baue_sitelink_personen_operationen, gads_baue_zielseite_operation, gads_lies_send_to,
  gads_baue_texte_operation } from './gads_api.mjs';

test('Bericht: API-Ergebnis -> Zeilen, Kosten in Euro, unvollständige Zeilen raus', () => {
  const z = gads_baue_berichtszeilen([
    { segments: { date: '2026-11-26' }, campaign: { id: '23468824534', name: 'Search' }, adGroup: { id: '192140250216', name: 'Pforzheim' },
      metrics: { impressions: '230', clicks: '20', costMicros: '150500000', conversions: 1 } },
    { segments: { date: '2026-11-26' }, campaign: { id: '1' } }
  ], 'J');
  assert.equal(z.length, 1);
  assert.deepEqual(z[0], { datum: '2026-11-26', kampagne_id: '23468824534', kampagne: 'Search', anzeigengruppe_id: '192140250216',
    anzeigengruppe: 'Pforzheim', impressionen: 230, klicks: 20, kosten_eur: 150.5, conversions: 1, geladen_am: 'J' });
});

test('Sitelinks: nur fehlende anlegen, je Sitelink Asset + Verknüpfung', () => {
  assert.equal(gads_baue_sitelink_operationen(['Wohnungen in Pforzheim', 'Wohnungen in Karlsruhe']).length, 0);
  const ops = gads_baue_sitelink_operationen(['Wohnungen in Pforzheim']);
  assert.equal(ops.length, 2);
  assert.equal(ops[0].assetOperation.create.sitelinkAsset.linkText, 'Wohnungen in Karlsruhe');
  assert.equal(ops[0].assetOperation.create.resourceName, ops[1].campaignAssetOperation.create.asset);
  assert.equal(ops[1].campaignAssetOperation.create.fieldType, 'SITELINK');
});

test('Bewertungs-Titel: anhängen, Pins behalten, nicht doppelt, max. 15, Länge <= 30', () => {
  const op = gads_baue_titel_operation({ id: '1', responsiveSearchAd: { headlines: [{ text: 'A', pinnedField: 'HEADLINE_1' }, { text: 'B' }] } });
  const h = op.adOperation.update.responsiveSearchAd.headlines;
  assert.deepEqual(h, [{ text: 'A', pinnedField: 'HEADLINE_1' }, { text: 'B' }, { text: '4,4/5 aus über 600 Bewertungen' }]);
  assert.equal(op.adOperation.updateMask, 'responsive_search_ad.headlines');
  assert.ok(h[2].text.length <= 30);
  assert.equal(gads_baue_titel_operation({ id: '1', responsiveSearchAd: { headlines: h } }), null);
  assert.equal(gads_baue_titel_operation({ id: '1', responsiveSearchAd: { headlines: Array.from({ length: 15 }, (_, i) => ({ text: 'T' + i })) } }), null);
});

test('ab 3 -> ab 2: Titel, Texte, Callouts; Rest unverändert', () => {
  assert.equal(gads_ersetze_personen('Monteurzimmer Pforzheim ab 3P'), 'Monteurzimmer Pforzheim ab 2P');
  assert.equal(gads_ersetze_personen('Ab 3 Personen - Monteurzimmer'), 'Ab 2 Personen - Monteurzimmer');
  assert.equal(gads_ersetze_personen('Ganze Wohnungen ab 3 Pers.'), 'Ganze Wohnungen ab 2 Pers.');
  assert.equal(gads_ersetze_personen('4-8 Einzelbetten, ab 3 Zimmer'), '4-8 Einzelbetten, ab 3 Zimmer');
  const op = gads_baue_personen_operation({ id: '9', responsiveSearchAd: {
    headlines: [{ text: 'Monteurwohnung ab 3 Personen', pinnedField: 'HEADLINE_1' }, { text: 'X' }], descriptions: [{ text: 'Ganze Wohnungen ab 3 Personen.' }] } });
  assert.equal(op.adOperation.update.responsiveSearchAd.headlines[0].text, 'Monteurwohnung ab 2 Personen');
  assert.equal(op.adOperation.update.responsiveSearchAd.headlines[0].pinnedField, 'HEADLINE_1');
  assert.equal(op.adOperation.update.responsiveSearchAd.descriptions[0].text, 'Ganze Wohnungen ab 2 Personen.');
  assert.equal(gads_baue_personen_operation({ id: '9', responsiveSearchAd: { headlines: [{ text: 'X' }], descriptions: [] } }), null);
  const c = gads_baue_callout_operationen([{ link: 'L1', text: 'Ab 3 Personen' }, { link: 'L2', text: 'WLAN inklusive' }]);
  assert.equal(c.length, 3);
  assert.equal(c[0].assetOperation.create.calloutAsset.calloutText, 'Ab 2 Personen');
  assert.equal(c[2].campaignAssetOperation.remove, 'L1');
});

test('Text-Nachbesserung: Titel anhängen (max 15, keine Doppelten), Text ersetzen, sonst null', () => {
  const vorgabe = { titel: ['Anfrage per WhatsApp'], ersetze: { 'Alt': 'Neu' } };
  const op = gads_baue_texte_operation({ id: '1', responsiveSearchAd: { headlines: [{ text: 'A', pinnedField: 'HEADLINE_1' }],
    descriptions: [{ text: 'Alt' }, { text: 'Bleibt' }] } }, vorgabe);
  const rsa = op.adOperation.update.responsiveSearchAd;
  assert.deepEqual(rsa.headlines, [{ text: 'A', pinnedField: 'HEADLINE_1' }, { text: 'Anfrage per WhatsApp' }]);
  assert.deepEqual(rsa.descriptions, [{ text: 'Neu' }, { text: 'Bleibt' }]);
  assert.equal(gads_baue_texte_operation({ id: '1', responsiveSearchAd: rsa }, vorgabe), null);
  const voll = Array.from({ length: 15 }, (_, i) => ({ text: 'T' + i }));
  assert.equal(gads_baue_texte_operation({ id: '1', responsiveSearchAd: { headlines: voll, descriptions: [] } }, vorgabe), null);
  assert.ok('Ab €14 pro Person/Nacht – ganze Wohnung direkt vom Eigentümer, Rechnung mit MwSt.'.length <= 90);
});

test('Sitelinks: „ab 3“ in Beschreibung -> neuer Sitelink mit gleichem Link, alter entfernt; sonst nichts', () => {
  const ops = gads_baue_sitelink_personen_operationen([
    { link: 'S1', linkText: 'Angebot anfordern', description1: 'Ganze Wohnung ab 3 Personen', description2: 'Antwort in 24 h', urls: ['https://www.l8street.com/angebot'] },
    { link: 'S2', linkText: 'Wohnungen in Pforzheim', description1: 'Alle freien Monteurwohnungen', urls: ['https://www.l8street.com/pforzheim/'] },
    { link: 'S3', linkText: 'Ohne Link', description1: 'ab 3 Personen' }
  ]);
  assert.equal(ops.length, 3);
  assert.deepEqual(ops[0].assetOperation.create.sitelinkAsset,
    { linkText: 'Angebot anfordern', description1: 'Ganze Wohnung ab 2 Personen', description2: 'Antwort in 24 h' });
  assert.deepEqual(ops[0].assetOperation.create.finalUrls, ['https://www.l8street.com/angebot']);
  assert.equal(ops[1].campaignAssetOperation.create.fieldType, 'SITELINK');
  assert.equal(ops[2].campaignAssetOperation.remove, 'S1');
});

test('Ziel-URL: abweichend -> Update, gleich oder ohne Vorgabe -> nichts', () => {
  const op = gads_baue_zielseite_operation({ id: '9', finalUrls: ['https://www.l8street.com/'] }, 'https://www.l8street.com/pforzheim/');
  assert.deepEqual(op.adOperation.update.finalUrls, ['https://www.l8street.com/pforzheim/']);
  assert.equal(op.adOperation.updateMask, 'final_urls');
  assert.equal(gads_baue_zielseite_operation({ id: '9', finalUrls: ['https://www.l8street.com/pforzheim/'] }, 'https://www.l8street.com/pforzheim/'), null);
  assert.equal(gads_baue_zielseite_operation({ id: '9', finalUrls: ['x'] }, undefined), null);
});

test('Tag-Snippet: send_to auslesen, sonst leer', () => {
  assert.equal(gads_lies_send_to([{ eventSnippet: "gtag('event', 'conversion', {'send_to': 'AW-123/abcDEF'});" }]), 'send_to: AW-123/abcDEF');
  assert.equal(gads_lies_send_to(undefined), '');
});
