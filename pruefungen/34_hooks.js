// =================================================================
// 34 HOOKS apiExtern – feste Regeln für Claude Code (Inhaber 20.12., analog AppScripts_Write 34_hooks.js)
// Aufruf aus .claude/settings.json, Eingabe ist das Hook-JSON auf stdin:
//   regel      -> spielt bei jedem Aufwecken die Kurzregel ein
//   bearbeiten -> vor Edit/Write: nicht auf main; Code erst, wenn auf dem Branch ein Test im selben Bereich geändert ist
//   push       -> vor git push: Commit und Push getrennt, Selbstprüfung (HAEUFIGE_FUNDE.md), dann alle festen Prüfungen lokal
//   selbstgeprueft "<Ergebnis>" -> vermerkt die Selbstprüfung für den aktuellen Diff
// =================================================================
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const cd = require('./code_dateien.js');

const WURZEL = path.join(__dirname, '..');
const KONFIG = {
  REGEL: 'FESTE REGEL (Hook 34 apiExtern): Nie auf main. Plan -> Alltagsfall als Test -> Code. Keine Zwischenmeldungen; höchstens 3 Antworten seit der letzten Nutzernachricht. '
    + 'Vor jedem Push laufen die festen Prüfungen (60 Regeln, Web-Regeln, Alltagsfall, Tests). Pico v2 Pflicht. Buchungsformular nicht anfassen. Nebenfunde nur in PARKPLATZ.md.',
  SELBST_MIN_ZEICHEN: 40,
  SELBST_LISTE: path.join(__dirname, 'HAEUFIGE_FUNDE.md'),
  PRUEFUNGEN: [
    ['node', ['pruefungen/60_regeln.js']],
    ['node', ['pruefungen/web_regeln.mjs']],
    ['node', ['pruefungen/web_alltag.mjs']],
    ['node', ['--test', 'pruefungen/60_regeln.test.js', 'pruefungen/22_copilot_themen.test.js', 'pruefungen/34_hooks.test.js', 'pruefungen/55_screenshots.test.mjs',
      'pruefungen/43_44_ads.test.mjs', 'pruefungen/56_ads_vorschau.test.mjs']],
    ['npm', ['test', '--prefix', 'ads']] // wie typpruefung (Copilot #87)
  ]
};

// ---------- Orchestrator ----------
function pruef_hk_starte_hook() {
  const modus = process.argv[2];
  if (modus === 'selbstgeprueft') return pruef_hk_merke_selbst(pruef_hk_lies_aenderung(), pruef_hk_selbst_ordner(), process.argv[3]) && console.log('Selbstprüfung vermerkt.');
  const eingabe = pruef_hk_lies_eingabe();
  if (modus === 'regel') return pruef_hk_gib_aus({ hookSpecificOutput: { hookEventName: eingabe.hook_event_name || 'UserPromptSubmit', additionalContext: KONFIG.REGEL } });
  if (modus === 'bearbeiten') return pruef_hk_gib_aus(pruef_hk_erstes_verbot([() => pruef_hk_pruefe_main(pruef_hk_lies_zweig()), () => pruef_hk_pruefe_testzuerst(eingabe)]));
  if (modus !== 'push' || !pruef_hk_ist_push(eingabe)) return pruef_hk_gib_aus({});
  return pruef_hk_gib_aus(pruef_hk_erstes_verbot([
    () => pruef_hk_pruefe_main(pruef_hk_lies_zweig()),
    () => pruef_hk_pruefe_pushziel(eingabe),
    () => pruef_hk_pruefe_verkettung(eingabe),
    () => pruef_hk_pruefe_selbst(pruef_hk_lies_aenderung(), pruef_hk_selbst_ordner()),
    () => pruef_hk_pruefe_alles()
  ]));
}

function pruef_hk_erstes_verbot(schritte) {
  for (const schritt of schritte) {
    const ergebnis = schritt();
    if (ergebnis.hookSpecificOutput) return ergebnis;
  }
  return {};
}

function pruef_hk_verbot(grund) {
  return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `Hook 34 apiExtern: ${grund}` } };
}

// ---------- Regeln (testbar) ----------
function pruef_hk_pruefe_main(zweig) {
  return zweig === 'main' ? pruef_hk_verbot('Auf main wird nicht gearbeitet – erst einen Branch claude/<thema> anlegen.') : {};
}

// Ziel des Pushs: main als Refspec (main, HEAD:main, x:refs/heads/main) und Sammel-Push (--all, --mirror, Wildcard-Refspec) sind gesperrt, egal von welchem Branch
function pruef_hk_pruefe_pushziel(eingabe) {
  const befehl = String((eingabe.tool_input || {}).command || '');
  const nachMain = befehl.split(/&&|\|\||;|\n/).some(teil => /\bgit\b.*\bpush\b/.test(teil) && teil.trim().split(/\s+/).map(wort => wort.replace(/['"]/g, '')).some(wort => /^(?:\+?(?:[^:\s]*:)?(?:refs\/heads\/)?main|--all|--mirror|\S*\*\S*)$/.test(wort)));
  return nachMain ? pruef_hk_verbot('Push nach main ist gesperrt – nur auf den eigenen Branch pushen und per PR mergen.') : {};
}

function pruef_hk_pruefe_testzuerst(eingabe, branchDateien) {
  const pfad = path.relative(WURZEL, String((eingabe.tool_input || {}).file_path || '')).split(path.sep).join('/');
  if (!cd.pruef_cd_ist_code(pfad) && !cd.pruef_cd_ist_website_html(pfad)) return {};
  const neu = `${(eingabe.tool_input || {}).content || ''}\n${(eingabe.tool_input || {}).new_string || ''}`;
  if (/(\/\/|<!--) tests-ok:\s*\S/.test(neu) || /(\/\/|<!--) tests-ok:\s*\S/.test(pruef_hk_lies_datei(pfad))) return {};
  const dateien = branchDateien || pruef_hk_lies_branchdateien();
  if (dateien.some(d => cd.pruef_cd_ist_test(d) && cd.pruef_cd_bereich(d) === cd.pruef_cd_bereich(pfad))) return {};
  return pruef_hk_verbot(`Test zuerst: vor Code in '${pfad}' erst den Alltagsfall als Test im Bereich '${cd.pruef_cd_bereich(pfad)}' anlegen/ändern (Website: pruefungen/web_alltag.mjs). Ausnahme: // tests-ok: <Grund>.`);
}

function pruef_hk_ist_push(eingabe) {
  const befehl = String((eingabe.tool_input || {}).command || '');
  return befehl.split(/&&|\|\||;|\n/).some(teil => /^\s*(?:\S+=\S+\s+)*git(?:\s+-\S+(?:\s+[^-\s]\S*)?)*\s+push\b/.test(teil));
}

function pruef_hk_pruefe_verkettung(eingabe) {
  const befehl = String((eingabe.tool_input || {}).command || '');
  const commit = befehl.split(/&&|\|\||;|\n/).some(teil => /^\s*(?:\S+=\S+\s+)*git(?:\s+-\S+(?:\s+[^-\s]\S*)?)*\s+(?:commit|revert|cherry-pick|am|rebase|pull|merge)\b/.test(teil));
  return commit ? pruef_hk_verbot('Befehle, die Commits erzeugen, und git push getrennt aufrufen.') : {};
}

function pruef_hk_pruefe_selbst(diff, ordner, liste = KONFIG.SELBST_LISTE) {
  if (!String(diff).trim()) return {};
  const punkte = pruef_hk_lies_datei(path.relative(WURZEL, liste)) || pruef_hk_lies_absolut(liste);
  const nummeriert = punkte.split(/\r?\n/).filter(z => /^\d+\. /.test(z)).join('\n');
  if (!nummeriert) return pruef_hk_verbot('Prüfliste pruefungen/HAEUFIGE_FUNDE.md fehlt.');
  if (fs.existsSync(path.join(ordner, pruef_hk_schluessel(diff)))) return {};
  return pruef_hk_verbot(`erst Selbstprüfung des eigenen Diffs gegen pruefungen/HAEUFIGE_FUNDE.md:\n${nummeriert}\nDann: node pruefungen/34_hooks.js selbstgeprueft "<was geprüft, was behoben>"`);
}

function pruef_hk_merke_selbst(diff, ordner, ergebnis) {
  if (String(ergebnis || '').trim().length < KONFIG.SELBST_MIN_ZEICHEN) throw new Error(`Ergebnis zu kurz (mind. ${KONFIG.SELBST_MIN_ZEICHEN} Zeichen)`);
  fs.mkdirSync(ordner, { recursive: true });
  fs.writeFileSync(path.join(ordner, pruef_hk_schluessel(diff)), `${new Date().toISOString()}\n${String(ergebnis).trim()}\n`);
  return true;
}

function pruef_hk_pruefe_alles() {
  const rot = [];
  for (const [befehl, argumente] of KONFIG.PRUEFUNGEN) {
    const lauf = spawnSync(befehl, argumente, { cwd: WURZEL, encoding: 'utf8', timeout: 240000, maxBuffer: 100 * 1024 * 1024 });
    if (lauf.status !== 0) rot.push(`❌ ${argumente.join(' ')}\n${String(lauf.stdout || '').split('\n').filter(z => /❌|::error|not ok|Error/.test(z)).slice(0, 8).join('\n')}`);
  }
  return rot.length ? pruef_hk_verbot(`Push gesperrt – feste Prüfungen rot:\n${rot.join('\n')}`) : {};
}

// ---------- Git und Dateien ----------
function pruef_hk_git(argumente) {
  return spawnSync('git', ['-c', 'core.quotepath=false', ...argumente], { cwd: WURZEL, encoding: 'utf8', maxBuffer: 200 * 1024 * 1024 }).stdout || '';
}

function pruef_hk_lies_zweig() {
  return pruef_hk_git(['rev-parse', '--abbrev-ref', 'HEAD']).trim();
}

function pruef_hk_lies_branchdateien() {
  const abzweig = pruef_hk_git(['merge-base', 'origin/main', 'HEAD']).trim() || 'HEAD';
  return pruef_hk_git(['diff', '--name-only', '--diff-filter=AM', abzweig]).split('\n').concat(pruef_hk_git(['ls-files', '--others', '--exclude-standard']).split('\n')).filter(Boolean);
}

function pruef_hk_lies_aenderung() {
  const abzweig = pruef_hk_git(['merge-base', 'origin/main', 'HEAD']).trim();
  return abzweig ? pruef_hk_git(['diff', abzweig, 'HEAD']) : pruef_hk_git(['show', 'HEAD']);
}

function pruef_hk_selbst_ordner() {
  return path.join(path.resolve(WURZEL, pruef_hk_git(['rev-parse', '--git-common-dir']).trim() || '.git'), 'selbstpruefung');
}

function pruef_hk_schluessel(diff) {
  return require('crypto').createHash('sha256').update(String(diff)).digest('hex');
}

function pruef_hk_lies_datei(pfad) {
  return pruef_hk_lies_absolut(path.join(WURZEL, pfad));
}

function pruef_hk_lies_absolut(pfad) {
  try {
    return fs.readFileSync(pfad, 'utf8');
  } catch (fehler) {
    return '';
  }
}

function pruef_hk_lies_eingabe() {
  try {
    return JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  } catch (fehler) {
    return {};
  }
}

function pruef_hk_gib_aus(ergebnis) {
  process.stdout.write(JSON.stringify(ergebnis || {}));
}

if (require.main === module) pruef_hk_starte_hook();
module.exports = { WURZEL, pruef_hk_ist_push, pruef_hk_pruefe_verkettung, pruef_hk_pruefe_testzuerst, pruef_hk_pruefe_main, pruef_hk_pruefe_pushziel, pruef_hk_pruefe_selbst, pruef_hk_merke_selbst };
