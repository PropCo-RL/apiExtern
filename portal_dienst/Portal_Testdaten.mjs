// Testdaten Kundenportal: echte Zeilen aus 01.1 'RE'/'d' und 07.2 'output' (gelesen 19.12.2026), Kopfzeilen 1:1 wie live.
// Das Repo ist öffentlich: Namen, E-Mails, Telefon und Türcodes sind ersetzt (kunde1@beispiel.de, CODE-…), Status, Daten,
// Wohnungen und Buchungsnummern sind echt. Quelle je Zeile im Kommentar.
export const KOPF_RE = ['Nummer', 'Firma', 'Name', 'Straße Nr', 'PLZ', 'Stadt', 'Land', 'VAT', 'E-Mail', 'Done', 'Anreise', 'Abreise',
  'Abrechnuns-Zyklus', 'Apartment', 'Preis pro Nacht', 'Preis pro Person / Nacht', 'Preis pro Monat', '', 'Lodgify', 'Lx RE Id', 'Lx Status',
  'E-Mail', '', '', '', '', '', 'Lx RE Start', 'Lx RE Ende', '', '', 'RE Status', 'loMinDuration', 'Auto Verlängerung', 'Multi Rechnung', '',
  'Google Drive RE Link'];

// Zeile aus 'RE' mit den Feldern, die das Portal liest (Rest leer wie in vielen echten Zeilen)
export function re_zeile({ email, firma, anreise, abreise, wohnung, lodgify, reStatus, link }) {
  const z = new Array(KOPF_RE.length).fill('');
  [z[1], z[8], z[10], z[11], z[13], z[18], z[31], z[36]] = [firma, email, anreise, abreise, wohnung, lodgify, reStatus, link];
  z[21] = `Gesendet an ${email} (17.12.2026 17:39)`;
  return z;
}

export const RE = [KOPF_RE,
  re_zeile({ email: 'kunde1@beispiel.de', firma: 'Kunde1 GmbH', anreise: '10.01.2027', abreise: '01.02.2027', wohnung: 'bsf4r', lodgify: '24583061', reStatus: 'Bezahlt', link: 'https://drive.google.com/uc?export=download&id=RE1' }), // RE: Bezahlt, Beleg abgelehnt
  re_zeile({ email: 'kunde2@beispiel.de', firma: 'Kunde2 sp. z o.o.', anreise: '06.01.2027', abreise: '20.01.2027', wohnung: 'besigheim0', lodgify: '24671550', reStatus: 'Offen', link: 'https://drive.google.com/uc?export=download&id=RE2' }), // Offen, Beleg ERFOLGREICH
  re_zeile({ email: 'kunde3@beispiel.de', firma: '', anreise: '21.12.2026', abreise: '30.01.2027', wohnung: 'cs0', lodgify: '24929989', reStatus: 'Offen', link: 'https://drive.google.com/uc?export=download&id=RE3' }), // Offen, kein Beleg
  re_zeile({ email: '', firma: '', anreise: '10.01.2027', abreise: '01.02.2027', wohnung: 'hz35', lodgify: '24579810', reStatus: 'Storniert', link: '' }), // Storniert
  re_zeile({ email: 'kunde4@beispiel.lt', firma: 'Kunde4 UAB', anreise: '09.01.2027', abreise: '09.02.2027', wohnung: 'Besigheim1', lodgify: '24945701', reStatus: 'Offen', link: 'https://drive.google.com/uc?export=download&id=RE4' }), // Groß/Klein im Kürzel
  re_zeile({ email: 'kunde5@beispiel.eu, kunde5b@beispiel.eu', firma: 'Kunde5 Sp. z o.o.', anreise: '03.01.2027', abreise: '20.12.2027', wohnung: 'ka55f2', lodgify: '24876285', reStatus: 'Offen', link: '' }), // zwei Adressen in I
  re_zeile({ email: 'kunde6@beispiel.de', firma: 'Kunde6 GmbH', anreise: '07.01.2027', abreise: '06.02.2027', wohnung: 'k42a1', lodgify: 'x', reStatus: 'Offen', link: 'https://drive.google.com/uc?export=download&id=RE6' }), // Multi-Rechnung ohne Lodgify-Nr.
  re_zeile({ email: 'kunde3@beispiel.de', firma: '', anreise: '01.10.2026', abreise: '15.10.2026', wohnung: 'cs0', lodgify: '24000001', reStatus: 'Bezahlt', link: '' }) // alter Aufenthalt (Testfall: wird ausgeblendet)
];

export const KOPF_D = ['ID', 'ID Room Type', 'Name', 'Link', 'Artikel uuid', '', '', 'Straße', 'Nr', 'PLZ', 'Stadt', 'Etage', 'Seite', 'Eigentümer', '',
  'BRs', 'Beds', 'Box \nPosition', 'Box \nCode', '2. Box \nPosition', '2. Box \nCode', 'Parking', '', 'Code Import', 'Code 2 Import', '',
  'Spezial Instruktionen zur Anreise', 'Dateien zur Anreise'];

function d_zeile(kuerzel, strasse, nr, plz, stadt, etage, seite, parken) {
  const z = new Array(KOPF_D.length).fill('');
  [z[3], z[7], z[8], z[9], z[10], z[11], z[12], z[21]] = [`https://www.L8Street.com/a/${kuerzel}`, strasse, nr, plz, stadt, etage, seite, parken];
  [z[23], z[24]] = [`CODE-${kuerzel}`, `CODE2-${kuerzel}`];
  if (kuerzel === 'bsf4r') [z[17], z[19]] = ['Links neben dem Eingang an der Wand', 'Rechts neben dem Eingang an der Wand']; // wie echte Zeilen in 'd' (Box-Position)
  return z;
}

export const D = [KOPF_D,
  d_zeile('besigheim0', 'Friedrichstraße ', '9', '74354', 'Besigheim', 'EG', 'Mitte', 'Own parking on the property.'),
  d_zeile('besigheim1', 'Friedrichstraße ', '9', '74354', 'Besigheim', '1. OG', 'Mitte', ''),
  d_zeile('bsf4r', 'Bleichstraße', '35', '75173', 'Pforzheim', '4. OG', 'Rechts', 'Goldschmiedeschulstraße 6, 75173 Pforzheim, Germany'),
  d_zeile('cs0', 'Calwer Straße', '112', '75175', 'Pforzheim', 'EG', 'Mitte', ''),
  d_zeile('k42a1', 'Kanalstraße', '42', '75172', 'Pforzheim', 'EG', 'Mitte', '')
];

export const KOPF_OUTPUT = ['Telefon', 'Name', 'Email', 'Anreise', 'Abreise', 'Apartment id', 'Buchung Nummer', 'Rechnung id', 'Email Status',
  'Start Datum Rechnung', 'Ende Datum Rechnung', 'Rechnung Status', 'Google Drive Location', '', 'Code Gesendet (Gmail)', 'Erinnerung Gesendet', '',
  'Drive Zahlungsbeleg', 'Gemini Status', 'Gemini Notiz'];

function output_zeile(lodgify, status, beleg, gemini) {
  const z = new Array(KOPF_OUTPUT.length).fill('');
  [z[6], z[11], z[17], z[18]] = [lodgify, status, beleg, gemini];
  return z;
}

export const OUTPUT = [KOPF_OUTPUT,
  output_zeile('24583061', 'Bezahlt', 'https://drive.google.com/file/d/B1/view', 'ABGELEHNT_SONSTIGES'),
  output_zeile('24671550', 'Offen', 'https://drive.google.com/file/d/B2/view', 'ERFOLGREICH'),
  output_zeile('24929989', 'Offen', '', ''),
  output_zeile('24876285', 'Offen', 'https://drive.google.com/file/d/B5/view', 'ABGELEHNT_SONSTIGES')
];
