// =================================================================
// 44 MUTATIONSTEST für ads/ – prüfen die Tests überhaupt etwas? (Inhaber 02.12.2026, wie AppScripts_Write)
// Ohne KI: In GEÄNDERTEN Zeilen von ads/*.mjs wird je Durchlauf genau ein kleiner Fehler eingebaut
// (=== <-> !==, > <-> <=, < <-> >=, && <-> ||, true <-> false). Danach laufen die Tests in ads/ (npm test).
// Rot, wenn weniger als 60 % der eingebauten Fehler gefunden werden (ab 3 Fehlerstellen).
// Umgebung: BASIS_SHA, KOPF_SHA, ERGEBNIS_DATEI (optional, für den PR-Kommentar)
// =================================================================
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KONFIG = {
  WURZEL: path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  ORDNER: 'ads',
  MAX_FEHLER: 10, MIN_FEHLER: 3, GRENZE: 0.6, ZEIT_MS: 120000,
  TAUSCH: { '===': '!==', '!==': '===', '>=': '<', '<=': '>', '>': '<=', '<': '>=', '&&': '||', '||': '&&', true: 'false', false: 'true' },
  MUSTER: /===|!==|>=|<=|&&|\|\||\btrue\b|\bfalse\b|(?<![=>-])>(?!=)|(?<![<])<(?![=<])/g,
  MARKER: '<!-- mutationstest -->'
};

// ---------- Orchestrator ----------
function pruef_mutation_starte_pruefung() {
  const kandidaten = pruef_mutation_lies_kandidaten();
  if (kandidaten.length && !pruef_mutation_laufe_tests()) throw new Error('Tests in ads/ sind schon ohne eingebauten Fehler rot – erst beheben.');
  const auswahl = pruef_mutation_waehle_stellen(kandidaten, KONFIG.MAX_FEHLER);
  const ergebnisse = auswahl.map(stelle => ({ ...stelle, gefunden: pruef_mutation_teste_stelle(stelle) })).filter(e => e.gefunden !== null);
  const bewertung = pruef_mutation_bewerte_ergebnis(ergebnisse);
  if (auswahl.length && !ergebnisse.length) bewertung.fehler = 'Mutationstest: keine einzige gültige Mutation – nie still grün.';
  pruef_mutation_schreibe_ergebnis(ergebnisse, bewertung);
  if (bewertung.fehler) {
    console.log(`::error::${bewertung.fehler}`);
    process.exitCode = 1;
  }
}

// ---------- Fehlerstellen (ohne Git -> testbar) ----------
export function pruef_mutation_ist_code(datei) {
  return new RegExp(`^${KONFIG.ORDNER}/[^/]+\\.(js|mjs|cjs)$`).test(datei) && !/\.test\.(js|mjs|cjs)$/.test(datei);
}

// Strings, Template-Texte und Kommentare ausblenden (auch über Zeilen: /* */ und `…`), nur echter Code wird verändert
function pruef_mutation_blende_aus(zeile, zustand) {
  let ergebnis = '';
  for (let i = 0; i < zeile.length; i++) {
    const z = zeile[i];
    if (zustand.block) { if (z === '*' && zeile[i + 1] === '/') { zustand.block = false; i++; ergebnis += '  '; } else ergebnis += ' '; continue; }
    if (zustand.quote) {
      if (z === '\\') { ergebnis += '  '; i++; continue; }
      if (z === zustand.quote) zustand.quote = '';
      ergebnis += zustand.quote ? ' ' : z;
      continue;
    }
    if (z === '/' && zeile[i + 1] === '/') return ergebnis + ' '.repeat(zeile.length - i);
    if (z === '/' && zeile[i + 1] === '*') { zustand.block = true; ergebnis += '  '; i++; continue; }
    if (z === '\'' || z === '"' || z === '`') zustand.quote = z;
    ergebnis += z;
  }
  if (zustand.quote !== '`') zustand.quote = '';
  return ergebnis;
}

export function pruef_mutation_finde_stellen(text, geaenderteZeilen) {
  const stellen = [];
  const zustand = { block: false, quote: '' };
  String(text).split('\n').forEach((zeile, index) => {
    const sichtbar = pruef_mutation_blende_aus(zeile, zustand);
    if (!geaenderteZeilen.has(index + 1)) return;
    for (const treffer of sichtbar.matchAll(KONFIG.MUSTER)) stellen.push({ zeile: index + 1, spalte: treffer.index, alt: treffer[0], neu: KONFIG.TAUSCH[treffer[0]] });
  });
  return stellen;
}

export function pruef_mutation_baue_ein(text, stelle) {
  const zeilen = String(text).split('\n');
  const z = zeilen[stelle.zeile - 1];
  zeilen[stelle.zeile - 1] = z.slice(0, stelle.spalte) + stelle.neu + z.slice(stelle.spalte + stelle.alt.length);
  return zeilen.join('\n');
}

export function pruef_mutation_waehle_stellen(stellen, anzahl) {
  if (stellen.length <= anzahl) return stellen;
  const schritt = stellen.length / anzahl;
  return Array.from({ length: anzahl }, (_, i) => stellen[Math.floor(i * schritt)]);
}

export function pruef_mutation_bewerte_ergebnis(ergebnisse) {
  const gefunden = ergebnisse.filter(e => e.gefunden).length;
  const quote = ergebnisse.length ? gefunden / ergebnisse.length : 1;
  const text = `Mutationstest: ${gefunden} von ${ergebnisse.length} eingebauten Fehlern von den Tests gefunden (${Math.round(quote * 100)} %).`;
  if (ergebnisse.length < KONFIG.MIN_FEHLER || quote >= KONFIG.GRENZE) return { quote, text, fehler: '' };
  return { quote, text, fehler: `${text} Unter ${KONFIG.GRENZE * 100} %: Die Tests prüfen die geänderten Stellen nicht wirklich – Testfälle ergänzen, die bei diesen Fehlern rot werden.` };
}

// ---------- Ausführen (Git, Dateien, Tests) ----------
function pruef_mutation_lies_kandidaten() {
  const basis = process.env.BASIS_SHA || 'origin/main';
  const kopf = process.env.KOPF_SHA || 'HEAD';
  const dateien = pruef_mutation_lies_git(['diff', '--name-only', '--diff-filter=AMR', `${basis}...${kopf}`]).split('\n').filter(pruef_mutation_ist_code);
  return dateien.flatMap(datei => {
    const geaendert = pruef_mutation_lies_zeilen(basis, kopf, datei);
    const text = fs.readFileSync(path.join(KONFIG.WURZEL, datei), 'utf8');
    return pruef_mutation_finde_stellen(text, geaendert).map(s => ({ ...s, datei }));
  });
}

function pruef_mutation_lies_zeilen(basis, kopf, datei) {
  const zeilen = new Set();
  const diff = pruef_mutation_lies_git(['diff', '-U0', `${basis}...${kopf}`, '--', datei]);
  for (const t of diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const anzahl = t[2] === undefined ? 1 : Number(t[2]);
    for (let i = 0; i < anzahl; i++) zeilen.add(Number(t[1]) + i);
  }
  return zeilen;
}

// true = mindestens ein Test wurde durch den eingebauten Fehler rot; null = ungültige Mutation
function pruef_mutation_teste_stelle(stelle) {
  const pfad = path.join(KONFIG.WURZEL, stelle.datei);
  const original = fs.readFileSync(pfad, 'utf8');
  try {
    const mutant = pruef_mutation_baue_ein(original, stelle);
    if (!pruef_mutation_ist_gueltig(mutant, stelle.datei)) return null;
    fs.writeFileSync(pfad, mutant);
    return !pruef_mutation_laufe_tests();
  } finally {
    fs.writeFileSync(pfad, original);
  }
}

function pruef_mutation_ist_gueltig(text, datei) {
  const tempDatei = path.join(os.tmpdir(), `mutant_${process.pid}${path.extname(datei)}`);
  fs.writeFileSync(tempDatei, text);
  return spawnSync(process.execPath, ['--check', tempDatei]).status === 0;
}

// true = alle Tests in ads/ grün
function pruef_mutation_laufe_tests() {
  const r = spawnSync(process.execPath, ['--test'], { cwd: path.join(KONFIG.WURZEL, KONFIG.ORDNER), encoding: 'utf8', timeout: KONFIG.ZEIT_MS });
  return r.status === 0;
}

function pruef_mutation_schreibe_ergebnis(ergebnisse, bewertung) {
  console.log(bewertung.text);
  if (!process.env.ERGEBNIS_DATEI) return;
  const zeilen = ergebnisse.map(e => `| ${e.datei.split('/').pop()}:${e.zeile} | \`${e.alt}\` → \`${e.neu}\` | ${e.gefunden ? '✅ gefunden' : '❌ nicht bemerkt'} |`).join('\n');
  const kopf = `${KONFIG.MARKER}\n### 🧬 Mutationstest: ${bewertung.fehler ? '🔴' : '🟢'} ${bewertung.text}\n`;
  fs.writeFileSync(process.env.ERGEBNIS_DATEI, `${kopf}\n| Stelle | Fehler | Tests |\n|---|---|---|\n${zeilen}\n`);
}

function pruef_mutation_lies_git(argumente) {
  try {
    return execFileSync('git', argumente, { cwd: KONFIG.WURZEL, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch (fehler) {
    throw new Error(`git ${argumente[0]} fehlgeschlagen: ${fehler.message}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    pruef_mutation_starte_pruefung();
  } catch (fehler) {
    console.log(`::error::${fehler.message}`);
    if (process.env.ERGEBNIS_DATEI) fs.writeFileSync(process.env.ERGEBNIS_DATEI, `${KONFIG.MARKER}\n### 🧬 Mutationstest: ❌ FEHLER\n${fehler.message}`);
    process.exitCode = 1;
  }
}
