// =================================================================
// KI-SCHNITTSTELLE (Inhaber 09.12., Stufe 2) – Assistenten fragen freie Zeiten ab und schicken eine Anfrage (keine Buchung)
//  - /api/wohnungen.json: alle Wohnungen mit Ort, Preis, freien Zeiträumen (ISO-Datum), nie Straße/PLZ; wird mit der Seite neu gebaut
//  - /openapi.json: Beschreibung beider Wege (Abfrage hier, Anfrage beim Dienst besuch-zaehler, Route /ki-anfrage)
//  - Link mit Zeitraum/Personen: füllt das Formular „Angebot anfordern“ vor, falls der Assistent nichts senden kann
// Aufruf aus generate.js; Texte für llms.txt in ki_lesbar.js.
// =================================================================
const fs = require('fs');
const path = require('path');
const { ANFRAGE_URL } = require('./anfrage_formular');

const KI_API = {
  BASIS: require('./adresse').HAUPTADRESSE,
  DIENST: ANFRAGE_URL.replace(/\/anfrage$/, ''), // gleicher Dienst wie das Formular
  HINWEIS: 'Unverbindliche Anfrage, keine Buchung – L8 Street meldet sich beim Kunden mit einem Angebot. Freie Zeiten sind der Stand des letzten Seitenbaus.'
};

// Link zum Formular der Stadtseite; {von}/{bis}/{personen} ersetzt der Assistent (JJJJ-MM-TT)
function kiLinkMuster(stadtKey) {
  return `${KI_API.BASIS}/${stadtKey ? `${stadtKey}/` : ''}?von={von}&bis={bis}&personen={personen}#angebot`;
}

// Eintrag aus generate.js -> Wohnung für wohnungen.json (fehlende Angaben weglassen, nicht raten)
function kiWohnung(e) {
  const zahl = (wert) => (Number(String(wert).replace(',', '.')) > 0 ? Number(String(wert).replace(',', '.')) : undefined);
  const status = e.zeitraeume === null ? 'auf_anfrage' : e.zeitraeume.length ? 'frei' : 'belegt';
  return { titel: e.titel, stadt: e.stadt, url: `${KI_API.BASIS}/${e.pfad}/`, zimmer: zahl(e.zimmer), betten: zahl(e.betten),
    preis_pro_nacht_eur: zahl(e.preis), preis_pro_person_eur: zahl(e.preis) ? zahl(e.proPerson) : undefined, status, // ohne echten Nachtpreis kein abgeleiteter Preis
    frei: (e.zeitraeume || []).map(([von, bis]) => ({ von, bis: bis || null })), anfrage_link: kiLinkMuster(e.stadtKey) };
}

function kiSchreibeWohnungenJson(ordner, eintraege, stand) {
  const daten = { anbieter: 'L8 Street GmbH', stand, hinweis: KI_API.HINWEIS,
    erklaerung: 'frei: Zeiträume von (Anreise möglich ab) bis (Abreise spätestens; null = offen). Preis pro Nacht gilt für die ganze Wohnung. status auf_anfrage = bitte anfragen.',
    anfrage: { senden: `${KI_API.DIENST}/ki-anfrage`, beschreibung: `${KI_API.BASIS}/openapi.json`, kontakt: 'Telefon/WhatsApp +49 176 8480 1295' },
    wohnungen: eintraege.map(kiWohnung) };
  fs.mkdirSync(path.join(ordner, 'api'), { recursive: true });
  fs.writeFileSync(path.join(ordner, 'api', 'wohnungen.json'), JSON.stringify(daten, null, 1));
}

function kiSchreibeOpenApi(ordner) {
  const text = (beschreibung, mehr = {}) => ({ type: 'string', description: beschreibung, ...mehr });
  const api = {
    openapi: '3.1.0',
    info: { title: 'L8 Street Monteurwohnungen – freie Zeiten und Anfrage', version: '1.0.0', description: KI_API.HINWEIS },
    servers: [{ url: KI_API.BASIS }],
    paths: {
      '/api/wohnungen.json': { get: { operationId: 'freieWohnungen', summary: 'Alle Wohnungen mit Ort, Preis pro Nacht und freien Zeiträumen',
        responses: { 200: { description: 'Liste der Wohnungen (Feld wohnungen), Stand im Feld stand' } } } },
      '/ki-anfrage': { post: { operationId: 'anfrageSenden', summary: 'Unverbindliche Anfrage für einen Kunden senden (keine Buchung)',
        servers: [{ url: KI_API.DIENST }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object',
          required: ['stadt', 'von', 'personen', 'kontakt', 'einverstanden'],
          properties: {
            stadt: text('Ort, in dem der Kunde sucht, z. B. Pforzheim', { maxLength: 60 }),
            von: text('Anreise', { format: 'date' }), bis: text('Abreise (nach der Anreise); weglassen bei unbefristet', { format: 'date' }),
            unbefristet: { type: 'boolean', description: 'true, wenn das Ende offen ist (dann ohne bis)' },
            personen: { type: 'integer', minimum: 1, maximum: 50 },
            kontakt: text('Handynummer oder E-Mail-Adresse des Kunden'),
            einverstanden: { type: 'boolean', description: 'Muss true sein: Der Kunde hat zugestimmt, dass sein Kontakt an L8 Street geht.' },
            assistent: text('Name des Assistenten, z. B. ChatGPT'), wohnung: text('Adresse der gewünschten Wohnungsseite (Feld url), falls gewählt')
          } } } } },
        responses: { 201: { description: 'Anfrage eingegangen (keine Buchung)' }, 400: { description: 'Angaben unvollständig oder ungültig' },
          429: { description: 'Zu viele Anfragen – später erneut oder Telefon/WhatsApp' } } } }
    }
  };
  fs.writeFileSync(path.join(ordner, 'openapi.json'), JSON.stringify(api, null, 1));
}

module.exports = { KI_API, kiLinkMuster, kiSchreibeWohnungenJson, kiSchreibeOpenApi };
