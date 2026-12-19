// =================================================================
// PORTAL STAND BAUEN (Inhaber 20.12.): aus den live gelesenen Tabellen den Stand EINES Kunden bauen.
// Quellen (Kopfzeile wird über den Text gesucht, nicht über feste Spalten – der Spalten-Index ist für RE/VL/d veraltet):
//   01.1 'RE'/'VL' (Buchung, Rechnung, „RE Status“), 01.1 'd' (Adresse, Codes), 07.2 'output'/'archive' (Beleg, „Gemini Status“).
// Code-Freigabe wie heute in 07.2 7_Gmail_Senden.js:72: „Bezahlt“ ODER Beleg geprüft („ERFOLGREICH“); nie bei „Storniert“.
// Reine Logik ohne Netz (getestet in Portal_Stand_Bauen.test.mjs).
// =================================================================
export const STAND_KONFIG = { ausblendenNachTagen: 7 };

export const ZAHLUNG_TEXTE = {
  BEZAHLT: 'Bezahlt – vielen Dank.',
  BELEG_GEPRUEFT: 'Zahlungsbeleg geprüft – vielen Dank.',
  BELEG_IN_PRUEFUNG: 'Zahlungsbeleg erhalten – wird gerade geprüft.',
  BELEG_ABGELEHNT: 'Ihr Beleg konnte nicht bestätigt werden. Bitte senden Sie den vollständigen Überweisungsbeleg (mit Betrag und Empfänger).',
  OFFEN: 'Rechnung offen. Nach Zahlungseingang oder geprüftem Beleg erscheint hier Ihr Zugangscode.',
  STORNIERT: 'Diese Buchung ist storniert.',
  IN_BEARBEITUNG: 'Ihre Rechnung wird gerade erstellt.'
};

// ---------- Orchestrator ----------
export function portal_stand_baue(tabellen, email, jetzt) {
  const adresse = String(email || '').trim().toLowerCase();
  const re = portal_stand_als_objekte(tabellen.re).filter(z => adresse && portal_stand_hat_email(z['e-mail'], adresse));
  const vl = portal_stand_als_objekte(tabellen.vl).filter(z => adresse && portal_stand_hat_email(z['e-mail'], adresse));
  const belege = portal_stand_belege(tabellen.output, tabellen.archiv);
  const wohnungen = portal_stand_wohnungen(tabellen.d);
  const grenze = new Date(jetzt.getTime() - STAND_KONFIG.ausblendenNachTagen * 86400000);
  const buchungen = re.map(z => portal_stand_buchung(z, vl, belege, wohnungen))
    .filter(b => (portal_stand_datum(b.abreise) || jetzt) >= grenze)
    .sort((a, b) => (portal_stand_datum(a.anreise) || 0) - (portal_stand_datum(b.anreise) || 0));
  return { email: adresse, stand: jetzt.toISOString(), buchungen };
}

function portal_stand_buchung(z, vl, belege, wohnungen) {
  const lodgify = /^\d+$/.test(String(z.lodgify || '').trim()) ? String(z.lodgify).trim() : '';
  const zahlung = portal_stand_zahlung(z, lodgify ? belege.get(lodgify) : null);
  const wohnung = wohnungen.get(String(z.apartment || '').trim().toLowerCase()) || null;
  const verlaengerungen = lodgify ? vl.filter(v => String(v.lodgify || '').trim() === lodgify).map(v => ({
    anreise: v.anreise, abreise: v['abreise (neu)'], zahlung: portal_stand_zahlung(v, null) })) : [];
  const abreise = verlaengerungen.map(v => v.abreise).concat(z.abreise)
    .reduce((a, b) => ((portal_stand_datum(b) || 0) > (portal_stand_datum(a) || 0) ? b : a), z.abreise);
  const frei = zahlung.art === 'BEZAHLT' || zahlung.art === 'BELEG_GEPRUEFT';
  return { lodgify, kuerzel: String(z.apartment || '').trim(), anreise: z.anreise, abreise, firma: z.firma || '', zahlung, verlaengerungen,
    wohnung: wohnung ? { name: wohnung.name, adresse: wohnung.adresse, etage: wohnung.etage } : null,
    checkin: frei && wohnung ? wohnung.checkin : null };
}

// ---------- Zahlung ----------
export function portal_stand_zahlung(z, beleg) {
  const status = String(z['re status'] || '').trim().toLowerCase();
  const gemini = String((beleg || {}).gemini || '').trim().toUpperCase();
  const art = portal_stand_zahlungsart(status, String((beleg || {}).status || '').trim().toLowerCase(), gemini, Boolean((beleg || {}).beleg));
  const link = String(z['google drive re link'] || '').trim();
  return { art, text: ZAHLUNG_TEXTE[art], rechnung: art === 'OFFEN' && /^https:\/\//.test(link) ? link : '' };
}

function portal_stand_zahlungsart(status, ausgabeStatus, gemini, hatBeleg) {
  if (status === 'storniert' || ausgabeStatus === 'storniert') return 'STORNIERT';
  if (status === 'bezahlt' || ausgabeStatus === 'bezahlt') return 'BEZAHLT';
  if (gemini === 'ERFOLGREICH') return 'BELEG_GEPRUEFT';
  if (gemini.startsWith('ABGELEHNT')) return 'BELEG_ABGELEHNT';
  if (gemini === 'IN_PRUEFUNG' || hatBeleg) return 'BELEG_IN_PRUEFUNG';
  if (status === 'offen') return 'OFFEN';
  return 'IN_BEARBEITUNG';
}

// Lodgify-Nummer -> { status, beleg, gemini }; 'output' (aktuell) gewinnt vor 'archive'
function portal_stand_belege(output, archiv) {
  const belege = new Map();
  for (const z of portal_stand_als_objekte(archiv).concat(portal_stand_als_objekte(output))) {
    const nummer = String(z['buchung nummer'] || '').trim();
    if (!/^\d+$/.test(nummer)) continue;
    belege.set(nummer, { status: z['rechnung status'], beleg: String(z['drive zahlungsbeleg'] || '').trim(), gemini: z['gemini status'] });
  }
  return belege;
}

// ---------- Wohnung und Check-in ----------
function portal_stand_wohnungen(d) {
  const karte = new Map();
  for (const z of portal_stand_als_objekte(d)) {
    const kuerzel = (String(z.link || '').match(/\/a\/([^/?#]+)/) || [])[1];
    if (!kuerzel) continue;
    const strasse = `${String(z['straße'] || '').trim()} ${String(z.nr || '').trim()}`.trim();
    karte.set(kuerzel.toLowerCase(), {
      name: kuerzel.toLowerCase(), etage: [z.etage, z.seite].filter(Boolean).join(', '),
      adresse: `${strasse}, ${String(z.plz || '').trim()} ${String(z.stadt || '').trim()}`.trim(),
      checkin: { code: String(z['code import'] || '').trim(), code2: String(z['code 2 import'] || '').trim(),
        hinweis: String(z['spezial instruktionen zur anreise'] || '').trim(), parken: String(z.parking || '').trim(),
        zeiten: 'Anreise am Anreisetag ab 16 Uhr, Abreise bis 10 Uhr.' }
    });
  }
  return karte;
}

// ---------- Hilfen ----------
// Tabelle (Kopf + Zeilen) -> Objekte; Schlüssel = Kopftext klein, Leerraum zusammengefasst; doppelter Kopf: der erste gilt
export function portal_stand_als_objekte(werte) {
  if (!Array.isArray(werte) || werte.length < 2) return [];
  const kopf = werte[0].map(k => String(k || '').replace(/\s+/g, ' ').trim().toLowerCase());
  return werte.slice(1).map(zeile => {
    const objekt = {};
    kopf.forEach((k, i) => { if (k && !(k in objekt)) objekt[k] = zeile[i] === undefined ? '' : zeile[i]; });
    return objekt;
  });
}

// exakter Treffer in einer Zelle mit einer oder mehreren Adressen (Komma, Semikolon, Leerraum) – keine Teiltreffer
export function portal_stand_hat_email(zelle, email) {
  return String(zelle || '').toLowerCase().split(/[\s,;]+/).filter(Boolean).includes(email);
}

// TT.MM.JJJJ -> Date (Mitternacht), sonst null
export function portal_stand_datum(text) {
  const t = String(text || '').trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  return t ? new Date(Number(t[3]), Number(t[2]) - 1, Number(t[1])) : null;
}
