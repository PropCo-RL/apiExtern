// =================================================================
// PORTAL STAND BAUEN (Inhaber 20.12.): aus den live gelesenen Tabellen den Stand EINES Kunden bauen.
// Quellen (Kopfzeile wird über den Text gesucht, nicht über feste Spalten – der Spalten-Index ist für RE/VL/d veraltet):
//   01.1 'RE'/'VL' (Buchung, Rechnung, „RE Status“), 01.1 'd' (Adresse, Codes), 07.2 'output'/'archive' (Beleg, „Gemini Status“).
// Code-Freigabe wie heute in 07.2 7_Gmail_Senden.js:72: „Bezahlt“ ODER Beleg geprüft („ERFOLGREICH“); nie bei „Storniert“.
// Reine Logik ohne Netz (getestet in Portal_Stand_Bauen.test.mjs).
// =================================================================
export const STAND_KONFIG = { ausblendenNachTagen: 7 };

// Zusatz zum Label rechnung (Beleg-Prüfung aus 07.2 „Gemini Status“) – nur Anzeige/Code-Freigabe, kein eigener Status im Katalog
export const ZAHLUNG_TEXTE = {
  BEZAHLT: 'Bezahlt – vielen Dank.',
  GEPRUEFT: 'Zahlungsbeleg geprüft – vielen Dank.',
  IN_PRUEFUNG: 'Zahlungsbeleg erhalten – wird gerade geprüft.',
  ABGELEHNT: 'Ihr Beleg konnte nicht bestätigt werden. Bitte senden Sie den vollständigen Überweisungsbeleg (mit Betrag und Empfänger).',
  GESENDET: 'Rechnung offen.',
  STORNIERT: 'Diese Rechnung ist storniert – bitte kurz per WhatsApp melden.',
  OHNE: 'Ihre Rechnung wird gerade erstellt.'
};

// ---------- Orchestrator ----------
export function portal_stand_baue(tabellen, email, jetzt) {
  const adresse = String(email || '').trim().toLowerCase();
  const re = portal_stand_als_objekte(tabellen.re).filter(z => adresse && portal_stand_hat_email(z['e-mail'], adresse));
  const vl = portal_stand_als_objekte(tabellen.vl).filter(z => adresse && portal_stand_hat_email(z['e-mail'], adresse));
  const belege = portal_stand_belege(tabellen.output, tabellen.archiv);
  const wohnungen = portal_stand_wohnungen(tabellen.d);
  const grenze = new Date(jetzt.getTime() - STAND_KONFIG.ausblendenNachTagen * 86400000);
  const buchungen = re.map(z => portal_stand_buchung(z, vl, belege, wohnungen, jetzt))
    .filter(b => (portal_stand_datum(b.abreise) || jetzt) >= grenze)
    .sort((a, b) => (portal_stand_datum(a.anreise) || 0) - (portal_stand_datum(b.anreise) || 0));
  return { email: adresse, stand: jetzt.toISOString(), buchungen };
}

function portal_stand_buchung(z, vl, belege, wohnungen, jetzt) {
  const lodgify = /^\d+$/.test(String(z.lodgify || '').trim()) ? String(z.lodgify).trim() : '';
  const beleg = lodgify ? belege.get(lodgify) : null;
  const zahlung = portal_stand_zahlung(z, beleg);
  const wohnung = wohnungen.get(String(z.apartment || '').trim().toLowerCase()) || null;
  const verlaengerungen = lodgify ? vl.filter(v => String(v.lodgify || '').trim() === lodgify).map(v => {
    const vz = portal_stand_zahlung(v, null);
    return { anreise: v.anreise, abreise: v['abreise (neu)'], zahlung: vz, labels: vz.rechnung ? { rechnung: vz.rechnung } : {} };
  }).filter(v => !v.zahlung.storniert) : []; // stornierte Verlängerung verschiebt die Abreise nicht
  const abreise = verlaengerungen.map(v => v.abreise).concat(z.abreise)
    .reduce((a, b) => ((portal_stand_datum(b) || 0) > (portal_stand_datum(a) || 0) ? b : a), z.abreise);
  const kuerzel = String(z.apartment || '').trim();
  const codeErhalten = zahlung.codeFrei || Boolean(String((beleg || {}).codeGesendet || '').trim());
  const phase = zahlung.storniert ? 'UNBEKANNT' : portal_stand_phase(z.anreise, abreise, codeErhalten, jetzt);
  const labels = portal_stand_labels(zahlung, verlaengerungen);
  return { schluessel: lodgify || `${kuerzel}|${z.anreise}`, lodgify, kuerzel, anreise: z.anreise, abreise, firma: z.firma || '', phase,
    labels, anzeige: portal_stand_anzeige(phase, labels, zahlung, abreise, z.anreise), zahlung: { text: zahlung.text, beleg: zahlung.beleg, link: zahlung.link, frei: zahlung.codeFrei }, verlaengerungen,
    wohnung: wohnung ? { name: wohnung.name, adresse: wohnung.adresse, etage: wohnung.etage } : null,
    checkin: zahlung.codeFrei && wohnung && PHASEN_MIT_CODE.includes(phase) && !portal_stand_nach_auszug(abreise, jetzt) ? wohnung.checkin : null };
}

// Auszug am Abreisetag um 10 Uhr (wie in der Anzeige „bis 10 Uhr“): danach kein Türcode mehr, der nächste Gast kann anreisen
const AUSZUG_STUNDE = 10;
function portal_stand_nach_auszug(abreise, jetzt) {
  const tag = portal_stand_datum(abreise);
  if (!tag) return true;
  tag.setHours(AUSZUG_STUNDE, 0, 0, 0);
  return jetzt >= tag;
}

// Ein Status für den Gast (Forschung: ein Etikett + „was passiert als Nächstes“, Gastsprache statt interner Schlüssel;
// Rot nur, wenn der Gast handeln muss). ton: handeln | warten | erfolg | neutral
export function portal_stand_anzeige(phase, labels, zahlung, abreise, anreise) {
  const a = (ton, status, naechstes) => ({ ton, status, naechstes });
  if (zahlung.storniert || phase === 'UNBEKANNT') return a('handeln', 'Bitte kurz melden', 'Wir prüfen diese Buchung. Bitte schreiben Sie uns per WhatsApp.');
  if (phase === 'ABGEREIST') return a('neutral', 'Aufenthalt beendet', 'Danke für Ihren Aufenthalt.');
  if (!zahlung.codeFrei && labels.rechnung === 'BELEG_DA') return a('warten', 'Zahlungsbeleg erhalten', 'Wir prüfen Ihren Beleg. Danach erscheint hier Ihr Zugangscode.');
  if (!zahlung.codeFrei && labels.rechnung === 'GESENDET') return a('handeln', 'Rechnung offen', `${zahlung.beleg === 'ABGELEHNT' ? zahlung.text + ' ' : ''}Sobald die Zahlung da ist oder Ihr Beleg geprüft ist, erscheint hier Ihr Zugangscode.`);
  if (!zahlung.codeFrei) return a('warten', 'Rechnung in Arbeit', 'Ihre Rechnung wird gerade erstellt. Danach erscheint hier, wie Sie zahlen.');
  if (phase === 'ABREISE_NAHT') return a('warten', 'Abreise bald', `Abreise am ${abreise} bis 10 Uhr. Länger bleiben? Tippen Sie auf „Änderung anfragen“.`);
  if (phase === 'IM_AUFENTHALT') return a('neutral', 'Im Aufenthalt', 'Gibt es ein Problem in der Wohnung? Tippen Sie auf „Problem melden“.');
  return a('erfolg', 'Zugangscode bereit', `Ihr Code steht unten. Anreise am ${anreise} ab 16 Uhr.`);
}

// Phase je Buchung wie Threads_Nachrichten_Katalog.mjs: Abreise vorbei -> ABGEREIST; angereist (Anreise erreicht) -> Tage bis Abreise;
// sonst Code gesendet/sichtbar -> CODE_ERHALTEN, sonst CODE_FEHLT; Datum unlesbar -> UNBEKANNT
// Türcode nur vor/während des Aufenthalts und nur bei lesbaren Daten (nicht ABGEREIST/UNBEKANNT; Claude-Prüfer #88)
const PHASEN_MIT_CODE = ['CODE_ERHALTEN', 'IM_AUFENTHALT', 'ABREISE_NAHT'];

export function portal_stand_phase(anreise, abreise, codeErhalten, jetzt) {
  const heute = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
  const an = portal_stand_datum(anreise), ab = portal_stand_datum(abreise);
  if (!an || !ab) return 'UNBEKANNT';
  const tageBisAbreise = Math.round((ab - heute) / 86400000);
  if (tageBisAbreise < 0) return 'ABGEREIST';
  if (an <= heute) return tageBisAbreise <= 3 ? 'ABREISE_NAHT' : 'IM_AUFENTHALT';
  return codeErhalten ? 'CODE_ERHALTEN' : 'CODE_FEHLT';
}

// Labels nur aus Daten, die sicher vorliegen (wie LABELS im Katalog); Storno der Rechnung -> keine Labels (nicht raten)
function portal_stand_labels(zahlung, verlaengerungen) {
  if (zahlung.storniert) return {};
  const labels = {};
  if (zahlung.rechnung) labels.rechnung = zahlung.rechnung;
  if (verlaengerungen.some(v => portal_stand_datum(v.abreise))) labels.verlaengerung = 'EINGETRAGEN';
  return labels;
}

// ---------- Zahlung ----------
// RE/07.2 -> Label rechnung (GESENDET | BELEG_DA | BEZAHLT, wie Katalog) + Beleg-Prüfung + Code-Freigabe (07.2 7_Gmail_Senden.js:72)
export function portal_stand_zahlung(z, beleg) {
  const re = String(z['re status'] || '').trim().toLowerCase(), aus = String((beleg || {}).status || '').trim().toLowerCase();
  const gemini = String((beleg || {}).gemini || '').trim().toUpperCase();
  const pruefung = gemini === 'ERFOLGREICH' ? 'GEPRUEFT' : gemini.startsWith('ABGELEHNT') ? 'ABGELEHNT' : (gemini === 'IN_PRUEFUNG' || (beleg || {}).beleg) ? 'IN_PRUEFUNG' : '';
  const storniert = re === 'storniert' || aus === 'storniert';
  const bezahlt = !storniert && (re === 'bezahlt' || aus === 'bezahlt');
  const rechnung = storniert ? '' : bezahlt ? 'BEZAHLT' : (pruefung && pruefung !== 'ABGELEHNT') ? 'BELEG_DA' : (re === 'offen' || aus === 'offen') ? 'GESENDET' : '';
  const anzeige = storniert ? 'STORNIERT' : bezahlt ? 'BEZAHLT' : pruefung || rechnung || 'OHNE';
  const link = String(z['google drive re link'] || '').trim();
  return { rechnung, beleg: pruefung, storniert, codeFrei: bezahlt || (!storniert && pruefung === 'GEPRUEFT'), text: ZAHLUNG_TEXTE[anzeige],
    link: !bezahlt && !storniert && /^https:\/\//.test(link) ? link : '' };
}

// Lodgify-Nummer -> { status, beleg, gemini }; 'output' (aktuell) gewinnt vor 'archive'
function portal_stand_belege(output, archiv) {
  const belege = new Map();
  for (const z of portal_stand_als_objekte(archiv).concat(portal_stand_als_objekte(output))) {
    const nummer = String(z['buchung nummer'] || '').trim();
    if (!/^\d+$/.test(nummer)) continue;
    belege.set(nummer, { status: z['rechnung status'], beleg: String(z['drive zahlungsbeleg'] || '').trim(), gemini: z['gemini status'], codeGesendet: z['code gesendet (gmail)'] });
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
        box: String(z['box position'] || '').trim(), box2: String(z['2. box position'] || '').trim(), // „wo ist die Box?“ (echte Fälle)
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
  if (!t) return null;
  const d = new Date(Number(t[3]), Number(t[2]) - 1, Number(t[1]));
  return d.getDate() === Number(t[1]) && d.getMonth() === Number(t[2]) - 1 ? d : null; // 31.02. nicht zum 03.03. machen
}
