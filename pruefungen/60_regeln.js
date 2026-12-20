// =================================================================
// 60 REGELN – feste Prüfung ohne KI für apiExtern (Inhaber 20.12., analog AppScripts_Write 25/28/29/31 + Hook 34)
// Prüft nur NEUES (neue Dateien, neue Zeilen seit dem Abzweig von main); Bestand bleibt grün.
//   Größe: neue Code-Datei höchstens 330 Zeilen (Ausnahme // groesse-ok: <Grund>)
//   Funktion: neue Funktion höchstens 30 Zeilen (Ausnahme // funktion-ok: <Grund> direkt davor)
//   try/catch: neues JSON.parse( / fetch( nur in try oder mit .catch( (Ausnahme // try-ok: <Grund>)
//   Status: nur OK, RUECKFRAGE, FEHLER, „Manuell prüfen“ (Ausnahme // status-ok: <Grund>)
//   Versand: Mail-Senden nur in Funktion mit Freigabe (freigegeben) oder // live-ok: <Grund>
//   Testpflicht: geänderte Code-Datei braucht im selben PR einen geänderten Test im selben Bereich (// tests-ok: <Grund>)
// Aufruf: node pruefungen/60_regeln.js   Umgebung: BASIS_SHA, KOPF_SHA (sonst origin/main…HEAD)
// =================================================================
const { execFileSync } = require('child_process');
const cd = require('./code_dateien.js');

const KONFIG = {
  MAX_DATEI: 330,
  MAX_FUNKTION: 30,
  STATUS_ERLAUBT: ['OK', 'RUECKFRAGE', 'FEHLER', 'Manuell prüfen'],
  STATUS_FREMD: ['ENABLED', 'PAUSED', 'REMOVED', 'UNKNOWN', 'UNSPECIFIED'], // Google-Ads-API (fremder Status)
  VERSAND: /messages\/send|messages\.send\s*\(|drafts\/send|drafts\.send\s*\(|\bsendMail\s*\(|\bsendEmail\s*\(/,
  TRY_PFLICHT: /\bJSON\.parse\s*\(|(?<![\w.])fetch\s*\(/g
};

// ---------- Orchestrator ----------
function pruef_rg_starte_pruefung() {
  const basis = process.env.BASIS_SHA || pruef_rg_git(['merge-base', 'origin/main', 'HEAD']).trim();
  const kopf = process.env.KOPF_SHA || 'HEAD';
  const dateien = pruef_rg_lies_dateien(basis, kopf);
  const lies = pfad => pruef_rg_lies_datei(kopf, pfad);
  const funde = pruef_rg_pruefe_testpflicht(dateien.map(d => d.pfad), lies);
  for (const datei of dateien.filter(d => cd.pruef_cd_ist_code(d.pfad))) funde.push(...pruef_rg_pruefe_datei(datei, basis, kopf, lies));
  funde.forEach(f => console.log(`::error file=${f.datei}::❌ ${f.text}`));
  console.log(funde.length ? `❌ 60 Regeln: ${funde.length} Fund(e).` : '✅ 60 Regeln: alles grün.');
  if (funde.length) process.exitCode = 1;
}

function pruef_rg_pruefe_datei(datei, basis, kopf, lies) {
  const text = lies(datei.pfad);
  const neu = datei.status === 'A' ? new Set(text.split('\n').map((_, i) => i + 1)) : pruef_rg_lies_neue_zeilennummern(pruef_rg_git(['diff', '-U0', `${basis}...${kopf}`, '--', datei.pfad]));
  const neueZeilen = text.split('\n').filter((_, i) => neu.has(i + 1));
  return [
    ...pruef_rg_pruefe_groesse(datei.pfad, text, datei.status === 'A'),
    ...pruef_rg_finde_lange_funktionen(datei.pfad, text, neu),
    ...pruef_rg_finde_ohne_try(datei.pfad, text, neu),
    ...pruef_rg_finde_status(datei.pfad, neueZeilen),
    ...pruef_rg_finde_versand(datei.pfad, text, neu)
  ];
}

// ---------- Regeln (ohne Git -> testbar) ----------
function pruef_rg_pruefe_groesse(pfad, text, istNeu) {
  const anzahl = text.replace(/\n$/, '').split('\n').length;
  if (!istNeu || anzahl <= KONFIG.MAX_DATEI || /\/\/ groesse-ok:\s*\S/.test(text)) return [];
  return [{ datei: pfad, text: `Neue Datei hat ${anzahl} Zeilen (höchstens ${KONFIG.MAX_DATEI}) – aufteilen.` }];
}

function pruef_rg_finde_lange_funktionen(pfad, text, neu) {
  const zeilen = text.split('\n');
  return pruef_rg_finde_funktionen(text)
    .filter(f => neu.has(f.start) && f.ende - f.start + 1 > KONFIG.MAX_FUNKTION)
    .filter(f => !/\/\/ funktion-ok:\s*\S/.test(zeilen[f.start - 2] || ''))
    .map(f => ({ datei: pfad, text: `Funktion ${f.name} (Zeile ${f.start}) hat ${f.ende - f.start + 1} Zeilen (höchstens ${KONFIG.MAX_FUNKTION}).` }));
}

function pruef_rg_finde_ohne_try(pfad, text, neu) {
  const { tryTiefe: tiefe, istCode } = pruef_rg_scanne(text);
  const funde = [];
  let start = 0;
  text.split('\n').forEach((zeile, i) => {
    if (!neu.has(i + 1) || /\/\/ try-ok:\s*\S/.test(zeile)) { start += zeile.length + 1; return; }
    for (const treffer of zeile.matchAll(KONFIG.TRY_PFLICHT)) {
      const pos = start + treffer.index;
      if (istCode[pos] && !tiefe[pos] && !pruef_rg_hat_catch(text, pos, istCode)) funde.push({ datei: pfad, text: `Zeile ${i + 1}: ${treffer[0].trim()} ohne try/catch.` });
    }
    start += zeile.length + 1;
  });
  return funde;
}

// .catch( in derselben Anweisung: bis zum ersten ';' auf Klammer-Ebene 0 im Code (Strings/Kommentare zählen nicht), höchstens 2000 Zeichen
function pruef_rg_hat_catch(text, ab, istCode) {
  let ebene = 0;
  for (let i = ab; i < Math.min(text.length, ab + 2000); i++) {
    if (!istCode[i]) continue;
    const c = text[i];
    if ('([{'.includes(c)) ebene++;
    else if (')]}'.includes(c)) { if (--ebene < 0) return false; }
    else if (c === ';' && ebene === 0) return false;
    else if (c === '.' && /^\.catch\s*\(/.test(text.slice(i, i + 12))) return true;
  }
  return false;
}

function pruef_rg_finde_status(pfad, zeilen) {
  const funde = [];
  for (const zeile of zeilen) {
    if (/\/\/ status-ok:\s*\S/.test(zeile)) continue;
    for (const treffer of zeile.matchAll(/\bstatus\s*[:=]\s*['"`]([^'"`]+)['"`]/g)) {
      if (!KONFIG.STATUS_ERLAUBT.includes(treffer[1]) && !KONFIG.STATUS_FREMD.includes(treffer[1])) funde.push({ datei: pfad, text: `Status '${treffer[1]}' – erlaubt: ${KONFIG.STATUS_ERLAUBT.join(', ')}.` });
    }
  }
  return funde;
}

function pruef_rg_finde_versand(pfad, text, neu) {
  const zeilen = text.split('\n');
  const funktionen = pruef_rg_finde_funktionen(text);
  const funde = [];
  zeilen.forEach((zeile, i) => {
    if (!neu.has(i + 1) || !KONFIG.VERSAND.test(zeile)) return;
    const f = funktionen.filter(x => x.start <= i + 1 && x.ende >= i + 1).pop();
    const bereich = f ? zeilen.slice(f.start - 1, f.ende).join('\n') : zeile;
    if (/\bif\s*\([^)]*\bfreigegeben\b|\/\/ live-ok:\s*\S/.test(bereich)) return; // Freigabe als Bedingung, nicht nur als Wort (Copilot #87)
    funde.push({ datei: pfad, text: `Zeile ${i + 1}: Mail-Versand ohne Freigabe (freigegeben) oder // live-ok: <Grund>.` });
  });
  return funde;
}

function pruef_rg_pruefe_testpflicht(pfade, lies) {
  const tests = pfade.filter(cd.pruef_cd_ist_test).map(cd.pruef_cd_bereich);
  return pfade.filter(p => cd.pruef_cd_ist_code(p) || cd.pruef_cd_ist_website_html(p))
    .filter(p => !tests.includes(cd.pruef_cd_bereich(p)) && !/(\/\/|<!--) tests-ok:\s*\S/.test(lies(p)))
    .map(p => ({ datei: p, text: `Testpflicht: ${p} geändert, aber kein Test im Bereich '${cd.pruef_cd_bereich(p)}' (Website: pruefungen/web_alltag.mjs). Erst Alltagsfall als Test.` }));
}

// ---------- Scanner: Blöcke, Strings, Templates, Kommentare ----------
function pruef_rg_finde_funktionen(text) {
  return pruef_rg_scanne(text).bloecke.filter(b => b.name).map(b => ({ name: b.name, start: b.start, ende: b.ende }));
}

function pruef_rg_scanne(text) {
  const z = { text, i: 0, zeile: 1, stapel: [], modus: ['code'], tryTiefe: new Uint8Array(text.length + 1), istCode: new Uint8Array(text.length + 1), bloecke: [] };
  while (z.i < text.length) {
    z.tryTiefe[z.i] = z.stapel.filter(b => b.art === 'try').length;
    z.istCode[z.i] = z.modus[z.modus.length - 1] === 'code' ? 1 : 0;
    pruef_rg_schritt(z);
  }
  return z;
}

function pruef_rg_schritt(z) {
  const c = z.text[z.i], n = z.text[z.i + 1], modus = z.modus[z.modus.length - 1];
  if (c === '\n') z.zeile++;
  if (modus === 'tpl') return pruef_rg_schritt_template(z, c, n);
  if (modus !== 'code') return pruef_rg_schritt_text(z, c, modus);
  if (c === '/' && n === '/') { z.modus.push('zk'); z.i += 2; return; }
  if (c === '/' && n === '*') { z.modus.push('bk'); z.i += 2; return; }
  if (c === "'" || c === '"') { z.modus.push(c); z.i++; return; }
  if (c === '`') { z.modus.push('tpl'); z.i++; return; }
  if (c === '{') pruef_rg_oeffne_block(z);
  if (c === '}') pruef_rg_schliesse_block(z);
  z.i++;
}

function pruef_rg_schritt_text(z, c, modus) {
  if (modus === 'zk' && c === '\n') z.modus.pop();
  else if (modus === 'bk' && c === '*' && z.text[z.i + 1] === '/') { z.modus.pop(); z.i++; }
  else if ((modus === "'" || modus === '"') && c === '\\') z.i++;
  else if ((modus === "'" || modus === '"') && (c === modus || c === '\n')) z.modus.pop();
  z.i++;
}

function pruef_rg_schritt_template(z, c, n) {
  if (c === '\\') { z.i += 2; return; }
  if (c === '`') { z.modus.pop(); z.i++; return; }
  if (c === '$' && n === '{') { z.stapel.push({ art: 'tpl' }); z.modus.push('code'); z.i += 2; return; }
  z.i++;
}

function pruef_rg_oeffne_block(z) {
  const zeilenStart = z.text.lastIndexOf('\n', z.i - 1) + 1;
  const davor = z.text.slice(zeilenStart, z.i);
  const art = /\btry\s*$/.test(davor) ? 'try' : 'block';
  z.stapel.push({ art, start: z.zeile, name: pruef_rg_funktionsname(davor) });
}

function pruef_rg_schliesse_block(z) {
  const block = z.stapel.pop();
  if (!block) return;
  if (block.art === 'tpl') { z.modus.pop(); return; }
  if (block.name) z.bloecke.push({ name: block.name, start: block.start, ende: z.zeile });
}

function pruef_rg_funktionsname(davor) {
  const t = davor.trim();
  const f = t.match(/\bfunction\s*\*?\s*([\w$]*)\s*\([^]*\)\s*$/);
  if (f) return f[1] || '(anonym)';
  const pfeil = t.match(/^(?:export\s+)?(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:\([^]*\)|[\w$]+)\s*=>\s*$/);
  if (pfeil) return pfeil[1];
  const methode = t.match(/^(?:async\s+)?([\w$]+)\s*\([^]*\)\s*$/);
  return methode && !/^(if|for|while|switch|catch|function|return)$/.test(methode[1]) ? methode[1] : '';
}

// ---------- Git ----------
function pruef_rg_lies_neue_zeilennummern(diff) {
  const neu = new Set();
  for (const kopf of String(diff).matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)) {
    const start = Number(kopf[1]), anzahl = kopf[2] === undefined ? 1 : Number(kopf[2]);
    for (let k = 0; k < anzahl; k++) neu.add(start + k);
  }
  return neu;
}

function pruef_rg_lies_dateien(basis, kopf) {
  return pruef_rg_git(['diff', '--name-status', '--diff-filter=AMR', `${basis}...${kopf}`]).split('\n').filter(Boolean)
    .map(z => z.split('\t')).map(t => ({ status: t[0][0], pfad: t[t.length - 1] }));
}

function pruef_rg_lies_datei(kopf, pfad) {
  try {
    return pruef_rg_git(['show', `${kopf}:${pfad}`]);
  } catch (fehler) {
    return '';
  }
}

function pruef_rg_git(argumente) {
  return execFileSync('git', ['-c', 'core.quotepath=false', ...argumente], { encoding: 'utf8', maxBuffer: 200 * 1024 * 1024 });
}

if (require.main === module) pruef_rg_starte_pruefung();
module.exports = { pruef_rg_pruefe_groesse, pruef_rg_finde_lange_funktionen, pruef_rg_finde_ohne_try, pruef_rg_finde_status, pruef_rg_finde_versand,
  pruef_rg_pruefe_testpflicht, pruef_rg_finde_funktionen, pruef_rg_lies_neue_zeilennummern };
