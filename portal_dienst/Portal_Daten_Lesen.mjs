// =================================================================
// PORTAL DATEN LESEN (Inhaber 20.12.): liest die Quellen LIVE (keine Kopie – die alten Portale lasen Kopien, die nur ~3x am Tag
// erneuert wurden: „keine Buchung“, „kein Beleg“). Ein Lesen für alle Kunden, höchstens 60 Sekunden gemerkt.
//   01.1 (1mMEVs…) 'RE', 'VL', 'd' – Pflicht; 07.2 Checkin (1GehNh…) 'output', 'archive' – Beleg/Gemini, bei Fehler leer.
// Nur lesen (spreadsheets.readonly).
// =================================================================
import { zugang_hole_token } from './Portal_Google_Zugang.mjs';

export const DATEN_KONFIG = {
  merkerMs: 60000,
  scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
  quellen: [
    { name: '01.1', id: '1mMEVsVFIx5VxIV3EyJYlba_G0fgEX9t0tR2KbFkm-nU', bereiche: ['RE!A1:AV', 'VL!A1:AV', 'd!A1:AB'], felder: ['re', 'vl', 'd'], pflicht: true },
    { name: '07.2', id: '1GehNhCcoJVBvJpb4iQlzN6f4i0SWgpy0fPRAOfFgr2M', bereiche: ['output!A1:T', 'archive!A1:T'], felder: ['output', 'archiv'], pflicht: false }
  ]
};

const MERKER = {};

// holeWerte(id, bereiche) -> Liste von Wertetabellen (austauschbar für Tests)
// Ein laufender Lesevorgang wird von gleichzeitigen Abrufen mitbenutzt (sonst je Anfrage neue Sheet-Reads)
export async function daten_lies_tabellen(holeWerte = daten_hole_werte, jetztMs = Date.now(), merker = MERKER) {
  if (merker.tabellen && jetztMs - merker.zeit < DATEN_KONFIG.merkerMs) return merker.tabellen;
  if (!merker.laeuft) merker.laeuft = daten_lade_tabellen(holeWerte, jetztMs, merker).finally(() => { merker.laeuft = null; });
  return merker.laeuft;
}

async function daten_lade_tabellen(holeWerte, jetztMs, merker) {
  const tabellen = { hinweise: [], gelesen: new Date(jetztMs).toISOString() };
  for (const quelle of DATEN_KONFIG.quellen) {
    try {
      const werte = await holeWerte(quelle.id, quelle.bereiche);
      quelle.felder.forEach((feld, i) => { tabellen[feld] = werte[i] || []; });
    } catch (fehler) {
      if (quelle.pflicht) throw new Error(`Quelle ${quelle.name} nicht lesbar: ${fehler.message}`);
      quelle.felder.forEach(feld => { tabellen[feld] = []; });
      tabellen.hinweise.push(`Quelle ${quelle.name} nicht lesbar`);
    }
  }
  Object.assign(merker, { tabellen, zeit: jetztMs });
  return tabellen;
}

export async function daten_hole_werte(id, bereiche) {
  const token = await zugang_hole_token(DATEN_KONFIG.scope);
  const ranges = bereiche.map(b => `ranges=${encodeURIComponent(b)}`).join('&');
  let antwort;
  try {
    antwort = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}/values:batchGet?${ranges}&valueRenderOption=FORMATTED_VALUE`,
      { headers: { Authorization: `Bearer ${token}` } });
  } catch (fehler) {
    throw new Error(`Sheets nicht erreichbar: ${fehler.message}`);
  }
  if (!antwort.ok) throw new Error(`Sheets ${antwort.status}`);
  let daten;
  try {
    daten = await antwort.json();
  } catch (fehler) {
    throw new Error('Sheets-Antwort unlesbar');
  }
  return (daten.valueRanges || []).map(r => r.values || []);
}

// Vorabprüfung im Workflow (nur lesen, nur Zeilenzahlen, keine Inhalte): node Portal_Daten_Lesen.mjs --pruefe
export async function daten_pruefe_zugang() {
  for (const quelle of DATEN_KONFIG.quellen) {
    try {
      const werte = await daten_hole_werte(quelle.id, quelle.bereiche);
      console.log(`${quelle.name}: lesbar (${quelle.felder.map((f, i) => `${f} ${(werte[i] || []).length} Zeilen`).join(', ')})`);
    } catch (fehler) {
      console.log(`::error::${quelle.name}: nicht lesbar – ${fehler.message}`);
      process.exitCode = 1;
    }
  }
}

if (process.argv.includes('--pruefe')) daten_pruefe_zugang();
