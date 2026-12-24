// Tests: node --test pruefungen/57_design.test.mjs (Design-Pflicht, Inhaber 23.12.)
// Goldener Fall: eine absichtlich schlechte Seite muss jede Regel auslösen, eine gute Seite keine.
// Der Browser-Teil läuft nur, wo Playwright installiert ist (Job design-pflicht); die Rechen-Teile laufen überall.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { design_kontrast, design_mische, design_zoom_gesperrt, design_vergleiche, design_lade_playwright, design_messe_ordner } from './57_design.mjs';

const KOPF = '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>T</title>';
const SCHLECHT = `${KOPF}<meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no"></head>
<body style="margin:0;background:#ffffff;font:16px Arial">
<p id="blass" style="color:#b8bcc4">Preis ab 89 € pro Nacht – kaum lesbar</p>
<button id="winzig" style="width:18px;height:18px;padding:0;border:0;font-size:8px">ok</button><button id="nachbar" style="width:18px;height:18px;padding:0;border:0;font-size:8px">no</button>
<div id="breit" style="width:900px;height:20px;background:#eeeeee"></div>
<img id="ohnealt" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="40" height="40">
<p id="durchsichtig" style="color:rgba(0,0,0,0.2)">Halb durchsichtige Schrift</p>
<div id="cookie-banner" style="background:#1e293b;color:#64748b;padding:8px">Cookie-Hinweis mit blasser Schrift<div style="width:900px;height:4px">breiter Knopf</div></div>
<style>#feld::placeholder{color:#f4f4f4}#pfeil{position:relative}#pfeil::after{content:"›";position:absolute;right:-6px}</style>
<input id="feld" placeholder="Im Kalender wählen" style="background:#ffffff;border:1px solid #ccc;font-size:16px;height:40px">
<span id="tag" style="color:#d0d0d0">7</span>
<div style="position:relative;height:40px"><a id="pfeil" href="#a" style="display:inline-block;width:18px;height:18px;font-size:8px">aa</a><a id="pfeil2" href="#b" style="display:inline-block;width:18px;height:18px;font-size:8px">bb</a></div>
<p id="knapp" style="width:80px;overflow:hidden;white-space:nowrap">Monteurwohnung Pforzheim Bertholdstraße</p>
</body></html>`;
const GUT = `${KOPF}<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f6f8fb;color:#1e293b;font:16px Arial">
<h1>Monteurwohnung Pforzheim</h1><p>ab 11 € pro Person/Nacht</p>
<a href="#x" role="button" style="display:inline-block;padding:12px 18px;background:#4f5d7e;color:#ffffff">Zeitraum wählen</a>
<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="40" height="40" alt="Wohnzimmer">
</body></html>`;

test('Kontrast: Schwarz auf Weiß 21:1, hellgrau auf Weiß unter 4,5:1', () => {
  assert.strictEqual(Math.round(design_kontrast([0, 0, 0], [255, 255, 255])), 21);
  assert.ok(design_kontrast([184, 188, 196], [255, 255, 255]) < 4.5);
  assert.ok(design_kontrast([30, 41, 59], [246, 248, 251]) > 4.5);
  // Schwarz mit 20 % Deckkraft auf Weiß ist blasses Grau (ca. 1,6:1), nicht 21:1
  assert.ok(design_kontrast(design_mische([0, 0, 0, 0.2], [255, 255, 255]), [255, 255, 255]) < 2);
  assert.deepStrictEqual(design_mische([30, 41, 59], [255, 255, 255]), [30, 41, 59]);
});

test('Zoom: gesperrt bei user-scalable=NO oder maximum-scale unter 2, sonst frei', () => {
  assert.strictEqual(design_zoom_gesperrt('width=device-width, initial-scale=1.0'), false);
  assert.strictEqual(design_zoom_gesperrt('width=device-width, maximum-scale=5'), false);
  assert.strictEqual(design_zoom_gesperrt('width=device-width, user-scalable=NO'), true);
  assert.strictEqual(design_zoom_gesperrt('width=device-width, initial-scale=0.5, maximum-scale=0.5'), true);
  assert.strictEqual(design_zoom_gesperrt('width=device-width, maximum-scale=1.0'), true);
});

test('Bestand: bekannter Fund bleibt Hinweis, neuer Fehler macht rot, Hinweis-Regel macht nie rot', () => {
  const funde = [
    { regel: 'kontrast', seite: '/', kennung: 'p.alt', stufe: 'fehler', text: 'a' },
    { regel: 'kontrast', seite: '/', kennung: 'p.neu', stufe: 'fehler', text: 'b' },
    { regel: 'schrift_klein', seite: '/', kennung: 'small', stufe: 'hinweis', text: 'c' }
  ];
  const ergebnis = design_vergleiche(funde, ['kontrast|/|p.alt', 'kontrast|/|p.weg']);
  assert.deepStrictEqual(ergebnis.neu.map(f => f.kennung), ['p.neu']);
  assert.deepStrictEqual(ergebnis.bestand.map(f => f.kennung), ['p.alt']);
  assert.deepStrictEqual(ergebnis.erledigt, ['kontrast|/|p.weg']);
  assert.deepStrictEqual(ergebnis.hinweise.map(f => f.kennung), ['small']);
});

test('Browser: schlechte Seite löst jede Regel aus, gute Seite keine', async (t) => {
  if (!(await design_lade_playwright())) return t.skip('Playwright nicht installiert – läuft im Job design-pflicht');
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'l8-design-'));
  fs.mkdirSync(path.join(ordner, 'gut'));
  fs.writeFileSync(path.join(ordner, 'index.html'), SCHLECHT);
  fs.writeFileSync(path.join(ordner, 'gut', 'index.html'), GUT);
  const funde = await design_messe_ordner(ordner, [['schlecht', '/'], ['gut', '/gut/']]);
  const regeln = new Set(funde.filter(f => f.seite === '/').map(f => f.regel));
  ['kontrast', 'tippflaeche', 'querscrollen', 'bild_ohne_alt', 'zoom_gesperrt', 'text_abgeschnitten', 'schrift_klein'].forEach(r => {
    assert.ok(regeln.has(r), `Regel ${r} hat auf der schlechten Seite nicht ausgelöst (gefunden: ${[...regeln].join(', ')})`);
  });
  assert.ok(funde.some(f => f.regel === 'kontrast' && f.kennung.startsWith('p#durchsichtig')), 'halb durchsichtige Schrift nicht als Kontrastfehler erkannt');
  assert.ok(funde.some(f => f.seite === 'Cookie-Hinweis' && f.regel === 'kontrast'), 'Cookie-Hinweis wurde nicht gemessen');
  assert.ok(funde.some(f => f.seite === 'Cookie-Hinweis' && f.regel === 'querscrollen'), 'zu breiter Cookie-Hinweis nicht erkannt');
  const hat = (regel, anfang) => funde.some(f => f.seite === '/' && f.regel === regel && f.kennung.startsWith(anfang));
  assert.ok(hat('kontrast', 'input#feld'), 'blasser Platzhalter im Formularfeld nicht erkannt');
  assert.ok(hat('kontrast', 'span#tag'), 'einstelliger Text (Kalendertag) nicht gemessen');
  assert.ok(hat('tippflaeche', 'a#pfeil'), 'kleiner Link mit Pfeil-::after gilt fälschlich als große Fläche');
  assert.deepStrictEqual(funde.filter(f => f.seite === '/gut/').map(f => `${f.regel} ${f.kennung}`), []);
});

// Copilot #97: Bericht „design.md“ und Standard „DESIGN.md“ sind auf Mac/Windows dieselbe Datei – ein lokaler Lauf überschriebe den Standard
test('Bericht der Design-Pflicht heißt nicht wie der Design-Standard (Groß-/Kleinschreibung egal)', () => {
  const lies = datei => fs.readFileSync(new URL(`../${datei}`, import.meta.url), 'utf8');
  const lokal = (lies('pruefungen/57_design.mjs').match(/process\.env\.OUT_FILE \|\| '([^']+)'/) || [])[1];
  const ablauf = [...lies('.github/workflows/pruefungen.yml').matchAll(/OUT_FILE:\s*(.+)/g)].map(m => m[1].trim().replace(/^['"]|['"]$/g, ''));
  assert.strictEqual(lokal, 'design-bericht.md', 'lokaler Standardname des Berichts');
  assert.ok(ablauf.length > 0, 'OUT_FILE im Workflow nicht gefunden');
  ablauf.forEach(name => assert.strictEqual(name, 'design-bericht.md', 'OUT_FILE im Workflow (die Folgeschritte lesen genau diese Datei)'));
});
