// Tests Hook 34 apiExtern (Inhaber 20.12.): Alltagsfälle aus dem Chat-Ablauf
const test = require('node:test');
const assert = require('node:assert');
const hk = require('./34_hooks.js');

const verweigert = e => (e.hookSpecificOutput || {}).permissionDecision === 'deny';

test('Push wird auch verkettet und mit Optionen erkannt', () => {
  assert.ok(hk.pruef_hk_ist_push({ tool_input: { command: 'git push -u origin x' } }));
  assert.ok(hk.pruef_hk_ist_push({ tool_input: { command: 'cd a && git -C b push' } }));
  assert.ok(!hk.pruef_hk_ist_push({ tool_input: { command: 'git status' } }));
});

test('Commit und Push in einem Befehl ist gesperrt', () => {
  assert.ok(verweigert(hk.pruef_hk_pruefe_verkettung({ tool_input: { command: 'git commit -m x && git push' } })));
  assert.ok(!verweigert(hk.pruef_hk_pruefe_verkettung({ tool_input: { command: 'git push -u origin x' } })));
});

test('Test zuerst: Code im Portal ohne Test auf dem Branch ist gesperrt', () => {
  const eingabe = { tool_input: { file_path: `${hk.WURZEL}/portal/dienst.mjs`, content: 'export const a = 1;' } };
  assert.ok(verweigert(hk.pruef_hk_pruefe_testzuerst(eingabe, [])));
  assert.ok(!verweigert(hk.pruef_hk_pruefe_testzuerst(eingabe, ['portal/dienst.test.mjs'])));
  const doku = { tool_input: { file_path: `${hk.WURZEL}/PARKPLATZ.md`, content: 'x' } };
  assert.ok(!verweigert(hk.pruef_hk_pruefe_testzuerst(doku, [])));
  const html = { tool_input: { file_path: `${hk.WURZEL}/header_footer.html`, new_string: '<p>x</p>' } };
  assert.ok(verweigert(hk.pruef_hk_pruefe_testzuerst(html, [])), 'Website-HTML: erst web_alltag.mjs (Copilot #87)');
  assert.ok(!verweigert(hk.pruef_hk_pruefe_testzuerst(html, ['pruefungen/web_alltag.mjs'])));
});

test('Auf main ist Bearbeiten gesperrt', () => {
  assert.ok(verweigert(hk.pruef_hk_pruefe_main('main')));
  assert.ok(!verweigert(hk.pruef_hk_pruefe_main('claude/x')));
});

test('Selbstprüfung: ohne Vermerk gesperrt, mit Vermerk frei', () => {
  const ordner = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'hk-'));
  const liste = `${ordner}/liste.md`;
  require('fs').writeFileSync(liste, '1. try/catch\n');
  assert.ok(verweigert(hk.pruef_hk_pruefe_selbst('diff a', ordner, liste)));
  hk.pruef_hk_merke_selbst('diff a', ordner, 'try/catch und Status geprüft, nichts zu beheben gefunden');
  assert.ok(!verweigert(hk.pruef_hk_pruefe_selbst('diff a', ordner, liste)));
});

test('Push nach main ist auch von einem anderen Branch aus gesperrt (Copilot #87)', () => {
  const push = befehl => ({ tool_input: { command: befehl } });
  assert.ok(verweigert(hk.pruef_hk_pruefe_pushziel(push('git push origin HEAD:main'))));
  assert.ok(verweigert(hk.pruef_hk_pruefe_pushziel(push('git push origin claude/x:refs/heads/main'))));
  assert.ok(verweigert(hk.pruef_hk_pruefe_pushziel(push('git push origin main'))));
  assert.ok(!verweigert(hk.pruef_hk_pruefe_pushziel(push('git push -u origin claude/main-fix'))));
  assert.ok(!verweigert(hk.pruef_hk_pruefe_pushziel(push('git push -u origin claude/login-realtime-data-xfjf1u'))));
});

test('Push nach main auch mit Anführungszeichen gesperrt (Copilot #88)', () => {
  const push = befehl => ({ tool_input: { command: befehl } });
  assert.ok(verweigert(hk.pruef_hk_pruefe_pushziel(push("git push origin 'HEAD:main'"))));
  assert.ok(verweigert(hk.pruef_hk_pruefe_pushziel(push('git push origin HEAD:"main"'))));
  assert.ok(!verweigert(hk.pruef_hk_pruefe_pushziel(push("git push origin 'claude/x'"))));
  assert.ok(verweigert(hk.pruef_hk_pruefe_pushziel(push('git push origin --all'))), 'Sammel-Push --all (Copilot #88)');
  assert.ok(verweigert(hk.pruef_hk_pruefe_pushziel(push('git push --mirror origin'))), 'Sammel-Push --mirror (Copilot #88)');
  assert.ok(verweigert(hk.pruef_hk_pruefe_pushziel(push("git push origin 'refs/heads/*:refs/heads/*'"))), 'Wildcard-Refspec (Copilot #88)');
});
