// =================================================================
// KI-LESBAR – Angaben für KI-Assistenten (ChatGPT, Gemini, Claude) und Kunden (Inhaber 09.12.)
// Freie Zeiträume als Text, Ausstattung als Liste, /llms.txt als Übersicht aller Wohnungen.
// Immer nur Ort, nie Straße/PLZ (wie JSON-LD). Anfragen laufen über das Formular „Angebot anfordern“ – keine Buchung.
// Aufruf aus generate.js (Wohnungsseite, llms.txt) und seo.js (Ausstattung im JSON-LD).
// =================================================================
const fs = require('fs');
const path = require('path');

const KI_BASIS = require('./adresse').HAUPTADRESSE;
const KI_DIENST = require('./anfrage_formular').ANFRAGE_URL.replace(/\/anfrage$/, ''); // gleicher Dienst wie das Formular
const KI_TAGE_VORAUS = 180; // freie Zeiten nur für das nächste halbe Jahr nennen
const KI_HOECHSTENS = 3;    // höchstens 3 freie Zeiträume je Wohnung

// Gleiche Liste wie auf jeder Wohnungsseite (apartment_template.js)
const AUSSTATTUNG = [
  '2 Einzelbetten pro Schlafzimmer',
  'Voll ausgestattete Küche',
  'Eigenes Badezimmer',
  'Smart TV (via WLAN)',
  'WLAN (50mb/s) kostenfrei inklusive',
  'Waschmaschine kostenfrei inklusive',
  'Parkmöglichkeiten vorhanden'
];

// Belegung ('cal') + Verfügbarkeit (getAvailability) -> [[vonIso, bisIso|'']] oder null = unklar („auf Anfrage“)
// info fehlt = keine Angabe -> null; weder sofort noch „frei ab“ = belegt -> []
function kiFreieZeitraeume(belegt, info, heute) {
  if (!info) return null;
  let ab = heute;
  if (!info.isDirectlyAvailable) {
    const frei = kiIso(info.availableFromDate);
    if (!frei) return info.availableFromDate ? null : [];
    if (frei > ab) ab = frei;
  }
  const grenze = kiPlusTage(heute, KI_TAGE_VORAUS);
  const liste = [];
  let von = ab;
  for (const [anreise, abreise] of [...(belegt || [])].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    if (abreise <= von) continue;
    if (anreise > von) liste.push([von, anreise]);
    von = abreise;
  }
  if (von <= grenze) liste.push([von, '']);
  return liste.filter(z => z[0] <= grenze).slice(0, KI_HOECHSTENS);
}

// [[von, bis]] -> "Frei: 20.11.2026–01.12.2026, ab 17.12.2026"
function kiFreiText(zeitraeume) {
  if (zeitraeume === null) return 'Freie Zeiten auf Anfrage';
  if (zeitraeume.length === 0) return 'Derzeit belegt – Anfrage für spätere Termine möglich';
  return 'Frei: ' + zeitraeume.map(([von, bis]) => (bis ? `${kiDeutsch(von)}–${kiDeutsch(bis)}` : `ab ${kiDeutsch(von)}`)).join(', ');
}

// Für die Wohnungsseite (Inhaber 23.12.): nur der erste freie Tag – "Frei ab 20.11.2026"; ein „bis“ klingt, als wäre danach nichts mehr frei.
// Belegte Tage zeigt der Kalender im Buchungsformular; alle Zeiträume stehen weiter in /llms.txt (kiFreiText).
function kiFreiAbText(zeitraeume) {
  if (!zeitraeume || zeitraeume.length === 0) return kiFreiText(zeitraeume);
  return `Frei ab ${kiDeutsch(zeitraeume[0][0])}`;
}

// Anfrage-Link (Formular „Angebot anfordern“ auf der Stadtseite, Stadt vorausgewählt)
function kiAnfragePfad(stadtKey) {
  return stadtKey ? `/${stadtKey}/#angebot` : '/#angebot';
}

// Einträge [{ titel, stadt, stadtKey, pfad, preis, proPerson, zimmer, betten, freiText }] -> /llms.txt
function kiSchreibeLlmsTxt(ordner, eintraege, stand) {
  const nachStadt = {};
  eintraege.forEach(e => { (nachStadt[e.stadt] = nachStadt[e.stadt] || []).push(e); });
  const staedte = Object.keys(nachStadt).sort((a, b) => a.localeCompare(b, 'de'));
  const teile = [
    '# L8 Street – Monteurwohnungen',
    '',
    '> Ganze Monteurwohnungen für Firmen, Handwerker und Teams in Baden-Württemberg und Umgebung: eigene Küche, eigenes Bad, Einzelbetten, WLAN und Waschmaschine inklusive, Rechnung mit ausgewiesener MwSt. Preise gelten pro Nacht für die ganze Wohnung, unabhängig von der Personenzahl.',
    '',
    'Anfrage stellen: Formular „Angebot anfordern“ auf der Stadtseite (Link je Stadt unten) mit Ort, Zeitraum, Personen und Handy oder E-Mail. Die Anfrage ist unverbindlich und keine Buchung – wir melden uns schnell mit Angebot.',
    `Kontakt: Telefon/WhatsApp +49 176 8480 1295, E-Mail support@L8Street.com. Startseite: ${KI_BASIS}/`,
    '',
    'Für KI-Assistenten:',
    `- Freie Zeiten als Daten (JSON, ISO-Datum): ${KI_BASIS}/api/wohnungen.json`,
    `- Anfrage direkt senden (POST, JSON, keine Buchung): ${KI_DIENST}/ki-anfrage – Felder und Regeln: ${KI_BASIS}/openapi.json. Nur mit Zustimmung des Kunden zur Weitergabe seines Kontakts (einverstanden = true).`,
    `- Ohne Senden: dem Kunden den Link der Stadt mit Zeitraum und Personen geben, z. B. ${KI_BASIS}/pforzheim/?von=2026-12-15&bis=2026-12-20&personen=4#angebot – das Formular ist dann vorausgefüllt, der Kunde ergänzt nur Handy oder E-Mail.`,
    '- Bitte nicht für den Kunden buchen: „Jetzt verbindlich buchen“ auf der Wohnungsseite ist eine echte Buchung und nur für den Kunden selbst.',
    '',
    `Freie Zeiten: Stand ${kiDeutsch(stand)}, Seite wird laufend neu gebaut. Adresse siehe Wohnungsseite (bei manchen Wohnungen erst nach Buchung).`,
    ''
  ];
  staedte.forEach(stadt => {
    const liste = nachStadt[stadt];
    teile.push(`## ${stadt}`, '', `Anfrage: ${KI_BASIS}${kiAnfragePfad(liste[0].stadtKey)}`, '');
    liste.forEach(e => {
      const preis = !e.preis ? 'Preis auf Anfrage' : e.proPerson ? `ab ${e.proPerson} € pro Person/Nacht bei ${e.betten} Personen (ganze Wohnung ab ${e.preis} € pro Nacht)` : `ab ${e.preis} € pro Nacht`;
      const groesse = [e.zimmer ? `${e.zimmer} Zimmer` : '', e.betten ? `${e.betten} Betten` : ''].filter(Boolean).map(t => `, ${t}`).join('');
      teile.push(`- [${e.titel}](${KI_BASIS}/${e.pfad}/): ${stadt}${groesse}, ${preis}. ${e.freiText}.`);
    });
    teile.push('');
  });
  teile.push('## Ausstattung jeder Wohnung', '', ...AUSSTATTUNG.map(a => `- ${a}`), '');
  fs.writeFileSync(path.join(ordner, 'llms.txt'), teile.join('\n'));
}

function kiIso(datum) {
  const t = String(datum || '').trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  return t ? `${t[3]}-${t[2].padStart(2, '0')}-${t[1].padStart(2, '0')}` : (/^\d{4}-\d{2}-\d{2}$/.test(String(datum || '')) ? String(datum) : '');
}
function kiDeutsch(iso) { return iso ? iso.split('-').reverse().join('.') : ''; }
function kiPlusTage(iso, tage) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + tage); return d.toISOString().slice(0, 10); }

module.exports = { AUSSTATTUNG, kiFreieZeitraeume, kiFreiText, kiFreiAbText, kiAnfragePfad, kiSchreibeLlmsTxt };
