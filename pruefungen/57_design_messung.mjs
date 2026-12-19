// =================================================================
// DESIGN-MESSUNG – harte Regeln aus DESIGN_GRUNDLAGEN.md, Teil A (Inhaber 19.12.)
// Läuft in 55_screenshots.mjs je Seite und Gerät: Barrierefreiheit (axe-core, WCAG 2.2 AA, Wirkung serious/critical),
// Layout-Springen (CLS > 0,1), horizontales Scrollen am Handy. Ladezeit des Hauptinhalts (LCP) nur als Hinweis
// (Probe-Bau läuft lokal, echte Ladezeit misst erst die Live-Seite).
// Bekannte Altfunde stehen in pruefungen/design_bestand.json („<Regel>@<Seite>#<Anzahl>“) und bleiben Hinweis – Neues ist Pflicht.
// =================================================================
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ORDNER = path.dirname(fileURLToPath(import.meta.url));
const GRENZEN = { cls: 0.1, lcpMs: 2500 };
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const HARTE_WIRKUNG = ['serious', 'critical'];
const FREMD_WIDGETS = ['[class*="elfsight-app"]']; // Bewertungs-Widget von Elfsight: fremder Code, bewusst immer geladen (CLAUDE.md)

// Vor dem Laden der Seite einhängen: sammelt Layout-Verschiebungen und LCP
// CLS wie Google: größtes Sitzungsfenster (Abstand < 1 s, Fenster ≤ 5 s), nicht die Summe aller Verschiebungen
export const DESIGN_BEOBACHTER = `window.__l8Design = { cls: 0, lcp: 0 }; let l8Fenster = { wert: 0, start: 0, letzte: 0 };
new PerformanceObserver(l => l.getEntries().forEach(e => { if (e.hadRecentInput) return;
  const neu = !l8Fenster.wert || e.startTime - l8Fenster.letzte >= 1000 || e.startTime - l8Fenster.start >= 5000;
  l8Fenster = neu ? { wert: e.value, start: e.startTime, letzte: e.startTime } : { ...l8Fenster, wert: l8Fenster.wert + e.value, letzte: e.startTime };
  window.__l8Design.cls = Math.max(window.__l8Design.cls, l8Fenster.wert); })).observe({ type: 'layout-shift', buffered: true });
new PerformanceObserver(l => l.getEntries().forEach(e => { window.__l8Design.lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });`;

// -----------------------------------------------------------------
// 1. MESSEN (Playwright-Seite ist geladen)
// -----------------------------------------------------------------
export async function design_messe(seite, url, geraet) {
  const roh = { url, geraet, axe: [], cls: 0, lcp: 0, breit: false };
  try {
    await seite.addScriptTag({ path: design_axe_pfad() });
    roh.axe = await seite.evaluate(async ([tags, fremd]) => {
      const r = await window.axe.run({ exclude: fremd.map(s => [s]) }, { runOnly: { type: 'tag', values: tags } });
      return r.violations.map(v => ({ regel: v.id, wirkung: v.impact, anzahl: v.nodes.length, text: v.help }));
    }, [WCAG_TAGS, FREMD_WIDGETS]);
  } catch (f) {
    roh.fehler = `axe-core nicht ausführbar: ${f.message}`;
  }
  const werte = await seite.evaluate(() => ({ ...(window.__l8Design || {}), breit: document.documentElement.scrollWidth > document.documentElement.clientWidth }));
  return { ...roh, cls: werte.cls || 0, lcp: werte.lcp || 0, breit: werte.breit };
}

function design_axe_pfad() {
  return createRequire(import.meta.url).resolve('axe-core/axe.min.js');
}

// -----------------------------------------------------------------
// 2. BEWERTEN (reine Logik, getestet)
// technisch = Messung selbst ausgefallen (Exit 2, kein Website-Fehler)
// -----------------------------------------------------------------
export function design_bewerte(messungen, bestand = design_lade_bestand()) {
  const pflicht = [];
  const hinweis = [];
  const technisch = [];
  for (const m of messungen) {
    const ort = `${m.url} (${m.geraet})`;
    if (m.fehler) technisch.push(`${ort}: ${m.fehler}`);
    for (const v of m.axe || []) {
      const text = `${ort}: Barrierefreiheit ${v.regel} – ${v.text} (${v.anzahl}×)`;
      const hart = HARTE_WIRKUNG.includes(v.wirkung) && !design_im_bestand(bestand, v.regel, m.url, v.anzahl);
      (hart ? pflicht : hinweis).push(text);
    }
    if (m.cls > GRENZEN.cls) pflicht.push(`${ort}: Layout springt beim Laden (CLS ${m.cls.toFixed(2)}, erlaubt ${GRENZEN.cls})`);
    if (m.breit && m.geraet === 'handy') pflicht.push(`${ort}: Seite breiter als der Handy-Bildschirm (horizontales Scrollen)`);
    if (m.lcp > GRENZEN.lcpMs) hinweis.push(`${ort}: Hauptinhalt erst nach ${Math.round(m.lcp)} ms sichtbar (Ziel ≤ ${GRENZEN.lcpMs} ms)`);
  }
  return { pflicht, hinweis, technisch };
}

// Bestand „<Regel>@<Seite>#<Anzahl>“; „*“ = ein Pfadteil (/a/*/ = jede Wohnungsseite, auch live);
// mehr betroffene Elemente als die bekannte Anzahl (ohne Angabe: 1) = neuer Fund → Pflicht
export function design_im_bestand(bestand, regel, url, anzahl = 1) {
  return bestand.some(eintrag => {
    const [r, rest] = eintrag.split('@');
    const [muster, erlaubt] = (rest || '').split('#');
    if (r !== regel || !muster || anzahl > (Number(erlaubt) || 1)) return false;
    const regex = new RegExp(`^${muster.split('*').map(t => t.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]+')}$`);
    return regex.test(url);
  });
}

export function design_bericht(ergebnis) {
  const zeilen = ['## Messung (DESIGN_GRUNDLAGEN.md, Teil A)'];
  if (ergebnis.technisch?.length) zeilen.push('', '**Messung ausgefallen (kein Website-Fehler):**', ...ergebnis.technisch.map(t => `- ${t}`));
  if (!ergebnis.pflicht.length && !ergebnis.hinweis.length && zeilen.length === 1) return `${zeilen[0]}\n\nAlle harten Regeln erfüllt.`;
  if (ergebnis.pflicht.length) zeilen.push('', '**Pflicht verletzt (PR rot):**', ...ergebnis.pflicht.map(t => `- ${t}`));
  if (ergebnis.hinweis.length) zeilen.push('', '**Hinweise:**', ...ergebnis.hinweis.map(t => `- ${t}`));
  return zeilen.join('\n');
}

function design_lade_bestand() {
  try {
    return JSON.parse(fs.readFileSync(path.join(ORDNER, 'design_bestand.json'), 'utf8')).bestand || [];
  } catch (f) {
    console.log(`::warning::design_bestand.json nicht lesbar: ${f.message}`);
    return [];
  }
}
