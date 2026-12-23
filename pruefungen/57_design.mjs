// =================================================================
// 57 DESIGN-PFLICHT – feste Prüfung ohne KI (Inhaber 23.12., Job design-pflicht in pruefungen.yml, läuft bei jedem PR)
// Baut die Seiten mit den Testdaten aus web_alltag.mjs, öffnet Start-, Stadt- und Wohnungsseite im Browser
// (PC 1280, Handy 390, schmal 320) und misst die Regeln aus DESIGN.md:
//   FEHLER (PR rot): kontrast (Text unter 4,5:1, großer Text unter 3:1) · tippflaeche (unter 24 × 24 px und zu dicht, Handy) ·
//     querscrollen (etwas ragt über den Bildschirm) · bild_ohne_alt · zoom_gesperrt
//   HINWEIS (nie rot): text_abgeschnitten · schrift_klein (unter 12 px)
// Bestand: bekannte Funde stehen in design_bestand.json und bleiben Hinweis – rot macht nur NEUES.
// Aufruf: node pruefungen/57_design.mjs [--bestand-schreiben]   Umgebung: OUT_FILE (Bericht, Standard design-bericht.md)
// Exit-Code: 1 = neuer Design-Fehler, 2 = Prüfung selbst ausgefallen (Browser, Bau).
// =================================================================
import fs from 'node:fs';
import os from 'node:os';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { web_alltag_baue } from './web_alltag.mjs';
import { screens_starte_server } from './55_screenshots.mjs';

const ORDNER = path.dirname(fileURLToPath(import.meta.url));
const BESTAND_DATEI = path.join(ORDNER, 'design_bestand.json');
const MESSUNG = path.join(ORDNER, '57_design_messung.js');
const OUT_FILE = process.env.OUT_FILE || 'design-bericht.md';
const SEITEN = [['startseite', '/'], ['stadtseite', '/pforzheim/'], ['wohnungsseite', '/a/kf6/']];
const GERAETE = [['pc', { width: 1280, height: 800 }], ['handy', { width: 390, height: 844 }], ['schmal', { width: 320, height: 700 }]];
const ERLAUBT = /^(http:\/\/127\.0\.0\.1[:/]|https:\/\/cdn\.jsdelivr\.net\/|data:)/;
const FEHLER_REGELN = ['kontrast', 'tippflaeche', 'querscrollen', 'bild_ohne_alt', 'zoom_gesperrt'];

// -----------------------------------------------------------------
// 1. ORCHESTRATOR
// -----------------------------------------------------------------
async function design_starte() {
  if (!(await design_lade_playwright())) return design_ende('::error::Design-Pflicht: Playwright fehlt – Prüfung ausgefallen.', 2);
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'l8-design-'));
  if (!web_alltag_baue(ordner)) return design_ende('::error::Design-Pflicht: Probe-Bau fehlgeschlagen.', 2);
  const funde = await design_messe_ordner(ordner, SEITEN);
  if (process.argv.includes('--bestand-schreiben')) return design_schreibe_bestand(funde);
  const ergebnis = design_vergleiche(funde, design_lies_bestand());
  fs.writeFileSync(OUT_FILE, design_bericht(ergebnis));
  ergebnis.neu.forEach(f => console.log(`::error::Design ${f.regel} (${f.seite}): ${f.text}`));
  design_ende(`Design-Pflicht: ${ergebnis.neu.length} neue Fehler, ${ergebnis.bestand.length} im Bestand, ${ergebnis.hinweise.length} Hinweis(e).`, ergebnis.neu.length ? 1 : 0);
}

function design_ende(text, code = 0) {
  console.log(text);
  process.exitCode = code;
}

// -----------------------------------------------------------------
// 2. MESSEN IM BROWSER
// -----------------------------------------------------------------
export async function design_lade_playwright() {
  try {
    return createRequire(import.meta.url)('playwright').chromium; // require: findet auch global installiertes Playwright
  } catch {
    return null;
  }
}

// seiten = [[name, url]] -> Funde aller Seiten und Geräte, je Regel/Seite/Kennung einmal
export async function design_messe_ordner(ordner, seiten) {
  const chromium = await design_lade_playwright();
  const server = await screens_starte_server(ordner);
  const funde = new Map();
  let browser = null;
  try {
    browser = await chromium.launch();
    for (const [geraet, viewport] of GERAETE) {
      const seite = await browser.newPage({ viewport, isMobile: geraet !== 'pc', hasTouch: geraet !== 'pc' });
      for (const [, url] of seiten) {
        const roh = await design_messe_seite(seite, `http://127.0.0.1:${server.address().port}${url}`, geraet);
        if (roh.hinweis) design_bewerte(roh.hinweis, 'Cookie-Hinweis').forEach(f => funde.set(design_schluessel(f), f));
        design_bewerte(roh.seite, url).forEach(f => funde.set(design_schluessel(f), f));
      }
      await seite.close();
    }
  } finally {
    server.close(); // zuerst: ein offener Server hielte Node sonst am Leben, auch wenn der Browser nicht startet
    if (browser) await browser.close().catch(() => {});
  }
  return [...funde.values()];
}

// Nur die eigene Seite messen: Fremd-Bausteine (Bewertungs-Widget, Karten, Fotos) wechseln täglich und gehören dem Anbieter.
// Erlaubt bleibt das Stylesheet (Pico über jsdelivr), sonst wäre die Seite ungestaltet.
async function design_messe_seite(seite, adresse, geraet) {
  await seite.route('**/*', weg => (ERLAUBT.test(weg.request().url()) ? weg.continue() : weg.abort()));
  await seite.goto(adresse, { waitUntil: 'load', timeout: 30000 });
  await seite.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await seite.addScriptTag({ path: MESSUNG });
  const hinweis = await seite.evaluate(g => window.l8DesignMesse(g, '#cookie-banner'), geraet); // erst der Cookie-Hinweis allein …
  await seite.addStyleTag({ content: '#cookie-banner{display:none!important}' }); // … dann die Seite ohne ihn (er verdeckt sie sonst)
  return { hinweis, seite: await seite.evaluate(g => window.l8DesignMesse(g), geraet) };
}

// -----------------------------------------------------------------
// 3. BEWERTEN (ohne Browser -> testbar)
// -----------------------------------------------------------------
function design_leuchtkraft([r, g, b]) {
  const kanal = w => (w / 255 <= 0.03928 ? w / 255 / 12.92 : ((w / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * kanal(r) + 0.7152 * kanal(g) + 0.0722 * kanal(b);
}

// WCAG-Kontrast zweier Farben [r, g, b] -> 1 bis 21
export function design_kontrast(vorn, hinten) {
  const hell = Math.max(design_leuchtkraft(vorn), design_leuchtkraft(hinten));
  const dunkel = Math.min(design_leuchtkraft(vorn), design_leuchtkraft(hinten));
  return (hell + 0.05) / (dunkel + 0.05);
}

// Halb durchsichtige Schrift: erst mit dem Hintergrund verrechnen, sonst gilt blasses Grau als Schwarz
export function design_mische(vorn, hinten) {
  const a = vorn.length > 3 ? vorn[3] : 1;
  return [0, 1, 2].map(i => vorn[i] * a + hinten[i] * (1 - a));
}

// Zoomen muss bis 200 % gehen: gesperrt bei user-scalable=no/0 oder maximum-scale unter 2 (Groß-/Kleinschreibung egal)
export function design_zoom_gesperrt(viewport) {
  const text = String(viewport).toLowerCase();
  const max = text.match(/maximum-scale\s*=\s*([\d.]+)/);
  return /user-scalable\s*=\s*(no|0)\b/.test(text) || (!!max && Number(max[1]) < 2);
}

// pc: Texte + Bilder · handy: alles · schmal (320): nur das Querscrollen
function design_bewerte(roh, seite) {
  // Der Fuß ist auf jeder Seite gleich: Funde dort zählen einmal („Fuß“), nicht je Seite
  const fund = (regel, kennung, text, fuss) => ({ regel, seite: fuss ? 'Fuß' : seite, kennung, text, stufe: FEHLER_REGELN.includes(regel) ? 'fehler' : 'hinweis' });
  const funde = roh.geraet === 'schmal' ? [] : design_bewerte_texte(roh, fund);
  if (roh.geraet !== 'pc') roh.zuBreit.forEach(k => funde.push(fund('querscrollen', k, `${k} ragt bei ${roh.geraet} über den Bildschirm`)));
  if (roh.geraet === 'schmal') return funde;
  roh.ohneAlt.forEach(k => funde.push(fund('bild_ohne_alt', k, `${k} ohne Bildbeschreibung (alt)`)));
  if (roh.geraet === 'pc') return funde;
  roh.tippflaechen.forEach(t => funde.push(fund('tippflaeche', t.kennung, `${t.kennung} ist ${t.breite} × ${t.hoehe} px und zu dicht am nächsten Ziel (24 × 24)`, t.fuss)));
  if (!roh.viewport || design_zoom_gesperrt(roh.viewport)) funde.push(fund('zoom_gesperrt', 'meta viewport', `Viewport „${roh.viewport}“: fehlt oder sperrt das Zoomen`));
  return funde;
}

function design_bewerte_texte(roh, fund) {
  const funde = [];
  for (const t of roh.texte) {
    const gross = t.groesse >= 24 || (t.groesse >= 18.66 && t.fett);
    const wert = t.hinten ? design_kontrast(design_mische(t.vorn, t.hinten), t.hinten) : 21; // null = Bild/Verlauf dahinter, nicht messbar
    if (wert < (gross ? 3 : 4.5)) funde.push(fund('kontrast', t.kennung, `${t.kennung}: Kontrast ${wert.toFixed(1)}:1 (mindestens ${gross ? '3' : '4,5'}:1)`, t.fuss));
    if (t.knapp) funde.push(fund('text_abgeschnitten', t.kennung, `${t.kennung} ist abgeschnitten`, t.fuss));
    if (t.groesse < 12) funde.push(fund('schrift_klein', t.kennung, `${t.kennung}: Schrift ${t.groesse} px (unter 12 px)`, t.fuss));
  }
  return funde;
}

function design_schluessel(fund) {
  return `${fund.regel}|${fund.seite}|${fund.kennung}`;
}

// funde + Bestand (Schlüssel) -> neu (rot), bestand (bekannt), erledigt (kann aus dem Bestand), hinweise
export function design_vergleiche(funde, bestand) {
  const fehler = funde.filter(f => f.stufe === 'fehler');
  const gefunden = new Set(fehler.map(design_schluessel));
  return {
    neu: fehler.filter(f => !bestand.includes(design_schluessel(f))),
    bestand: fehler.filter(f => bestand.includes(design_schluessel(f))),
    erledigt: bestand.filter(s => !gefunden.has(s)),
    hinweise: funde.filter(f => f.stufe !== 'fehler')
  };
}

// -----------------------------------------------------------------
// 4. BESTAND + BERICHT
// -----------------------------------------------------------------
function design_lies_bestand() {
  try {
    return JSON.parse(fs.readFileSync(BESTAND_DATEI, 'utf8')).funde || [];
  } catch {
    return [];
  }
}

function design_schreibe_bestand(funde) {
  const liste = funde.filter(f => f.stufe === 'fehler').map(design_schluessel).sort();
  const hinweis = 'Bekannte Design-Funde (57_design.mjs): bleiben Hinweis, bis sie behoben sind. Nur kürzen, nie von Hand erweitern – neu schreiben: --bestand-schreiben.';
  fs.writeFileSync(BESTAND_DATEI, `${JSON.stringify({ hinweis, funde: liste }, null, 2)}\n`);
  design_ende(`Design-Bestand geschrieben: ${liste.length} Fund(e).`);
}

function design_bericht(e) {
  const liste = (titel, zeilen) => (zeilen.length ? `\n### ${titel}\n${zeilen.map(z => `- ${z}`).join('\n')}\n` : '');
  const zeile = f => `**${f.regel}** (${f.seite}): ${f.text}`;
  return `<!-- design-pflicht -->\n## Design-Pflicht (gemessen im Browser, Regeln: DESIGN.md)\n\n` +
    `${e.neu.length ? `🔴 ${e.neu.length} neue Fehler` : '🟢 Keine neuen Fehler'} · ${e.bestand.length} im Bestand · ${e.hinweise.length} Hinweis(e)\n` +
    liste('Neu (PR rot)', e.neu.map(zeile)) + liste('Hinweise (nie rot)', e.hinweise.slice(0, 15).map(zeile)) +
    liste('Behoben – kann aus design_bestand.json', e.erledigt);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await design_starte().catch(f => design_ende(`::error::Design-Pflicht technisch abgebrochen: ${f.message}`, 2));
}
