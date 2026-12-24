// =================================================================
// SCREENSHOTS + KI-BEWERTUNG – je PR mit Website-Änderung (Inhaber 29.11.)
// Baut die Seiten mit den Testdaten aus web_alltag.mjs, fotografiert Startseite, Stadtseite und Wohnungsseite
// für Desktop und Handy und lässt Claude bewerten, ob alles sauber aussieht.
// Umgebung: ANTHROPIC_API_KEY (fehlt -> rot), OHNE_KI=1 (nur Screenshots), AUSGABE (Ordner, Standard screenshots/),
//   OUT_FILE (Bericht, Standard screenshots.md). Rot bei „URTEIL: KRITISCH“ oder ohne Urteil.
// LIVE_URL (z. B. https://a.l8street.com, Inhaber 30.11.): Prüfung NACH der Veröffentlichung – fotografiert die echte
//   Seite statt des Probe-Baus (Stadt-/Wohnungsseite = erste von der Startseite), Workflow live-pruefung.yml.
// Exit-Code: 1 = Darstellung KRITISCH (echter Fund), 2 = Prüfung selbst ausgefallen (Key, KI, Netz) – kein Website-Fehler.
// =================================================================
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { web_alltag_baue } from './web_alltag.mjs';

const MODEL = 'claude-sonnet-5-5';
const AUSGABE = path.resolve(process.env.AUSGABE || 'screenshots');
const OUT_FILE = process.env.OUT_FILE || 'screenshots.md';
const SEITEN = [['startseite', '/'], ['stadtseite', '/pforzheim/'], ['wohnungsseite', '/a/kf6/']];
const GERAETE = [['desktop', { width: 1280, height: 800 }], ['handy', { width: 390, height: 844 }]];
const MAX_HOEHE = 4000;
const LIVE_URL = (process.env.LIVE_URL || '').replace(/\/+$/, '');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

const SYSTEM_PROMPT = `Du prüfst Screenshots der Website a.l8street.com (Monteurwohnungen) nach einer Code-Änderung.
Die Seiten sind mit Testdaten gebaut: Platzhalterbilder, Testadressen und eine leere Karte sind normal und kein Fund.
Bewerte je Screenshot, ob die Seite sauber aussieht: überlappende oder abgeschnittene Texte, kaputtes Layout,
horizontales Scrollen auf dem Handy, unlesbare Preise, doppelte oder leere Bereiche, fehlender Kopf/Fuß, Knöpfe außerhalb des Bildschirms.
Format (Markdown, Deutsch, knapp): ## Ergebnis (1–3 Sätze) · ## Funde (je Screenshot-Name, nur echte Darstellungsfehler).
Letzte Zeile exakt eine davon:
URTEIL: KRITISCH   (Seite sichtbar kaputt: Inhalt unlesbar, Buchen/Preis nicht erreichbar, Layout zerfallen)
URTEIL: OK         (sonst, auch bei kleinen Schönheitsfehlern)`;
// Maßstab des Prüfers (Inhaber 23.12.): die Entscheidungen aus DESIGN.md; fehlt die Datei, bleibt es bei den Regeln oben
export function screens_design_regeln(text) {
  const teil = String(text || '').match(/## Entscheidungen des Inhabers\n([\s\S]*?)\n## /);
  if (!teil) return '';
  return `\nDesign-Standard der Seite (DESIGN.md). Weicht ein Screenshot sichtbar davon ab, nenne es unter „Funde“ mit dem Wort „Design-Standard“ (kein KRITISCH):\n${teil[1].trim()}`;
}
function screens_lies_design() {
  try {
    return screens_design_regeln(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'DESIGN.md'), 'utf8'));
  } catch {
    return '';
  }
}
const LIVE_HINWEIS = `\nACHTUNG: Diese Screenshots sind die ECHTE Live-Seite nach der Veröffentlichung (echte Daten, keine Testdaten).
Fehlende/kaputte Fotos, leere Wohnungs-Kacheln, fehlende Preise oder eine leere Seite sind hier echte Funde.`;

// -----------------------------------------------------------------
// 1. ORCHESTRATOR
// -----------------------------------------------------------------
async function screens_starte() {
  const bilder = LIVE_URL ? await screens_fotografiere_live() : await screens_fotografiere_probe();
  if (!bilder) return;
  console.log(`${bilder.length} Screenshot(s) in ${AUSGABE}`);
  if (process.env.OHNE_KI === '1') return screens_ende('Ohne KI-Bewertung beendet.');
  if (!process.env.ANTHROPIC_API_KEY) return screens_ende('::error::ANTHROPIC_API_KEY fehlt – KI-Bewertung nicht möglich.', 2);
  const bericht = await screens_bewerte(bilder);
  if (bericht.startsWith('KI-Bewertung fehlgeschlagen')) return screens_ende(`::error::${bericht}`, 2);
  const titel = LIVE_URL ? `<!-- ki-live -->\n## Live-Prüfung nach Veröffentlichung (${LIVE_URL}, Desktop + Handy)` : '<!-- ki-screenshots -->\n## KI-Bewertung der Screenshots (Desktop + Handy)';
  fs.writeFileSync(OUT_FILE, `${titel}\n\n${bericht}\n\n_Bilder: Artefakt „screenshots“ dieses Laufs._`);
  const kritisch = /^\s*\**URTEIL:\s*KRITISCH/im.test(bericht);
  if (kritisch) return screens_ende('::error::Screenshots: kritischer Darstellungsfehler.', 1);
  if (!/^\s*\**URTEIL:\s*OK/im.test(bericht)) return screens_ende('::error::Screenshots: KI-Antwort ohne Urteil – Prüfung ausgefallen.', 2);
  screens_ende('Screenshots: URTEIL OK.');
}

async function screens_fotografiere_probe() {
  const ordner = path.join(AUSGABE, 'seiten');
  if (!web_alltag_baue(ordner)) return screens_ende('::error::Probe-Bau fehlgeschlagen.', 1);
  const server = await screens_starte_server(ordner);
  try {
    return await screens_fotografiere(`http://127.0.0.1:${server.address().port}`, SEITEN);
  } finally {
    server.close();
  }
}

// Live: Startseite, erste Stadt- und erste Wohnungsseite von der Startseite (wechseln, darum nicht fest)
async function screens_fotografiere_live() {
  let startseite = '';
  try {
    const antwort = await fetch(`${LIVE_URL}/?pruefung=${Date.now()}`);
    if (antwort.status >= 400) return screens_ende(`::error::Live-Startseite antwortet mit HTTP ${antwort.status}.`, 1);
    startseite = await antwort.text();
  } catch (f) {
    return screens_ende(`::error::Live-Seite nicht erreichbar: ${f.message}`, 2);
  }
  const wohnung = screens_finde_wohnung(startseite);
  if (!wohnung) return screens_ende('::error::Live-Startseite ohne Wohnungs-Link (/a/…/) – Seite leer oder kaputt.', 1);
  const stadt = screens_finde_stadt(startseite); // ohne gefundenen Link keine geratene Stadtseite
  const seiten = [['startseite', '/'], ...(stadt ? [['stadtseite', stadt]] : []), ['wohnungsseite', wohnung]];
  return screens_fotografiere(LIVE_URL, seiten);
}

// Erste Stadtseite aus „Alle Wohnungen in <Ort> anzeigen“ der Startseite, sonst ''
export function screens_finde_stadt(html) {
  const treffer = String(html || '').match(/href=["'](\/[a-z0-9-]+\/)["'][^>]*>\s*Alle Wohnungen in/i);
  return treffer ? treffer[1] : '';
}

// Erster Link auf eine Wohnungsseite (/a/<kürzel>/) im HTML, sonst ''
export function screens_finde_wohnung(html) {
  const treffer = String(html || '').match(/href=["'](?:https?:\/\/[^/"']+)?(\/a\/[a-z0-9_-]+\/?)["']/i);
  if (!treffer) return '';
  return treffer[1].endsWith('/') ? treffer[1] : `${treffer[1]}/`;
}

function screens_ende(text, code = 0) {
  console.log(text);
  process.exitCode = code;
}

// -----------------------------------------------------------------
// 2. LOKALER SERVER FÜR DIE PROBE-SEITEN (Links sind absolut: /stadt/)
// -----------------------------------------------------------------
export function screens_starte_server(ordner) {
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
async function screens_fotografiere(basis, seiten) {
  const { chromium } = createRequire(import.meta.url)('playwright'); // require: findet auch global installiertes Playwright
  const browser = await chromium.launch();
  const bilder = [];
  try {
    for (const [geraet, viewport] of GERAETE) {
      const seite = await browser.newPage({ viewport, isMobile: geraet === 'handy', hasTouch: geraet === 'handy' });
      for (const [name, url] of seiten) {
        const antwort = await seite.goto(basis + url, { waitUntil: 'load', timeout: 30000 });
        const fehlt = antwort && antwort.status() >= 400 ? ` (Seite nicht gefunden: HTTP ${antwort.status()}!)` : '';
        await seite.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
        await seite.addStyleTag({ content: '#cookie-banner{display:none!important}' }); // fester Banner verdeckt sonst die Ganzseiten-Aufnahme
        const hoehe = Math.min(await seite.evaluate(() => document.documentElement.scrollHeight), MAX_HOEHE);
        const datei = path.join(AUSGABE, `${name}_${geraet}.png`);
        await seite.screenshot({ path: datei, fullPage: true, clip: { x: 0, y: 0, width: viewport.width, height: hoehe } });
        const breit = await seite.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        bilder.push({ name: `${name}_${geraet}${fehlt}${breit ? ' (Seite breiter als der Bildschirm – horizontales Scrollen!)' : ''}`, datei });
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
    const antwort = await client.messages.create({ model: MODEL, max_tokens: 4000, system: SYSTEM_PROMPT + screens_lies_design() + (LIVE_URL ? LIVE_HINWEIS : ''), messages: [{ role: 'user', content: inhalt }] });
    return antwort.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  } catch (f) {
    return `KI-Bewertung fehlgeschlagen: ${f.message}`;
  }
}

// Technischer Absturz (Timeout, Browser, Netz) = Prüfung ausgefallen (2), nicht „Website kaputt“ (1)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await screens_starte().catch(f => screens_ende(`::error::Prüfung technisch abgebrochen: ${f.message}`, 2));
}
