// =================================================================
// 22 COPILOT-PFLICHT BEI HEIKLEN THEMEN – feste Prüfung ohne KI (Inhaber 28.11.2026; apiExtern seit 20.12. wie AppScripts_Write)
// Erkennt in den neuen/geänderten Code-Zeilen heikle Themen (Mails/Entwürfe, Live-Schalter,
// Löschen in Sheets, Lodgify), Refactoring (PR-Titel/Label) und – seit 01.12. (Inhaber) – JEDE Code-Änderung egal wo
// (.js/.mjs/.cjs/.gs/.sh/.py, .github/workflows/*.yml). Trifft eines zu, ist die Prüfung rot, bis Copilot den PR geprüft hat.
// Aufruf `node 22_copilot_themen.js ist-code` schreibt code=ja|nein nach GITHUB_OUTPUT (Start der Gemini-Pflicht, ki-review.yml). Freigabe ohne Copilot: Label "copilot-ok" (nur Inhaber).
// Läuft im Workflow "22 Copilot-Pflicht" auch nach jeder eingereichten Review erneut.
// Umgebung: BASIS_SHA, KOPF_SHA, GH_TOKEN, REPO (owner/name), PR_NUMMER, PR_TITEL, PR_LABELS
// =================================================================
const path = require('path');
const { execFileSync } = require('child_process');
const { pruef_cd_ist_code, pruef_cd_ist_website_html } = require('./code_dateien.js');

const KONFIG = {
  FREIGABE_LABEL: 'copilot-ok',
  COPILOT_LOGIN: 'copilot-pull-request-reviewer',
  PFLICHT_ENDUNGEN: ['.js', '.mjs', '.cjs', '.gs', '.sh', '.py'],
  THEMEN: [
    { name: 'Mails/Entwürfe', muster: /\b(GmailApp|MailApp)\.(sendEmail|createDraft)\b|\.(createDraftReply|createDraftReplyAll|forward|reply|replyAll)\s*\(|\b\w*[Ee]ntwurf\w*\.send\s*\(|\b\w*[Dd]raft\w*\.send\s*\(|\bGmail\.Users\.(Messages\.send|Drafts\.(create|send))\b|getDrafts?\s*\([^)]*\)(\[[^\]]*\])?\.send\s*\(|messages\/send|drafts\/send|\/drafts\b/ },
    { name: 'Live-Schalter', muster: /\b[A-Z][A-Z_]*_(LIVE|SCHARF|AKTIV)\b|\bLIVE\s*:|\.(LIVE|SCHARF)\b/ },
    { name: 'Löschen in Sheets', muster: /\.(deleteRows?|deleteColumns?|deleteCells|clearContents?|clear|deleteSheet)\s*\(/ },
    { name: 'Lodgify', muster: /lodgify/i },
    { name: 'Buchungsformular', muster: /handleBookingSubmit|submitNewBooking|BK-SITE/ }
  ]
};

// ---------- Orchestrator ----------
async function pruef_cp_starte_pruefung() {
  if (process.argv[2] === 'ist-code') return pruef_cp_melde_code_pr();
  const themen = pruef_cp_finde_themen(pruef_cp_lies_neue_zeilen(), process.env.PR_TITEL, pruef_cp_lies_labels(), pruef_cp_lies_dateien());
  if (themen.length === 0) return console.log('Copilot-Pflicht: keine heiklen Themen.');
  if (pruef_cp_lies_labels().includes(KONFIG.FREIGABE_LABEL)) return console.log(`Copilot-Pflicht: freigegeben per Label (${themen.join(', ')}).`);
  const geprueft = (await pruef_cp_lies_copilot_staende()).some(sha => pruef_cp_deckt_ab(sha, themen));
  if (geprueft) return console.log(`Copilot-Pflicht: erfüllt (${themen.join(', ')}).`);
  console.log(`::error::Heikle Themen (${themen.join(', ')}): Copilot-Prüfung nötig (oder neues Thema nach der letzten Copilot-Prüfung) – per request_copilot_review anfordern. Freigabe ohne Copilot nur durch Inhaber per Label "${KONFIG.FREIGABE_LABEL}".`);
  process.exitCode = 1;
}

// ---------- Regeln (ohne Git -> testbar) ----------
function pruef_cp_finde_themen(zeilen, titel, labels, dateien = []) {
  const treffer = KONFIG.THEMEN.filter(thema => zeilen.some(zeile => thema.muster.test(zeile))).map(thema => thema.name);
  if (dateien.some(pruef_cp_ist_pflicht_datei)) treffer.push('Code-Änderung');
  if (/refactor/i.test(titel || '') || (labels || []).includes('refactoring')) treffer.push('Refactoring');
  return treffer;
}

// Ein Copilot-Review deckt ab, wenn alle heutigen Themen schon im geprüften Stand enthalten waren
function pruef_cp_deckt_ab(sha, themen) {
  const alt = pruef_cp_finde_themen(pruef_cp_lies_neue_zeilen(sha, true), process.env.PR_TITEL, pruef_cp_lies_labels(), pruef_cp_lies_dateien(sha, true));
  return themen.every(thema => alt.includes(thema));
}

function pruef_cp_ist_code(pfad) {
  return pruef_cd_ist_code(pfad) || pruef_cd_ist_website_html(pfad); // auch Website-HTML startet Gemini (Copilot #87)
}

// Copilot-/Gemini-Pflicht: jede Code-Datei im ganzen Repo (auch pruefungen/, Tests) und jeder Workflow
function pruef_cp_ist_pflicht_datei(pfad) {
  const p = String(pfad || '');
  if (!p || p.includes('node_modules/')) return false;
  if (/^\.github\/workflows\/[^/]+\.ya?ml$/i.test(p)) return true;
  if (pruef_cd_ist_website_html(p)) return true; // header_footer.html: Tracking/Einwilligung (Copilot #87)
  return KONFIG.PFLICHT_ENDUNGEN.includes(path.extname(p).toLowerCase());
}

// ---------- Daten ----------
// Geänderte Zeilen (neu UND entfernt, z. B. gelöschte LIVE-Schranke) + ganze Datei, wenn sie Mails/Entwürfe anlegt
// (Änderung an Aufrufern eines Entwurf-Helfers). bisSha = geprüfter Stand; still = Fehler ergeben [] statt rot
function pruef_cp_lies_neue_zeilen(bisSha, still) {
  const kopfSha = bisSha || process.env.KOPF_SHA || 'HEAD';
  const abzweig = pruef_cp_lies_git(['merge-base', process.env.BASIS_SHA || 'origin/main', kopfSha], still).trim();
  if (!abzweig) return [];
  const dateien = pruef_cp_lies_git(['diff', '--name-only', '-z', '--diff-filter=AMR', abzweig, kopfSha], still).split('\0').filter(pruef_cp_ist_code);
  if (dateien.length === 0) return [];
  const geaendert = pruef_cp_lies_git(['diff', '-U0', abzweig, kopfSha, '--', ...dateien], still).split('\n')
    .filter(z => /^[+-]/.test(z) && !/^(\+\+\+|---)/.test(z)).map(z => z.slice(1));
  const mailDateien = dateien.map(d => pruef_cp_lies_git(['show', `${kopfSha}:${d}`], true)).filter(t => KONFIG.THEMEN[0].muster.test(t));
  return geaendert.concat(mailDateien.length > 0 ? ['GmailApp.createDraft( /* Datei mit Mail-Versand geändert */'] : []);
}

// geänderte Dateien des PRs (bis bisSha); still = Fehler ergeben [] statt rot
function pruef_cp_lies_dateien(bisSha, still) {
  const kopfSha = bisSha || process.env.KOPF_SHA || 'HEAD';
  const abzweig = pruef_cp_lies_git(['merge-base', process.env.BASIS_SHA || 'origin/main', kopfSha], still).trim();
  if (!abzweig) return [];
  return pruef_cp_lies_git(['diff', '--name-only', '-z', abzweig, kopfSha], still).split('\0').filter(Boolean);
}

// für ki-review.yml: code=ja, wenn der PR Code/Workflows ändert (sonst läuft Gemini nicht)
function pruef_cp_melde_code_pr() {
  const ja = pruef_cp_lies_dateien().some(pruef_cp_ist_pflicht_datei);
  console.log(`Code-PR: ${ja ? 'ja' : 'nein'}`);
  if (process.env.GITHUB_OUTPUT) require('fs').appendFileSync(process.env.GITHUB_OUTPUT, `code=${ja ? 'ja' : 'nein'}\n`);
}

function pruef_cp_lies_labels() {
  return String(process.env.PR_LABELS || '').split(',').map(label => label.trim()).filter(Boolean);
}

// Commit-Stände, die Copilot geprüft hat
async function pruef_cp_lies_copilot_staende() {
  const { GH_TOKEN: token, REPO: repo, PR_NUMMER: nummer } = process.env;
  if (!token || !repo || !nummer) return [];
  try {
    const antwort = await fetch(`https://api.github.com/repos/${repo}/pulls/${nummer}/reviews?per_page=100`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
    });
    if (!antwort.ok) throw new Error(`HTTP ${antwort.status}`);
    const reviews = JSON.parse(await antwort.text());
    return reviews.filter(r => String((r.user || {}).login || '').startsWith(KONFIG.COPILOT_LOGIN)).map(r => r.commit_id).filter(Boolean);
  } catch (fehler) {
    console.log(`::warning::Copilot-Reviews nicht lesbar: ${fehler.message}`);
    return [];
  }
}

// Git-Fehler -> rot (sonst würde die Prüfung still grün)
function pruef_cp_lies_git(argumente, still) {
  try {
    return execFileSync('git', ['-c', 'core.quotepath=false', ...argumente], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 200 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (fehler) {
    if (still) return '';
    console.log(`::error::Copilot-Pflicht: git ${argumente[0]} fehlgeschlagen: ${String(fehler.message).split('\n')[0]}`);
    process.exit(1);
  }
}

if (require.main === module) pruef_cp_starte_pruefung();
module.exports = { pruef_cp_finde_themen, pruef_cp_ist_code, pruef_cp_ist_pflicht_datei, pruef_cp_deckt_ab };
