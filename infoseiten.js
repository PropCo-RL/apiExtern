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

// Kopfbereich wie Limehome: aufgehelltes Wohnungsfoto, Titel und Einleitung mittig (Inhaber 18.12.)
function infoSeiteHtml(seite, fotoUrl) {
  const stil = fotoUrl ? ` style="background-image: linear-gradient(rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.8)), url('${fotoUrl}');"` : '';
  return `<section class="l8-info-held"${stil}>
        <h1>${seite.titel}</h1>
        <p class="l8-info-lead">${seite.lead}</p>
      </section>
      ${seite.html}`;
}

function infoKachelHtml(titel, text) {
  return `<div class="l8-info-kachel"><h3>${titel}</h3><p>${text}</p></div>`;
}

function infoZahlHtml(wert, text) {
  return `<div class="l8-info-zahl"><strong>${wert}</strong><span>${text}</span></div>`;
}

const INFO_SEITEN = [
  {
    ordner: 'ueber-uns', titel: 'Über uns', linkText: 'Über uns',
    lead: 'L8 Street vermietet möblierte Monteurwohnungen an Firmen und ihre Teams – ganze Wohnungen mit Küche, Bad, WLAN und Waschmaschine.',
    html: `<div class="l8-info-zahlen">
        ${infoZahlHtml('150+', 'Apartments')}
        ${infoZahlHtml('600+', 'Betten')}
        ${infoZahlHtml('10.000+', 'Aufträge seit 2020')}
      </div>
      <p>Wir betreuen über 150 Apartments mit über 600 Betten – für einzelne Techniker über eine Woche ebenso wie für ganze Bautrupps über mehrere Monate.</p>
      <div class="l8-info-kacheln">
        ${infoKachelHtml('Unser Ziel', 'Teams auf Montage sollen nah am Einsatzort in einer vollständigen Wohnung unterkommen – ohne geteilte Zimmer und ohne Aufpreis für WLAN oder Waschmaschine.')}
        ${infoKachelHtml('Unser Versprechen', 'Schnelle Antwort per WhatsApp und E-Mail, ein klares Angebot mit Netto-Preis und eine Rechnung mit ausgewiesener MwSt.')}
      </div>
      <p>Alle Orte finden Sie unten in der Fußzeile.</p>
      ${infoKontaktHtml('Fragen')}`
  },
  {
    ordner: 'nachhaltigkeit', titel: 'Nachhaltigkeit', linkText: 'Nachhaltigkeit',
    lead: 'Unser Beitrag ist praktisch: vorhandenen Wohnraum nutzen, Wege kurz halten und Papier vermeiden.',
    html: `<ul>
        <li><strong>Vorhandener Wohnraum:</strong> Wir nutzen bestehende Wohnungen statt neu zu bauen.</li>
        <li><strong>Kurze Wege:</strong> Wohnen nahe am Einsatzort spart tägliche Pendelfahrten.</li>
        <li><strong>Eigene Küche:</strong> Selbst kochen statt täglich auswärts essen.</li>
        <li><strong>Digital statt Papier:</strong> Angebot, Rechnung und Zugangscode kommen per E-Mail oder WhatsApp.</li>
      </ul>
      ${infoKontaktHtml('Vorschlag senden')}`
  },
  {
    ordner: 'hilfe', titel: 'Hilfe & FAQ', linkText: 'Hilfe & FAQ',
    lead: 'Antworten auf die häufigsten Fragen zu Buchung, Anreise und Bezahlung. Fehlt etwas, schreiben Sie uns.',
    html: `${infoFrageHtml('Wie buche ich?', 'Wohnung auswählen, Zeitraum wählen und „Jetzt verbindlich buchen“. Alternativ ein unverbindliches Angebot anfordern oder per WhatsApp anfragen.')}
      ${infoFrageHtml('Wann kann ich anreisen?', 'Anreise ab 16 Uhr, Abreise bis 10 Uhr vormittags.')}
      ${infoFrageHtml('Wie bekomme ich den Zugangscode?', 'Nach Zahlungseingang senden wir Adresse, Etage und Zugangscode per E-Mail.')}
      ${infoFrageHtml('Wie wird bezahlt?', 'Per Überweisung auf Rechnung, vor der Anreise. Für Firmen gelten Netto-Preise pro Nacht für die ganze Wohnung, dazu einmalig die Endreinigung, zzgl. MwSt.')}
      ${infoFrageHtml('Kann ich stornieren?', 'Es gelten die Stornoregeln in unseren <a href="/agb/">AGB</a>.')}
      ${infoFrageHtml('Was ist in der Wohnung?', 'Eigene Küche und eigenes Bad, WLAN und Waschmaschine ohne Aufpreis. Betten und Zimmer stehen auf jeder Wohnungsseite.')}
      ${infoFrageHtml('Brauche ich eine Wohnungsgeberbestätigung?', 'Für die Anmeldung beim Bürgeramt senden wir sie auf Anfrage per E-Mail.')}
      ${infoFrageHtml('Etwas funktioniert nicht?', 'Schreiben Sie uns per WhatsApp mit Wohnung und Foto. Wir kümmern uns gemeinsam mit unserem Hausmeister darum.')}
      ${infoKontaktHtml('Frage stellen')}`
  },
  {
    ordner: 'gruppenbuchung', titel: 'Gruppenbuchung', linkText: 'Gruppenbuchung',
    lead: 'Für Teams stellen wir mehrere Wohnungen zusammen. Nennen Sie Ort, Zeitraum und Personenzahl.',
    html: `<ul>
        <li><strong>Ein Ansprechpartner:</strong> mehrere Wohnungen am selben Ort, eine Anfrage.</li>
        <li><strong>Nachbarorte:</strong> wenn nötig ergänzt um Wohnungen in der Nähe.</li>
        <li><strong>Änderungen:</strong> Verlängerung oder andere Personenzahl per WhatsApp.</li>
      </ul>
      <p><a href="/#angebot" role="button">Angebot anfordern</a></p>
      ${infoKontaktHtml('Gruppe anfragen')}`
  },
  {
    ordner: 'kontakt', titel: 'Kontakt', linkText: 'Kontakt',
    lead: 'Für Anfragen, Buchungen und Fragen während des Aufenthalts erreichen Sie uns per WhatsApp oder E-Mail.',
    html: `<p>WhatsApp: <a href="${WHATSAPP}">+49 176 8480 1295</a></p>
      <p>E-Mail: support@L8Street.com</p>
      <p>Anschrift und Firmendaten stehen im <a href="/impressum/">Impressum</a>.</p>
      ${infoKontaktHtml('Schreiben')}`
  },
  {
    ordner: 'vermieten', titel: 'An L8 Street vermieten', linkText: 'An L8 Street vermieten',
    lead: 'Sie haben eine Wohnung oder ein Haus in einer unserer Städte oder in der Nähe? Bieten Sie es uns zur Anmietung an.',
    html: `<ul>
        <li><strong>Mieter:</strong> Firmen und ihre Teams.</li>
        <li><strong>Betrieb:</strong> Reinigung und Hausmeister organisieren wir.</li>
        <li><strong>Kontakt:</strong> ein fester Ansprechpartner.</li>
      </ul>
      <p>Senden Sie uns Adresse, Wohnfläche, Zimmerzahl, Wunschmiete und einige Fotos. Wir melden uns.</p>
      ${infoKontaktHtml('Wohnung anbieten')}`
  },
  {
    ordner: 'verkaufen', titel: 'An L8 Street verkaufen', linkText: 'An L8 Street verkaufen',
    lead: 'Sie möchten eine Wohnung oder ein Mehrfamilienhaus in unseren Regionen verkaufen? Wir prüfen Ihr Angebot.',
    html: `<p>Senden Sie uns Adresse, Baujahr, Wohnfläche, Preisvorstellung und einige Fotos. Wir melden uns.</p>
      ${infoKontaktHtml('Immobilie anbieten')}`
  }
];

module.exports = { INFO_SEITEN, infoSeiteHtml };
