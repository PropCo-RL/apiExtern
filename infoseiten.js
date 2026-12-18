// =================================================================
// INFOSEITEN (Inhaber 18.12., Vorbild Limehome-Fußzeile): kurze Seiten Über uns, Nachhaltigkeit, Hilfe & FAQ,
// Gruppenbuchung, Kontakt, An L8 Street vermieten/verkaufen. Texte bewusst kurz; nur belegte Fakten:
// Monteurzimmer.de-Profil L8 Street GmbH (über 150 Apartments, über 600 Betten), Startseite (10.000 Aufträge seit 2020, WLAN & Waschmaschine gratis), AGB (Preise netto zzgl. MwSt. und Endreinigung),
// AppScripts_Write BUSINESS_REGELN.md Abschnitt 3 (Code-Mail nach „Bezahlt“, ab 16 Uhr / bis 10 Uhr, Vorkasse,
// Endreinigung einmalig) sowie die Abläufe Wohnungsgeberbestätigung (09.3_WGB) und Hausmeister-Meldungen.
// Jede Seite endet mit dem Kontaktweg (WhatsApp, E-Mail). Gebaut über generateLegalPage in generate.js.
// =================================================================
const WHATSAPP = 'https://wa.me/4917684801295';

function infoKontaktHtml(text) {
  return `
      <p class="l8-info-kontakt">
        <a href="${WHATSAPP}" role="button">${text} per WhatsApp</a>
        <a href="mailto:support@L8Street.com" role="button" class="secondary outline">E-Mail an support@L8Street.com</a>
      </p>`;
}

function infoFrageHtml(frage, antwort) {
  return `<details><summary>${frage}</summary><p>${antwort}</p></details>`;
}

const INFO_SEITEN = [
  {
    ordner: 'ueber-uns', titel: 'Über uns', linkText: 'Über uns',
    html: `<h1>Über uns</h1>
      <p class="l8-info-lead">Wer auf Montage ist, arbeitet hart – und hat abends ein richtiges Zuhause verdient. Genau dafür gibt es L8 Street.</p>
      <p>Wir vermieten möblierte Monteurwohnungen an Firmen und ihre Teams: über 150 Apartments mit über 600 Betten. Seit 2020 haben wir über 10.000 Aufträge begleitet – vom einzelnen Techniker für eine Woche bis zum ganzen Bautrupp für mehrere Monate.</p>
      <h2>Was uns wichtig ist</h2>
      <ul>
        <li><strong>Platz für sich:</strong> ganze Wohnungen mit eigener Küche und eigenem Bad statt geteilter Zimmer.</li>
        <li><strong>Ankommen und wohlfühlen:</strong> WLAN und Waschmaschine sind immer dabei, ohne Aufpreis.</li>
        <li><strong>Für Sie da:</strong> schnelle Antworten per WhatsApp und E-Mail, eine saubere Rechnung mit ausgewiesener MwSt.</li>
      </ul>
      <p>Alle unsere Orte finden Sie unten in der Fußzeile. Wir freuen uns auf Ihr Team!</p>
      ${infoKontaktHtml('Hallo sagen')}`
  },
  {
    ordner: 'nachhaltigkeit', titel: 'Nachhaltigkeit', linkText: 'Nachhaltigkeit',
    html: `<h1>Nachhaltigkeit</h1>
      <p class="l8-info-lead">Gut wohnen und dabei sorgsam mit Ressourcen umgehen – das passt für uns ganz selbstverständlich zusammen.</p>
      <ul>
        <li><strong>Vorhandener Wohnraum:</strong> Wir geben bestehenden Wohnungen ein neues Leben, statt neu zu bauen.</li>
        <li><strong>Kurze Wege:</strong> Wer nah am Einsatzort wohnt, spart sich tägliche Pendelfahrten – und hat mehr Feierabend.</li>
        <li><strong>Selbst kochen:</strong> Mit eigener Küche kocht Ihr Team, worauf es Lust hat, statt jeden Tag auswärts zu essen.</li>
        <li><strong>Digital statt Papier:</strong> Angebot, Rechnung und Zugangscode kommen per E-Mail oder WhatsApp.</li>
      </ul>
      <p>Wir lernen gern dazu. Haben Sie eine Idee, was wir besser machen können?</p>
      ${infoKontaktHtml('Idee teilen')}`
  },
  {
    ordner: 'hilfe', titel: 'Hilfe & FAQ', linkText: 'Hilfe & FAQ',
    html: `<h1>Hilfe & FAQ</h1>
      <p class="l8-info-lead">Hier finden Sie Antworten auf die Fragen, die uns am häufigsten erreichen. Und wenn etwas fehlt: Schreiben Sie uns einfach.</p>
      ${infoFrageHtml('Wie buche ich?', 'Wohnung auswählen, Zeitraum wählen und „Jetzt verbindlich buchen“. Lieber erst ein Angebot? Dann fordern Sie es unverbindlich an oder schreiben uns per WhatsApp.')}
      ${infoFrageHtml('Wann kann ich anreisen?', 'Anreise ab 16 Uhr, Abreise bis 10 Uhr vormittags.')}
      ${infoFrageHtml('Wie bekomme ich den Zugangscode?', 'Sobald Ihre Zahlung da ist, schicken wir Adresse, Etage und Zugangscode per E-Mail.')}
      ${infoFrageHtml('Wie wird bezahlt?', 'Per Überweisung auf Rechnung, vor der Anreise. Für Firmen gelten Netto-Preise pro Nacht für die ganze Wohnung, dazu einmalig die Endreinigung, zzgl. MwSt.')}
      ${infoFrageHtml('Kann ich stornieren?', 'Ja, nach den Stornoregeln in unseren <a href="/agb/">AGB</a>.')}
      ${infoFrageHtml('Was ist in der Wohnung?', 'Eigene Küche und eigenes Bad, WLAN und Waschmaschine ohne Aufpreis. Betten und Zimmer stehen auf jeder Wohnungsseite.')}
      ${infoFrageHtml('Brauche ich eine Wohnungsgeberbestätigung?', 'Für die Anmeldung beim Bürgeramt schicken wir sie Ihnen gern auf Anfrage per E-Mail.')}
      ${infoFrageHtml('Etwas funktioniert nicht?', 'Das tut uns leid! Schreiben Sie uns per WhatsApp mit Wohnung und Foto – wir kümmern uns gemeinsam mit unserem Hausmeister darum.')}
      ${infoKontaktHtml('Frage stellen')}`
  },
  {
    ordner: 'gruppenbuchung', titel: 'Gruppenbuchung', linkText: 'Gruppenbuchung',
    html: `<h1>Gruppenbuchung</h1>
      <p class="l8-info-lead">Das ganze Team unterbringen, ohne lange zu suchen? Sagen Sie uns einfach, wo, wann und wie viele – den Rest übernehmen wir.</p>
      <ul>
        <li><strong>Alles aus einer Hand:</strong> mehrere Wohnungen am selben Ort, ein Ansprechpartner für alles.</li>
        <li><strong>Passend zusammengestellt:</strong> wenn nötig auch mit Wohnungen in den Nachbarorten.</li>
        <li><strong>Flexibel bleiben:</strong> verlängern oder Personenzahl ändern – kurz per WhatsApp.</li>
      </ul>
      <p><a href="/#angebot" role="button">Angebot anfordern</a></p>
      ${infoKontaktHtml('Gruppe anfragen')}`
  },
  {
    ordner: 'kontakt', titel: 'Kontakt', linkText: 'Kontakt',
    html: `<h1>Kontakt</h1>
      <p class="l8-info-lead">Wir sind gern für Sie da – ob Anfrage, Buchung oder eine kurze Frage zwischendurch.</p>
      <p>Am schnellsten erreichen Sie uns per WhatsApp unter <a href="${WHATSAPP}">+49 176 8480 1295</a>.</p>
      <p>E-Mail: support@L8Street.com</p>
      <p>Anschrift und Firmendaten stehen im <a href="/impressum/">Impressum</a>.</p>
      ${infoKontaktHtml('Schreiben')}`
  },
  {
    ordner: 'vermieten', titel: 'An L8 Street vermieten', linkText: 'An L8 Street vermieten',
    html: `<h1>An L8 Street vermieten</h1>
      <p class="l8-info-lead">Ihre Wohnung verdient Mieter, die sie schätzen – und Sie einen Partner, der sich kümmert.</p>
      <p>Sie haben eine Wohnung oder ein Haus in einer unserer Städte oder in der Nähe? Bieten Sie sie uns zur Anmietung an.</p>
      <ul>
        <li><strong>Verlässliche Gäste:</strong> Bei uns wohnen Firmen und ihre Teams.</li>
        <li><strong>Weniger Aufwand für Sie:</strong> Reinigung und Hausmeister organisieren wir.</li>
        <li><strong>Persönlich:</strong> ein fester Ansprechpartner für Sie.</li>
      </ul>
      <p>Schicken Sie uns Adresse, Wohnfläche, Zimmerzahl, Wunschmiete und ein paar Fotos – wir melden uns bei Ihnen.</p>
      ${infoKontaktHtml('Wohnung anbieten')}`
  },
  {
    ordner: 'verkaufen', titel: 'An L8 Street verkaufen', linkText: 'An L8 Street verkaufen',
    html: `<h1>An L8 Street verkaufen</h1>
      <p class="l8-info-lead">Eine Immobilie zu verkaufen ist eine große Entscheidung. Wir hören zu und prüfen Ihr Angebot sorgfältig.</p>
      <p>Sie möchten eine Wohnung oder ein Mehrfamilienhaus in unseren Regionen verkaufen? Erzählen Sie uns davon.</p>
      <p>Schicken Sie uns Adresse, Baujahr, Wohnfläche, Preisvorstellung und ein paar Fotos – wir melden uns bei Ihnen.</p>
      ${infoKontaktHtml('Immobilie anbieten')}`
  }
];

module.exports = { INFO_SEITEN };
