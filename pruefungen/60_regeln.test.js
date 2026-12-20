// Tests 60 Regeln (Inhaber 20.12.): Alltagsfälle aus echten apiExtern-Mustern (anfrage_mail.mjs, besuch_zaehler.mjs)
const test = require('node:test');
const assert = require('node:assert');
const r = require('./60_regeln.js');

const ALLE = n => new Set(Array.from({ length: n }, (_, i) => i + 1));

test('JSON.parse ohne try ist rot, mit try grün', () => {
  const ohne = "function a(t) {\n  const d = JSON.parse(t);\n  return d;\n}\n";
  const mit = "function a(t) {\n  try {\n    return JSON.parse(t);\n  } catch (fehler) {\n    return null;\n  }\n}\n";
  assert.strictEqual(r.pruef_rg_finde_ohne_try('x.mjs', ohne, ALLE(4)).length, 1);
  assert.strictEqual(r.pruef_rg_finde_ohne_try('x.mjs', mit, ALLE(7)).length, 0);
});

test('fetch mit .catch in der Kette und Klammern in Strings zählt als abgesichert', () => {
  const text = "function b() {\n  const s = '{ kein block';\n  return fetch(u, { method: 'POST' }).catch(() => null);\n}\n";
  assert.strictEqual(r.pruef_rg_finde_ohne_try('x.mjs', text, ALLE(4)).length, 0);
});

test('Template mit ${} bricht die Block-Erkennung nicht', () => {
  const text = "function c(x) {\n  const h = `<p>${x}</p>{`;\n  try {\n    return JSON.parse(h);\n  } catch (f) {\n    return h;\n  }\n}\n";
  assert.strictEqual(r.pruef_rg_finde_ohne_try('x.mjs', text, ALLE(8)).length, 0);
});

test('nur neue Zeilen zählen (Bestand bleibt grün)', () => {
  const text = "function a(t) {\n  return JSON.parse(t);\n}\n";
  assert.strictEqual(r.pruef_rg_finde_ohne_try('x.mjs', text, new Set([1])).length, 0);
});

test('neue Funktion über 30 Zeilen ist rot, mit funktion-ok grün', () => {
  const lang = 'function lang() {\n' + '  x++;\n'.repeat(31) + '}\n';
  assert.strictEqual(r.pruef_rg_finde_lange_funktionen('x.mjs', lang, ALLE(33)).length, 1);
  const ok = '// funktion-ok: HTML-Vorlage\n' + lang;
  assert.strictEqual(r.pruef_rg_finde_lange_funktionen('x.mjs', ok, ALLE(34)).length, 0);
  const pfeil = 'const kurz = async (a) => {\n  return a;\n};\n';
  assert.deepStrictEqual(r.pruef_rg_finde_funktionen(pfeil).map(f => [f.name, f.start, f.ende]), [['kurz', 1, 3]]);
});

test('neue Datei über 330 Zeilen ist rot', () => {
  assert.strictEqual(r.pruef_rg_pruefe_groesse('portal/a.mjs', 'x\n'.repeat(331), true).length, 1);
  assert.strictEqual(r.pruef_rg_pruefe_groesse('portal/a.mjs', 'x\n'.repeat(331), false).length, 0);
});

test('Status nur OK, RUECKFRAGE, FEHLER oder Manuell prüfen', () => {
  assert.strictEqual(r.pruef_rg_finde_status('x.mjs', ["return { status: 'OK' };", "zeile.status = 'Manuell prüfen';"]).length, 0);
  assert.strictEqual(r.pruef_rg_finde_status('x.mjs', ["return { status: 'ERLEDIGT' };"]).length, 1);
  assert.strictEqual(r.pruef_rg_finde_status('x.mjs', ["return { status: 'ERLEDIGT' }; // status-ok: fremde API"]).length, 0);
  assert.strictEqual(r.pruef_rg_finde_status('ads/gads_standorte.mjs', ["{ status: 'ENABLED' }"]).length, 0);
});

test('Mail-Versand nur mit Freigabe oder live-ok', () => {
  const ohne = "async function sende(m) {\n  await fetch(`${API}/messages/send`, { method: 'POST' });\n}\n";
  const frei = "async function sende(fall) {\n  if (!fall.freigegeben) return;\n  await fetch(`${API}/messages/send`, { method: 'POST' });\n}\n";
  const liveOk = "async function sende(m) {\n  // live-ok: Kunde fordert die Anmelde-Mail selbst an\n  await fetch(`${API}/messages/send`, { method: 'POST' });\n}\n";
  assert.strictEqual(r.pruef_rg_finde_versand('x.mjs', ohne, ALLE(3)).length, 1);
  assert.strictEqual(r.pruef_rg_finde_versand('x.mjs', frei, ALLE(4)).length, 0);
  assert.strictEqual(r.pruef_rg_finde_versand('x.mjs', liveOk, ALLE(4)).length, 0);
  const nurWort = "async function sende(m) {\n  const freigegeben = false;\n  await fetch(`${API}/messages/send`, { method: 'POST' });\n}\n";
  assert.strictEqual(r.pruef_rg_finde_versand('x.mjs', nurWort, ALLE(4)).length, 1, 'Wort ohne Bedingung zählt nicht (Copilot #87)');
});

test('Kommentare/Strings sind keine Aufrufe; ; in Strings und Callbacks beendet die Anweisung nicht (Copilot/Claude #87)', () => {
  const text = "function e(u) {\n  // fetch(u) nur Hinweis\n  const s = 'JSON.parse(text)';\n  return fetch(u, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }).then(r => { const a = 1; return a; }).catch(() => null);\n}\n";
  assert.strictEqual(r.pruef_rg_finde_ohne_try('x.mjs', text, ALLE(5)).length, 0);
});

test('.catch einer anderen Anweisung sichert JSON.parse nicht ab (Copilot #87)', () => {
  const text = "function d(t, u) {\n  const x = JSON.parse(t); fetch(u).catch(() => null);\n  return x;\n}\n";
  assert.strictEqual(r.pruef_rg_finde_ohne_try('x.mjs', text, ALLE(4)).length, 1);
});

test('Testpflicht je Bereich', () => {
  const lies = () => '';
  assert.strictEqual(r.pruef_rg_pruefe_testpflicht(['portal/dienst.mjs'], lies).length, 1);
  assert.strictEqual(r.pruef_rg_pruefe_testpflicht(['portal/dienst.mjs', 'portal/dienst.test.mjs'], lies).length, 0);
  assert.strictEqual(r.pruef_rg_pruefe_testpflicht(['generate.js', 'pruefungen/web_alltag.mjs'], lies).length, 0);
  assert.strictEqual(r.pruef_rg_pruefe_testpflicht(['generate.js', 'ads/a.test.mjs'], lies).length, 1);
  assert.strictEqual(r.pruef_rg_pruefe_testpflicht(['ads/x.mjs'], () => '// tests-ok: nur Konfig').length, 0);
  assert.strictEqual(r.pruef_rg_pruefe_testpflicht(['header_footer.html'], lies).length, 1, 'Website-HTML braucht den Alltagsfall (Copilot #87)');
  assert.strictEqual(r.pruef_rg_pruefe_testpflicht(['header_footer.html', 'pruefungen/web_alltag.mjs'], lies).length, 0);
});

test('Zeilennummern aus git diff -U0', () => {
  const diff = 'diff --git a/x b/x\n+++ b/x\n@@ -0,0 +1,2 @@\n+a\n+b\n@@ -10 +12,0 @@\n-weg\n@@ -20,1 +22 @@\n-alt\n+neu\n';
  assert.deepStrictEqual([...r.pruef_rg_lies_neue_zeilennummern(diff)], [1, 2, 22]);
});

test('jeder Treffer einer Zeile zählt einzeln (Copilot #87)', () => {
  const zwei = "async function a(u, t) {\n  fetch(u).catch(() => null); JSON.parse(t);\n}\n";
  const string = "async function a(u) {\n  const b = 'fetch(u)'; fetch(u);\n}\n";
  assert.strictEqual(r.pruef_rg_finde_ohne_try('x.mjs', zwei, ALLE(3)).length, 1);
  assert.strictEqual(r.pruef_rg_finde_ohne_try('x.mjs', string, ALLE(3)).length, 1);
  assert.strictEqual(r.pruef_rg_finde_status('x.mjs', ["a.status = 'OK'; a.status = 'ERLEDIGT';"]).length, 1);
});
