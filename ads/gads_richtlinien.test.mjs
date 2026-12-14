// Richtlinien-Prüfung in der Pflicht-Kontrolle (Inhaber 08.12.: Google-Mails „Richtlinienverstöße“, „vorsichtig, damit wir nicht gesperrt werden“).
// Testdaten: Lauf „extras“ vom 08.12. (Abschnitte „Abgelehnte Assets“ und „Anzeigen-Freigabe“) – echte Asset-IDs, Ziele, Richtlinien.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { richtlinien_pruefe, richtlinien_name, richtlinien_themen, richtlinien_freigabe, richtlinien_plan_laeuft, richtlinien_set_eintraege } from './gads_richtlinien.mjs';
import { stadt_baue_abgelehnte_links } from './gads_stadt_anzeige.mjs';

const K = 'customers/4086957872';
const ZIEL = { policyTopicEntries: [{ type: 'PROHIBITED', evidences: [{ destinationMismatch: { urlTypes: ['FINAL_MOBILE_URL'] } }], topic: 'DESTINATION_MISMATCH' }], approvalStatus: 'DISAPPROVED' };
const TELEFON = { policyTopicEntries: [{ type: 'PROHIBITED', topic: 'PHONE_NUMBER_IN_AD_TEXT' }], approvalStatus: 'DISAPPROVED' };
// die 5 abgelehnten Assets im Konto am 08.12. (alle alte WhatsApp-Zusatzlinks)
const ASSETS_08_12 = [
  { id: '329532802160', type: 'SITELINK', policySummary: TELEFON, finalUrls: ['https://www.l8street.com/#:~:text=Marl-,Kontaktiere%20uns%20per%20WhatsApp,-E%2DMail'], sitelinkAsset: { linkText: 'Schreibe uns per WhatsApp' } },
  { id: '330753528926', type: 'SITELINK', policySummary: ZIEL, finalUrls: ['http://wa.me/17684801295'], sitelinkAsset: { linkText: 'WhatsApp' } },
  { id: '446756163553', type: 'SITELINK', policySummary: ZIEL, finalUrls: ['https://wa.me/4917684801295'], sitelinkAsset: { linkText: 'Anfrage per WhatsApp' } },
  { id: '446756702272', type: 'SITELINK', policySummary: ZIEL, finalUrls: ['https://wa.me/4917684801295'], sitelinkAsset: { linkText: 'Anfrage per WhatsApp' } },
  { id: '446756702281', type: 'SITELINK', policySummary: ZIEL, finalUrls: ['https://wa.me/4917684801295'], sitelinkAsset: { linkText: 'Anfrage per WhatsApp' } }];
const eintrag = (a, wo, verknuepfung) => ({ wo, verknuepfung, id: a.id, was: richtlinien_name(a, verknuepfung ? 'SITELINK' : undefined),
  status: a.policySummary.approvalStatus, themen: richtlinien_themen(a.policySummary) });
const RESTE = ASSETS_08_12.map(a => eintrag(a, '', undefined));
// alle zehn Anzeigen waren am 08.12. freigegeben
const ANZEIGEN_08_12 = [['Search › Pforzheim', '192140250216', '792916672225'], ['Search › Heilbronn', '205738582227', '833849338314'], ['Nähe Pforzheim › Nähe Pforzheim', '206189829081', '833452556298']]
  .map(([wo, gruppe, id]) => ({ wo, verknuepfung: `${K}/adGroupAds/${gruppe}~${id}`, id, was: `Anzeige ${id}`, status: 'APPROVED', themen: [] }));
// Stand vor PR #49 (Mail „Richtlinienverstöße (2)“): 446756163553 hing an „Pforzheim“, 446756702281 an „Nähe Pforzheim“
const WA_PF = `${K}/adGroupAssets/192140250216~446756163553~SITELINK`, WA_NAEHE = `${K}/adGroupAssets/206189829081~446756702281~SITELINK`;
const VOR_49 = { anzeigen: ANZEIGEN_08_12, reste: RESTE,
  assets: [eintrag(ASSETS_08_12[2], 'Search › Pforzheim', WA_PF), eintrag(ASSETS_08_12[4], 'Nähe Pforzheim › Nähe Pforzheim', WA_NAEHE),
    { wo: 'Search › Pforzheim', verknuepfung: `${K}/adGroupAssets/192140250216~446756163550~SITELINK`, id: '446756163550', was: 'Zusatzlink „Angebot anfordern“ (https://a.l8street.com/pforzheim/#angebot)', status: 'APPROVED', themen: [] }] };

test('Alltagsfall 08.12. (Mail „Richtlinienverstöße (2)“): abgelehnter WhatsApp-Link an aktiver Anzeigengruppe -> rot, mit Ort, Link, Ziel und Richtlinie', () => {
  const { fehler, hinweise } = richtlinien_pruefe(VOR_49, []);
  assert.deepEqual(fehler, [
    'Search › Pforzheim: Zusatzlink „Anfrage per WhatsApp“ (https://wa.me/4917684801295) von Google abgelehnt (Richtlinie: Abweichendes Ziel)',
    'Nähe Pforzheim › Nähe Pforzheim: Zusatzlink „Anfrage per WhatsApp“ (https://wa.me/4917684801295) von Google abgelehnt (Richtlinie: Abweichendes Ziel)']);
  // die übrigen 3 abgelehnten Assets hängen an nichts Aktivem -> nur Hinweis, die 2 verknüpften stehen nicht doppelt drin
  assert.equal(hinweise.length, 3);
  assert.ok(hinweise[0].includes('Schreibe uns per WhatsApp') && hinweise[0].includes('Telefonnummer im Text') && hinweise[0].includes('hängt aber an nichts Aktivem'));
  assert.ok(!hinweise.some(h => h.includes('446756163553') || h.includes('446756702281')));
  assert.ok(hinweise[2].includes('Asset 446756702272')); // gleicher Text und Ziel wie die verknüpften, aber eigenes Asset
});

test('Löst der Plan die abgelehnten Links (PR #49), ist die Prüfung grün; sie bleiben als Rest-Hinweis sichtbar', () => {
  const plan = stadt_baue_abgelehnte_links([{ resourceName: WA_PF, art: 'SITELINK', id: '446756163553' }, { resourceName: WA_NAEHE, art: 'SITELINK', id: '446756702281' }]);
  assert.equal(plan.length, 2);
  const { fehler, hinweise } = richtlinien_pruefe(VOR_49, plan);
  assert.deepEqual(fehler, []);
  assert.equal(hinweise.length, 5);
  // nur einer gelöst -> der andere bleibt rot
  assert.equal(richtlinien_pruefe(VOR_49, plan.slice(0, 1)).fehler.length, 1);
});

test('Stand 08.12. nach PR #49/#50: nichts Abgelehntes hängt mehr an Aktivem -> grün, 5 Reste als Hinweis', () => {
  const { fehler, hinweise } = richtlinien_pruefe({ anzeigen: ANZEIGEN_08_12, assets: [VOR_49.assets[2]], reste: RESTE }, []);
  assert.deepEqual(fehler, []);
  assert.equal(hinweise.length, 5);
  assert.deepEqual(richtlinien_pruefe({ anzeigen: [], assets: [], reste: [] }, undefined), { fehler: [], hinweise: [] });
  assert.deepEqual(richtlinien_pruefe(undefined, undefined), { fehler: [], hinweise: [] });
});

test('Abgelehnte Anzeige -> rot (auch an Kampagne/Konto verknüpfte Assets); eingeschränkt freigegeben -> nur Hinweis', () => {
  const anzeige = { ...ANZEIGEN_08_12[1], status: 'DISAPPROVED', themen: richtlinien_themen(ZIEL) };
  const kampagne = eintrag(ASSETS_08_12[1], 'Kampagne Search', `${K}/campaignAssets/23468824534~330753528926~SITELINK`);
  const konto = { ...eintrag(ASSETS_08_12[0], 'Konto', `${K}/customerAssets/329532802160~SITELINK`), status: 'APPROVED_LIMITED' };
  const { fehler, hinweise } = richtlinien_pruefe({ anzeigen: [ANZEIGEN_08_12[0], anzeige], assets: [kampagne, konto], reste: [] }, []);
  assert.deepEqual(fehler, ['Search › Heilbronn: Anzeige 833849338314 von Google abgelehnt (Richtlinie: Abweichendes Ziel)',
    'Kampagne Search: Zusatzlink „WhatsApp“ (http://wa.me/17684801295) von Google abgelehnt (Richtlinie: Abweichendes Ziel)']);
  assert.deepEqual(hinweise, ['Konto: Zusatzlink „Schreibe uns per WhatsApp“ (https://www.l8street.com/#:~:text=Marl-,Kontaktiere%20uns%20per%20WhatsApp,-E%2DMail) nur eingeschränkt freigegeben (Richtlinie: Telefonnummer im Text)']);
  // Plan löst Kampagnen-Link -> nur noch die Anzeige rot
  assert.equal(richtlinien_pruefe({ anzeigen: [anzeige], assets: [kampagne], reste: [] }, [{ campaignAssetOperation: { remove: kampagne.verknuepfung } }]).fehler.length, 1);
  assert.equal(richtlinien_pruefe({ anzeigen: [{ ...anzeige, themen: [] }], assets: [], reste: [] }, []).fehler[0], 'Search › Heilbronn: Anzeige 833849338314 von Google abgelehnt (Richtlinie: ohne Angabe)');
});

test('Namen und Themen: Zusatzlink mit Text und Ziel, Bild ohne Ziel mit ID, unbekannte Richtlinie im Original, keine Doppelten', () => {
  assert.equal(richtlinien_name(ASSETS_08_12[2], 'SITELINK'), 'Zusatzlink „Anfrage per WhatsApp“ (https://wa.me/4917684801295)');
  assert.equal(richtlinien_name({ id: '7', type: 'IMAGE', name: 'pforzheim_zimmer_quer' }, 'AD_IMAGE'), 'Bild „pforzheim_zimmer_quer“ (ID 7)');
  assert.equal(richtlinien_name({ id: '8', type: 'PRICE' }), 'Preis-Block (ID 8)');
  assert.equal(richtlinien_name({ id: '9', type: 'STRUCTURED_SNIPPET' }), 'STRUCTURED_SNIPPET (ID 9)');
  assert.deepEqual(richtlinien_themen({ policyTopicEntries: [{ topic: 'DESTINATION_MISMATCH' }, { topic: 'DESTINATION_MISMATCH' }, { topic: 'TRADEMARKS' }, {}] }), ['Abweichendes Ziel', 'TRADEMARKS']);
  assert.deepEqual(richtlinien_themen(undefined), []);
});

// Copilot-Review #51: ein PR, der nur z. B. ads/gads_richtlinien.mjs ändert, startet nach dem Merge keinen schreibenden Lauf –
// dann darf der Plan nicht als „löst das schon“ zählen. Pfade wie in .github/workflows/gads.yml (on.push.paths).
test('Plan zählt nur, wenn der Merge den schreibenden Lauf auslöst (Pfade wie gads.yml); sonst gilt der Stand, wie er ist', () => {
  assert.equal(richtlinien_plan_laeuft(['ads/gads_stadt_anzeige.mjs', 'ads/gads_stadt_anzeige.test.mjs']), true); // PR #49
  assert.equal(richtlinien_plan_laeuft(['ads/bilder/ludwigsburg/zimmer_quer.jpg']), true);
  assert.equal(richtlinien_plan_laeuft(['ads/gads_richtlinien.mjs', 'ads/gads_richtlinien.test.mjs', 'pruefungen/56_ads_vorschau.mjs', 'CLAUDE.md']), false); // dieser PR
  assert.equal(richtlinien_plan_laeuft(['ads/gads_stadt_anzeige.test.mjs', 'xads/gads_extras.mjs']), false);
  assert.equal(richtlinien_plan_laeuft([]), false);
  assert.equal(richtlinien_plan_laeuft(undefined), false);
  const yml = readFileSync(new URL('../.github/workflows/gads.yml', import.meta.url), 'utf8').match(/paths: \[(.*)\]/)[1].split(',').map(p => p.trim().replace(/'/g, ''));
  for (const pfad of yml) assert.equal(richtlinien_plan_laeuft([pfad.replace('**', 'heilbronn/zimmer_quer.jpg')]), true, pfad); // bleibt mit gads.yml im Gleichschritt
  assert.equal(yml.length, 6);
});

// Copilot-Review #51: Maps-Standorte hängen über Standort-Gruppen (Asset-Sets), nicht direkt. Echte Daten aus dem Lauf „extras“ 08.12.:
// Standort-Assets Heilbronn 318057898542 (Listing 395575086086628346) und 318057898560 (Listing 33684312793750643), Gruppe „L8 Heilbronn Standorte“
// (9144669294) an „Heilbronn“ (205738582227) und „Nähe Heilbronn“ (202168760306), Sammlung 9107180930 am Konto. Am 08.12. war kein Standort abgelehnt –
// die Ablehnung ist hier der angenommene Fall, den die Regel rot machen muss.
test('Maps-Standort über Standort-Gruppe: abgelehnt an aktiver Gruppe oder Konto-Sammlung -> rot statt „hängt an nichts Aktivem“; freigegeben -> grün', () => {
  const SET = `${K}/assetSets/9144669294`, SAMMLUNG = `${K}/assetSets/9107180930`;
  const ort = (id, status) => ({ id, type: 'LOCATION', policySummary: { approvalStatus: status, policyTopicEntries: status === 'DISAPPROVED' ? [{ topic: 'DESTINATION_MISMATCH' }] : [] } });
  const mitglied = (a, set) => ({ set, ...eintrag(a, '', undefined) });
  const links = [{ wo: 'Search › Heilbronn', verknuepfung: `${K}/adGroupAssetSets/205738582227~9144669294`, set: SET, name: 'L8 Heilbronn Standorte', eltern: SAMMLUNG },
    { wo: 'Nähe Heilbronn › Nähe Heilbronn', verknuepfung: `${K}/adGroupAssetSets/202168760306~9144669294`, set: SET, name: 'L8 Heilbronn Standorte', eltern: SAMMLUNG },
    { wo: 'Konto', verknuepfung: `${K}/customerAssetSets/9107180930`, set: SAMMLUNG, name: '', eltern: null }];
  // Stand 08.12.: beide Standorte freigegeben -> 6 Einträge (2 Standorte x 3 Verknüpfungen), nichts rot
  const gut = richtlinien_set_eintraege([mitglied(ort('318057898542', 'APPROVED'), SAMMLUNG), mitglied(ort('318057898560', 'APPROVED'), SAMMLUNG)], links);
  assert.equal(gut.length, 6);
  assert.ok(gut.every(e => !('set' in e)));
  assert.deepEqual(richtlinien_pruefe({ anzeigen: ANZEIGEN_08_12, assets: gut, reste: [] }, []), { fehler: [], hinweise: [] });
  // ein Standort abgelehnt: liegt in der Sammlung (Eltern der Gruppe) -> an beiden Anzeigengruppen und am Konto rot, kein „hängt an nichts Aktivem“
  const schlecht = ort('318057898542', 'DISAPPROVED');
  const assets = richtlinien_set_eintraege([mitglied(schlecht, SAMMLUNG), mitglied(ort('318057898560', 'APPROVED'), SAMMLUNG)], links);
  const { fehler, hinweise } = richtlinien_pruefe({ anzeigen: [], assets, reste: [eintrag(schlecht, '', undefined)] }, []);
  assert.deepEqual(fehler, ['Search › Heilbronn (Standort-Gruppe „L8 Heilbronn Standorte“): Maps-Standort (ID 318057898542) von Google abgelehnt (Richtlinie: Abweichendes Ziel)',
    'Nähe Heilbronn › Nähe Heilbronn (Standort-Gruppe „L8 Heilbronn Standorte“): Maps-Standort (ID 318057898542) von Google abgelehnt (Richtlinie: Abweichendes Ziel)',
    'Konto (Standort-Sammlung): Maps-Standort (ID 318057898542) von Google abgelehnt (Richtlinie: Abweichendes Ziel)']);
  assert.deepEqual(hinweise, []);
  // Mitglied direkt in der verknüpften Gruppe zählt ebenso; fremde Gruppe ohne Verknüpfung zählt nicht
  assert.equal(richtlinien_set_eintraege([mitglied(schlecht, SET)], links).length, 2);
  assert.deepEqual(richtlinien_set_eintraege([mitglied(schlecht, `${K}/assetSets/9107385396`)], links), []);
  assert.deepEqual(richtlinien_set_eintraege([{ ...mitglied(schlecht, SET), set: undefined }], [{ wo: 'Konto', verknuepfung: 'x', set: undefined, name: '', eltern: null }]), []);
  assert.deepEqual(richtlinien_set_eintraege(undefined, undefined), []);
});

// Google-Mail 14.12.2026: Bild 317931021485 an „Search“ abgelehnt („Image extensions text or graphic overlay“). Die Vorschau
// vom selben Tag meldete „nichts Abgelehntes“: Google speichert die Ablehnung beim Bild je Verwendung (AD_IMAGE), nicht im
// allgemeinen policy_summary des Assets. Die Prüfung muss die Verwendung lesen.
test('Alltagsfall 14.12.: Bild ist als AD_IMAGE abgelehnt, allgemein freigegeben -> rot an „Kampagne Search“', () => {
  const asset = { id: '317931021485', type: 'IMAGE', policySummary: { approvalStatus: 'APPROVED' },
    fieldTypePolicySummaries: [{ assetFieldType: 'AD_IMAGE', policySummaryInfo: { approvalStatus: 'DISAPPROVED',
      policyTopicEntries: [{ type: 'PROHIBITED', topic: 'IMAGE_EXTENSIONS_TEXT_OR_GRAPHIC_OVERLAY' }] } }] };
  const f = richtlinien_freigabe(asset, 'AD_IMAGE');
  assert.equal(f.status, 'DISAPPROVED');
  const link = `${K}/campaignAssets/23468824534~317931021485~AD_IMAGE`;
  const stand = { anzeigen: [], reste: [], assets: [{ wo: 'Kampagne Search', verknuepfung: link, id: asset.id, was: richtlinien_name(asset, 'AD_IMAGE'), ...f }] };
  assert.deepEqual(richtlinien_pruefe(stand, []).fehler, ['Kampagne Search: Bild (ID 317931021485) von Google abgelehnt (Richtlinie: Text oder Grafik im Bild)']);
  assert.deepEqual(richtlinien_pruefe(stand, [{ campaignAssetOperation: { remove: link } }]).fehler, []); // Plan löst es -> grün
  // ohne Verwendungs-Angabe gilt wie bisher der allgemeine Status; andere Verwendung zählt nicht
  assert.equal(richtlinien_freigabe({ policySummary: { approvalStatus: 'APPROVED' } }, 'AD_IMAGE').status, 'APPROVED');
  assert.equal(richtlinien_freigabe(asset, 'SITELINK').status, 'APPROVED');
  assert.equal(richtlinien_freigabe(ASSETS_08_12[1], 'SITELINK').status, 'DISAPPROVED');
});

test('Copilot-Review #60: je Quelle mehrere Einträge -> abgelehnter zählt, auch wenn ein freigegebener zuerst steht; eingeschränkt je Verwendung -> Hinweis', () => {
  const info = (approvalStatus) => ({ assetFieldType: 'AD_IMAGE', policySummaryInfo: { approvalStatus } });
  const bild = (...je) => ({ id: '317931021485', type: 'IMAGE', policySummary: { approvalStatus: 'APPROVED' }, fieldTypePolicySummaries: je });
  assert.equal(richtlinien_freigabe(bild(info('APPROVED'), info('DISAPPROVED')), 'AD_IMAGE').status, 'DISAPPROVED');
  assert.equal(richtlinien_freigabe(bild(info('APPROVED_LIMITED')), 'AD_IMAGE').status, 'APPROVED_LIMITED');
  // allgemeine Ablehnung behält Vorrang vor eingeschränkt je Verwendung
  assert.equal(richtlinien_freigabe({ ...bild(info('APPROVED_LIMITED')), policySummary: { approvalStatus: 'DISAPPROVED' } }, 'AD_IMAGE').status, 'DISAPPROVED');
  const f = richtlinien_freigabe(bild(info('APPROVED_LIMITED')), 'AD_IMAGE');
  const stand = { anzeigen: [], reste: [], assets: [{ wo: 'Kampagne Search', verknuepfung: 'x', id: '317931021485', was: 'Bild (ID 317931021485)', ...f }] };
  assert.deepEqual(richtlinien_pruefe(stand, []), { fehler: [], hinweise: ['Kampagne Search: Bild (ID 317931021485) nur eingeschränkt freigegeben (Richtlinie: ohne Angabe)'] });
});
