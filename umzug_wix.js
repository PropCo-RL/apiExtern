// =================================================================
// UMZUG VON WIX (Inhaber 23.12.): alte Adressen von www.l8street.com -> passende Seite der neuen Website
// Wohnungen (/a/<kürzel>), /agb, /datenschutz und /impressum heißen auf beiden Websites gleich und brauchen keine Weiterleitung.
// Aufruf aus generate.js: umzugWege(wohnungspfade, regionsMap) -> [[alt, neu, titel]]; neu ohne Schrägstriche, '' = Startseite.
// =================================================================
const UMZUG_SEITEN = {
  partner: ['vermieten', 'An L8 Street vermieten'],
  mmz: ['', 'Monteurwohnungen'],
  agb: ['agb', 'AGB'],
  datenschutz: ['datenschutz', 'Datenschutz'],
  impressum: ['impressum', 'Impressum'],
  pauschalen: ['pauschalen', 'Pauschalen'],
  'help-center': ['hilfe', 'Hilfe & FAQ']
};
const UMZUG_STADT = { ordner: ['mmz/heilbronn1', 'mmz/heilbronn2', 'mmz/heilbronn3'], schluessel: 'heilbronn' };

// Ältere Wohnungslinks, die Wix selbst weiterleitet (Liste aus dem Wix-Konto, 25.12.2026): altes Kürzel -> Kürzel danach, teils über mehrere Stufen.
// Stehen in alten Angeboten und Mails. Die 85 Wix-Einträge unter /apartment/… sind schon auf Wix tot (404) und fehlen hier bewusst.
const UMZUG_WOHNUNGEN = {
  'belrem1': 'bel1', 'px-niefern-f2': 'niefern45f2', 'px-mönsheim-bs7': 'bs7', 'px-niefern-hs106-f2': 'niefern106f2', 'gsf2': 'gs2',
  'px-niefern-f0-g': 'niefern45f0', 'pforzheim-bel60-f3': 'bel3', 'px-karlsruhe-zs49': 'zs49', 'px-mühlacker-ls19': 'ls19', 'reutlingen-ka55-f2-right': 'ka55f2',
  'belrem': 'bel0', 'pforzheim-gs9-f2': 'gsf2', 'hs112f1': 'hsf1', 'cs112f1': 'cs1', 'heilbronn-ks17-f3': 'ks17f3',
  'px-niefern-hs106-f1': 'niefern106f1', 'pforzheim-hs-f2': 'hsf2', 'px-bad-wildbad-ws-f2＆f3': 'wildbad2', 'px-vaihingen-s3': 's3', 'göppingen-f2-apt': 'go2',
  'ka55f2': 'ka55f0', 'px-renningen-vh1-house': 'renningen', 'px-niefern-hs106-f0': 'niefern106f0', 'cs112f0': 'cs0', 'px-mönsheim-lb22': 'lb22',
  'cs112f3': 'cs3', 'pforzheim-cs112-f2': 'cs2', 'pf-bs-f1-left': 'bsf1l', 'px-niefern-f1': 'niefern45f1', 'px-renningen-vh1-g/b': 'renningen0-1'
};

// Folgt der Kette bis zu einer Wohnung, die es heute gibt; sonst Startseite. Eine heutige Wohnungsseite wird nie überschrieben.
function umzugAlteWohnungen(wohnungspfade) {
  const heute = new Set(wohnungspfade);
  const ziel = (kuerzel, tiefe = 0) => (heute.has(`a/${kuerzel}`) ? `a/${kuerzel}` : UMZUG_WOHNUNGEN[kuerzel] && tiefe < 5 ? ziel(UMZUG_WOHNUNGEN[kuerzel], tiefe + 1) : '');
  return Object.entries(UMZUG_WOHNUNGEN)
    .filter(([alt]) => !heute.has(`a/${alt}`))
    .map(([alt, naechstes]) => [`a/${alt}`, ziel(naechstes), 'Monteurwohnung']);
}

function umzugWege(wohnungspfade, regionsMap) {
  const stadt = regionsMap[UMZUG_STADT.schluessel];
  const stadtZiel = stadt ? [UMZUG_STADT.schluessel, `Monteurwohnungen in ${stadt.name}`] : UMZUG_SEITEN.mmz; // Stadt gerade ohne Wohnung -> Startseite
  const deutsch = { ...UMZUG_SEITEN, ...Object.fromEntries(UMZUG_STADT.ordner.map(alt => [alt, stadtZiel])) };
  const wohnungen = wohnungspfade.map(pfad => [`en/${pfad}`, pfad, 'Monteurwohnung']);
  return Object.entries(deutsch)
    .flatMap(([alt, [neu, titel]]) => [[alt, neu, titel], [`en/${alt}`, neu, titel]])
    .filter(([alt, neu]) => alt !== neu)
    .concat([['en', '', 'Monteurwohnungen']], wohnungen, umzugAlteWohnungen(wohnungspfade));
}

module.exports = { umzugWege };
