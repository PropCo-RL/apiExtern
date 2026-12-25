// =================================================================
// 56 ADS-VORSCHAU – Pflicht vor jedem Merge mit Änderung in ads/ (Inhaber 07.12.2026)
// Baut aus dem echten Google-Ads-Stand (nach Plan, siehe ads/gads_vorschau.mjs) je Anzeigengruppe ein Bild wie in der
// Google-Suche, prüft die Regeln (rot bei Fremd-Stadt, Wix-Link, zu langen Texten) und lässt Claude die Bilder bewerten.
// Seit 08.12. (Inhaber): rot auch, wenn Google etwas abgelehnt hat, das noch an Aktivem hängt (ads/gads_richtlinien.mjs).
// Echte Google-Suchergebnisse lassen sich aus GitHub nicht zuverlässig fotografieren (keine Anzeigen für Roboter).
// Umgebung: G_ADS_KEY, GCP_SA_KEY, ANTHROPIC_API_KEY (fehlt -> Prüfung ausgefallen), OHNE_KI=1, AUSGABE (Standard ads-vorschau/),
//   OUT_FILE (Standard ads-vorschau.md). Exit 1 = Regel verletzt oder KI KRITISCH, 2 = Prüfung selbst ausgefallen.
// =================================================================
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { vorschau_lies_karten, vorschau_pruefe } from '../ads/gads_vorschau.mjs';
import { richtlinien_lies_befund } from '../ads/gads_richtlinien.mjs';

const MODEL = 'claude-sonnet-5-5';
const AUSGABE = path.resolve(process.env.AUSGABE || 'ads-vorschau');
const OUT_FILE = process.env.OUT_FILE || 'ads-vorschau.md';
const SYSTEM_PROMPT = `Du prüfst Vorschaubilder von Google-Suchanzeigen für Monteurwohnungen (L8 Street, www.l8street.com).
Je Bild: eine Anzeigengruppe mit Kampagne, Titel, Text und Zusatzlinks, so wie sie in der Google-Suche erscheint.
Prüfe aus Sicht eines Handwerkers, der nach „monteurzimmer <Stadt>“ sucht: passen Titel, Text und Zusatzlinks zur Stadt der Gruppe?
Funde: Links oder Texte zu anderen Städten, unsinnige oder doppelte Zusatzlinks, abgeschnittene Texte, falsche Preise, Werbung ohne Bezug.
Format (Markdown, Deutsch, knapp): ## Ergebnis (1–3 Sätze) · ## Funde (je Anzeigengruppe, nur echte Probleme).
Letzte Zeile exakt eine davon:
URTEIL: KRITISCH   (ein Kunde sieht falsche Stadt, falsche Wohnung oder irreführende Angaben)
URTEIL: OK         (sonst, auch bei kleinen Schönheitsfehlern)`;

async function ads_vorschau_starte() {
  let karten, richtlinien;
  try {
    const dateien = (process.env.GEAENDERTE_DATEIEN || '').split('\n').map(d => d.trim()).filter(Boolean);
    karten = await vorschau_lies_karten(dateien);
    richtlinien = await richtlinien_lies_befund(dateien);
  } catch (f) {
    return ads_vorschau_ende(`::error::Google Ads nicht lesbar: ${f.message}`, 2);
  }
  if (!karten.length) return ads_vorschau_ende('::error::Ads-Vorschau: keine aktive Anzeige gelesen – Prüfung ausgefallen.', 2); // Claude-Review #46: leer ist nicht grün
  const fehler = [...vorschau_pruefe(karten), ...richtlinien.fehler], hinweise = richtlinien.hinweise;
  let bericht = '';
  // Bericht mit den Regel-Funden zuerst schreiben: fällt die KI aus, gehen sie nicht verloren (Claude-Review #46)
  fs.writeFileSync(OUT_FILE, ads_vorschau_bericht(karten, fehler, bericht, hinweise, richtlinien.fehler.length));
  if (fehler.length) console.log(`Regel-Verstöße:\n${fehler.join('\n')}`);
  const bilder = await ads_vorschau_fotografiere(karten);
  if (process.env.OHNE_KI !== '1') {
    if (!process.env.ANTHROPIC_API_KEY) return ads_vorschau_ende('::error::ANTHROPIC_API_KEY fehlt – KI-Bewertung nicht möglich.', 2);
    bericht = await ads_vorschau_bewerte(bilder);
    if (!bericht.trim() || bericht.startsWith('KI-Bewertung fehlgeschlagen')) return ads_vorschau_ende(`::error::${bericht.trim() || 'KI-Antwort leer – Prüfung ausgefallen.'}`, 2);
    fs.writeFileSync(OUT_FILE, ads_vorschau_bericht(karten, fehler, bericht, hinweise, richtlinien.fehler.length));
  }
  if (fehler.length) return ads_vorschau_ende(`::error::Ads-Vorschau: ${fehler.length} Regel-Verstoß/Verstöße.\n${fehler.join('\n')}`, 1);
  if (/^\s*\**URTEIL:\s*KRITISCH/im.test(bericht)) return ads_vorschau_ende('::error::Ads-Vorschau: KI sieht kritischen Fund.', 1);
  if (bericht && !/^\s*\**URTEIL:\s*OK/im.test(bericht)) return ads_vorschau_ende('::error::Ads-Vorschau: KI-Antwort ohne Urteil.', 2);
  ads_vorschau_ende(`Ads-Vorschau: ${karten.length} Anzeigengruppe(n) OK.`);
}

function ads_vorschau_ende(text, code = 0) {
  console.log(text);
  process.exitCode = code;
}

// abgelehnt = Zahl der Richtlinien-Fehler (stehen in fehler); dann keine grüne Entwarnung (Copilot-Review #51)
export function ads_vorschau_bericht(karten, fehler, bericht, hinweise = [], abgelehnt = 0) {
  const richtlinien = abgelehnt ? `### 🔴 Google-Richtlinien: ${abgelehnt} Ablehnung(en) an Aktivem – siehe Regeln oben`
    : hinweise.length ? `### ℹ️ Google-Richtlinien: ${hinweise.length} Hinweis(e)` : '### 🟢 Google-Richtlinien: nichts Abgelehntes im Konto';
  const zeilen = karten.map(k => `| ${k.kampagne} › ${k.gruppe} | ${k.links.map(l => `${l.text} (${l.herkunft})`).join(', ') || '–'} |`);
  return ['<!-- ki-ads-vorschau -->', '## Google-Ads-Vorschau (Stand nach dem Merge)', '',
    fehler.length ? `### 🔴 Regeln: ${fehler.length} Verstoß/Verstöße\n${fehler.map(f => `- ${f}`).join('\n')}` : '### 🟢 Regeln: keine Verstöße', '',
    [richtlinien, ...hinweise.map(h => `- ${h}`)].join('\n'), '',
    '| Anzeigengruppe | Zusatzlinks (Ebene) |', '|---|---|', ...zeilen, '', bericht || '_Ohne KI-Bewertung._', '',
    '_Bilder: Artefakt „ads-vorschau“ dieses Laufs._'].join('\n');
}

// Karte wie in der Google-Suche (helles Design), Titel 1 + 2 wie angepinnt, sonst die ersten beiden
export function ads_vorschau_html(k) {
  const e = (s) => String(s || '').replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
  const t1 = k.titel.find(t => t.pin === 'HEADLINE_1') || k.titel[0], t2 = k.titel.find(t => t.pin === 'HEADLINE_2') || k.titel.find(t => t !== t1);
  const links = k.links.map(l => `<div class="link"><div class="lt">${e(l.text)}</div><div class="lb">${e(l.beschreibung)}</div><div class="lu">${e(l.url)} · ${e(l.herkunft)}</div></div>`).join('');
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>
body{font-family:Arial,sans-serif;margin:24px;width:652px;color:#202124}.kopf{font-size:12px;color:#5f6368;margin-bottom:10px}
.spon{font-weight:bold;font-size:14px;color:#202124}.dom{font-size:14px}.titel{color:#1a0dab;font-size:20px;margin:4px 0}
.text{font-size:14px;color:#4d5156;line-height:1.5}.link{border-top:1px solid #ebebeb;padding:10px 0}.lt{color:#1a0dab;font-size:16px}
.lb{font-size:13px;color:#4d5156}.lu{font-size:11px;color:#9aa0a6}</style></head><body>
<div class="kopf">${e(k.kampagne)} › ${e(k.gruppe)}</div>
<div class="spon">Gesponsert</div><div class="dom">${e((k.ziel.match(/^https?:\/\/([^/]+)/) || [])[1] || k.ziel)}</div>
<div class="titel">${e(t1?.text)}${t2 ? ` - ${e(t2.text)}` : ''}</div><div class="text">${e(k.texte.slice(0, 2).join(' '))}</div>
<div style="margin-top:8px">${links || '<div class="lb">keine Zusatzlinks</div>'}</div></body></html>`;
}

async function ads_vorschau_fotografiere(karten) {
  fs.mkdirSync(AUSGABE, { recursive: true });
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch();
  const bilder = [];
  try {
    const seite = await browser.newPage({ viewport: { width: 700, height: 400 } });
    for (const k of karten) {
      await seite.setContent(ads_vorschau_html(k));
      const datei = path.join(AUSGABE, `${`${k.kampagne}_${k.gruppe}`.replace(/[^A-Za-z0-9äöüÄÖÜ]+/g, '_')}.png`);
      await seite.screenshot({ path: datei, fullPage: true });
      bilder.push({ name: `${k.kampagne} › ${k.gruppe} (Stadt: ${k.stadt || 'keine'})`, datei });
    }
  } finally {
    await browser.close();
  }
  return bilder;
}

async function ads_vorschau_bewerte(bilder) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const kopf = process.env.ANTHROPIC_WORKSPACE_ID ? { defaultHeaders: { 'anthropic-workspace-id': process.env.ANTHROPIC_WORKSPACE_ID } } : {};
  const inhalt = bilder.flatMap(b => [{ type: 'text', text: `Anzeigengruppe: ${b.name}` },
    { type: 'image', source: { type: 'base64', media_type: 'image/png', data: fs.readFileSync(b.datei).toString('base64') } }]);
  inhalt.push({ type: 'text', text: 'Bewerte die Vorschaubilder nach den Regeln aus der Systemnachricht.' });
  try {
    const antwort = await new Anthropic(kopf).messages.create({ model: MODEL, max_tokens: 3000, system: SYSTEM_PROMPT, messages: [{ role: 'user', content: inhalt }] });
    return antwort.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  } catch (f) {
    return `KI-Bewertung fehlgeschlagen: ${f.message}`;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await ads_vorschau_starte().catch(f => ads_vorschau_ende(`::error::Ads-Vorschau technisch abgebrochen: ${f.message}`, 2));
}
