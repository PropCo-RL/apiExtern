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
      <p>L8 Street vermietet möblierte Monteurwohnungen an Firmen und ihre Teams. Alle Orte finden Sie unten in der Fußzeile.</p>
      <p>Wir haben über 150 Apartments mit über 600 Betten. Seit 2020 haben wir über 10.000 Aufträge abgewickelt: vom einzelnen Techniker für eine Woche bis zum ganzen Bautrupp für mehrere Monate.</p>
      <h2>Was uns wichtig ist</h2>
      <ul>
        <li>Ganze Wohnungen mit eigener Küche und eigenem Bad statt geteilter Zimmer.</li>
        <li>WLAN und Waschmaschine ohne Aufpreis.</li>
        <li>Schnelle Antworten per WhatsApp und E-Mail, Rechnung mit ausgewiesener MwSt.</li>
      </ul>
      ${infoKontaktHtml('Fragen')}`
  },
  {
    ordner: 'nachhaltigkeit', titel: 'Nachhaltigkeit', linkText: 'Nachhaltigkeit',
    html: `<h1>Nachhaltigkeit</h1>
      <p>Wir halten es einfach und praktisch:</p>
      <ul>
        <li><strong>Vorhandener Wohnraum:</strong> Wir nutzen bestehende Wohnungen statt neu zu bauen.</li>
        <li><strong>Kurze Wege:</strong> Wohnen nahe am Einsatzort spart Ihrem Team tägliche Pendelfahrten.</li>
        <li><strong>Ganze Wohnungen:</strong> Kochen in der eigenen Küche statt jeden Tag auswärts essen.</li>
        <li><strong>Digital statt Papier:</strong> Angebot, Rechnung und Zugangscode kommen per E-Mail oder WhatsApp.</li>
      </ul>
      ${infoKontaktHtml('Vorschläge')}`
  },
  {
    ordner: 'hilfe', titel: 'Hilfe & FAQ', linkText: 'Hilfe & FAQ',
    html: `<h1>Hilfe & FAQ</h1>
      ${infoFrageHtml('Wie buche ich?', 'Wohnung auswählen, Zeitraum wählen und „Jetzt verbindlich buchen“ – oder unverbindlich ein Angebot anfordern bzw. per WhatsApp anfragen.')}
      ${infoFrageHtml('Wann kann ich anreisen?', 'Anreise ab 16 Uhr, Abreise bis 10 Uhr vormittags.')}
      ${infoFrageHtml('Wie bekomme ich den Zugangscode?', 'Nach Zahlungseingang schicken wir Adresse, Etage und Zugangscode per E-Mail.')}
      ${infoFrageHtml('Wie wird bezahlt?', 'Per Überweisung auf Rechnung, vor der Anreise. Firmen sehen Preise netto pro Nacht für die ganze Wohnung, die Endreinigung einmalig, zzgl. MwSt.')}
      ${infoFrageHtml('Kann ich stornieren?', 'Es gelten die Stornoregeln aus unseren <a href="/agb/">AGB</a>.')}
      ${infoFrageHtml('Was ist in der Wohnung?', 'Eigene Küche und eigenes Bad, WLAN und Waschmaschine ohne Aufpreis. Betten und Zimmer stehen auf jeder Wohnungsseite.')}
      ${infoFrageHtml('Brauche ich eine Wohnungsgeberbestätigung?', 'Für die Anmeldung beim Bürgeramt schicken wir sie auf Anfrage per E-Mail.')}
      ${infoFrageHtml('Etwas funktioniert nicht?', 'Schreiben Sie uns per WhatsApp mit Wohnung und Foto – wir kümmern uns mit unserem Hausmeister.')}
      ${infoKontaktHtml('Frage stellen')}`
  },
  {
    ordner: 'gruppenbuchung', titel: 'Gruppenbuchung', linkText: 'Gruppenbuchung',
    html: `<h1>Gruppenbuchung</h1>
      <p>Ganzes Team, eine Anfrage: Nennen Sie Ort, Zeitraum und Personenzahl – wir stellen passende Wohnungen zusammen, wenn nötig auch in Nachbarorten.</p>
      <ul>
        <li>Mehrere Wohnungen am selben Ort, ein Ansprechpartner.</li>
        <li>Ganze Wohnungen mit Küche, Bad, WLAN und Waschmaschine.</li>
        <li>Verlängern oder Personen ändern per WhatsApp.</li>
      </ul>
      <p><a href="/#angebot" role="button">Angebot anfordern</a></p>
      ${infoKontaktHtml('Gruppe anfragen')}`
  },
  {
    ordner: 'kontakt', titel: 'Kontakt', linkText: 'Kontakt',
    html: `<h1>Kontakt</h1>
      <p>Am schnellsten erreichen Sie uns per WhatsApp unter <a href="${WHATSAPP}">+49 176 8480 1295</a>.</p>
      <p>E-Mail: support@L8Street.com</p>
      <p>Anschrift und Firmendaten stehen im <a href="/impressum/">Impressum</a>.</p>
      ${infoKontaktHtml('Schreiben')}`
  },
  {
    ordner: 'vermieten', titel: 'An L8 Street vermieten', linkText: 'An L8 Street vermieten',
    html: `<h1>An L8 Street vermieten</h1>
      <p>Sie haben eine Wohnung oder ein Haus in einer unserer Städte oder in der Nähe? Bieten Sie sie uns zur Anmietung an.</p>
      <ul>
        <li>Mieter sind Firmen und ihre Teams.</li>
        <li>Reinigung und Hausmeister organisieren wir.</li>
        <li>Ein fester Ansprechpartner für Sie.</li>
      </ul>
      <p>Schicken Sie uns Adresse, Wohnfläche, Zimmerzahl, Wunschmiete und ein paar Fotos – wir melden uns.</p>
      ${infoKontaktHtml('Wohnung anbieten')}`
  },
  {
    ordner: 'verkaufen', titel: 'An L8 Street verkaufen', linkText: 'An L8 Street verkaufen',
    html: `<h1>An L8 Street verkaufen</h1>
      <p>Sie möchten eine Wohnung oder ein Mehrfamilienhaus verkaufen? Wir prüfen Angebote in unseren Regionen.</p>
      <p>Schicken Sie uns Adresse, Baujahr, Wohnfläche, Preisvorstellung und ein paar Fotos – wir melden uns.</p>
      ${infoKontaktHtml('Immobilie anbieten')}`
  }
];

module.exports = { INFO_SEITEN };
