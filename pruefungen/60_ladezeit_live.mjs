// =================================================================
// LADEZEIT LIVE – DESIGN_GRUNDLAGEN.md Teil A6 (Inhaber 19.12.), läuft in live-pruefung.yml nach dem Merge
// 1. Echte Nutzerdaten (Google, 28 Tage, 75. Perzentil) über PageSpeed Insights – nur mit PAGESPEED_API_KEY
//    (ohne Schlüssel ist das gemeinsame Tageskontingent leer) und nur, wenn Google genug Daten hat.
// 2. Sonst Testmessung mit Lighthouse (Handy, gedrosseltes Netz), 3 Läufe, Median.
// Pflicht (Exit 1): Hauptinhalt (LCP) > 2,5 s, Springen (CLS) > 0,1, Reaktion (INP, nur echte Daten) > 0,2 s.
// Hinweis: Blockierzeit (TBT) > 200 ms in der Testmessung (Ersatz für INP). Messung ausgefallen = Exit 2.
// Aufruf: node pruefungen/60_ladezeit_live.mjs <url>   Umgebung: OUT_FILE (Bericht anhängen), PAGESPEED_API_KEY (optional)
// =================================================================
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const GRENZEN = { lcpMs: 2500, cls: 0.1, inpMs: 200, tbtMs: 200 };
const LAEUFE = 3;

// -----------------------------------------------------------------
// 1. ORCHESTRATOR
// -----------------------------------------------------------------
async function ladezeit_starte(url) {
  if (!url) return ladezeit_ende('::error::Keine URL angegeben.', 2);
  const feld = await ladezeit_lies_feld(url);
  const werte = feld || ladezeit_miss_labor(url);
  if (!werte) return ladezeit_ende('::error::Ladezeit-Messung ausgefallen (weder Google-Daten noch Lighthouse).', 2);
  const ergebnis = ladezeit_bewerte(werte);
  const bericht = ladezeit_bericht(url, werte, ergebnis);
  if (process.env.OUT_FILE && fs.existsSync(process.env.OUT_FILE)) fs.appendFileSync(process.env.OUT_FILE, `\n\n${bericht}\n`);
  console.log(bericht);
  ladezeit_ende(ergebnis.pflicht.length ? '::error::Ladezeit: Pflicht-Grenze überschritten (DESIGN_GRUNDLAGEN.md A6).' : 'Ladezeit OK.', ergebnis.pflicht.length ? 1 : 0);
}

function ladezeit_ende(text, code = 0) {
  console.log(text);
  process.exitCode = code;
}

// -----------------------------------------------------------------
// 2. MESSEN
// -----------------------------------------------------------------
async function ladezeit_lies_feld(url) {
  if (!process.env.PAGESPEED_API_KEY) return null;
  try {
    const adresse = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?strategy=mobile&category=performance&url=${encodeURIComponent(url)}&key=${process.env.PAGESPEED_API_KEY}`;
    const antwort = await fetch(adresse, { signal: AbortSignal.timeout(120000) });
    return ladezeit_werte_aus_feld(await antwort.json());
  } catch (f) {
    console.log(`::warning::PageSpeed Insights nicht erreichbar (${f.message}) – Testmessung.`);
    return null;
  }
}

// Echte Nutzerdaten der Seite, sonst der ganzen Domain; ohne LCP oder CLS keine Aussage (Google-Regel)
export function ladezeit_werte_aus_feld(psi) {
  for (const quelle of ['loadingExperience', 'originLoadingExperience']) {
    const m = psi?.[quelle]?.metrics || {};
    const lcp = m.LARGEST_CONTENTFUL_PAINT_MS?.percentile;
    const cls = m.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile;
    if (lcp === undefined || cls === undefined) continue;
    return { art: quelle === 'loadingExperience' ? 'echte Nutzer (Seite)' : 'echte Nutzer (Domain)', lcp, cls: cls / 100, inp: m.INTERACTION_TO_NEXT_PAINT?.percentile };
  }
  return null;
}

function ladezeit_miss_labor(url) {
  const laeufe = [];
  for (let i = 0; i < LAEUFE; i += 1) {
    const datei = path.join(os.tmpdir(), `lighthouse_${i}.json`);
    try {
      execFileSync('npx', ['lighthouse', url, '--only-categories=performance', '--chrome-flags=--headless --no-sandbox', '--output=json', `--output-path=${datei}`, '--quiet'], { stdio: 'inherit', timeout: 180000 });
      const a = JSON.parse(fs.readFileSync(datei, 'utf8')).audits;
      laeufe.push({ lcp: a['largest-contentful-paint'].numericValue, cls: a['cumulative-layout-shift'].numericValue, tbt: a['total-blocking-time'].numericValue });
    } catch (f) {
      console.log(`::warning::Lighthouse-Lauf ${i + 1} fehlgeschlagen: ${f.message}`);
    }
  }
  return ladezeit_median(laeufe);
}

export function ladezeit_median(alleLaeufe) {
  const laeufe = alleLaeufe.filter(l => Number.isFinite(l.lcp) && Number.isFinite(l.cls)); // Lauf ohne Messwert = ausgefallen
  if (!laeufe.length) return null;
  const mitte = feld => {
    const werte = laeufe.map(l => l[feld]).sort((a, b) => a - b);
    const m = Math.floor(werte.length / 2);
    return werte.length % 2 ? werte[m] : (werte[m - 1] + werte[m]) / 2;
  };
  return { art: `Testmessung Lighthouse (Handy, Median aus ${laeufe.length})`, lcp: mitte('lcp'), cls: mitte('cls'), tbt: mitte('tbt') };
}

// -----------------------------------------------------------------
// 3. BEWERTEN (reine Logik, getestet)
// -----------------------------------------------------------------
export function ladezeit_bewerte(w) {
  const pflicht = [];
  const hinweis = [];
  if (w.lcp > GRENZEN.lcpMs) pflicht.push(`Hauptinhalt erst nach ${(w.lcp / 1000).toFixed(1)} s sichtbar (Grenze 2,5 s)`);
  if (w.cls > GRENZEN.cls) pflicht.push(`Layout springt beim Laden (CLS ${w.cls.toFixed(2)}, Grenze 0,1)`);
  if (w.inp !== undefined && w.inp > GRENZEN.inpMs) pflicht.push(`Reaktion auf Klicks ${w.inp} ms (Grenze 200 ms)`);
  if (w.tbt !== undefined && w.tbt > GRENZEN.tbtMs) hinweis.push(`Blockierzeit ${Math.round(w.tbt)} ms (Ziel ≤ 200 ms, Ersatz für die Reaktion auf Klicks)`);
  return { pflicht, hinweis };
}

export function ladezeit_bericht(url, w, e) {
  const zeilen = [`## Ladezeit ${url} (${w.art})`, `LCP ${(w.lcp / 1000).toFixed(2)} s · CLS ${w.cls.toFixed(3)}${w.inp !== undefined ? ` · INP ${w.inp} ms` : ''}${w.tbt !== undefined ? ` · TBT ${Math.round(w.tbt)} ms` : ''}`];
  if (e.pflicht.length) zeilen.push('', '**Pflicht verletzt:**', ...e.pflicht.map(t => `- ${t}`));
  if (e.hinweis.length) zeilen.push('', '**Hinweise:**', ...e.hinweis.map(t => `- ${t}`));
  return zeilen.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await ladezeit_starte(process.argv[2]).catch(f => ladezeit_ende(`::error::Ladezeit technisch abgebrochen: ${f.message}`, 2));
}
