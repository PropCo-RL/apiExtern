// =================================================================
// BEWERTUNGSLINKS – sucht in den WhatsApp-/Gmail-Archiven (BigQuery) nach Google-Bewertungslinks
// (Inhaber 30.11.: je Standort den passenden Link für die Bewertungsanfrage nach dem Check-out finden)
// Nur lesen: schreibt nichts nach BigQuery, gibt die gefundenen Links mit Anzahl im Log aus.
// Aufruf: node bewertungslinks.mjs   (Workflow .github/workflows/bewertungslinks.yml, nur von Hand)
// =================================================================
const KONFIG = {
  PROJEKT: 'l8-datenspeicherung-langzeit',
  TABELLEN: ['kommunikation.whatsapp_handy_2026', 'kommunikation.whatsapp_alt_zweithandy',
    'kommunikation.whatsapp_roh_laufend', 'kommunikation.gmail_roh'],
  MUSTER: 'g\\.page/r/[A-Za-z0-9_-]+(?:/review)?|search\\.google\\.com/local/writereview\\?placeid=[A-Za-z0-9_-]+'
};

// Text -> Liste der Bewertungslinks (normalisiert, ohne Satzzeichen am Ende; reine Logik, getestet)
export function bw_links_finde(text) {
  const treffer = String(text || '').match(new RegExp(KONFIG.MUSTER, 'g')) || [];
  return treffer.map(l => 'https://' + l.replace(/[).,;]+$/, ''));
}

// Liste -> [{ link, anzahl }] absteigend (reine Logik, getestet)
export function bw_links_zaehle(links) {
  const zaehler = new Map();
  links.forEach(l => zaehler.set(l, (zaehler.get(l) || 0) + 1));
  return Array.from(zaehler, ([link, anzahl]) => ({ link, anzahl })).sort((a, b) => b.anzahl - a.anzahl);
}

async function bw_links_hole_token() {
  let schluessel;
  try {
    schluessel = JSON.parse(process.env.GCP_SA_KEY || '');
  } catch (fehler) {
    throw new Error('Secret GCP_SA_KEY fehlt oder ist kein gültiges JSON.');
  }
  const { GoogleAuth } = await import('google-auth-library');
  const auth = new GoogleAuth({ credentials: schluessel, scopes: ['https://www.googleapis.com/auth/bigquery'] });
  return auth.getAccessToken();
}

// Eine Tabelle durchsuchen (schema-unabhängig über TO_JSON_STRING); Fehler je Tabelle nur melden
async function bw_links_suche_tabelle(token, tabelle) {
  const sql = `SELECT l FROM \`${KONFIG.PROJEKT}.${tabelle}\` t,
    UNNEST(REGEXP_EXTRACT_ALL(TO_JSON_STRING(t), r'${KONFIG.MUSTER}')) l LIMIT 5000`;
  try {
    const antwort = await fetch(`https://bigquery.googleapis.com/bigquery/v2/projects/${KONFIG.PROJEKT}/queries`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: sql, useLegacySql: false, timeoutMs: 120000, location: 'EU' }) });
    const daten = await antwort.json();
    if (!antwort.ok) return console.log(`::warning::${tabelle}: ${daten.error?.message || antwort.status}`), [];
    if (!daten.jobComplete) return console.log(`::warning::${tabelle}: Abfrage nicht fertig (Zeitlimit) – Ergebnis unvollständig`), [];
    return (daten.rows || []).map(r => r.f[0].v);
  } catch (fehler) {
    console.log(`::warning::${tabelle}: ${fehler.message}`);
    return [];
  }
}

// Kurzlink g.page/r/… -> Ziel-Adresse (enthält Place-ID / Name), sonst ''
async function bw_links_loese_auf(link) {
  try {
    const antwort = await fetch(link, { redirect: 'manual' });
    return antwort.headers.get('location') || '';
  } catch (fehler) {
    return '';
  }
}

export async function bw_links_starte() {
  const token = await bw_links_hole_token();
  const alle = [];
  for (const tabelle of KONFIG.TABELLEN) {
    const roh = await bw_links_suche_tabelle(token, tabelle);
    console.log(`${tabelle}: ${roh.length} Treffer`);
    roh.forEach(r => alle.push(...bw_links_finde(r)));
  }
  for (const { link, anzahl } of bw_links_zaehle(alle)) {
    console.log(`Bewertungslink: ${anzahl}x | ${link} | Ziel: ${(await bw_links_loese_auf(link)).slice(0, 200)}`);
  }
}

if (process.argv[1] && process.argv[1].endsWith('bewertungslinks.mjs')) {
  bw_links_starte().catch(fehler => { console.error(fehler.message); process.exit(1); });
}
