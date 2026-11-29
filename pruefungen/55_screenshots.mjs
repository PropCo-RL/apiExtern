// =================================================================
// SCREENSHOTS + KI-BEWERTUNG – je PR mit Website-Änderung (Inhaber 29.11.)
// Baut die Seiten mit den Testdaten aus web_alltag.mjs, fotografiert Startseite, Stadtseite und Wohnungsseite
// für Desktop und Handy und lässt Claude bewerten, ob alles sauber aussieht.
// Umgebung: ANTHROPIC_API_KEY (fehlt -> rot), OHNE_KI=1 (nur Screenshots), AUSGABE (Ordner, Standard screenshots/),
//   OUT_FILE (Bericht, Standard screenshots.md). Rot bei „URTEIL: KRITISCH“ oder ohne Urteil.
// =================================================================
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { web_alltag_baue } from './web_alltag.mjs';

const MODEL = 'claude-sonnet-5-5';
const AUSGABE = path.resolve(process.env.AUSGABE || 'screenshots');
const OUT_FILE = process.env.OUT_FILE || 'screenshots.md';
const SEITEN = [['startseite', '/'], ['stadtseite', '/pforzheim/'], ['wohnungsseite', '/a/kf6/']];
const GERAETE = [['desktop', { width: 1280, height: 800 }], ['handy', { width: 390, height: 844 }]];
const MAX_HOEHE = 4000;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

const SYSTEM_PROMPT = `Du prüfst Screenshots der Website a.l8street.com (Monteurwohnungen) nach einer Code-Änderung.
Die Seiten sind mit Testdaten gebaut: Platzhalterbilder, Testadressen und eine leere Karte sind normal und kein Fund.
Bewerte je Screenshot, ob die Seite sauber aussieht: überlappende oder abgeschnittene Texte, kaputtes Layout,
horizontales Scrollen auf dem Handy, unlesbare Preise, doppelte oder leere Bereiche, fehlender Kopf/Fuß, Knöpfe außerhalb des Bildschirms.
Format (Markdown, Deutsch, knapp): ## Ergebnis (1–3 Sätze) · ## Funde (je Screenshot-Name, nur echte Darstellungsfehler).
Letzte Zeile exakt eine davon:
URTEIL: KRITISCH   (Seite sichtbar kaputt: Inhalt unlesbar, Buchen/Preis nicht erreichbar, Layout zerfallen)
URTEIL: OK         (sonst, auch bei kleinen Schönheitsfehlern)`;

// -----------------------------------------------------------------
// 1. ORCHESTRATOR
// -----------------------------------------------------------------
async function screens_starte() {
  const ordner = path.join(AUSGABE, 'seiten');
  if (!web_alltag_baue(ordner)) return screens_ende('::error::Probe-Bau fehlgeschlagen.', 1);
  const server = await screens_starte_server(ordner);
  let bilder;
  try {
    bilder = await screens_fotografiere(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
  }
  console.log(`${bilder.length} Screenshot(s) in ${AUSGABE}`);
  if (process.env.OHNE_KI === '1') return screens_ende('Ohne KI-Bewertung beendet.');
  if (!process.env.ANTHROPIC_API_KEY) return screens_ende('::error::ANTHROPIC_API_KEY fehlt – KI-Bewertung nicht möglich.', 1);
  const bericht = await screens_bewerte(bilder);
  fs.writeFileSync(OUT_FILE, `<!-- ki-screenshots -->\n## KI-Bewertung der Screenshots (Desktop + Handy)\n\n${bericht}\n\n_Bilder: Artefakt „screenshots“ dieses Laufs._`);
  const kritisch = /^\s*\**URTEIL:\s*KRITISCH/im.test(bericht);
  if (kritisch || !/^\s*\**URTEIL:\s*OK/im.test(bericht)) return screens_ende('::error::Screenshots: kritischer Darstellungsfehler oder kein Urteil.', 1);
  screens_ende('Screenshots: URTEIL OK.');
}

function screens_ende(text, code = 0) {
  console.log(text);
  process.exitCode = code;
}

// -----------------------------------------------------------------
// 2. LOKALER SERVER FÜR DIE PROBE-SEITEN (Links sind absolut: /stadt/)
// -----------------------------------------------------------------
function screens_starte_server(ordner) {
  const server = http.createServer((anfrage, antwort) => {
    const pfad = decodeURIComponent(anfrage.url.split('?')[0]);
    let datei = path.join(ordner, path.normalize(pfad).replace(/^(\.\.[/\\])+/, ''));
    if (fs.existsSync(datei) && fs.statSync(datei).isDirectory()) datei = path.join(datei, 'index.html');
    if (!datei.startsWith(ordner) || !fs.existsSync(datei)) { antwort.writeHead(404); return antwort.end(); }
    antwort.writeHead(200, { 'Content-Type': MIME[path.extname(datei)] || 'application/octet-stream' });
    antwort.end(fs.readFileSync(datei));
  });
  return new Promise(fertig => server.listen(0, '127.0.0.1', () => fertig(server)));
}

// -----------------------------------------------------------------
// 3. SCREENSHOTS (ganze Seite, höchstens MAX_HOEHE Pixel)
// -----------------------------------------------------------------
async function screens_fotografiere(basis) {
  const { chromium } = createRequire(import.meta.url)('playwright'); // require: findet auch global installiertes Playwright
  const browser = await chromium.launch();
  const bilder = [];
  try {
    for (const [geraet, viewport] of GERAETE) {
      const seite = await browser.newPage({ viewport, isMobile: geraet === 'handy', hasTouch: geraet === 'handy' });
      for (const [name, url] of SEITEN) {
        await seite.goto(basis + url, { waitUntil: 'load', timeout: 30000 });
        await seite.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
        await seite.addStyleTag({ content: '#cookie-banner{display:none!important}' }); // fester Banner verdeckt sonst die Ganzseiten-Aufnahme
        const hoehe = Math.min(await seite.evaluate(() => document.documentElement.scrollHeight), MAX_HOEHE);
        const datei = path.join(AUSGABE, `${name}_${geraet}.png`);
        await seite.screenshot({ path: datei, fullPage: true, clip: { x: 0, y: 0, width: viewport.width, height: hoehe } });
        const breit = await seite.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        bilder.push({ name: `${name}_${geraet}${breit ? ' (Seite breiter als der Bildschirm – horizontales Scrollen!)' : ''}`, datei });
      }
      await seite.close();
    }
  } finally {
    await browser.close();
  }
  return bilder;
}

// -----------------------------------------------------------------
// 4. KI-BEWERTUNG
// -----------------------------------------------------------------
async function screens_bewerte(bilder) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const kopf = process.env.ANTHROPIC_WORKSPACE_ID ? { defaultHeaders: { 'anthropic-workspace-id': process.env.ANTHROPIC_WORKSPACE_ID } } : {};
  const client = new Anthropic(kopf);
  const inhalt = bilder.flatMap(b => [
    { type: 'text', text: `Screenshot: ${b.name}` },
    { type: 'image', source: { type: 'base64', media_type: 'image/png', data: fs.readFileSync(b.datei).toString('base64') } }
  ]);
  inhalt.push({ type: 'text', text: 'Bewerte die Screenshots nach den Regeln aus der Systemnachricht.' });
  try {
    const antwort = await client.messages.create({ model: MODEL, max_tokens: 4000, system: SYSTEM_PROMPT, messages: [{ role: 'user', content: inhalt }] });
    return antwort.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  } catch (f) {
    return `KI-Bewertung fehlgeschlagen: ${f.message}`;
  }
}

await screens_starte();
