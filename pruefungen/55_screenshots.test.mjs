// Tests: node --test pruefungen/55_screenshots.test.mjs (Live-Prüfung nach Veröffentlichung, Inhaber 30.11.)
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { screens_finde_wohnung, screens_finde_stadt, screens_design_regeln } from './55_screenshots.mjs';

test('Live: erste Wohnungsseite der Startseite finden, sonst leer (Seite leer/kaputt)', () => {
  assert.strictEqual(screens_finde_wohnung('<a href="/stuttgart/">x</a><a class="k" href="/a/kf6/">KF6</a><a href="/a/cs3/">'), '/a/kf6/');
  assert.strictEqual(screens_finde_wohnung("<a href='https://a.l8street.com/a/st1'>"), '/a/st1/');
  assert.strictEqual(screens_finde_wohnung('<a href="/pforzheim/">Pforzheim</a>'), '');
  assert.strictEqual(screens_finde_wohnung(''), '');
});

test('Live: Stadtseite aus „Alle Wohnungen in … anzeigen“, sonst leer', () => {
  assert.strictEqual(screens_finde_stadt('<a href="/impressum/">I</a><a href="/stuttgart/" role="button">Alle Wohnungen in Stuttgart anzeigen →</a>'), '/stuttgart/');
  assert.strictEqual(screens_finde_stadt('<a href="/impressum/">Impressum</a>'), '');
});

test('Design-Standard: Prüfer bekommt die Entscheidungen aus DESIGN.md, ohne Datei nichts', () => {
  const regeln = screens_design_regeln(fs.readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8'));
  ['kein Knopf', 'Frei ab', 'pro Person/Nacht', 'hellgrau'].forEach(t => assert.ok(regeln.includes(t), `„${t}“ fehlt im Maßstab`));
  assert.ok(!regeln.includes('Gemessen im PR'), 'nur der Abschnitt Entscheidungen gehört in den Maßstab');
  assert.strictEqual(screens_design_regeln(''), '');
});
