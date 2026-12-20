// Tests: node --test pruefungen/22_copilot_themen.test.js
const test = require('node:test');
const assert = require('node:assert');
const cp = require('./22_copilot_themen.js');

test('Heikle Themen in neuen Zeilen erkennen', () => {
  const zeilen = ["  GmailApp.createDraft(an, betreff, text);", "  if (!KONFIG.VL_ENTWURF_SCHARF) return;", "  blatt.deleteRows(2, 5);", "  const url = LODGIFY_URL + id;"];
  assert.deepStrictEqual(cp.pruef_cp_finde_themen(zeilen, '', []), ['Mails/Entwürfe', 'Live-Schalter', 'Löschen in Sheets', 'Lodgify']);
});

test('Weitere Versandwege: reply, Entwurf senden, Gmail-Dienst', () => {
  assert.deepStrictEqual(cp.pruef_cp_finde_themen(['  thread.reply(text);'], '', []), ['Mails/Entwürfe']);
  assert.deepStrictEqual(cp.pruef_cp_finde_themen(['  entwurf.send();'], '', []), ['Mails/Entwürfe']);
  assert.deepStrictEqual(cp.pruef_cp_finde_themen(['  if (!WGB_KONFIG.LIVE) return;'], '', []), ['Live-Schalter']);
  assert.deepStrictEqual(cp.pruef_cp_finde_themen(['  GmailApp.getDraft(entwurfId).send();', '  GmailApp.getDrafts()[0].send();'], '', []), ['Mails/Entwürfe']);
  assert.deepStrictEqual(cp.pruef_cp_finde_themen(['  Gmail.Users.Drafts.create(roh, "me");'], '', []), ['Mails/Entwürfe']);
  assert.deepStrictEqual(cp.pruef_cp_finde_themen(['  blatt.getRange(2, 1, n, 5).clearContent();'], '', []), ['Löschen in Sheets']);
});

test('Harmlose Änderung und Refactoring über Titel/Label', () => {
  assert.deepStrictEqual(cp.pruef_cp_finde_themen(["  const summe = a + b;"], 'Angebot: Anrede', []), []);
  assert.deepStrictEqual(cp.pruef_cp_finde_themen([], 'Refactoring 07.2: Hilfsfunktion', []), ['Refactoring']);
  assert.deepStrictEqual(cp.pruef_cp_finde_themen([], 'x', ['refactoring']), ['Refactoring']);
});

test('Code im ganzen Repo außer Tests und Workflows (apiExtern)', () => {
  assert.deepStrictEqual(['portal/dienst.mjs', 'generate.js', 'ads/a.test.mjs', 'README.md', 'pruefungen/web_alltag.mjs']
    .map(cp.pruef_cp_ist_code), [true, true, false, false, false]);
});

test('apiExtern: Gmail-REST-Versand und Buchungsformular sind heikel', () => {
  assert.deepStrictEqual(cp.pruef_cp_finde_themen(['  await fetch(`${API}/users/me/messages/send`, o);'], '', []), ['Mails/Entwürfe']);
  assert.deepStrictEqual(cp.pruef_cp_finde_themen(['  function handleBookingSubmit(e) {'], '', []), ['Buchungsformular']);
});
test('Jede Code-Änderung (egal wo) braucht Copilot: .js/.mjs/.cjs/.gs/.sh/.py und Workflows (Inhaber 01.12.)', () => {
  for (const p of ['pruefungen/28_live.js', 'scripts/a.sh', 'tools/b.py', '.github/workflows/ci-basis.yml', 'projects/P/u/a.mjs', 'projects/P/a.test.js']) {
    assert.ok(cp.pruef_cp_ist_pflicht_datei(p), p);
  }
  assert.ok(cp.pruef_cp_ist_pflicht_datei('header_footer.html'), 'Website-HTML (Copilot #87)');
  for (const p of ['UEBERGABE.md', 'pruefungen/cloud_jobs.json', 'docs/a.yml', 'pruefungen/node_modules/x/a.js']) assert.ok(!cp.pruef_cp_ist_pflicht_datei(p), p);
  assert.deepStrictEqual(cp.pruef_cp_finde_themen([], 'Doku', [], ['CLAUDE.md']), []);
  assert.deepStrictEqual(cp.pruef_cp_finde_themen([], 'x', [], ['.github/workflows/a.yml']), ['Code-Änderung']);
});
