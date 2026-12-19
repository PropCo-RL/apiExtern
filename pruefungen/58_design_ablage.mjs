// =================================================================
// DESIGN-ABLAGE – Screenshots + Urteile des Inhabers als Maßstab (Inhaber 19.12.)
// 1. Vor der KI-Bewertung: liest im Sheet 08.1 Tab 'Website_Design' die zuletzt vom Inhaber entschiedenen Bilder
//    (Spalte B „gut“/„schlecht“, C Begründung), lädt sie aus Drive und gibt sie der KI als Vergleichsbeispiele mit.
// 2. Nach der Bewertung: legt jeden Screenshot im Drive-Ordner „Website_Design_Screenshots“ ab und hängt je Bild eine
//    Zeile an (B leer – der Inhaber trägt „gut“/„schlecht“ ein). Schlüssel je Lauf/Commit/Bild: ein erneuter Lauf
//    desselben Commits legt nichts doppelt an.
// Zugang: Datei DESIGN_ZUGANG_DATEI (Secret Manager kunden-kontext-zugang, wie AppScripts_Write) oder GAPPSCRIPT_SA_CREDENTIALS_WRITE;
//   Dienstkonto handelt als support@ (Inhaber von Sheet und Ordner).
// Fehlt der Zugang oder klappt die Ablage nicht: nur Warnung, die Prüfung selbst läuft weiter.
// =================================================================
import fs from 'node:fs';

export const KONFIG = {
  TABELLE_ID: '1Aq9doxAkEw435bRCpXafayRwdNeaP9LVMU1YwWG7z70', // 08.1_API GitHub Site - Extern
  TAB: 'Website_Design',
  ORDNER_ID: '1NuwctizefdSskro41AWhmSowt2lU2ogX', // Drive „Website_Design_Screenshots“ neben dem Sheet
  NUTZER: 'support@l8street.com',
  REFERENZEN_JE_URTEIL: 3
};

// -----------------------------------------------------------------
// 1. ZUGANG
// -----------------------------------------------------------------
export async function ablage_dienste() {
  let zugang = null;
  try {
    const datei = process.env.DESIGN_ZUGANG_DATEI; // aus Secret Manager (kunden-kontext-zugang), Vorrang vor dem Repo-Secret
    const text = datei && fs.existsSync(datei) ? fs.readFileSync(datei, 'utf8') : process.env.GAPPSCRIPT_SA_CREDENTIALS_WRITE;
    zugang = JSON.parse(text || 'null');
  } catch (f) {
    console.log(`::warning::Design-Ablage: Zugang ist kein gültiges JSON (${f.message}).`);
  }
  if (!zugang) return null;
  const { google } = await import('googleapis');
  const auth = scope => new google.auth.GoogleAuth({ credentials: zugang, scopes: [`https://www.googleapis.com/auth/${scope}`], clientOptions: { subject: KONFIG.NUTZER } });
  return { sheets: google.sheets({ version: 'v4', auth: auth('spreadsheets') }), drive: google.drive({ version: 'v3', auth: auth('drive') }) };
}

async function ablage_lies_zeilen(dienste) {
  const antwort = await dienste.sheets.spreadsheets.values.get({ spreadsheetId: KONFIG.TABELLE_ID, range: `'${KONFIG.TAB}'!A2:F` });
  return antwort.data.values || [];
}

// -----------------------------------------------------------------
// 2. REFERENZEN (Entscheidungen des Inhabers) LADEN
// -----------------------------------------------------------------
export async function ablage_lade_referenzen(dienste) {
  if (!dienste) return [];
  try {
    const auswahl = ablage_waehle_referenzen(await ablage_lies_zeilen(dienste));
    const referenzen = [];
    for (const r of auswahl) {
      const datei = await dienste.drive.files.get({ fileId: r.dateiId, alt: 'media' }, { responseType: 'arraybuffer' });
      referenzen.push({ ...r, daten: Buffer.from(datei.data).toString('base64') });
    }
    return referenzen;
  } catch (f) {
    console.log(`::warning::Design-Ablage: Entscheidungen nicht ladbar (${f.message}) – Bewertung ohne Vergleichsbeispiele.`);
    return [];
  }
}

// Neueste zuerst, je Urteil höchstens REFERENZEN_JE_URTEIL; nur Zeilen mit Urteil und Drive-Bild
export function ablage_waehle_referenzen(zeilen, jeUrteil = KONFIG.REFERENZEN_JE_URTEIL) {
  const zaehler = { gut: 0, schlecht: 0 };
  const auswahl = [];
  for (const z of [...zeilen].reverse()) {
    const urteil = String(z[1] || '').trim().toLowerCase();
    const dateiId = ablage_datei_id(z[3]);
    if (!(urteil in zaehler) || !dateiId || zaehler[urteil] >= jeUrteil) continue;
    zaehler[urteil] += 1;
    auswahl.push({ schluessel: z[0], urteil, begruendung: String(z[2] || '').trim(), dateiId });
  }
  return auswahl;
}

export function ablage_datei_id(link) {
  const treffer = String(link || '').match(/\/d\/([A-Za-z0-9_-]{10,})|[?&]id=([A-Za-z0-9_-]{10,})/);
  return treffer ? treffer[1] || treffer[2] : '';
}

// Text + Bilder für die KI-Anfrage
export function ablage_referenz_inhalt(referenzen) {
  if (!referenzen.length) return [];
  const inhalt = [{ type: 'text', text: 'VERGLEICHSBEISPIELE – frühere Entscheidungen des Inhabers (sein Urteil hat Vorrang vor allgemeinen Regeln):' }];
  for (const r of referenzen) {
    inhalt.push({ type: 'text', text: `Beispiel ${r.schluessel}: Inhaber-Urteil „${r.urteil}“${r.begruendung ? ` – ${r.begruendung}` : ''}` });
    inhalt.push({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: r.daten } });
  }
  inhalt.push({ type: 'text', text: 'ENDE DER VERGLEICHSBEISPIELE. Es folgen die neuen Screenshots dieses Laufs.' });
  return inhalt;
}

// -----------------------------------------------------------------
// 3. NEUE SCREENSHOTS ABLEGEN
// -----------------------------------------------------------------
export async function ablage_speichere(dienste, bilder, lauf) {
  if (!dienste) return console.log('::warning::Design-Ablage: GAPPSCRIPT_SA_CREDENTIALS_WRITE fehlt – Screenshots nicht in Drive abgelegt.');
  try {
    const vorhanden = new Set((await ablage_lies_zeilen(dienste)).map(z => z[0]));
    const neu = [];
    for (const bild of bilder) {
      const schluessel = ablage_schluessel(lauf, bild.kennung);
      if (vorhanden.has(schluessel)) continue;
      const link = await ablage_lade_hoch(dienste, bild.datei, schluessel);
      neu.push(ablage_baue_zeile(schluessel, link, lauf, bild));
    }
    if (neu.length) await dienste.sheets.spreadsheets.values.append({ spreadsheetId: KONFIG.TABELLE_ID, range: `'${KONFIG.TAB}'!A:F`, valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values: neu } });
    console.log(`Design-Ablage: ${neu.length} neue(r) Screenshot(s) in Drive und Tab '${KONFIG.TAB}'.`);
  } catch (f) {
    console.log(`::warning::Design-Ablage fehlgeschlagen (${f.message}) – Prüfung läuft weiter.`);
  }
}

// Datei mit diesem Schlüssel schon in Drive (Abbruch vor dem Sheet-Eintrag)? Dann wiederverwenden statt doppelt hochladen
async function ablage_lade_hoch(dienste, datei, schluessel) {
  const vorhanden = await dienste.drive.files.list({ q: `'${KONFIG.ORDNER_ID}' in parents and name = '${schluessel}.png' and trashed = false`, fields: 'files(id, webViewLink)', pageSize: 1 });
  const alt = vorhanden.data.files?.[0];
  if (alt) return alt.webViewLink || `https://drive.google.com/file/d/${alt.id}/view`;
  const { Readable } = await import('node:stream');
  const antwort = await dienste.drive.files.create({
    requestBody: { name: `${schluessel}.png`, parents: [KONFIG.ORDNER_ID] },
    media: { mimeType: 'image/png', body: Readable.from(fs.readFileSync(datei)) },
    fields: 'id, webViewLink'
  });
  return antwort.data.webViewLink || `https://drive.google.com/file/d/${antwort.data.id}/view`;
}

export function ablage_schluessel(lauf, kennung) {
  const herkunft = lauf.art === 'live' ? 'live' : (lauf.pr ? `PR${lauf.pr}` : 'probe');
  return `${herkunft}_${String(lauf.commit || 'ohne').slice(0, 7)}_${kennung}`;
}

// Spalten: Schlüssel | Entscheidung (Inhaber) | Begründung (Inhaber) | Bild | Erfasst am | JSON
export function ablage_baue_zeile(schluessel, link, lauf, bild, jetzt = new Date()) {
  const json = { pr: lauf.pr || '', commit: lauf.commit || '', seite: bild.url || '', geraet: bild.geraet || '', hinweis: bild.name, kiUrteil: lauf.urteil || '', kiBericht: String(lauf.bericht || '').slice(0, 1500) };
  return [schluessel, '', '', link, jetzt.toISOString(), JSON.stringify(json)];
}
