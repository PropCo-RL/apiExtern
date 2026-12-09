// =================================================================
// ADS ANFRAGEN SYNC – Website-Anfragen -> BigQuery für den Google-Ads-Conversion-Import
// Quellen (nur lesen):
//   - Wix-Sammlung 'AnfrageHomepageLanding' (Formular „Angebot anfordern“ auf www.l8street.com)
//   - Tab 'sites' im Sheet „08.1_API GitHub Site - Extern“ (Buchungsformular auf a.l8street.com)
//   - BigQuery kommunikation.website_anfragen (Formular „Angebot anfordern“ auf a.l8street.com, seit 07.12.)
// Ziel: BigQuery l8-datenspeicherung-langzeit.kommunikation.google_ads_anfragen
//   je Anfrage eine Zeile: Anfrage-ID (Bestell-ID gegen Doppelte), Zeit, E-Mail/Telefon als SHA-256, Status
//   Status 'OK' (= wird an Google Ads gemeldet) nur bei Kontakt + ab 2 Personen + ab 6 Tagen (unbefristet/verlängerbar zählt);
//   bekannt zu klein -> 'Nicht qualifiziert'; fehlende/unklare Angaben -> 'Manuell prüfen' (wird nicht geraten)
// Doppelte: MERGE über anfrage_id – neue Zeilen einfügen, bei vorhandenen Status/Personen/Tage aktualisieren.
// Lauf: GitHub Action .github/workflows/ads-anfragen.yml (alle 6 Stunden)
// Secrets: WIX_API_KEY, GCP_SA_KEY (JSON-Schlüssel eines Dienstkontos mit BigQuery-Rechten,
//   Sheet 08.1 für dessen E-Mail freigegeben „Betrachter“)
// =================================================================
import crypto from 'node:crypto';

export const KONFIG = {
  PROJEKT: 'l8-datenspeicherung-langzeit',
  DATASET: 'kommunikation',
  TABELLE: 'google_ads_anfragen',
  WIX_SITE_ID: '1c4fe0cc-152c-4488-8ddc-3ab7fb0a1e4d',
  WIX_SAMMLUNG: 'getAQuote033',
  WIX_URL: 'https://www.wixapis.com/wix-data/v2/items/query',
  SHEET_ID: '1Aq9doxAkEw435bRCpXafayRwdNeaP9LVMU1YwWG7z70',
  SHEET_BEREICH: 'sites!A2:O',
  TAGE: 90,
  SEITE: 100,
  MAX_SEITEN: 10,
  CONVERSION_NAME: 'Angebot anfordern (Website-Formular)',
  STATUS_OK: 'OK', // nur qualifizierte Anfragen: ab MIN_PERSONEN und ab MIN_TAGE (oder offen/verlängerbar)
  STATUS_NICHT: 'Nicht qualifiziert',
  STATUS_MANUELL: 'Manuell prüfen',
  MIN_PERSONEN: 2, // Inhaber 29.11.: 2 Personen ganzjährig ok, nur 1 Person bleibt raus
  MIN_TAGE: 6,
  TAGE_OFFEN: 999 // „unbefristet“, „Option auf Verlängerung“ u. ä.
};

export const SCHEMA = [
  { name: 'anfrage_id', type: 'STRING', mode: 'REQUIRED' },
  { name: 'quelle', type: 'STRING' },
  { name: 'conversion_zeit', type: 'TIMESTAMP', mode: 'REQUIRED' },
  { name: 'email_sha256', type: 'STRING' },
  { name: 'telefon_sha256', type: 'STRING' },
  { name: 'conversion_name', type: 'STRING' },
  { name: 'status', type: 'STRING' },
  { name: 'personen', type: 'INTEGER' },
  { name: 'aufenthalt_tage', type: 'INTEGER' },
  { name: 'gclid', type: 'STRING' },
  { name: 'geladen_am', type: 'TIMESTAMP' }
];

// -----------------------------------------------------------------
// 1. ORCHESTRATOR
// -----------------------------------------------------------------
export async function ads_sync_starte_lauf() {
  if (!process.env.GCP_SA_KEY || !process.env.WIX_API_KEY) {
    console.log('Ads-Anfragen: Secrets GCP_SA_KEY/WIX_API_KEY noch nicht eingetragen – Lauf übersprungen.');
    return;
  }
  const token = await ads_sync_hole_token();
  await ads_sync_sichere_tabelle(token);
  const ab = new Date(Date.now() - KONFIG.TAGE * 86400000);
  const jetzt = new Date().toISOString();
  const roh = [
    ...(await ads_sync_lies_wix(ab)).map(e => ads_sync_wandle_wix(e)),
    ...(await ads_sync_lies_sites(token)).map(z => ads_sync_wandle_sites(z)),
    ...(await ads_sync_lies_website(token, ab)).map(z => ads_sync_wandle_website(z))
  ].filter(e => e && new Date(e.zeit) >= ab);
  const zeilen = ads_sync_entferne_doppelte(roh.map(e => ads_sync_baue_zeile(e, jetzt)));
  await ads_sync_schreibe_zeilen(token, zeilen);
  const ok = zeilen.filter(z => z.status === KONFIG.STATUS_OK).length;
  console.log(`Ads-Anfragen: ${zeilen.length} abgeglichen, davon ${ok} qualifiziert (OK).`);
}

// -----------------------------------------------------------------
// 2. ZUGANG (Dienstkonto -> OAuth-Token)
// -----------------------------------------------------------------
async function ads_sync_hole_token() {
  let schluessel;
  try {
    schluessel = JSON.parse(process.env.GCP_SA_KEY || '');
  } catch (fehler) {
    throw new Error('Secret GCP_SA_KEY fehlt oder ist kein gültiges JSON.');
  }
  const { GoogleAuth } = await import('google-auth-library');
  const auth = new GoogleAuth({
    credentials: schluessel,
    scopes: ['https://www.googleapis.com/auth/bigquery', 'https://www.googleapis.com/auth/spreadsheets.readonly']
  });
  return (await auth.getAccessToken());
}

async function ads_sync_rufe_auf(url, optionen, erlaubt = []) {
  let antwort;
  try {
    antwort = await fetch(url, optionen);
  } catch (fehler) {
    throw new Error(`Nicht erreichbar: ${url} (${fehler.message})`);
  }
  if (antwort.ok) return antwort.json();
  if (erlaubt.includes(antwort.status)) return null;
  throw new Error(`${url} antwortet ${antwort.status}: ${(await antwort.text()).slice(0, 300)}`);
}

// -----------------------------------------------------------------
// 3. QUELLEN LESEN
// -----------------------------------------------------------------
async function ads_sync_lies_wix(ab) {
  if (!process.env.WIX_API_KEY) throw new Error('Secret WIX_API_KEY fehlt.');
  const eintraege = [];
  for (let seite = 0; seite < KONFIG.MAX_SEITEN; seite++) {
    const daten = await ads_sync_rufe_auf(KONFIG.WIX_URL, {
      method: 'POST',
      headers: { Authorization: process.env.WIX_API_KEY, 'wix-site-id': KONFIG.WIX_SITE_ID, 'Content-Type': 'application/json' },
      body: JSON.stringify(ads_sync_baue_wix_abfrage(ab.toISOString(), seite))
    });
    const items = (daten.dataItems || []).map(item => item.data || {});
    eintraege.push(...items);
    if (items.length < KONFIG.SEITE) break;
  }
  return eintraege;
}

export function ads_sync_baue_wix_abfrage(abIso, seite) {
  return {
    dataCollectionId: KONFIG.WIX_SAMMLUNG,
    query: {
      filter: { _createdDate: { $gt: { $date: abIso } } },
      sort: [{ fieldName: '_createdDate', order: 'ASC' }],
      paging: { limit: KONFIG.SEITE, offset: seite * KONFIG.SEITE }
    }
  };
}

async function ads_sync_lies_sites(token) {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${KONFIG.SHEET_ID}/values/${encodeURIComponent(KONFIG.SHEET_BEREICH)}`;
  const daten = await ads_sync_rufe_auf(url, { headers: { Authorization: `Bearer ${token}` } });
  return daten.values || [];
}

// -----------------------------------------------------------------
// 4. UMWANDELN (reine Logik, getestet) -> { id, quelle, zeit, email, telefon } oder null
// -----------------------------------------------------------------
export function ads_sync_wandle_wix(eintrag) {
  const zeit = ads_sync_lies_datum(eintrag._createdDate);
  if (!eintrag._id || !zeit) return null;
  // Wix-Formular: kopieVonDuration = Personen, feldFurKurzeAntwort = Mietdauer (Freitext)
  return { id: `wix:${eintrag._id}`, quelle: 'wix', zeit, email: eintrag.email, telefon: eintrag.phone,
    personen: eintrag.kopieVonDuration, dauer: eintrag.feldFurKurzeAntwort };
}

// Tab 'sites': B Art, G E-Mail, H Telefon, O Payload-JSON (bookingId, timestamp, startDate/endDate yyyy-mm-dd, guestsCount)
export function ads_sync_wandle_sites(zeile) {
  if (String(zeile[1] || '').trim() !== 'Direktbuchung Website') return null;
  let payload;
  try {
    payload = JSON.parse(zeile[14] || '');
  } catch (fehler) {
    return null;
  }
  const zeit = ads_sync_lies_datum(payload.timestamp);
  if (!payload.bookingId || !zeit) return null;
  return { id: `site:${payload.bookingId}`, quelle: 'a.l8street.com', zeit, email: zeile[6], telefon: zeile[7],
    personen: payload.guestsCount, dauer: ads_sync_tage_zwischen(payload.startDate, payload.endDate),
    gclid: String(payload.gclid || '').trim() };
}

// kommunikation.website_anfragen (Zeile als { feld: wert }); Zeitraum -> Tage, „unbefristet“ zählt als offen
export function ads_sync_wandle_website(zeile) {
  const zeit = ads_sync_lies_datum(zeile.eingang);
  if (!zeile.anfrage_id || !zeit) return null;
  const quelle = String(zeile.anfrage_id).startsWith('ki:') ? 'a.l8street.com ki-assistent' : 'a.l8street.com formular'; // /ki-anfrage (Inhaber 09.12.)
  return { id: zeile.anfrage_id, quelle, zeit, email: zeile.email, telefon: zeile.telefon, personen: zeile.personen,
    dauer: zeile.unbefristet === true || zeile.unbefristet === 'true' ? 'unbefristet' : ads_sync_tage_zwischen(zeile.von, zeile.bis),
    gclid: String(zeile.gclid || '').trim() };
}

export function ads_sync_baue_zeile(eintrag, jetzt) {
  const email = ads_sync_normalisiere_email(eintrag.email);
  const telefon = ads_sync_normalisiere_telefon(eintrag.telefon);
  const personen = ads_sync_lies_personen(eintrag.personen);
  const tage = ads_sync_lies_tage(eintrag.dauer);
  const status = ads_sync_bestimme_status(Boolean(email || telefon), personen, tage);
  // KI-Anfragen kommen von fremden Servern (Herkunft nicht prüfbar) -> nie automatisch OK an Google Ads, sondern Manuell prüfen
  const ausKi = String(eintrag.id).startsWith('ki:');
  return {
    anfrage_id: eintrag.id,
    quelle: eintrag.quelle,
    conversion_zeit: eintrag.zeit,
    email_sha256: email ? ads_sync_hashe(email) : null,
    telefon_sha256: telefon ? ads_sync_hashe(telefon) : null,
    conversion_name: KONFIG.CONVERSION_NAME,
    status: ausKi && status === KONFIG.STATUS_OK ? KONFIG.STATUS_MANUELL : status,
    personen,
    aufenthalt_tage: tage,
    gclid: eintrag.gclid || null, // gesetzt = Anfrage kam nachweislich über einen Google-Ads-Klick
    geladen_am: jetzt
  };
}

// MERGE verträgt je anfrage_id nur eine Quellzeile -> letzte gewinnt
export function ads_sync_entferne_doppelte(zeilen) {
  return [...new Map(zeilen.map(zeile => [zeile.anfrage_id, zeile])).values()];
}

// OK nur bei Kontakt + ab 2 Personen + ab 6 Tagen; bekannt zu klein -> Nicht qualifiziert; sonst Manuell prüfen
export function ads_sync_bestimme_status(hatKontakt, personen, tage) {
  if (personen !== null && personen < KONFIG.MIN_PERSONEN) return KONFIG.STATUS_NICHT;
  if (tage !== null && tage < KONFIG.MIN_TAGE) return KONFIG.STATUS_NICHT;
  if (!hatKontakt || personen === null || tage === null) return KONFIG.STATUS_MANUELL;
  return KONFIG.STATUS_OK;
}

// Genau eine Zahl im Freitext („4“, „4 Personen“); keine oder mehrere Zahlen -> null (nicht raten)
export function ads_sync_lies_personen(wert) {
  const treffer = String(wert ?? '').match(/\d+/g);
  if (!treffer || treffer.length !== 1) return null;
  const zahl = Number(treffer[0]);
  return zahl > 0 && zahl < 100 ? zahl : null;
}

// Mietdauer-Freitext -> Tage; offen/verlängerbar -> TAGE_OFFEN; alles andere Unklare -> null (nicht raten)
// Erkannt wird nur der ganze Text als „Zahl [Einheit]“, z. B. „7“, „14 Tage“, „2 wochen“, „1 Monat“
export function ads_sync_lies_tage(wert) {
  const text = String(wert ?? '').toLowerCase().trim();
  if (!text) return null;
  if (/ohne enddatum|open end/.test(text)) return KONFIG.TAGE_OFFEN;
  const offen = /unbefrist|unbestimmt|dauerhaft|langfristig|option auf verl[äa]nger|mit verl[äa]nger/;
  if (offen.test(text) && !/\b(kein|ohne|nicht)/.test(text)) return KONFIG.TAGE_OFFEN;
  const treffer = text.match(/^(\d+)\s*(tag|tage|tagen|nacht|n[äa]chte|day|days|night|nights|woche|wochen|week|weeks|monat|monate|monaten|month|months)?\.?$/);
  if (!treffer) return null;
  const zahl = Number(treffer[1]);
  const einheit = treffer[2] || '';
  if (/^(monat|month)/.test(einheit)) return zahl * 30;
  if (/^(woche|week)/.test(einheit)) return zahl * 7;
  if (einheit) return zahl;
  return zahl >= KONFIG.MIN_TAGE ? zahl : null; // reine Zahl „7“ = Tage; „2“ könnte Monate sein
}

// Start/Ende (yyyy-mm-dd) -> Tage oder ''
export function ads_sync_tage_zwischen(start, ende) {
  const a = new Date(start), b = new Date(ende);
  if (isNaN(a.getTime()) || isNaN(b.getTime()) || b <= a) return '';
  return `${Math.round((b - a) / 86400000)} Tage`;
}

// Wix liefert Datumsfelder als { $date: '…' } oder als Text
export function ads_sync_lies_datum(wert) {
  const text = wert && typeof wert === 'object' ? wert.$date : wert;
  if (!text) return '';
  const datum = new Date(text);
  return isNaN(datum.getTime()) ? '' : datum.toISOString();
}

// Google-Vorgabe: klein, ohne Leerzeichen; ungültig -> ''
export function ads_sync_normalisiere_email(wert) {
  const email = String(wert || '').trim().toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email) ? email : '';
}

// Google-Vorgabe: E.164 (+49…); (0) und 0049/0 werden bereinigt; unklar -> ''
export function ads_sync_normalisiere_telefon(wert) {
  let nummer = String(wert || '').trim().replace(/\(0\)/g, '').replace(/[^\d+]/g, '');
  if (nummer.startsWith('00')) nummer = '+' + nummer.slice(2);
  else if (nummer.startsWith('0')) nummer = '+49' + nummer.slice(1);
  if (nummer.startsWith('+490')) nummer = '+49' + nummer.slice(4);
  return /^\+[1-9]\d{7,14}$/.test(nummer) ? nummer : '';
}

export function ads_sync_hashe(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

// -----------------------------------------------------------------
// 5. BIGQUERY
// -----------------------------------------------------------------
const BQ = `https://bigquery.googleapis.com/bigquery/v2/projects/${KONFIG.PROJEKT}`;

async function ads_sync_sichere_tabelle(token) {
  const tabelle = { tableReference: { projectId: KONFIG.PROJEKT, datasetId: KONFIG.DATASET, tableId: KONFIG.TABELLE },
    description: 'Website-Anfragen für den Google-Ads-Conversion-Import (apiExtern/ads)', schema: { fields: SCHEMA } };
  await ads_sync_rufe_auf(`${BQ}/datasets/${KONFIG.DATASET}/tables`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(tabelle)
  }, [409]); // 409 = gibt es schon
}

// Fehlende Spalten ergänzen (Tabelle von vor dem 27.11. abends)
async function ads_sync_sichere_spalten(token) {
  await ads_sync_frage(token, `ALTER TABLE ${ads_sync_tabellen_name()}
    ADD COLUMN IF NOT EXISTS personen INT64, ADD COLUMN IF NOT EXISTS aufenthalt_tage INT64,
    ADD COLUMN IF NOT EXISTS gclid STRING`);
}

// MERGE: neue Anfragen einfügen, bei vorhandenen Status/Personen/Tage/Hashes aktualisieren (keine Doppelten)
async function ads_sync_schreibe_zeilen(token, zeilen) {
  await ads_sync_sichere_spalten(token);
  if (zeilen.length === 0) return;
  const t = ads_sync_tabellen_name();
  const sql = `MERGE ${t} z USING (
    SELECT JSON_VALUE(x, '$.anfrage_id') anfrage_id, JSON_VALUE(x, '$.quelle') quelle,
      TIMESTAMP(JSON_VALUE(x, '$.conversion_zeit')) conversion_zeit, JSON_VALUE(x, '$.email_sha256') email_sha256,
      JSON_VALUE(x, '$.telefon_sha256') telefon_sha256, JSON_VALUE(x, '$.conversion_name') conversion_name,
      JSON_VALUE(x, '$.status') status, SAFE_CAST(JSON_VALUE(x, '$.personen') AS INT64) personen,
      SAFE_CAST(JSON_VALUE(x, '$.aufenthalt_tage') AS INT64) aufenthalt_tage, JSON_VALUE(x, '$.gclid') gclid,
      TIMESTAMP(JSON_VALUE(x, '$.geladen_am')) geladen_am
    FROM UNNEST(JSON_QUERY_ARRAY(@daten)) x) n ON z.anfrage_id = n.anfrage_id
  WHEN MATCHED AND (z.status IS DISTINCT FROM n.status OR z.personen IS DISTINCT FROM n.personen
    OR z.aufenthalt_tage IS DISTINCT FROM n.aufenthalt_tage OR z.email_sha256 IS DISTINCT FROM n.email_sha256
    OR z.telefon_sha256 IS DISTINCT FROM n.telefon_sha256 OR z.gclid IS DISTINCT FROM n.gclid) THEN
    UPDATE SET status = n.status, personen = n.personen, aufenthalt_tage = n.aufenthalt_tage,
      email_sha256 = n.email_sha256, telefon_sha256 = n.telefon_sha256, gclid = n.gclid
  WHEN NOT MATCHED THEN INSERT (anfrage_id, quelle, conversion_zeit, email_sha256, telefon_sha256, conversion_name,
    status, personen, aufenthalt_tage, gclid, geladen_am) VALUES (n.anfrage_id, n.quelle, n.conversion_zeit, n.email_sha256,
    n.telefon_sha256, n.conversion_name, n.status, n.personen, n.aufenthalt_tage, n.gclid, n.geladen_am)`;
  await ads_sync_frage(token, sql, [{ name: 'daten', parameterType: { type: 'STRING' }, parameterValue: { value: JSON.stringify(zeilen) } }]);
}

// Formular-Anfragen der letzten TAGE; Tabelle entsteht erst mit dem ersten Hochladen des Dienstes -> bis dahin leer
async function ads_sync_lies_website(token, ab) {
  const sql = `SELECT anfrage_id, FORMAT_TIMESTAMP('%FT%TZ', eingang) eingang, email, telefon, personen, CAST(von AS STRING) von,
    CAST(bis AS STRING) bis, unbefristet, gclid FROM \`${KONFIG.PROJEKT}.${KONFIG.DATASET}.website_anfragen\` WHERE eingang >= @ab`;
  try {
    const daten = await ads_sync_frage(token, sql, [{ name: 'ab', parameterType: { type: 'TIMESTAMP' }, parameterValue: { value: ab.toISOString() } }]);
    return ads_sync_bq_zeilen(daten);
  } catch (fehler) {
    if (/not found/i.test(fehler.message)) return [];
    throw fehler;
  }
}

// BigQuery-Antwort (schema + rows f/v) -> [{ feld: wert }]
export function ads_sync_bq_zeilen(daten) {
  const felder = (daten.schema?.fields || []).map(f => f.name);
  return (daten.rows || []).map(r => Object.fromEntries(felder.map((n, i) => [n, r.f[i]?.v ?? null])));
}

function ads_sync_tabellen_name() {
  return `\`${KONFIG.PROJEKT}.${KONFIG.DATASET}.${KONFIG.TABELLE}\``;
}

async function ads_sync_frage(token, sql, parameter = []) {
  const abfrage = { query: sql, useLegacySql: false, location: 'EU', timeoutMs: 120000, queryParameters: parameter };
  const daten = await ads_sync_rufe_auf(`${BQ}/queries`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(abfrage)
  });
  if (!daten.jobComplete) throw new Error('BigQuery: Abfrage nicht rechtzeitig fertig – Lauf abgebrochen.');
  return daten;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  ads_sync_starte_lauf().catch(fehler => {
    console.error(`Ads-Anfragen: ${fehler.message}`);
    process.exit(1);
  });
}
