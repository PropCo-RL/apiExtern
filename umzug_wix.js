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
  pauschalen: ['pauschalen', 'Pauschalen']
};
const UMZUG_STADT = { ordner: ['mmz/heilbronn1', 'mmz/heilbronn2', 'mmz/heilbronn3'], schluessel: 'heilbronn' };

function umzugWege(wohnungspfade, regionsMap) {
  const stadt = regionsMap[UMZUG_STADT.schluessel];
  const stadtZiel = stadt ? [UMZUG_STADT.schluessel, `Monteurwohnungen in ${stadt.name}`] : UMZUG_SEITEN.mmz; // Stadt gerade ohne Wohnung -> Startseite
  const deutsch = { ...UMZUG_SEITEN, ...Object.fromEntries(UMZUG_STADT.ordner.map(alt => [alt, stadtZiel])) };
  const wohnungen = wohnungspfade.map(pfad => [`en/${pfad}`, pfad, 'Monteurwohnung']);
  return Object.entries(deutsch)
    .flatMap(([alt, [neu, titel]]) => [[alt, neu, titel], [`en/${alt}`, neu, titel]])
    .filter(([alt, neu]) => alt !== neu)
    .concat([['en', '', 'Monteurwohnungen']], wohnungen);
}

module.exports = { umzugWege };
