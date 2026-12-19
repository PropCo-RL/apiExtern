// Tests: node --test pruefungen/57_58_design.test.mjs (Design-Prüfung, Inhaber 19.12.)
// Alltagsfall: PR ändert die Wohnungsseite; Messung findet einen neuen Kontrastfehler -> rot, der bekannte Altfund
// scrollable-region-focusable auf /a/kf6/ bleibt Hinweis. Inhaber hat im Tab 'Website_Design' Bilder mit gut/schlecht
// bewertet -> die neuesten je Urteil gehen als Vergleich an die KI; ein zweiter Lauf desselben Commits legt nichts doppelt ab.
import test from 'node:test';
import assert from 'node:assert';
import { design_bewerte, design_bericht, design_im_bestand } from './57_design_messung.mjs';
import { screens_ergebnis } from './55_screenshots.mjs';
import { ablage_waehle_referenzen, ablage_datei_id, ablage_schluessel, ablage_baue_zeile, ablage_referenz_inhalt } from './58_design_ablage.mjs';

const BESTAND = ['scrollable-region-focusable@/a/*/'];

test('Messung: neuer schwerer Verstoß rot, Altfund aus Bestand und leichte Verstöße nur Hinweis', () => {
  const m = [{ url: '/a/kf6/', geraet: 'handy', cls: 0.02, lcp: 900, breit: false, axe: [
    { regel: 'scrollable-region-focusable', wirkung: 'serious', anzahl: 1, text: 'Scrollbereich per Tastatur' },
    { regel: 'color-contrast', wirkung: 'serious', anzahl: 3, text: 'Kontrast zu gering' },
    { regel: 'region', wirkung: 'moderate', anzahl: 2, text: 'Inhalt außerhalb von Bereichen' }] }];
  const e = design_bewerte(m, BESTAND);
  assert.strictEqual(e.pflicht.length, 1);
  assert.match(e.pflicht[0], /color-contrast/);
  assert.strictEqual(e.hinweis.length, 2);
});

test('Messung: Layout-Springen und Handy-Querscrollen rot, langsamer Hauptinhalt nur Hinweis', () => {
  const e = design_bewerte([
    { url: '/', geraet: 'handy', cls: 0.25, lcp: 3100, breit: true, axe: [] },
    { url: '/', geraet: 'desktop', cls: 0, lcp: 100, breit: true, axe: [] }], []);
  assert.strictEqual(e.pflicht.length, 2);
  assert.match(e.pflicht[0], /CLS 0\.25/);
  assert.match(e.pflicht[1], /horizontales Scrollen/);
  assert.match(e.hinweis[0], /3100 ms/);
  assert.match(design_bericht(e), /Pflicht verletzt/);
  assert.match(design_bericht({ pflicht: [], hinweis: [] }), /Alle harten Regeln erfüllt/);
});

test('Messung: axe nicht ausführbar ist Ausfall (2), kein Website-Fehler und kein stilles Grün', () => {
  const e = design_bewerte([{ url: '/', geraet: 'desktop', cls: 0, lcp: 0, axe: [], fehler: 'axe-core nicht ausführbar: x' }], []);
  assert.strictEqual(e.pflicht.length, 0);
  assert.strictEqual(e.technisch.length, 1);
  assert.strictEqual(screens_ergebnis(e, 'OK', 'ok')[1], 2);
});

test('Ergebnis: Pflicht-Verstoß bleibt 1, auch wenn die KI ausfällt; KRITISCH 1; ohne Urteil 2; sonst 0', () => {
  const rot = { pflicht: ['x'], hinweis: [], technisch: [] };
  const gruen = { pflicht: [], hinweis: [], technisch: [] };
  assert.strictEqual(screens_ergebnis(rot, '', 'KI-Bewertung fehlgeschlagen: Netz')[1], 1);
  assert.strictEqual(screens_ergebnis(gruen, 'KRITISCH', 'b')[1], 1);
  assert.strictEqual(screens_ergebnis(gruen, '', 'KI-Bewertung fehlgeschlagen: Netz')[1], 2);
  assert.strictEqual(screens_ergebnis(gruen, '', 'ohne Urteil')[1], 2);
  assert.strictEqual(screens_ergebnis(gruen, 'OK', 'b')[1], 0);
});

test('Bestand: /a/*/ gilt für jede Wohnungsseite (live wechselnd), nicht für andere Seiten oder Regeln', () => {
  assert.ok(design_im_bestand(BESTAND, 'scrollable-region-focusable', '/a/renningen/'));
  assert.ok(!design_im_bestand(BESTAND, 'scrollable-region-focusable', '/pforzheim/'));
  assert.ok(!design_im_bestand(BESTAND, 'color-contrast', '/a/kf6/'));
  assert.ok(!design_im_bestand(BESTAND, 'scrollable-region-focusable', '/a/renningen/', 2), 'mehr Elemente als bekannt = neuer Fund');
  assert.ok(design_im_bestand(['target-size@/*/#3'], 'target-size', '/pforzheim/', 3));
});

test('Ablage: neueste Inhaber-Urteile je gut/schlecht, ohne Urteil oder Bild übersprungen', () => {
  const link = n => `https://drive.google.com/file/d/ABCDEFGHIJK${n}/view`;
  const zeilen = [
    ['PR90_a_start', 'gut', '', link(1)], ['PR91_a_start', 'schlecht', 'zu viel Text oben', link(2)],
    ['PR92_a_start', '', '', link(3)], ['PR93_a_start', 'Gut ', 'ruhig', link(4)], ['PR94_a_start', 'schlecht', '', ''],
    ['PR95_a_start', 'gut', '', link(5)]];
  const r = ablage_waehle_referenzen(zeilen, 1);
  assert.deepStrictEqual(r.map(x => x.schluessel), ['PR95_a_start', 'PR91_a_start']);
  assert.strictEqual(r[1].begruendung, 'zu viel Text oben');
  assert.strictEqual(ablage_waehle_referenzen(zeilen, 3).length, 4);
});

test('Ablage: Drive-ID aus Link, Schlüssel je PR/Commit/Bild, Zeile mit leerer Entscheidung', () => {
  assert.strictEqual(ablage_datei_id('https://drive.google.com/file/d/1AbCdEfGhIjK_l-9/view?usp=drivesdk'), '1AbCdEfGhIjK_l-9');
  assert.strictEqual(ablage_datei_id('https://drive.google.com/open?id=1AbCdEfGhIjKlm'), '1AbCdEfGhIjKlm');
  assert.strictEqual(ablage_datei_id('kein Link'), '');
  assert.strictEqual(ablage_schluessel({ pr: '86', commit: 'abcdef1234' }, 'wohnungsseite_handy'), 'PR86_abcdef1_wohnungsseite_handy');
  assert.strictEqual(ablage_schluessel({ art: 'live', pr: '', commit: '1234567890' }, 'startseite_desktop'), 'live_1234567_startseite_desktop');
  assert.strictEqual(ablage_schluessel({ art: 'probe', commit: '1234567890' }, 'startseite_desktop'), 'probe_1234567_startseite_desktop');
  const z = ablage_baue_zeile('PR86_x', 'L', { pr: '86', urteil: 'OK', bericht: 'b' }, { url: '/a/kf6/', geraet: 'handy', name: 'wohnungsseite_handy' }, new Date('2026-12-19T10:00:00Z'));
  assert.deepStrictEqual(z.slice(0, 5), ['PR86_x', '', '', 'L', '2026-12-19T10:00:00.000Z']);
  assert.strictEqual(JSON.parse(z[5]).seite, '/a/kf6/');
});

test('Ablage: Vergleichsbeispiele als Text + Bild vor den neuen Screenshots, ohne Beispiele nichts', () => {
  assert.deepStrictEqual(ablage_referenz_inhalt([]), []);
  const inhalt = ablage_referenz_inhalt([{ schluessel: 'PR91', urteil: 'schlecht', begruendung: 'zu viel Text', daten: 'QUJD' }]);
  assert.strictEqual(inhalt.length, 4);
  assert.match(inhalt[1].text, /„schlecht“ – zu viel Text/);
  assert.strictEqual(inhalt[2].type, 'image');
});
