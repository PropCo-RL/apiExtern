// =================================================================
// DESIGN-URTEIL – Pflicht: jeder Screenshot eines PRs braucht das Urteil des Inhabers (Inhaber 19.12.)
// Ablauf: Prüfung legt die Screenshots im Sheet 08.1 Tab 'Website_Design' ab (58_design_ablage.mjs) -> Claude schickt sie
// dem Inhaber -> trägt seine Antwort aus dem Chat ein (Workflow design-urteil.yml, Modus „eintragen“) -> startet den Check neu.
// Modus „pruefe“ (Job design-urteil-pflicht): rot, solange eine Zeile des aktuellen Commits ohne „gut“/„schlecht“ ist
//   oder gar keine Zeile da ist (Ablage fehlt). Der Inhaber trägt nichts von Hand ein.
// Aufruf: node pruefungen/59_design_urteil.mjs pruefe | eintragen
// Umgebung: PR_NUMMER, COMMIT, GAPPSCRIPT_SA_CREDENTIALS_WRITE; eintragen zusätzlich URTEIL (gut|schlecht),
//   BEGRUENDUNG (Wortlaut des Inhabers), EINZELN (optional JSON {"<kennung>": "gut"|"schlecht"} – Vorrang vor URTEIL).
// =================================================================
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KONFIG, ablage_dienste, ablage_schluessel } from './58_design_ablage.mjs';

const URTEILE = ['gut', 'schlecht'];

// -----------------------------------------------------------------
// 1. ORCHESTRATOR
// -----------------------------------------------------------------
async function urteil_starte(modus) {
  const lauf = { art: 'probe', pr: process.env.PR_NUMMER || '', commit: process.env.COMMIT || '' };
  if (!lauf.pr || !lauf.commit) return urteil_ende('::error::PR_NUMMER oder COMMIT fehlt.', 2);
  const dienste = await ablage_dienste().catch(f => urteil_ende(`::error::Zugang: ${f.message}`, 2));
  if (!dienste) return urteil_ende('::error::Kein Zugang zum Sheet (GAPPSCRIPT_SA_CREDENTIALS_WRITE) – Urteil nicht prüfbar.', 2);
  const antwort = await dienste.sheets.spreadsheets.values.get({ spreadsheetId: KONFIG.TABELLE_ID, range: `'${KONFIG.TAB}'!A2:C` });
  const zeilen = antwort.data.values || [];
  const praefix = ablage_schluessel(lauf, '');
  if (modus === 'eintragen') return urteil_trage_ein(dienste, zeilen, praefix);
  const ergebnis = urteil_pruefe(zeilen, praefix);
  urteil_ende(ergebnis.text, ergebnis.code);
}

function urteil_ende(text, code = 0) {
  console.log(text);
  process.exitCode = code;
}

// -----------------------------------------------------------------
// 2. PRÜFEN (reine Logik, getestet)
// -----------------------------------------------------------------
export function urteil_pruefe(zeilen, praefix) {
  const eigene = zeilen.filter(z => String(z[0] || '').startsWith(praefix));
  if (!eigene.length) return { code: 1, text: `::error::Design-Urteil: keine Screenshots mit „${praefix}…“ im Tab '${KONFIG.TAB}' – Ablage fehlt, Screenshot-Prüfung neu starten.` };
  const offen = eigene.filter(z => !URTEILE.includes(String(z[1] || '').trim().toLowerCase())).map(z => z[0]);
  if (offen.length) return { code: 1, text: `::error::Design-Urteil fehlt für ${offen.length} von ${eigene.length} Screenshot(s): ${offen.join(', ')} – Bilder dem Inhaber schicken, Antwort mit design-urteil.yml eintragen.` };
  const schlecht = eigene.filter(z => String(z[1]).trim().toLowerCase() === 'schlecht').length;
  return { code: 0, text: `Design-Urteil vollständig: ${eigene.length} Screenshot(s), davon ${schlecht} „schlecht“.` };
}

// -----------------------------------------------------------------
// 3. EINTRAGEN (Antwort des Inhabers aus dem Chat)
// -----------------------------------------------------------------
async function urteil_trage_ein(dienste, zeilen, praefix) {
  let einzeln = {};
  try {
    einzeln = JSON.parse(process.env.EINZELN || '{}');
  } catch (f) {
    return urteil_ende(`::error::EINZELN ist kein gültiges JSON (${f.message}).`, 2);
  }
  const plan = urteil_plane_eintrag(zeilen, praefix, { urteil: process.env.URTEIL || '', begruendung: process.env.BEGRUENDUNG || '', einzeln });
  if (plan.fehler) return urteil_ende(`::error::${plan.fehler}`, 1);
  const daten = plan.aenderungen.map(a => ({ range: `'${KONFIG.TAB}'!B${a.zeile}:C${a.zeile}`, values: [[a.urteil, a.begruendung]] }));
  await dienste.sheets.spreadsheets.values.batchUpdate({ spreadsheetId: KONFIG.TABELLE_ID, requestBody: { valueInputOption: 'RAW', data: daten } });
  urteil_ende(`Design-Urteil eingetragen: ${daten.length} Zeile(n) mit „${praefix}…“.`);
}

// Zeilennummer im Sheet = Index + 2 (Kopfzeile); jede Zeile des Commits braucht ein gültiges Urteil, sonst nichts schreiben
export function urteil_plane_eintrag(zeilen, praefix, { urteil, begruendung, einzeln = {} }) {
  const aenderungen = [];
  for (const [i, z] of zeilen.entries()) {
    const schluessel = String(z[0] || '');
    if (!schluessel.startsWith(praefix)) continue;
    const wert = String(einzeln[schluessel.slice(praefix.length)] || urteil).trim().toLowerCase();
    if (!URTEILE.includes(wert)) return { fehler: `Kein gültiges Urteil („gut“/„schlecht“) für ${schluessel}.`, aenderungen: [] };
    aenderungen.push({ zeile: i + 2, urteil: wert, begruendung: String(begruendung || '').trim() });
  }
  if (!aenderungen.length) return { fehler: `Keine Zeilen mit „${praefix}…“ im Tab '${KONFIG.TAB}'.`, aenderungen };
  return { aenderungen };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await urteil_starte(process.argv[2] || 'pruefe').catch(f => urteil_ende(`::error::Design-Urteil technisch abgebrochen: ${f.message}`, 2));
}
