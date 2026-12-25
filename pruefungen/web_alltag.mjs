// =================================================================
// WEB-ALLTAG – goldener Test der Website a.l8street.com mit realistischen Testdaten (kein Zugriff aufs echte Sheet)
// Baut alle Seiten probeweise und prüft den Alltagsfall:
//  1. Gleicher Ort in zwei Schreibweisen (Mühlacker / Muehlacker) ergibt EINEN Standort-Knopf, angezeigt mit Umlaut.
//  2. Wohnungskarte zeigt den Preis pro Person (Nachtpreis ÷ echte Bettenzahl, auf volle Euro abgerundet, Inhaber 18.12.) und den Wohnungspreis.
//  3. Ohne Bettenzahl im Sheet nur der Wohnungspreis („ab X € pro Nacht“) – nichts geraten.
//     Schreibweise überall gleich (Inhaber 23.12.): „ab X € pro Nacht“, kein „/ Nacht“, kein „Festpreis“.
//  4. Kurz-/Tippfehler-Namen (Niefern, Teubingen) laufen unter dem richtigen Ort (Niefern-Öschelbronn, Tübingen).
//  5. Startseite: je Standort Überschrift „Pforzheim“, darunter die freien Wohnungen als Kacheln
//     (Reihenfolge wie Stadtseite, belegte nicht) und „Alle Wohnungen in Pforzheim anzeigen“.
//  6. Startseite zeigt nur große Orte als Block (Reihenfolge Stuttgart, Sindelfingen, Pforzheim …);
//     kleine Orte als Knopf unter dem nächsten großen Ort (Böblingen unter Sindelfingen, Mühlacker unter Pforzheim),
//     unbekannte kleine Orte ohne großen Ort unter „Weitere Orte“.
//  7. Belegung (Inhaber 01.12.): KF6 ist laut 'cal' vom 01.12. bis 17.12.2026 belegt (Fall Matrix Concept / zs49).
//     Im Kalender sind diese Nächte grau, eine Buchung darüber ist gesperrt, Anreise am Abreisetag geht;
//     die Buchung schickt den Nachtpreis der ganzen Wohnung mit (Spalte „Preis“ in 01.1 'RE').
//  9. Besuch-Zähler (Inhaber 07.12.): auch OHNE Zustimmung wird jeder Aufruf und jede WhatsApp-Anfrage ohne Cookies gezählt
//     (Anzeigenklick auf /heilbronn/ aus Google Ads 07.12.), ohne Klick-ID im Inhalt; GA4 bleibt ohne Zustimmung aus; Test-Seiten zählen nicht.
// 10. Formular „Angebot anfordern“ (Inhaber 07.12., 4 Felder): Stadtseite Pforzheim mit Pforzheim vorausgewählt, Startseite ohne;
//     Anfrage wie echte Buchung 01.12. (2 Personen, 01.–17.12.) geht an /anfrage; klappt das nicht -> WhatsApp mit allen Angaben;
//     fehlender Kontakt -> Hinweis, nichts gesendet.
//  8. Search Console 03.12.2026 „Duplicate without user-selected canonical“ (/a/cs0/, /a/s82f0/, /a/hsf1/): jede Wohnungsseite
//     nennt sich selbst als kanonische Adresse; Titel mit Straße, Zimmern und Betten statt nur „Monteurwohnung Pforzheim“.
//     Search Console 14.12.2026 (6 Seiten, Quelle „Website“): auch Startseite, Stadtseiten und Rechtsseiten nennen sich selbst.
// 11. KI-Assistenten (Inhaber 09.12.): Kunde fragt ChatGPT/Claude „Monteurwohnung Pforzheim ab 01.12. frei?“.
//     Wohnungsseite KF6 nennt als Text die freien Zeiten aus 'cal' (frei 20.11.–01.12., belegt 01.–17.12., dann ab 17.12.)
//     und einen Link „Unverbindlich anfragen“ zum Formular der Stadtseite; CS3 erst ab 30.11. frei (getAvailability).
//     /llms.txt listet jede Wohnung mit Ort, Preis, Betten, freien Zeiten und Link – nie Straße; ohne Verfügbarkeit
//     „Freie Zeiten auf Anfrage“ statt raten. robots.txt lässt KI-Crawler ausdrücklich zu, JSON-LD nennt die Ausstattung.
// 12. KI-Schnittstelle (Inhaber 09.12., Stufe 2): Assistent fragt freie Zeiten ab (/api/wohnungen.json: KF6 frei 20.11.–01.12.
//     und ab 17.12., nie Straße) und schickt eine Anfrage (keine Buchung) an /ki-anfrage – beschrieben in /openapi.json und llms.txt.
//     Kann der Assistent nichts senden, gibt er dem Kunden einen Link mit Zeitraum und Personen (Kundentest 09.12.: Pforzheim,
//     15.–20.12.2026, 4 Personen); das Formular ist dann vorausgefüllt, der Kunde trägt nur noch den Kontakt ein.
// 13. Design (Inhaber 17.12., Screenshots live): Startseite 5 Vorteil-Kacheln (WLAN + Waschmaschine zusammen) und je Ort höchstens
// 15. Regionen zusammengelegt (ein Block „Stuttgart · Sindelfingen“, jede Wohnung einmal), Footer kompakt mit vorhandenen Orten,
//     fester Knopf „Angebot anfordern“ am Handy nur auf Seiten mit Formular.
//     4 Wohnungskacheln – keine einzelne Kachel in neuer Zeile; Stadtseite Gera (14 Wohnungen) zeigt 12, Rest per Knopf;
//     Cookie-Hinweis mit gleich gut lesbaren Knöpfen; „1 Bett“ statt „1 Betten“; ohne Zimmer/Betten im Sheet keine geratenen
//     Werte auf der Wohnungsseite; kein Google-Maps-Skript (Karte bleibt weg); Nummer im Kopf mit WhatsApp-Zeichen.
// 14. Oben straffen (Inhaber 17.12., Handy-Screenshot: „zu viel Text ganz oben“, doppelte Überschrift, rote Stecknadel):
//     Startseite hat EINE Überschrift mit Bewertung darunter, das Formular dort ohne eigene Überschrift/Erklärtext, nur „Unverbindlich & kostenlos“;
//     Stadtseite behält die Formular-Überschrift (steht unten, Sprungziel); keine Stecknadel-Symbole; Vorteile als 5 kurze Fakten;
//     Adressen am iPhone nicht mehr als gepunkteter Link; kein Symbol-Skript von unpkg mehr.
// 16. Fußzeile wie Limehome (Inhaber 18.12., Screenshot limehome.com vs. a.l8street.com): grauer Grund über die ganze Breite,
//     Spalten Marke · Monteurwohnungen · L8 Street · Hilfe (mit Kontakt), unten Leiste „© <Jahr> L8 Street GmbH“ + Impressum · Datenschutz · AGB · Cookies.
//     Kleine Orte aus Spalte W (Böblingen, Mühlacker, Tübingen …) nur als kleiner Text darunter – kein großer Ort doppelt.
// 17. Kleine Infoseiten (Inhaber 18.12., wie Limehome „About us · Sustainability · Help & FAQs · Group booking · Contact · Lease to“):
//     Über uns, Nachhaltigkeit, Hilfe & FAQ, Gruppenbuchung, Kontakt, An L8 Street vermieten/verkaufen – je eine kurze Seite
//     mit eigener Adresse, Kopf/Fuß und Kontaktweg; die Fußzeile verlinkt alle. FAQ nennt Anreise ab 16 Uhr / Abreise bis 10 Uhr
//     (Check-in-Mail) und verweist für Storno auf die AGB statt eigene Fristen zu erfinden.
//     Inhaber 18.12. (Screenshot /ueber-uns/): kein Knopf „Zurück zur Startseite“ mehr, das Logo oben ist ein echter Link
//     auf die Startseite (wie Limehome); Inhaber 18.12. „liebevoller formuliert analog zu Limehome“: jede Infoseite beginnt
//     mit einem kurzen Einleitungssatz (Klasse l8-info-lead, größer gesetzt); Inhaber 18.12. (Screenshot Limehome „Über uns“):
//     sachlich statt werblich (keine Ausrufezeichen), oben ein aufgehelltes Wohnungsfoto mit Titel mittig (l8-info-held),
//     kein abgesetzter weißer Kasten mehr („wirkt wie Pop-up“) – Inhalt direkt auf dem Seitenhintergrund;
//     „Über uns“ mit zwei Kacheln (Ziel, Versprechen) und drei Zahlen (150 Apartments, 600 Betten, 10.000 Aufträge); „Über uns“ nennt die Zahlen aus dem Monteurzimmer.de-Profil (über 150 Apartments, über 600 Betten).
// 18. Bewertungszeile oben fest (Inhaber 18.12., Screenshot Startseite): Booking/Airbnb/Google, 4,4 Sterne, (642) steht sofort da
//     (fester Teil der Seite statt Elfsight-Widget) und springt per Klick zu den Bewertungen unten (#bewertungen, großes
//     Elfsight-Widget bleibt). Auf Stadt- und Wohnungsseiten führt sie zu /#bewertungen. Wohnungsseiten ohne „Zurück zur Übersicht“.
// 19. Kundenportal (Inhaber 20.12.): Kunde öffnet /portal/, gibt seine E-Mail ein, bekommt Knopf + Code, sieht danach sofort Buchung,
//     Zahlung („Beleg erhalten – wird geprüft“) und nach Freigabe den Zugangscode, mit „Stand: vor X Min.“. Pico v2, Kopf/Fuß, kein GA4
//     im Kundenbereich, Marke aus der Mail wird sofort aus der Adresse entfernt, keine Kundendaten per innerHTML, nicht in Sitemap
//     und noch nicht in Menü/Fußzeile verlinkt (Entscheidung 4a). Echter Fall (anonymisiert): Kunde2, besigheim0, Beleg ERFOLGREICH.
//     Design wie die Website (Inhaber 20.12.: „nativ zur Website“, an der Website nichts ändern): Überschrift wie Startseite (l8-held/l8-titel),
//     Zahlungsstand als Badge der Website (badge-success/-warning/-danger), Karten und Knöpfe aus SHARED_CSS, keine eigenen Farbwerte.
//     Je Buchung Knöpfe „Problem melden“ und „Änderung anfragen“ (Inhaber 20.12.): Fenster mit Auswahl (Zugang, Heizung/Wasser … / Verlängern,
//     Umbuchen, Storno) und Text, Senden an /melden; danach „Eingegangen: Nr. P-…“. Gleiche Anfrage-ID beim Doppelklick -> keine zweite Meldung.
// 20. Entwurf 3 (Inhaber 23.12., Handy-Screenshots + Recherche „UX Forschung Buchungsseite Design“): Kunde sucht am Handy eine Wohnung
//     in Pforzheim. Kachel ohne Knopf, ganze Kachel ist EIN Link auf dem Titel „Monteurwohnung Pforzheim“ (SEO), darunter Felder
//     „8 Betten / 4 Zimmer“ und „Details ansehen ›“. Wohnungsseite KF6: Felder 8 Einzelbetten · 4 Schlafzimmer · 1 Küche · 1,5 Bäder
//     (Bäder nur, wenn das Sheet sie liefert – CS3 ohne), Ausstattung als kurze Häkchen-Liste, Foto-Zähler „1 / 5“, unten feste Leiste
//     „ab 11 € pro Person/Nacht · Frei … · Zeitraum wählen“ (springt zum Buchungsformular, das unverändert bleibt).
// Aufruf: node pruefungen/web_alltag.mjs [--ziel <ordner>]  (Ordner bleibt für Screenshots liegen)
// =================================================================
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const WURZEL = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const fehler = [];

// Echte Fotos (öffentliche Bild-Links der Website), damit die Screenshots wie live aussehen
// Echte Wix-Fotos der Website (25.12.2026): vom ersten liegt im Test eine eigene Kopie in fotos/, vom zweiten nicht
export const FOTOS_WIX = ['https://static.wixstatic.com/media/b4d81a_c2b37726c6684e4291cacd688aad6994~mv2.jpeg',
  'https://static.wixstatic.com/media/b4d81a_e0d3d99ceba44c659da3f07a65217050~mv2.jpeg'];
const FOTOS = ["https://lh3.googleusercontent.com/d/13JNAlcBwMUorsIO9-NFWfoxTwkWKGk1r", "https://lh3.googleusercontent.com/d/17gS4bbLq9IM6Z-rgeGyI8NkdsROUC56p", "https://lh3.googleusercontent.com/d/19PJex1JaQbwSnnp3jAPSw5bOlrZJBCSh", "https://lh3.googleusercontent.com/d/19oPkAVErp0jWnb4yvvAvihD0O8r5oBTZ", "https://lh3.googleusercontent.com/d/1CezOr7y_tpOranOs0T-I_IHFXm4WjlBE", "https://lh3.googleusercontent.com/d/1DMafyadXXzNn-wNVm8E5h0cIkfjQfETJ"];

// Testdaten wie im Sheet: 89 € für 8 Betten, gleicher Ort in zwei Schreibweisen, eine Wohnung ohne Bettenzahl
export const WEB_ALLTAG_WOHNUNGEN = [
  { Apartment: 'a/kf6', title: 'Monteurwohnung Pforzheim', city: 'Pforzheim', regions: '(Pforzheim), Birkenfeld, Mühlacker, Niefern-Öschelbronn, Teubingen',
    internalTitle: 'Pforzheim KF F6', displayAddress: 'Bertholdstraße 19, 75177 Pforzheim', images: FOTOS.slice(0, 5), pricePerNight: 89, beds: 8, bedrooms: 4 },
  { Apartment: 'a/cs3', title: 'Monteurwohnung Pforzheim', city: 'Pforzheim', regions: '(Pforzheim), Muehlacker, Mühlacker, Niefern',
    internalTitle: 'CS3', displayAddress: 'Calwer Straße 112, 75175 Pforzheim', images: FOTOS.slice(1), pricePerNight: 89, beds: 6, bedrooms: 3 },
  { Apartment: 'a/mu1', title: 'Monteurwohnung Mühlacker', city: 'Mühlacker', regions: '(Muehlacker), Pforzheim, Tübingen',
    internalTitle: 'MU1', displayAddress: 'Teststraße 1, 75417 Mühlacker', images: [...FOTOS.slice(2), ...FOTOS_WIX], pricePerNight: 70 },
  { Apartment: 'a/st1', title: 'Monteurwohnung Stuttgart', city: 'Stuttgart', regions: '(Stuttgart), Sindelfingen, Böblingen',
    internalTitle: 'ST1', displayAddress: 'Testweg 5, 70173 Stuttgart', images: FOTOS.slice(3), pricePerNight: 99, beds: 6, bedrooms: 3 },
  // Gera: 14 Wohnungen (wie live über 12 je Stadt), eine mit nur einem Bett
  ...Array.from({ length: 14 }, (_, i) => ({ Apartment: `a/gera${i + 1}`, title: 'Monteurwohnung Gera', city: 'Gera', regions: '(Gera)',
    internalTitle: `GE${i + 1}`, displayAddress: `Gagarinstraße ${i + 1}, 07545 Gera`, images: FOTOS.slice(0, 2), pricePerNight: 49, beds: i === 0 ? 1 : 4, bedrooms: i === 0 ? 1 : 2 })),
  // Heilbronn: 5 freie Wohnungen – die Startseite zeigt davon 4 (Gera hat seit 17.12. keine Vorschau mehr)
  ...Array.from({ length: 5 }, (_, i) => ({ Apartment: `a/hn${i + 1}`, title: 'Monteurwohnung Heilbronn', city: 'Heilbronn', regions: '(Heilbronn)',
    internalTitle: `HN${i + 1}`, displayAddress: `Neckarweg ${i + 1}, 74072 Heilbronn`, images: FOTOS.slice(0, 2), pricePerNight: 59, beds: 4, bedrooms: i === 4 ? '2.5' : 2 })),
  // Zeile ohne Ort im Sheet: wird übersprungen, Bau darf nicht abbrechen
  { Apartment: 'a/ohneort', title: 'Monteurwohnung', internalTitle: 'X1', displayAddress: '', images: '', pricePerNight: 50 }
];
// Zeilen wie im Tab 'cal' (A Wohnung, B Anreise, C Abreise); vergangene und kaputte Zeilen fallen weg
// Bäder kommen beim Bau aus 08.1 Tab 'M' (Kopf „Title“ … „Badezimmer“, z. B. AX Hösbach 1.5); CS3 ohne Angabe -> kein Feld „Bäder“
export const WEB_ALLTAG_BAEDER = [['Title', 'ID', 'Badezimmer'], ['Pforzheim KF F6 ', 'x', '1.5'], ['CS3', 'y', ''], ['MU1', 'z', '2']];
export const WEB_ALLTAG_CAL = [['Pforzheim KF F6', '01.12.2026', '17.12.2026'], ['pforzheim kf f6 ', '01.01.2026', '05.01.2026'], ['CS3', 'kaputt', ''], ['CS3', '2026-12-20', '2027-01-03']];
export const WEB_ALLTAG_VERFUEGBAR = { 'Pforzheim KF F6': { isDirectlyAvailable: true }, CS3: { availableFromDate: '30.11.2026' }, ST1: { isDirectlyAvailable: true },
  ...Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`GE${i + 1}`, { isDirectlyAvailable: true }])),
  ...Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`HN${i + 1}`, { isDirectlyAvailable: true }])) };

// -----------------------------------------------------------------
// 1. ORCHESTRATOR
// -----------------------------------------------------------------
async function web_alltag_starte() {
  const zielArg = process.argv.indexOf('--ziel');
  const ziel = zielArg > 0 ? path.resolve(process.argv[zielArg + 1]) : fs.mkdtempSync(path.join(os.tmpdir(), 'l8-alltag-'));
  if (!web_alltag_baue(ziel)) return web_alltag_ende();
  web_alltag_pruefe_standorte(fs.readFileSync(path.join(ziel, 'index.html'), 'utf8'), ziel);
  web_alltag_pruefe_preise(fs.readFileSync(path.join(ziel, 'pforzheim', 'index.html'), 'utf8'));
  web_alltag_pruefe_seo(ziel);
  web_alltag_pruefe_umzug(ziel);
  web_alltag_pruefe_umzug_rest(ziel);
  web_alltag_pruefe_kacheln(fs.readFileSync(path.join(ziel, 'index.html'), 'utf8'));
  web_alltag_pruefe_grosse_orte(fs.readFileSync(path.join(ziel, 'index.html'), 'utf8'));
  web_alltag_pruefe_ads_tag(fs.readFileSync(path.join(ziel, 'a', 'kf6', 'index.html'), 'utf8'));
  web_alltag_pruefe_belegung(fs.readFileSync(path.join(ziel, 'a', 'kf6', 'index.html'), 'utf8'));
  web_alltag_pruefe_summe(fs.readFileSync(path.join(ziel, 'a', 'kf6', 'index.html'), 'utf8'));
  web_alltag_pruefe_alternativen(ziel);
  web_alltag_pruefe_eindeutig(ziel);
  web_alltag_pruefe_zaehler(fs.readFileSync(path.join(ziel, 'a', 'kf6', 'index.html'), 'utf8'));
  await web_alltag_pruefe_formular(fs.readFileSync(path.join(ziel, 'pforzheim', 'index.html'), 'utf8'), fs.readFileSync(path.join(ziel, 'index.html'), 'utf8'));
  web_alltag_pruefe_ki(ziel);
  web_alltag_pruefe_design(ziel);
  await web_alltag_pruefe_ki_schnittstelle(ziel);
  web_alltag_pruefe_portal(ziel);
  console.log(`Probe-Seiten: ${ziel}`);
  web_alltag_ende();
}

function web_alltag_ende() {
  fehler.forEach(f => console.log(`::error::Web-Alltag: ${f}`));
  console.log(`Web-Alltag: ${fehler.length} Fehler.`);
  if (fehler.length) process.exit(1);
}

// -----------------------------------------------------------------
// 2. PROBE-BAU
// -----------------------------------------------------------------
export function web_alltag_baue(ziel) {
  fs.mkdirSync(ziel, { recursive: true });
  for (const datei of fs.readdirSync(WURZEL)) {
    if (/\.(js|html|png)$/.test(datei) || datei.startsWith('home_s_')) fs.copyFileSync(path.join(WURZEL, datei), path.join(ziel, datei));
  }
  fs.mkdirSync(path.join(ziel, 'fotos'), { recursive: true });
  fs.writeFileSync(path.join(ziel, 'fotos', 'b4d81a_c2b37726c6684e4291cacd688aad6994~mv2.jpg'), 'x'); // eigene Kopie nur des ersten Wix-Fotos
  const stub = path.join(ziel, 'fetch_stub.mjs');
  fs.writeFileSync(stub, `globalThis.fetch = async (url) => ({ json: async () => String(url).includes('getAllApartments')
    ? ${JSON.stringify(WEB_ALLTAG_WOHNUNGEN)} : ${JSON.stringify(WEB_ALLTAG_VERFUEGBAR)} });`);
  try {
    const env = { ...process.env, L8_BELEGUNG_JSON: JSON.stringify(WEB_ALLTAG_CAL), L8_BAEDER_JSON: JSON.stringify(WEB_ALLTAG_BAEDER), L8_HEUTE: '2026-11-20', GCP_SA_KEY: '' };
    execFileSync(process.execPath, ['--import', stub, 'generate.js'], { cwd: ziel, stdio: 'pipe', timeout: 60000, env });
    return true;
  } catch (f) {
    fehler.push(`generate.js baut die Seiten nicht: ${String(f.stderr || f.message).slice(0, 400)}`);
    return false;
  }
}

// -----------------------------------------------------------------
// 3. ALLTAGSFALL STANDORTE: eine Schreibweise je Ort
// -----------------------------------------------------------------
export function web_alltag_pruefe_standorte(startseite, ziel, liste = fehler) {
  const knoepfe = [...startseite.matchAll(/class="sub-region-btn">([^<]+)</g)].map(m => m[1].trim());
  if (knoepfe.some(k => /Muehlacker|Oeschel|Boeblingen/.test(k))) liste.push(`Startseite zeigt noch Ersatz-Schreibweise: ${knoepfe.join(', ')}`);
  if (!knoepfe.includes('Mühlacker')) liste.push(`Standort-Knopf „Mühlacker“ fehlt: ${knoepfe.join(', ')}`);
  ['Niefern', 'Teubingen'].filter(k => knoepfe.includes(k)).forEach(k => liste.push(`Standort-Knopf „${k}“ sollte unter dem richtigen Ort laufen.`));
  ['Niefern-Öschelbronn', 'Tübingen'].filter(k => !knoepfe.includes(k)).forEach(k => liste.push(`Standort-Knopf „${k}“ fehlt.`));
  for (const [alt, neu] of [['mhlacker', 'muehlacker'], ['niefern', 'niefernoeschelbronn'], ['teubingen', 'tuebingen']]) {
    const datei = ziel ? path.join(ziel, alt, 'index.html') : '';
    const html = datei && fs.existsSync(datei) ? fs.readFileSync(datei, 'utf8') : '';
    if (ziel && !html.includes(`http-equiv="refresh" content="0; url=/${neu}/"`)) liste.push(`Alte Adresse /${alt}/ leitet nicht auf /${neu}/ weiter.`);
  }
  const stadtseite = ziel ? path.join(ziel, 'muehlacker', 'index.html') : '';
  if (ziel && !fs.existsSync(stadtseite)) return liste.push('Stadtseite /muehlacker/ fehlt.');
  const treffer = ziel ? (fs.readFileSync(stadtseite, 'utf8').match(/Calwer Straße 112/g) || []).length : 1;
  if (treffer !== 1) liste.push(`Wohnung mit beiden Schreibweisen steht ${treffer}× auf /muehlacker/ (erwartet 1×).`);
}

// -----------------------------------------------------------------
// 4. ALLTAGSFALL PREIS PRO PERSON
// -----------------------------------------------------------------
export function web_alltag_pruefe_preise(stadtseite, liste = fehler) {
  const text = stadtseite.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  if (!text.includes('ab 11 € pro Person/Nacht')) liste.push('KF6 (89 €, 8 Betten): „ab 11 € pro Person/Nacht“ (abgerundet) fehlt.');
  if (!text.includes('ab 14 € pro Person/Nacht')) liste.push('CS3 (89 €, 6 Betten): „ab 14 € pro Person/Nacht“ (abgerundet) fehlt.');
  if (/\d,\d\d € pro Person/.test(text)) liste.push('Preis pro Person mit Cent statt volle Euro (Inhaber 18.12.: abrunden).');
  if (!text.includes('Ganze Wohnung ab 89 € pro Nacht')) liste.push('Wohnungspreis „Ganze Wohnung ab 89 € pro Nacht“ fehlt.');
  if (!text.includes('ab 70 € pro Nacht')) liste.push('Wohnung ohne Bettenzahl: „ab 70 € pro Nacht“ fehlt.');
  if (/€ ?\/ Nacht/.test(text)) liste.push('Alte Schreibweise „€ / Nacht“ steht noch auf der Seite.');
  if (/ab 70 € pro Person/.test(text)) liste.push('Wohnung ohne Bettenzahl zeigt geratenen Preis pro Person.');
}

// -----------------------------------------------------------------
// 5. ALLTAGSFALL STARTSEITE: freie Wohnungen als Kacheln je Standort
// -----------------------------------------------------------------
export function web_alltag_pruefe_kacheln(startseite, liste = fehler) {
  const block = startseite.split('class="cluster-card"').find(b => b.includes('cluster-main-link">Pforzheim<'));
  if (!block) return liste.push('Startseite: Standort mit Überschrift „Pforzheim“ fehlt.');
  const kf6 = block.indexOf('Bertholdstraße 19'), cs3 = block.indexOf('Calwer Straße 112');
  if (kf6 < 0 || cs3 < 0) liste.push('Startseite Pforzheim: Kacheln der freien Wohnungen KF6/CS3 fehlen.');
  if (kf6 > cs3) liste.push('Startseite Pforzheim: Reihenfolge nicht wie Stadtseite (sofort frei zuerst).');
  if (block.includes('Teststraße 1')) liste.push('Startseite Pforzheim: dauerhaft belegte Wohnung als Kachel.');
  if (!/href="\/pforzheim\/"[^>]*>Alle Wohnungen in Pforzheim anzeigen/.test(block)) liste.push('Startseite Pforzheim: „Alle Wohnungen in Pforzheim anzeigen“ fehlt.');
}

// -----------------------------------------------------------------
// 6. ALLTAGSFALL SEO: Sitemap mit Stadt- und Wohnungsseiten (ohne Weiterleitungen), robots.txt, JSON-LD je Wohnung
// -----------------------------------------------------------------
export function web_alltag_pruefe_seo(ziel, liste = fehler) {
  const lies = (d) => (fs.existsSync(path.join(ziel, d)) ? fs.readFileSync(path.join(ziel, d), 'utf8') : '');
  const sitemap = lies('sitemap.xml');
  ['/', '/pforzheim/', '/a/kf6/', '/impressum/'].forEach(u => {
    if (!sitemap.includes(`<loc>https://www.l8street.com${u}</loc>`)) liste.push(`Sitemap: ${u} fehlt.`);
  });
  if (sitemap.includes('/mhlacker/')) liste.push('Sitemap enthält eine Weiterleitungs-Adresse (/mhlacker/).');
  if (!lies('robots.txt').includes('Sitemap: https://www.l8street.com/sitemap.xml')) liste.push('robots.txt ohne Sitemap-Verweis.');
  const treffer = lies('a/kf6/index.html').match(/<script type="application\/ld\+json">(.+?)<\/script>/);
  let daten = null;
  try { daten = treffer ? JSON.parse(treffer[1]) : null; } catch (e) { daten = null; }
  if (!daten) return liste.push('Wohnungsseite /a/kf6/: JSON-LD fehlt oder ist kaputt.');
  if (daten.address?.streetAddress || daten.address?.postalCode || daten.address?.addressLocality !== 'Pforzheim') liste.push('JSON-LD KF6: nur Ort erlaubt, keine Straße/PLZ.');
  if (daten.url !== 'https://www.l8street.com/a/kf6/') liste.push(`JSON-LD KF6: url ${daten.url} passt nicht zur Seite.`);
  if (daten.aggregateRating) liste.push('JSON-LD darf keine Bewertungen enthalten (fremde Quellen).');
}

// -----------------------------------------------------------------
// 6b. ALLTAGSFALL UMZUG VON WIX (Inhaber 23.12.): alte Adressen von www.l8street.com (echt, abgerufen 23.12., alle Status 200) führen auf
//     die passende neue Seite; Preisliste „Pauschalen“ (auf Wix aus den AGB verlinkt) steht mit gleichen Werten auf der neuen Website.
// -----------------------------------------------------------------
export function web_alltag_pruefe_umzug(ziel, liste = fehler) {
  const lies = (d) => (fs.existsSync(path.join(ziel, d, 'index.html')) ? fs.readFileSync(path.join(ziel, d, 'index.html'), 'utf8') : '');
  const wege = { partner: '/vermieten/', 'en/partner': '/vermieten/', mmz: '/', 'en/mmz': '/', en: '/', 'mmz/heilbronn1': '/heilbronn/', 'en/mmz/heilbronn3': '/heilbronn/',
    'en/agb': '/agb/', 'en/datenschutz': '/datenschutz/', 'en/impressum': '/impressum/', 'en/pauschalen': '/pauschalen/', 'en/a/kf6': '/a/kf6/',
    'en/a/ohneort': '/a/ohneort/' }; // Wohnung ohne Ort im Sheet hat trotzdem eine Seite (Copilot #95)
  Object.entries(wege).forEach(([alt, neu]) => {
    const html = lies(alt);
    if (!html.includes(`http-equiv="refresh" content="0; url=${neu}"`)) liste.push(`Alte Wix-Adresse /${alt} leitet nicht auf ${neu} weiter.`);
    if (!html.includes(`<a href="${neu}">`)) liste.push(`Alte Wix-Adresse /${alt}: Link auf ${neu} für Browser ohne Weiterleitung fehlt.`);
    if (neu !== '/' && !lies(neu)) liste.push(`Ziel ${neu} der alten Adresse /${alt} gibt es nicht.`);
  });
  // Anzeigenklick auf alte Adresse: Klick-ID und Formular-Angaben bleiben in der Adresse (Copilot #95); ohne JavaScript greift der Meta-Refresh
  const skript = (lies('mmz/heilbronn1').match(/<script>(location\.replace\([^<]*)<\/script>/) || [])[1] || '';
  let gelandet = '';
  if (skript) vm.runInNewContext(skript, { location: { search: '?gclid=Cj0KCQiAx', hash: '#angebot', replace: (u) => { gelandet = u; } } });
  if (gelandet !== '/heilbronn/?gclid=Cj0KCQiAx#angebot') liste.push(`Weiterleitung /mmz/heilbronn1 verliert die Klick-ID (gelandet: „${gelandet}“).`);
  if (!/<noscript><meta http-equiv="refresh"/.test(lies('mmz/heilbronn1'))) liste.push('Weiterleitung: Meta-Refresh nur ohne JavaScript, sonst überholt er das Skript.');
  const text = lies('pauschalen').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  ['Matratzen (mattress): €292,50', 'Einbauküche (kitchen): €4500', 'Haustür €2.900', 'pro Apartment (bed bugs per apartment): €4.500', '75 €/Besuch', 'Nachtrennen Abfall: €24/ Tonne']
    .filter(s => !text.includes(s)).forEach(s => liste.push(`Pauschalen: „${s}“ fehlt (Stand Wix 23.12.).`));
  if (!lies('agb').includes('<a href="/pauschalen/">Pauschalen</a>')) liste.push('AGB: Link auf die Pauschalen fehlt (auf Wix vorhanden).');
  // Umzug (Inhaber 25.12.): Bestätigung der Inhaberschaft wie im Kopf der Wix-Startseite
  if (!/name="google-site-verification" content="-nkxwGMD2-gmpB5-7RucdXXnU1YOwa2oINgfa898Kgo"/.test(lies('.')) || !/name="msvalidate.01" content="5E8BCC3B964986D11A0329B07BDABB45"/.test(lies('.'))) liste.push('Startseite: Bestätigung für Google Search Console und Bing (bisher im Kopf der Wix-Startseite) fehlt – ohne sie verliert www.l8street.com beim Umzug die Bestätigung.');
}

// -----------------------------------------------------------------
// 6c. ALLTAGSFALL UMZUG VON WIX, TEIL 2 (Inhaber 25.12.): Wix leitet 30 ältere Wohnungslinks selbst weiter (Liste aus dem Wix-Konto, 25.12.),
//     z. B. /a/cs112f3 -> /a/cs3 und über zwei Stufen /a/pforzheim-gs9-f2 -> /a/gsf2 -> /a/gs2. Diese Links stehen in alten Angeboten und Mails.
//     Die Seiten /faq, /datenloeschen (Anleitung für WhatsApp-Kontakte) und /inventar gab es nur auf Wix: gleicher Text, gleiche Adresse.
//     Links mit Großbuchstaben (L8Street.com/a/BEL1 aus den Angebotstexten) gehen auf Wix, auf der neuen Website nur über die Fehlerseite.
// -----------------------------------------------------------------
export function web_alltag_pruefe_umzug_rest(ziel, liste = fehler) {
  const lies = (d) => (fs.existsSync(path.join(ziel, d, 'index.html')) ? fs.readFileSync(path.join(ziel, d, 'index.html'), 'utf8') : '');
  const text = (d) => lies(d).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const { umzugWege } = createRequire(import.meta.url)('../umzug_wix.js');
  const wege = Object.fromEntries(umzugWege(['a/gs2', 'a/cs3', 'a/ka55f2', 'a/ka55f0'], {}).map(([alt, neu]) => [alt, neu]));
  const soll = { 'a/cs112f3': 'a/cs3', 'a/gsf2': 'a/gs2', 'a/pforzheim-gs9-f2': 'a/gs2', 'a/reutlingen-ka55-f2-right': 'a/ka55f2', 'a/belrem1': '', 'help-center': 'hilfe' };
  Object.entries(soll).filter(([alt, neu]) => wege[alt] !== neu).forEach(([alt, neu]) => liste.push(`Alter Wix-Link /${alt} muss auf „/${neu}“ führen, ist „${wege[alt]}“.`));
  if ('a/ka55f2' in wege) liste.push('Alter Wix-Link /a/ka55f2: Die Wohnung hat heute eine eigene Seite und darf nicht weitergeleitet werden.');
  if (!lies('a/cs112f3').includes('http-equiv="refresh" content="0; url=/a/cs3/"')) liste.push('Alter Wix-Link /a/cs112f3 leitet nicht auf /a/cs3/ weiter.');
  if (!lies('help-center').includes('url=/hilfe/"')) liste.push('Alte Wix-Adresse /help-center leitet nicht auf /hilfe/ weiter.');
  const seiten = { faq: ['Alle öffentlichen Parkplätze sind ab 19 Uhr kostenfrei', 'Anreise ab 16 Uhr bis 21 Uhr, Abreise bis 10 Uhr', 'zwischen 40 und 80 Euro'],
    datenloeschen: ['WhatsApp-Nachricht mit dem Text „DATEN LÖSCHEN“', 'datenschutz@L8Street.com', 'Instruction for Data Deletion'],
    inventar: ['Betten mit Lattenrost (beds w. frame): 2 Stück pro Schlafzimmer', 'Besteck (silverware): ca. 60 Stück', 'Router mit SIM + Kabel: 1 Stück'] };
  Object.entries(seiten).forEach(([ordner, saetze]) => {
    saetze.filter(s => !text(ordner).includes(s)).forEach(s => liste.push(`Seite /${ordner}/: „${s}“ fehlt (Stand Wix 25.12.).`));
    if (lies(ordner) && !lies(ordner).includes('name="robots" content="noindex"')) liste.push(`Seite /${ordner}/: war auf Wix nicht für Google freigegeben (noindex) und soll es bleiben.`);
  });
  const fehlerseite = fs.existsSync(path.join(ziel, '404.html')) ? fs.readFileSync(path.join(ziel, '404.html'), 'utf8') : '';
  const skript = (fehlerseite.match(/<script>([^<]*toLowerCase[^<]*)<\/script>/) || [])[1] || '';
  const lande = (pathname) => { let u = ''; if (skript) vm.runInNewContext(skript, { location: { origin: 'https://www.l8street.com', pathname, search: '?gclid=Cj0KCQiAx', hash: '', replace: (z) => { u = z; } } }); return u; };
  const faelle = { '/a/BEL1': 'https://www.l8street.com/a/bel1?gclid=Cj0KCQiAx', '/a/gibtesnicht': '', // klein geschrieben: nicht noch einmal weiterleiten (Endlosschleife)
    '/a/PX-M%C3%96NSHEIM-BS7/': 'https://www.l8street.com/a/px-m%C3%B6nsheim-bs7/?gclid=Cj0KCQiAx', // Umlaut im alten Wix-Link (Copilot #102)
    '/a/PX-RENNINGEN-VH1-G%2FB/': 'https://www.l8street.com/a/px-renningen-vh1-g%2Fb/?gclid=Cj0KCQiAx', // kodierter Schrägstrich bleibt, wie er ist (Copilot #102)
    '//OUTSIDE.invalid/': 'https://www.l8street.com/outside.invalid/?gclid=Cj0KCQiAx', '/a/%E0%A4%A': '' }; // nie auf eine fremde Website; kaputte Adresse bleibt auf der Fehlerseite
  Object.entries(faelle).filter(([pfad, soll]) => lande(pfad) !== soll).forEach(([pfad, soll]) => liste.push(`Fehlerseite: ${pfad} muss auf „${soll}“ führen, gelandet: „${lande(pfad)}“.`));
  if (!/href="\/"/.test(fehlerseite)) liste.push('Fehlerseite: Link zur Startseite fehlt.');
}

// -----------------------------------------------------------------
// 6. ALLTAGSFALL STARTSEITE: große Orte als Block, kleine als Knopf darunter
// -----------------------------------------------------------------
export function web_alltag_pruefe_grosse_orte(startseite, liste = fehler) {
  const bloecke = [...startseite.matchAll(/cluster-main-link">([^<]+)</g)].map(m => m[1].trim());
  if (bloecke.slice(0, 3).join(',') !== 'Stuttgart,Sindelfingen,Pforzheim') liste.push(`Startseite: Reihenfolge der großen Orte falsch: ${bloecke.join(', ')}`);
  ['Mühlacker', 'Böblingen', 'Birkenfeld'].filter(o => bloecke.includes(o)).forEach(o => liste.push(`Startseite: kleiner Ort „${o}“ als eigener Block.`));
  const knoepfe = (ort) => {
    const block = startseite.split('class="cluster-card"').find(b => b.includes(`cluster-main-link">${ort}<`)) || '';
    return [...block.matchAll(/class="sub-region-btn">([^<]+)</g)].map(m => m[1].trim());
  };
  if (!knoepfe('Sindelfingen').includes('Böblingen')) liste.push('Startseite: „Böblingen“ fehlt unter Sindelfingen.');
  ['Mühlacker', 'Birkenfeld', 'Niefern-Öschelbronn'].filter(o => !knoepfe('Pforzheim').includes(o)).forEach(o => liste.push(`Startseite: „${o}“ fehlt unter Pforzheim.`));
  if (!knoepfe('Weitere Orte').includes('Tübingen')) liste.push('Startseite: „Tübingen“ fehlt unter „Weitere Orte“.');
}

// -----------------------------------------------------------------
// 7. ALLTAGSFALL BELEGUNG: belegte Nächte grau, keine Buchung darüber, Preis wird mitgeschickt
// -----------------------------------------------------------------
export function web_alltag_kalender(html) {
  const skript = (html.match(/<script>\s*\/\/ L8-KALENDER([\s\S]*?)<\/script>/) || [])[1] || '';
  const kontext = { document: { getElementById: () => null, addEventListener: () => {} }, Date, JSON, Math, String };
  vm.runInNewContext(skript, kontext, { timeout: 2000 });
  return kontext;
}

export function web_alltag_pruefe_belegung(html, liste = fehler) {
  let k;
  try { k = web_alltag_kalender(html); } catch (e) { return liste.push(`Wohnungsseite KF6: Kalender-Skript fehlt oder ist kaputt (${e.message}).`); }
  if (typeof k.l8TagStatus !== 'function') return liste.push('Wohnungsseite KF6: Kalender mit belegten Tagen fehlt.');
  if (JSON.stringify(k.L8_BELEGT) !== '[["2026-12-01","2026-12-17"]]') liste.push(`Belegung KF6 falsch eingebaut: ${JSON.stringify(k.L8_BELEGT)}`);
  const status = (tag, auswahl) => k.l8TagStatus(tag, auswahl || {}, k.L8_BELEGT, '2026-11-20');
  if (status('2026-12-05') !== 'belegt') liste.push('Kalender: belegter Tag 05.12. ist nicht grau.');
  if (status('2026-12-17') !== 'frei') liste.push('Kalender: Anreise am Abreisetag 17.12. nicht wählbar.');
  if (status('2026-11-19') !== 'vergangen') liste.push('Kalender: vergangener Tag wählbar.');
  if (status('2026-12-10', { start: '2026-11-25' }) !== 'gesperrt') liste.push('Kalender: Abreise über belegte Nächte hinweg wählbar.');
  if (status('2026-12-01', { start: '2026-11-25' }) !== 'frei') liste.push('Kalender: Abreise am Tag der nächsten Anreise nicht wählbar.');
  if (k.l8BereichFrei('2026-12-01', '2026-12-17', k.L8_BELEGT)) liste.push('Buchung Matrix Concept zs49 01.12.–17.12. würde trotz Belegung angenommen.');
  if (!k.l8BereichFrei('2026-12-17', '2026-12-31', k.L8_BELEGT)) liste.push('Freier Zeitraum 17.12.–31.12. wird abgelehnt.');
  if (k.l8BereichFrei('2026-12-20', '2029-03-06', [['2029-03-01', '2029-03-05']])) liste.push('Sehr langer Zeitraum über eine späte Buchung wird angenommen.');
  if (!/pricePerNight: "89"/.test(html)) liste.push('Buchung schickt den Preis (89 € je Nacht, ganze Wohnung) nicht mit.');
  if (/rechtssicher erfasst/.test(html) || !html.includes('Vielen Dank! Ihre Buchung ist eingegangen.')) liste.push('Meldung nach dem Buchen: „Vielen Dank! Ihre Buchung ist eingegangen.“ fehlt (Inhaber 01.12.).');
  if (/id="form-start"[^>]*type="date"|type="date"[^>]*id="form-start"/.test(html)) liste.push('Anreise ist noch das Browser-Datumsfeld (ohne graue Tage).');
}

// -----------------------------------------------------------------
// 7c. ALLTAGSFALL „WUNSCHTERMIN BELEGT“ (Inhaber 23.12.): Bauleiter will KF6 im Dezember, dort ist 01.–17.12. belegt.
//     Statt Sackgasse zeigt die Seite die andere Pforzheimer Wohnung (CS3, frei ab 30.11.) mit Foto, Preis und Link.
//     Durchgehend freie Wohnung (HN1) zeigt nichts; nichts raten: keine Wohnung aus fremder Stadt, keine dauerhaft belegte.
// -----------------------------------------------------------------
// Regeln der Auswahl ohne Bau (Prüfer #101): gleiche Stadt trotz Schreibweise, Preis mit Komma, kein Preis ohne Sheet-Preis, „1 Bett“
function web_alltag_pruefe_alternativen_regeln(liste) {
  const { alternativenWaehle, alternativenHtml } = createRequire(import.meta.url)(path.join(WURZEL, 'wohnung_alternativen.js'));
  const frei = [['2026-11-20', '']], w = (pfad, mehr) => ({ pfad, titel: 'Monteurwohnung', stadt: 'Mühlacker', ortKey: 'muehlacker', stadtKey: '', zeitraeume: frei, preis: '80', ...mehr });
  const liste1 = [w('a/x', { zeitraeume: [] }), w('a/teuer', { preis: '100' }), w('a/komma', { preis: '90,50', stadt: 'Muehlacker' }), w('a/billig', {}), w('a/fremd', { ortKey: 'gera', stadt: 'Gera', preis: '10' })];
  const wahl = alternativenWaehle(liste1, 'a/x', '2026-11-20').map(e => e.pfad).join(',');
  if (wahl !== 'a/billig,a/komma') liste.push(`Vorschläge: erwartet a/billig,a/komma (gleicher Ort trotz Schreibweise, günstigste zuerst, Preis mit Komma), ist ${wahl}.`);
  const html = alternativenHtml([w('a/x', { zeitraeume: [] }), w('a/ohnepreis', { preis: '', proPerson: '6', betten: 1, zimmer: '2.5' })], 'a/x', '2026-11-20');
  if (/€/.test(html)) liste.push('Vorschlag ohne Preis im Sheet zeigt trotzdem einen Preis (Ersatzwert).');
  if (!html.includes('1 Bett · 2,5 Zimmer')) liste.push('Vorschlag: „1 Bett · 2,5 Zimmer“ falsch geschrieben.');
  if (/Alle Wohnungen in/.test(html)) liste.push('Vorschlag: Link zur Stadtseite ohne vorhandene Stadtseite.');
}

export function web_alltag_pruefe_alternativen(ziel, liste = fehler) {
  const seite = name => fs.readFileSync(path.join(ziel, 'a', name, 'index.html'), 'utf8');
  const kasten = html => (html.match(/<section class="l8-alt"[\s\S]*?<\/section>/) || [''])[0];
  const kf6 = kasten(seite('kf6')), cs3 = kasten(seite('cs3'));
  if (!kf6) return liste.push('Wohnungsseite KF6 (01.–17.12. belegt): Kasten „Wunschtermin hier belegt?“ mit freien Wohnungen fehlt.');
  if (!kf6.includes('Wunschtermin hier belegt?')) liste.push('KF6: Überschrift „Wunschtermin hier belegt?“ fehlt.');
  if (!/href="\/a\/cs3\/"/.test(kf6)) liste.push('KF6: andere Pforzheimer Wohnung (CS3) wird nicht vorgeschlagen.');
  if (!kf6.includes('Frei ab 30.11.2026')) liste.push('KF6: beim Vorschlag CS3 fehlt „Frei ab 30.11.2026“.');
  if (!kf6.includes('ab 14 € pro Person/Nacht')) liste.push('KF6: beim Vorschlag CS3 fehlt der Preis „ab 14 € pro Person/Nacht“.');
  if (!kf6.includes('Ganze Wohnung ab 89 € pro Nacht')) liste.push('KF6: beim Vorschlag CS3 fehlt „Ganze Wohnung ab 89 € pro Nacht“ (Design-Standard: zweite Preiszeile).');
  if (!kf6.includes('6 Betten · 3 Zimmer')) liste.push('KF6: beim Vorschlag CS3 fehlt „6 Betten · 3 Zimmer“.');
  if (!/<img[^>]*alt="[^"]+"/.test(kf6)) liste.push('KF6: Vorschlag ohne Foto mit Bildbeschreibung.');
  if (/href="\/a\/kf6\/"/.test(kf6)) liste.push('KF6: die Seite schlägt sich selbst vor.');
  if (/href="\/a\/(gera|hn|st|mu)/.test(kf6)) liste.push('KF6: Vorschlag aus einer fremden Stadt.');
  if (!/href="\/pforzheim\/"[^>]*>Alle Wohnungen in Pforzheim/.test(kf6)) liste.push('KF6: Link „Alle Wohnungen in Pforzheim“ fehlt.');
  if (!/href="\/a\/kf6\/"/.test(cs3) || !cs3.includes('Sofort frei')) liste.push('CS3 (frei erst ab 30.11.): Vorschlag KF6 mit „Sofort frei“ fehlt.');
  if (kasten(seite('hn1'))) liste.push('HN1 ist durchgehend frei und zeigt trotzdem „Wunschtermin hier belegt?“.');
  if (kasten(seite('mu1'))) liste.push('MU1 (einzige Wohnung im Ort): leerer Kasten ohne Vorschläge.');
  web_alltag_pruefe_alternativen_regeln(liste);
  const html = seite('kf6');
  if (html.indexOf('class="l8-alt"') > html.indexOf('Apartment buchen') || html.indexOf('class="l8-alt"') < html.indexOf('id="l8-preis"')) liste.push('KF6: Kasten steht nicht zwischen Preis-Kasten und Buchungsformular.');
}

// -----------------------------------------------------------------
// 7b. ALLTAGSFALL GESAMTPREIS (Inhaber 23.12.): Bauleiter wählt 18.01.–01.02. für 6 Mann und sieht sofort, was es kostet:
//     14 Nächte × 89 € + einmalige Endreinigung (ein Tagespreis) = 1.335 € netto; dasselbe steht vor „Jetzt verbindlich buchen“. Pro Person abgerundet wie auf der Kachel (89 / 6 = 14 €).
// -----------------------------------------------------------------
export function web_alltag_summe(html, Uhr = Date) {
  const skript = (html.match(/<script>\s*\/\/ L8-SUMME([\s\S]*?)<\/script>/) || [])[1] || '';
  const kontext = { document: { getElementById: () => null, addEventListener: () => {} }, Date: Uhr, JSON, Math, String, Number };
  vm.runInNewContext(skript, kontext, { timeout: 2000 });
  return kontext;
}

// Fehlt der Preis im Sheet, baut generate.js mit dem Ersatzwert 49 € – damit darf keine Rechnung erscheinen
function web_alltag_pruefe_summe_ohne_preis(liste) {
  const quelle = fs.readFileSync(path.join(WURZEL, 'generate.js'), 'utf8') + fs.readFileSync(path.join(WURZEL, 'apartment_template.js'), 'utf8');
  if (!/preisBekannt: !!\(apt\.pricePerNight \|\| apt\.Preis\)/.test(quelle) || !/summeSkript\(preisBekannt === false \? '' : price, beds\)/.test(quelle)) {
    liste.push('Gesamtpreis: Wohnung ohne Preis im Sheet würde mit dem Ersatzwert 49 € gerechnet (erfundene Summe).');
  }
}

export function web_alltag_pruefe_summe(html, liste = fehler) {
  let k;
  try { k = web_alltag_summe(html); } catch (e) { return liste.push(`Wohnungsseite KF6: Gesamtpreis-Skript kaputt (${e.message}).`); }
  if (typeof k.l8Rechne !== 'function') return liste.push('Wohnungsseite KF6: Gesamtpreis nach der Datumswahl fehlt.');
  const r = k.l8Rechne('2027-01-18', '2027-02-01', '89', '6', '2026-11-20', k.L8_BETTEN) || {};
  if ((k.l8Rechne('2027-01-18', '2027-02-01', '89', '1', '2026-11-20', 8) || {}).proPerson !== 0) liste.push('Gesamtpreis: Preis pro Person bei nur 1 Person (Kachel zeigt ihn erst ab 2).');
  if (k.L8_BETTEN !== 8) liste.push(`Gesamtpreis KF6: Bettenzahl ${k.L8_BETTEN}, erwartet 8 (Sheet).`);
  if ((k.l8Rechne('2027-01-18', '2027-02-01', '89', '20', '2026-11-20', 8) || {}).proPerson !== 0) liste.push('Gesamtpreis: 20 Personen in 8 Betten zeigt einen Preis pro Person (zu niedrig, irreführend).');
  if ((k.l8Rechne('2027-01-18', '2027-02-01', '89', '6', '2026-11-20', 0) || {}).proPerson !== 0) liste.push('Gesamtpreis: Preis pro Person ohne Bettenzahl im Sheet.');
  const soll = { naechte: 14, miete: 1246, reinigung: 89, gesamt: 1335, proPerson: 14, stornoBis: '2027-01-04' };
  Object.keys(soll).forEach(f => { if (r[f] !== soll[f]) liste.push(`Gesamtpreis 18.01.–01.02., 6 Personen: ${f} ist ${r[f]}, erwartet ${soll[f]}.`); });
  const kurz = k.l8Rechne('2026-11-25', '2026-11-27', '89', '', '2026-11-20') || {};
  if (kurz.gesamt !== 267) liste.push(`Gesamtpreis 2 Nächte: ${kurz.gesamt}, erwartet 267 (2 × 89 + Endreinigung 89).`);
  if (kurz.stornoBis !== '') liste.push('Gesamtpreis: Anreise in 5 Tagen zeigt trotzdem „kostenfrei stornierbar“.');
  if (kurz.proPerson !== 0) liste.push('Gesamtpreis: Preis pro Person wird ohne Personenzahl geraten.');
  // Inhaber 23.12., AGB: Storno bis 14 Tage vor Start, bei Aufenthalt unter 7 Nächten bis 7 Tage; sonst „Nicht kostenfrei stornierbar“
  const drei = k.l8Rechne('2026-11-30', '2026-12-03', '89', '', '2026-11-20') || {};
  if (drei.stornoBis !== '2026-11-23') liste.push(`Storno 3 Nächte ab 30.11.: kostenfrei bis ${drei.stornoBis}, erwartet 23.11. (7 Tage laut AGB).`);
  const sieben = k.l8Rechne('2026-11-30', '2026-12-07', '89', '', '2026-11-20') || {};
  if (sieben.stornoBis !== '') liste.push('Storno 7 Nächte ab 30.11.: gilt die 14-Tage-Frist, also nicht mehr kostenfrei.');
  if (typeof k.l8HeuteBerlin !== 'function' || !/^\d{4}-\d\d-\d\d$/.test(k.l8HeuteBerlin()) || !html.includes('L8_PREIS, personen, l8HeuteBerlin(), L8_BETTEN')) liste.push('Stornofrist rechnet mit der Uhr des Geräts statt mit dem Datum in Deutschland (Europe/Berlin).');
  // 23.11. 23:30 Uhr UTC ist in Berlin schon der 24.11. – eine falsche Zeitzone fällt hier auf
  class Nachts extends Date { constructor(...a) { if (a.length) super(...a); else super('2026-11-23T23:30:00Z'); } }
  if (web_alltag_summe(html, Nachts).l8HeuteBerlin() !== '2026-11-24') liste.push('Stornofrist: 23:30 Uhr UTC gilt nicht als nächster Tag in Deutschland.');
  const ohneDatum = k.l8Rechne('2026-11-30', '2026-12-03', '89', '', '') || {};
  if (ohneDatum.stornoBis !== null) liste.push('Stornofrist: ohne bekanntes Datum wird trotzdem eine Aussage zur Frist gemacht (soll neutral auf die AGB verweisen).');
  if (!html.includes('Stornierung: es gelten die AGB')) liste.push('Stornofrist: neutraler Hinweis „Stornierung: es gelten die AGB“ fehlt.');
  if (!/currentStep = stepNum;\s*if \(typeof l8ZeigeSumme === 'function'\) l8ZeigeSumme\(\);/.test(html)) liste.push('„Bitte prüfen“ wird beim Öffnen von Schritt 3 nicht neu berechnet (Frist kann über Mitternacht veralten).');
  if (!html.includes('Nicht kostenfrei stornierbar')) liste.push('Gesamtpreis: Hinweis „Nicht kostenfrei stornierbar“ fehlt, wenn die Frist vorbei ist.');
  if (!/bei Aufenthalten unter 7 Nächten bis 7 Tage/.test(html)) liste.push('Storno-Hinweis im Formular nennt die 7-Tage-Regel der AGB nicht.');
  if (!html.includes("l8SummeZeile(unten, 'Abrechnung'")) liste.push('„Bitte prüfen“: Zeile „Abrechnung“ fehlt.');
  if (k.l8Rechne('2027-01-18', '', '89', '6', '2026-11-20')) liste.push('Gesamtpreis: Summe ohne Abreise gezeigt.');
  if (k.l8Rechne('2027-01-18', '2027-02-01', 'auf Anfrage', '6', '2026-11-20')) liste.push('Gesamtpreis: Summe ohne Zahl als Preis gezeigt.');
  if (!/id="l8-summe"[^>]*hidden/.test(html)) liste.push('Wohnungsseite KF6: Kasten „Ihr Zeitraum“ unter dem Kalender fehlt oder ist ohne Auswahl sichtbar.');
  if (!/id="l8-pruefen"[^>]*hidden/.test(html)) liste.push('Wohnungsseite KF6: Kasten „Bitte prüfen“ vor dem Buchen-Knopf fehlt.');
  if (html.indexOf('id="l8-pruefen"') > html.indexOf('Jetzt verbindlich bu')) liste.push('„Bitte prüfen“ steht nicht vor dem Buchen-Knopf.');
  if (!html.includes('Einmalige Endreinigung')) liste.push('Gesamtpreis: Zeile „Einmalige Endreinigung“ fehlt.');
  // Inhaber 23.12.: Preis pro Person irritiert zwischen den Rechenzeilen -> nur klein in Klammern unter dem Gesamtpreis; kein Umbruch bei „Abrechnung“
  if (/l8SummeZeile\(kasten, 'Bei '/.test(html)) liste.push('Gesamtpreis: Preis pro Person steht noch als Zeile in der Rechnung (soll klein in Klammern unter „Gesamt“).');
  if (!html.includes("' pro Person/Nacht bei ' + personen + ' Personen)'")) liste.push('Gesamtpreis: Hinweis „(ab X € pro Person/Nacht bei N Personen)“ unter dem Gesamtpreis fehlt.');
  if (html.indexOf("'Gesamt netto'") > html.indexOf("' pro Person/Nacht bei '")) liste.push('Gesamtpreis: Preis pro Person steht nicht unter dem Gesamtpreis.');
  if (html.includes("+ ', auf Rechnung'")) liste.push('„Bitte prüfen“: Zeile „Abrechnung“ ist zu lang und bricht am Handy um.');
  if (!html.includes('Gesamt netto') || !html.includes('zzgl. MwSt.')) liste.push('Gesamtpreis: Betrag ist nicht als „Gesamt netto, zzgl. MwSt.“ gekennzeichnet (AGB: Netto-Preise).');
  if (!/var L8_PREIS = "89"/.test(html)) liste.push('Gesamtpreis KF6 rechnet nicht mit dem Sheet-Preis 89 €.');
  web_alltag_pruefe_summe_ohne_preis(liste);
  [['form-company', 'organization'], ['form-email', 'email'], ['form-phone', 'tel'], ['form-street', 'address-line1'], ['form-zip', 'postal-code'], ['form-city', 'address-level2']].forEach(([id, wert]) => {
    if (!new RegExp(`id="${id}"[^>]*autocomplete="${wert}"`).test(html)) liste.push(`Formular: Feld ${id} ohne autocomplete="${wert}" (Handy füllt nicht selbst aus).`);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) web_alltag_starte();

// -----------------------------------------------------------------
// Google-Ads-Conversion „WhatsApp Click“ (Inhaber 30.11.): nur nach Zustimmung und nur bei WhatsApp-Anfrage
// -----------------------------------------------------------------
export function web_alltag_fuehre_tracking_aus(html, zustimmung, details) {
  const block = (html.match(/<!-- TRACKING[\s\S]*?<script>([\s\S]*?)<\/script>[\s\S]*?<!-- \/TRACKING -->/) || [])[1] || '';
  const speicher = { l8_zustimmung: zustimmung };
  const element = { style: {} };
  const kontext = { window: {}, location: { search: '', hostname: 'a.l8street.com' }, setTimeout: () => 0,
    localStorage: { getItem: k => speicher[k] ?? null, setItem: (k, v) => { speicher[k] = v; }, removeItem: k => { delete speicher[k]; } },
    document: { getElementById: () => element, createElement: () => ({}), head: { appendChild: () => {} }, cookie: '',
      addEventListener: (art, fn) => { kontext.l8Klick = fn; } },
    URLSearchParams, JSON, Date, Object };
  kontext.window = kontext;
  const aufruf = details === 'link' ? "l8Klick({ target: { closest: () => ({ href: 'https://wa.me/49' }) } });"
    : `l8MeldeAnfrage(${JSON.stringify(details)});`;
  vm.runInNewContext(`${block}; ${aufruf}`, kontext, { timeout: 2000 });
  return (kontext.dataLayer || []).map(a => Array.from(a));
}

export function web_alltag_pruefe_ads_tag(html, liste = fehler) {
  const istConversion = e => e[0] === 'event' && e[1] === 'conversion' && /^AW-17816678731\//.test(e[2]?.send_to || '');
  const mitWa = web_alltag_fuehre_tracking_aus(html, 'ja2', { anfrage_art: 'whatsapp' });
  if (web_alltag_fuehre_tracking_aus(html, 'ja', { anfrage_art: 'whatsapp' }).some(e => e[0] !== 'consent')) liste.push('Ads-Tag: alte Zustimmung (nur GA4) schaltet Google Ads ein.');
  if (!mitWa.some(e => e[0] === 'consent' && e[1] === 'update' && e[2]?.ad_storage === 'granted')) liste.push('Ads-Tag: Einwilligung wird nach Zustimmung nicht erteilt.');
  if (!mitWa.some(istConversion)) liste.push('Ads-Tag: WhatsApp-Anfrage mit Zustimmung meldet keine Conversion.');
  if (!mitWa.some(e => e[0] === 'config' && e[1] === 'AW-17816678731')) liste.push('Ads-Tag: config AW fehlt nach Zustimmung.');
  if (!web_alltag_fuehre_tracking_aus(html, 'ja2', 'link').some(istConversion)) liste.push('Ads-Tag: Klick auf WhatsApp-Link (Kopf/Fuß) zählt nicht.');
  if (web_alltag_fuehre_tracking_aus(html, 'nein', { anfrage_art: 'whatsapp' }).some(e => e[0] !== 'consent')) liste.push('Ads-Tag: ohne Zustimmung wird etwas gemeldet.');
  if (web_alltag_fuehre_tracking_aus(html, 'ja2', { anfrage_art: 'buchung' }).some(istConversion)) liste.push('Ads-Tag: Buchung meldet doppelt (läuft schon über BigQuery-Import).');
}

// -----------------------------------------------------------------
// 8. ALLTAGSFALL SUCHE: Wohnungsseiten im selben Ort sind für Google keine Duplikate (Search Console 03.12.2026)
// -----------------------------------------------------------------
export function web_alltag_pruefe_eindeutig(ziel, liste = fehler) {
  const lies = (d) => (fs.existsSync(path.join(ziel, d)) ? fs.readFileSync(path.join(ziel, d), 'utf8') : '');
  const titel = (html) => (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const kf6 = lies('a/kf6/index.html'), cs3 = lies('a/cs3/index.html');
  [['kf6', kf6], ['cs3', cs3]].forEach(([code, html]) => {
    const kanonisch = html.match(/<link rel="canonical" href="([^"]*)">/g) || [];
    if (kanonisch.length !== 1 || !kanonisch[0].includes(`href="https://www.l8street.com/a/${code}/"`)) liste.push(`Wohnungsseite /a/${code}/: genau eine kanonische Adresse auf sich selbst fehlt (${kanonisch.join(' ')}).`);
  });
  [['', 'index.html'], ['pforzheim/', 'pforzheim/index.html'], ['muehlacker/', 'muehlacker/index.html'], ['impressum/', 'impressum/index.html']].forEach(([pfad, datei]) => {
    const kanonisch = lies(datei).match(/<link rel="canonical" href="([^"]*)">/g) || [];
    if (kanonisch.length !== 1 || !kanonisch[0].includes(`href="https://www.l8street.com/${pfad}"`)) liste.push(`Seite /${pfad}: genau eine kanonische Adresse auf sich selbst fehlt (${kanonisch.join(' ')}).`);
  });
  if (titel(kf6) === titel(cs3)) liste.push(`KF6 und CS3 (beide „Monteurwohnung Pforzheim“) haben denselben Titel: ${titel(kf6)}`);
  if (titel(kf6) !== 'Monteurwohnung Pforzheim – Bertholdstraße 19 (4 Zimmer, 8 Betten) | L8 Street') liste.push(`Titel KF6 falsch: ${titel(kf6)}`);
  // Echte Schreibweise der Live-Seite /a/cs0/ am 03.12.: „Calwer Straße, 112, 75175 Pforzheim“ -> Hausnummer ohne Komma
  const { renderApartmentHtml } = createRequire(import.meta.url)(path.join(WURZEL, 'apartment_template.js'));
  const cs0 = renderApartmentHtml({ title: 'Monteurwohnung Pforzheim', fullAddress: 'Calwer Straße, 112, 75175 Pforzheim', bedrooms: 3, beds: 6,
    price: 89, pfad: 'a/cs0', images: [], belegt: [] });
  if (titel(cs0) !== 'Monteurwohnung Pforzheim – Calwer Straße 112 (3 Zimmer, 6 Betten) | L8 Street') liste.push(`Titel CS0 (Live-Adresse) falsch: ${titel(cs0)}`);
  const anonym = renderApartmentHtml({ title: 'Monteurwohnung Pforzheim', fullAddress: 'Pforzheim <br><small>🔒 Genaue Adresse erhalten Sie automatisch nach der Buchung.</small>',
    bedrooms: 2, beds: 4, price: 60, pfad: 'a/an1', images: [], belegt: [] });
  if (titel(anonym) !== 'Monteurwohnung Pforzheim (2 Zimmer, 4 Betten) | L8 Street') liste.push(`Anonyme Wohnung: Titel darf keine Straße zeigen: ${titel(anonym)}`);
}

// -----------------------------------------------------------------
// 9. BESUCH-ZÄHLER ohne Cookies (Inhaber 07.12.): zählt zusätzlich zu GA4, auch ohne Zustimmung, ohne Kennung
// -----------------------------------------------------------------
export function web_alltag_zaehle(html, ort) {
  const block = (html.match(/<!-- TRACKING[\s\S]*?<script>([\s\S]*?)<\/script>[\s\S]*?<!-- \/TRACKING -->/) || [])[1] || '';
  const gesendet = [], element = { style: {} };
  const kontext = { window: {}, location: ort, setTimeout: () => 0, navigator: { sendBeacon: (url, text) => gesendet.push({ url, text }) },
    localStorage: { getItem: () => 'nein', setItem: () => {}, removeItem: () => {} },
    document: { referrer: 'https://www.google.com/', getElementById: () => element, createElement: () => ({}), head: { appendChild: () => {} },
      cookie: '', addEventListener: () => {} }, URLSearchParams, URL, JSON, Date, Object };
  kontext.window = kontext;
  vm.runInNewContext(`${block}; l8MeldeAnfrage({ anfrage_art: 'whatsapp' });`, kontext, { timeout: 2000 });
  return { gesendet, dataLayer: (kontext.dataLayer || []).filter(a => a[0] !== 'consent') };
}

export function web_alltag_pruefe_zaehler(html, liste = fehler) {
  const echt = web_alltag_zaehle(html, { hostname: 'a.l8street.com', pathname: '/heilbronn/', search: '?gclid=Cj0KCQiAx' });
  const inhalte = echt.gesendet.map(b => JSON.parse(b.text));
  if (inhalte.length !== 2 || inhalte[0].aktion !== 'aufruf' || inhalte[1].aktion !== 'whatsapp') liste.push(`Zähler: erwartet Aufruf + WhatsApp, gesendet ${JSON.stringify(inhalte)}.`);
  if (!inhalte.every(i => i.seite === '/heilbronn/' && i.anzeige === true && i.einstieg === true && i.herkunft === 'www.google.com')) liste.push('Zähler: Seite/Anzeige/Herkunft falsch.');
  if (echt.gesendet.some(b => /Cj0K|gclid/.test(b.text) || !b.url.startsWith('https://besuch-zaehler-'))) liste.push('Zähler: Klick-ID im Inhalt oder falsche Adresse.');
  if (echt.dataLayer.length) liste.push('Zähler: ohne Zustimmung wurde etwas an GA4 gemeldet.');
  if (web_alltag_zaehle(html, { hostname: 'localhost', pathname: '/', search: '' }).gesendet.length) liste.push('Zähler: zählt auch außerhalb von a.l8street.com.');
  // Umzug (Inhaber 25.12.): dieselbe Website läuft bald auch unter www.l8street.com – Besuche dort zählen genauso, fremde Kopien weiter nicht
  if (!web_alltag_zaehle(html, { hostname: 'www.l8street.com', pathname: '/heilbronn/', search: '' }).gesendet.length) liste.push('Zähler: Besuch unter www.l8street.com wird nicht gezählt (Umzug).');
  if (web_alltag_zaehle(html, { hostname: 'a.l8street.com.example.org', pathname: '/', search: '' }).gesendet.length) liste.push('Zähler: zählt auf fremder Adresse, die nur ähnlich heißt.');
}

// -----------------------------------------------------------------
// 10. FORMULAR „Angebot anfordern“ (Inhaber 07.12.): 4 Felder, Senden an /anfrage, sonst WhatsApp
// -----------------------------------------------------------------
export async function web_alltag_sende_formular(html, werte, antwortStatus) {
  const skript = (html.match(/<section id="angebot"[\s\S]*?<\/section>\s*<script>([\s\S]*?)<\/script>/) || [])[1] || '';
  const felder = { 'anfrage-stadt': 'Pforzheim', 'anfrage-von': '2026-12-01', 'anfrage-bis': '2026-12-17', 'anfrage-personen': '2',
    'anfrage-kontakt': '+49 176 8480 1295', 'anfrage-webseite': '', ...werte };
  const elemente = {}, gesendet = [];
  const element = (id) => (elemente[id] ||= { value: felder[id] ?? '', checked: id === 'anfrage-unbefristet' ? !!werte.unbefristet : id === 'anfrage-agb' ? werte.agb !== false : false, style: {}, innerText: '', innerHTML: '' });
  const kontext = { document: { getElementById: element }, location: { pathname: '/pforzheim/', href: '', search: werte.adresszusatz || '' }, URLSearchParams, JSON, Number, Math, Date, encodeURIComponent,
    fetch: async (url, opt) => { gesendet.push({ url, inhalt: JSON.parse(opt.body) }); if (antwortStatus === null) throw new Error('offline'); return { ok: antwortStatus < 300, status: antwortStatus }; } };
  kontext.window = { location: kontext.location };
  vm.runInNewContext(`${skript}; this.sende = l8SendeAnfrage;`, kontext, { timeout: 2000 });
  await kontext.sende({ preventDefault: () => {} });
  return { gesendet, weiter: kontext.window.location.href, meldung: element('anfrage-meldung').innerText, danke: element('l8-anfrage').innerHTML };
}

export async function web_alltag_pruefe_formular(stadtseite, startseite, liste = fehler) {
  // Inhaber 07.12.: Ort frei eintippen wie bei Wix (Vorschläge = unsere Städte), auf der Stadtseite vorausgefüllt
  if (!/<input type="text" id="anfrage-stadt" list="anfrage-staedte" value="Pforzheim"/.test(stadtseite)) liste.push('Formular: Stadtseite Pforzheim hat Pforzheim nicht als freien Ort vorausgefüllt.');
  if (!startseite.includes('id="angebot"') || /id="anfrage-stadt"[^>]*value="[^"]/.test(startseite)) liste.push('Formular: Startseite ohne Formular oder mit Vorauswahl.');
  if (/<select id="anfrage-stadt"/.test(stadtseite) || !/<datalist id="anfrage-staedte">[\s\S]*<option value="Pforzheim">/.test(stadtseite)) liste.push('Formular: Ort noch als Auswahlliste oder ohne Vorschläge.');
  const frei = await web_alltag_sende_formular(stadtseite, { 'anfrage-stadt': '  St. Leon-Rot ' }, 201); // echte Test-Anfrage Inhaber 07.12. (Ort ohne eigene Stadtseite)
  if (frei.gesendet[0]?.inhalt?.stadt !== 'St. Leon-Rot') liste.push(`Formular: frei getippter Ort nicht gesendet (${JSON.stringify(frei.gesendet)}).`);
  const felder = (stadtseite.match(/id="anfrage-(stadt|von|bis|personen|kontakt)"/g) || []).length;
  if (felder !== 5 || /anfrage-(name|firma|email)"/.test(stadtseite)) liste.push(`Formular: erwartet Stadt, Von, Bis, Personen, Kontakt – gefunden ${felder}.`);
  const gut = await web_alltag_sende_formular(stadtseite, {}, 201);
  const a = gut.gesendet[0]?.inhalt || {};
  if (!/\/anfrage$/.test(gut.gesendet[0]?.url || '') || a.stadt !== 'Pforzheim' || a.personen !== 2 || a.von !== '2026-12-01' || a.bis !== '2026-12-17' || a.kontakt !== '+49 176 8480 1295')
    liste.push(`Formular: falsche Anfrage gesendet ${JSON.stringify(gut.gesendet)}.`);
  if (!/Danke/.test(gut.danke) || gut.weiter) liste.push('Formular: nach Erfolg kein Dank oder trotzdem WhatsApp.');
  const alt = await web_alltag_sende_formular(stadtseite, {}, 204); // Claude-Review #42: alter Dienst ohne /anfrage zählt nur einen Besuch
  if (/Danke/.test(alt.danke) || !alt.weiter.startsWith('https://wa.me/')) liste.push('Formular: Antwort ohne Bestätigung (204) zeigt Dank statt WhatsApp.');
  const aus = await web_alltag_sende_formular(stadtseite, { unbefristet: true, 'anfrage-bis': '' }, null);
  if (!aus.weiter.startsWith('https://wa.me/4917684801295?text=') || !decodeURIComponent(aus.weiter).includes('unbefristet') || !decodeURIComponent(aus.weiter).includes('Pforzheim'))
    liste.push(`Formular: Dienst nicht erreichbar -> kein WhatsApp mit Angaben (${aus.weiter}).`);
  // Inhaber 07.12.: AGB-Haken wie bei Wix (a.l8street.com/agb), ohne Haken kein Absenden; Desktop kompakt (4 Felder in einer Zeile)
  if (!/<input type="checkbox" id="anfrage-agb" required>[^<]*<a href="https:\/\/www\.l8street\.com\/agb"/.test(stadtseite)) liste.push('Formular: AGB-Haken mit Link auf www.l8street.com/agb fehlt.');
  const ohneAgb = await web_alltag_sende_formular(stadtseite, { agb: false }, 201);
  if (ohneAgb.gesendet.length || !/AGB/.test(ohneAgb.meldung)) liste.push('Formular: ohne AGB-Haken trotzdem gesendet.');
  // Inhaber 07.12. („big picture aus Kundensicht“): Reihenfolge wo – wann – wie viele – Kontakt; „unbefristet“ sitzt in der Bis-Beschriftung
  // (direkt am Enddatum, ohne „noch offen“); Desktop 2 Zeilen mit bündigen Kanten, Handy Von|Bis und Personen|Kontakt nebeneinander
  const reihenfolge = (stadtseite.match(/id="anfrage-(stadt|von|bis|personen|kontakt|knopf)"/g) || []).map(t => t.slice(12, -1)).join(' ');
  if (reihenfolge !== 'stadt von bis personen kontakt knopf') liste.push(`Formular: Reihenfolge der Felder ist „${reihenfolge}“ statt Ort, Von, Bis, Personen, Kontakt, Knopf.`);
  if (!/<label for="anfrage-bis">Bis<\/label><label class="l8-anfrage-offen"><input type="checkbox" id="anfrage-unbefristet"[^>]*> unbefristet<\/label><\/div><input type="date" id="anfrage-bis"/.test(stadtseite) || /noch offen/.test(stadtseite))
    liste.push('Formular: „unbefristet“ nicht direkt am Bis-Feld oder noch mit „noch offen“.');
  if (!/\.l8-anfrage-raster\s*\{[^}]*grid-template-columns: repeat\(12, 1fr\)/.test(stadtseite) || !/@media \(min-width: 768px\)\s*\{[^@]*\.l8-f-ort\s*\{ grid-column: span 6; \}[^@]*\.l8-f-knopf\s*\{ grid-column: span 6;/.test(stadtseite))
    liste.push('Formular: Desktop-Raster fehlt (Ort halbe Breite, Knopf bündig unter Von/Bis).');
  if (!/\.l8-f-von, \.l8-f-bis\s*\{ grid-column: span 6; \}/.test(stadtseite) || !/\.l8-f-pers\s*\{ grid-column: span 4; \}/.test(stadtseite))
    liste.push('Formular: Handy-Raster fehlt (Von|Bis und Personen|Kontakt nebeneinander).');
  // Inhaber 17.12.: eine Überschrift „Monteurwohnungen für Firmen & Teams“ (ersetzt die Handy-Kürzung vom 07.12.);
  // Screenshot-Prüfung #47 gilt weiter: kein Umbruch mitten im Wort -> Schriftgröße passt sich der Breite an (clamp mit vw)
  if (!/<h1 class="l8-titel"/.test(startseite) || !/\.l8-titel\s*\{ font-size: clamp\([\d.]+rem, [\d.]+vw, [\d.]+rem\);/.test(startseite))
    liste.push('Startseite: Überschrift passt sich der Handy-Breite nicht an (Umbruch mitten im Wort).');
  // Inhaber 07.12.: Formular ruhiger – Von = heute, Bis = heute + 7 Tage vorbelegt; schon gefüllte Felder bleiben
  const tag = (plus) => { const d = new Date(); d.setDate(d.getDate() + plus); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const vor = (await web_alltag_sende_formular(stadtseite, { 'anfrage-von': '', 'anfrage-bis': '' }, 201)).gesendet[0]?.inhalt || {};
  if (vor.von !== tag(0) || vor.bis !== tag(7)) liste.push(`Formular: Datum nicht vorbelegt (von ${vor.von}, bis ${vor.bis}; erwartet ${tag(0)} und ${tag(7)}).`);
  if (a.von !== '2026-12-01' || a.bis !== '2026-12-17') liste.push('Formular: Vorbelegung überschreibt eingegebenes Datum.');
  if ((stadtseite.match(/placeholder="Handy oder E-Mail"/g) || []).length) liste.push('Formular: Kontaktfeld wiederholt die Beschriftung als Platzhalter.');
  // Inhaber 18.12.: E-Mail als Vorschlag (leichter zu bearbeiten als Handynummer); Handy bleibt erlaubt
  if (!/<label for="anfrage-kontakt">E-Mail oder Handy<\/label><input[^>]*placeholder="z\. B\. info@firma\.de"[^>]*autocomplete="email"/.test(stadtseite)) liste.push('Formular: Kontaktfeld schlägt nicht „z. B. info@firma.de“ vor (E-Mail oder Handy).');
  const leer = await web_alltag_sende_formular(stadtseite, { 'anfrage-kontakt': '' }, 201);
  if (leer.gesendet.length || !/E-Mail-Adresse oder Handynummer/.test(leer.meldung)) liste.push('Formular: ohne Kontakt trotzdem gesendet.');
}

// -----------------------------------------------------------------
// 11. KI-ASSISTENTEN (Inhaber 09.12.): freie Zeiten als Text, llms.txt, Anfrage-Link, KI-Crawler erlaubt
// -----------------------------------------------------------------
export function web_alltag_pruefe_ki(ziel, liste = fehler) {
  const lies = (d) => (fs.existsSync(path.join(ziel, d)) ? fs.readFileSync(path.join(ziel, d), 'utf8') : '');
  const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const kf6 = lies('a/kf6/index.html');
  // Inhaber 23.12.: auf der Seite nur „Frei ab <erster freier Tag>“ – ein „bis“ klingt, als wäre danach nichts mehr frei; belegte Tage zeigt der Kalender
  if (!text(kf6).includes('Frei ab 20.11.2026')) liste.push('Wohnungsseite KF6: „Frei ab 20.11.2026“ fehlt als Text.');
  if (/Frei: |20\.11\.2026–01\.12\.2026/.test(text(kf6))) liste.push('Wohnungsseite KF6: freie Zeit noch als „von–bis“ statt „Frei ab“.');
  if (!/href="\/pforzheim\/#angebot"[^>]*>Unverbindlich anfragen/.test(kf6)) liste.push('Wohnungsseite KF6: Link „Unverbindlich anfragen“ zum Formular /pforzheim/#angebot fehlt.');
  if (!text(lies('a/cs3/index.html')).includes('Frei ab 30.11.2026')) liste.push('Wohnungsseite CS3: freie Zeiten ab 30.11. (getAvailability) mit Belegung 20.12.–03.01. falsch.');
  if (!kf6.includes('Jetzt verbindlich buchen')) liste.push('Wohnungsseite KF6: Buchungsformular fehlt.');

  const llms = lies('llms.txt');
  if (!llms) return liste.push('/llms.txt fehlt.');
  const zeile = (pfad) => llms.split('\n').find(z => z.includes(`https://www.l8street.com/${pfad}/`)) || '';
  const kf6Zeile = zeile('a/kf6');
  ['Pforzheim', 'ab 11 € pro Person/Nacht bei 8 Personen (ganze Wohnung ab 89 € pro Nacht)', '8 Betten', 'Frei: 20.11.2026–01.12.2026, ab 17.12.2026'].forEach(t => {
    if (!kf6Zeile.includes(t)) liste.push(`llms.txt KF6: „${t}“ fehlt (Zeile: ${kf6Zeile || 'keine'}).`);
  });
  if (!zeile('a/cs3').includes('Frei: 30.11.2026–20.12.2026, ab 03.01.2027')) liste.push('llms.txt CS3: freie Zeiten fehlen oder falsch.');
  if (!zeile('a/mu1').includes('Freie Zeiten auf Anfrage')) liste.push('llms.txt MU1 (keine Verfügbarkeit): „Freie Zeiten auf Anfrage“ fehlt – nicht raten.');
  if (/Bertholdstraße|Calwer Straße|75177/.test(llms)) liste.push('llms.txt nennt Straße/PLZ – nur der Ort ist erlaubt.');
  if (!llms.includes('https://www.l8street.com/pforzheim/#angebot')) liste.push('llms.txt: Anfrage-Link je Stadt (/pforzheim/#angebot) fehlt.');
  if (!/keine Buchung/i.test(llms)) liste.push('llms.txt: Hinweis „Anfrage ist keine Buchung“ fehlt.');

  const robots = lies('robots.txt');
  ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended'].forEach(b => {
    if (!new RegExp(`User-agent: ${b}\\nAllow: /`).test(robots)) liste.push(`robots.txt: ${b} nicht ausdrücklich erlaubt.`);
  });
  const treffer = kf6.match(/<script type="application\/ld\+json">(.+?)<\/script>/);
  let daten = null;
  try { daten = treffer ? JSON.parse(treffer[1]) : null; } catch (e) { daten = null; }
  const ausstattung = (daten?.amenityFeature || []).map(a => a.name).join(', ');
  if (!/WLAN/.test(ausstattung) || !/Waschmaschine/.test(ausstattung)) liste.push(`JSON-LD KF6: Ausstattung (WLAN, Waschmaschine) fehlt: ${ausstattung || 'leer'}.`);
}

// -----------------------------------------------------------------
// 12. KI-SCHNITTSTELLE (Inhaber 09.12., Stufe 2): freie Zeiten als Daten, Anfrage-Weg, vorausgefüllter Link
// -----------------------------------------------------------------
export async function web_alltag_pruefe_ki_schnittstelle(ziel, liste = fehler) {
  const lies = (d) => (fs.existsSync(path.join(ziel, d)) ? fs.readFileSync(path.join(ziel, d), 'utf8') : '');
  const json = (d) => { try { return JSON.parse(lies(d)); } catch (e) { return null; } };
  const daten = json('api/wohnungen.json');
  if (!daten) return liste.push('/api/wohnungen.json fehlt oder ist kaputt.');
  const wohnung = (k) => (daten.wohnungen || []).find(w => w.url === `https://www.l8street.com/a/${k}/`) || {};
  const kf6 = wohnung('kf6');
  if (kf6.stadt !== 'Pforzheim' || kf6.preis_pro_nacht_eur !== 89 || kf6.betten !== 8 || kf6.status !== 'frei') liste.push(`wohnungen.json KF6: Stadt/Preis/Betten/Status falsch (${JSON.stringify(kf6).slice(0, 200)}).`);
  if (JSON.stringify(kf6.frei) !== JSON.stringify([{ von: '2026-11-20', bis: '2026-12-01' }, { von: '2026-12-17', bis: null }])) liste.push(`wohnungen.json KF6: freie Zeiten falsch (${JSON.stringify(kf6.frei)}).`);
  if (kf6.anfrage_link !== 'https://www.l8street.com/pforzheim/?von={von}&bis={bis}&personen={personen}#angebot') liste.push(`wohnungen.json KF6: Anfrage-Link falsch (${kf6.anfrage_link}).`);
  const mu1 = wohnung('mu1');
  if (mu1.status !== 'auf_anfrage' || (mu1.frei || []).length || 'betten' in mu1) liste.push(`wohnungen.json MU1 (keine Verfügbarkeit, keine Betten): geraten statt „auf_anfrage“ (${JSON.stringify(mu1).slice(0, 200)}).`);
  if (/Bertholdstraße|Calwer Straße|75177/.test(lies('api/wohnungen.json'))) liste.push('wohnungen.json nennt Straße/PLZ – nur der Ort ist erlaubt.');
  if (daten.stand !== '2026-11-20' || !/keine Buchung/i.test(daten.hinweis || '')) liste.push('wohnungen.json: Stand oder Hinweis „keine Buchung“ fehlt.');

  const api = json('openapi.json');
  const senden = api?.paths?.['/ki-anfrage']?.post;
  if (!senden || !/run\.app$/.test(senden.servers?.[0]?.url || '') || !api.paths['/api/wohnungen.json']?.get) liste.push('/openapi.json: Abfrage /api/wohnungen.json oder Anfrage /ki-anfrage nicht beschrieben.');
  const pflicht = senden?.requestBody?.content?.['application/json']?.schema?.required || [];
  if (['stadt', 'von', 'personen', 'kontakt', 'einverstanden'].some(f => !pflicht.includes(f))) liste.push(`/openapi.json: Pflichtfelder der Anfrage unvollständig (${pflicht.join(', ')}).`);
  const llms = lies('llms.txt');
  ['https://www.l8street.com/api/wohnungen.json', 'https://www.l8street.com/openapi.json', '/ki-anfrage', '?von=2026-12-15&bis=2026-12-20&personen=4#angebot'].forEach(t => {
    if (!llms.includes(t)) liste.push(`llms.txt: „${t}“ fehlt (Schnittstelle für Assistenten).`);
  });
  if (!/ab 11 € pro Person\/Nacht bei 8 Personen/.test(llms)) liste.push('llms.txt KF6: Preis pro Person ohne „bei 8 Personen“ (Kundentest 09.12.: irreführend für 4 Personen).');

  // Copilot-Review #55: fehlt der Nachtpreis im Sheet, darf kein abgeleiteter Preis pro Person erscheinen (Ersatzpreis 49 € wäre geraten)
  const probe = fs.mkdtempSync(path.join(os.tmpdir(), 'l8-ki-'));
  createRequire(import.meta.url)(path.join(WURZEL, 'ki_schnittstelle.js')).kiSchreibeWohnungenJson(probe,
    [{ titel: 'Monteurwohnung Pforzheim', stadt: 'Pforzheim', stadtKey: 'pforzheim', pfad: 'a/kf6', preis: '', proPerson: '6,13', zimmer: 4, betten: 8, zeitraeume: [] }], '2026-11-20');
  const ohnePreis = JSON.parse(fs.readFileSync(path.join(probe, 'api', 'wohnungen.json'), 'utf8')).wohnungen[0];
  if ('preis_pro_person_eur' in ohnePreis || 'preis_pro_nacht_eur' in ohnePreis || ohnePreis.status !== 'belegt') liste.push(`wohnungen.json ohne Nachtpreis: geratener Preis oder falscher Status (${JSON.stringify(ohnePreis)}).`);

  // Link vom Assistenten: Zeitraum und Personen stehen schon im Formular, der Kunde ergänzt nur den Kontakt
  const stadtseite = lies('pforzheim/index.html');
  const vor = (await web_alltag_sende_formular(stadtseite, { 'anfrage-von': '', 'anfrage-bis': '', adresszusatz: '?von=2026-12-15&bis=2026-12-20&personen=4' }, 201)).gesendet[0]?.inhalt || {};
  if (vor.von !== '2026-12-15' || vor.bis !== '2026-12-20' || vor.personen !== 4) liste.push(`Formular: Link mit Zeitraum/Personen füllt nicht vor (${JSON.stringify(vor)}).`);
  const kaputt = (await web_alltag_sende_formular(stadtseite, { adresszusatz: '?von=<script>&bis=morgen&personen=999' }, 201)).gesendet[0]?.inhalt || {};
  if (kaputt.von !== '2026-12-01' || kaputt.bis !== '2026-12-17' || kaputt.personen !== 2) liste.push(`Formular: kaputte Link-Angaben übernommen (${JSON.stringify(kaputt)}).`);
}

// -----------------------------------------------------------------
// 13. ALLTAGSFALL DESIGN: keine einzelne Kachel in neuer Zeile, kurze Stadtseite, lesbarer Cookie-Hinweis, nichts geraten
// -----------------------------------------------------------------
export function web_alltag_pruefe_design(ziel, liste = fehler) {
  const lies = (d) => fs.readFileSync(path.join(ziel, d, 'index.html'), 'utf8');
  const start = lies('.'), gera = lies('gera'), ohne = lies('a/mu1'), einBett = lies('a/gera1');
  const zahl = (html, muster) => (html.match(muster) || []).length;
  if (zahl(start, /class="l8-vorteil"/g) !== 6) liste.push(`Startseite: ${zahl(start, /class="l8-vorteil"/g)} Vorteile (erwartet 6 kurze Fakten).`);
  // Inhaber 17.12.: Vertrauen ohne Firmennamen (Lexware: 10.125 nicht stornierte Rechnungen seit 07/2020)
  if (!/Über 10\.000 Aufträge seit 2020/.test(start) || /1\.300 Firmen/.test(start)) liste.push('Startseite: Vertrauens-Fakt „Über 10.000 Aufträge seit 2020“ fehlt.');
  // Sheet schreibt halbe Zimmer mit Punkt – die Seite zeigt deutsches Komma
  const heilbronn = lies('heilbronn');
  if (/2\.5 ?Zimmer/.test(heilbronn.replace(/<[^>]+>/g, '')) || !/2,5 Zimmer/.test(heilbronn.replace(/<[^>]+>/g, ''))) liste.push('Stadtseite Heilbronn: „2,5 Zimmer“ mit Komma fehlt.');
  if (!/WLAN (&amp;|&) Waschmaschine gratis/.test(start) || /nichts geteilt|feature-box/.test(start)) liste.push('Startseite: Vorteile nicht als kurze Fakten („WLAN & Waschmaschine gratis“, ohne Untertext).');
  web_alltag_pruefe_oben(start, lies('pforzheim'), liste);
  web_alltag_pruefe_regionen(start, lies('impressum'), liste);
  web_alltag_pruefe_fuss(start, liste);
  web_alltag_pruefe_infoseiten(ziel, start, liste);
  web_alltag_pruefe_bewertung_fest(ziel, liste);
  web_alltag_pruefe_entwurf3(lies, liste);
  const block = start.split('class="cluster-card"').find(b => b.includes('cluster-main-link">Heilbronn<')) || '';
  if (zahl(block, /class="apt-card"/g) !== 4) liste.push(`Startseite Heilbronn: ${zahl(block, /class="apt-card"/g)} Kacheln (erwartet 4 – eine Zeile).`);
  if (/maps\.googleapis\.com/.test(start)) liste.push('Startseite lädt Google Maps, obwohl keine Karte gezeigt wird.');
  if (zahl(gera, /class="apt-card"/g) !== 14) liste.push('Stadtseite Gera: nicht alle 14 Wohnungen im Seiteninhalt.');
  if (!/class="catalog-grid l8-gekuerzt"/.test(gera) || !/Weitere 2 Wohnungen anzeigen/.test(gera)) liste.push('Stadtseite Gera: Kürzung auf 12 mit Knopf „Weitere 2 Wohnungen anzeigen“ fehlt.');
  if (/class="catalog-grid l8-gekuerzt"/.test(lies('pforzheim'))) liste.push('Stadtseite Pforzheim (unter 13 Wohnungen) darf nicht gekürzt sein.');
  if (/1 Betten/.test(gera) || !/1 Bett 1 Zimmer/.test(gera.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '))) liste.push('Stadtseite Gera: „1 Bett“ (Einzahl) fehlt.');
  if (!/<b>1<\/b> Einzelbett</.test(einBett)) liste.push('Wohnungsseite gera1: Bettenzahl „1 Einzelbett“ fehlt.');
  const faktenOhne = ((ohne.match(/<div class="l8-fakten">[\s\S]*?<\/div>\s*<\/div>/) || [''])[0]).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (/Einzelbett|Schlafzimmer/.test(faktenOhne) || /4 Zimmer, 8 Betten/.test(ohne)) liste.push('Wohnungsseite ohne Zimmer/Betten im Sheet zeigt geratene Werte.');
  if (faktenOhne !== '1 Küche 2 Bäder') liste.push(`Wohnungsseite MU1 (nur Bäder im Sheet): Felder „1 Küche · 2 Bäder“ erwartet, ist „${faktenOhne}“.`);
  const karteOhne = lies('muehlacker').split('<article class="apt-card">').find(k => k.includes('Teststraße 1')) || '';
  if (!karteOhne || /l8-karte-fakten|1 Bett|1 Zimmer/.test(karteOhne)) liste.push('Wohnungskarte ohne Zimmer/Betten im Sheet (MU1) zeigt geratene Werte „1 Bett | 1 Zimmer“.');
  const banner = (start.match(/<div id="cookie-banner"[\s\S]*?<script>/) || [''])[0];
  if (!/l8-cookie-nein/.test(banner) || !/l8-cookie-ja/.test(banner) || /secondary outline/.test(banner)) liste.push('Cookie-Hinweis: Knöpfe „Ablehnen“/„Akzeptieren“ nicht im lesbaren Stil.');
  // Inhaber 18.12. (wie Limehome): „Akzeptieren“ zuerst, beide Knöpfe gleich groß und gleich gestaltet (kein Drängen)
  if (banner.indexOf('l8-cookie-ja') > banner.indexOf('l8-cookie-nein') || !/#cookie-banner button \{[^}]*width: 100%/.test(start) || /\.l8-cookie-nein \{ background: transparent/.test(start)) liste.push('Cookie-Hinweis: „Akzeptieren“ nicht zuerst oder Knöpfe nicht gleich groß/gleich gestaltet.');
  if (!/Google Analytics/.test(banner) || !/Google Ads/.test(banner)) liste.push('Cookie-Hinweis nennt Google Analytics/Google Ads nicht mehr.');
  const kopf = (start.match(/<header[\s\S]*?<\/header>/) || [''])[0];
  if (!/<svg/.test(kopf) || !/wa\.me\/4917684801295/.test(kopf)) liste.push('Kopf: WhatsApp-Zeichen an der Nummer fehlt.');
}

// -----------------------------------------------------------------
// 20. ALLTAGSFALL ENTWURF 3 (Inhaber 23.12.): Kachel ohne Knopf, Felder mit Zahlen, feste Leiste auf der Wohnungsseite
// -----------------------------------------------------------------
export function web_alltag_pruefe_entwurf3(lies, liste = fehler) {
  const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const karte = lies('pforzheim').split('<article class="apt-card">').find(k => k.includes('Bertholdstraße 19')) || '';
  if (/Details (&amp;|&) Buchen|role="button"/.test(karte)) liste.push('Kachel KF6: Knopf „Details & Buchen“ noch da.');
  if ((karte.match(/<a /g) || []).length !== 1 || !/<h4><a href="\/a\/kf6\/" class="l8-karte-link">Monteurwohnung Pforzheim<\/a><\/h4>/.test(karte)) liste.push('Kachel KF6: genau EIN Link auf dem Titel „Monteurwohnung Pforzheim“ (ganze Kachel antippbar) fehlt.');
  if (!/class="l8-karte-fakten"/.test(karte) || !text(karte).includes('8 Betten 4 Zimmer')) liste.push('Kachel KF6: Felder „8 Betten / 4 Zimmer“ fehlen.');
  if (!/Details ansehen/.test(karte)) liste.push('Kachel KF6: Hinweis „Details ansehen ›“ fehlt.');
  const kf6 = lies('a/kf6'), fakten = text((kf6.match(/<div class="l8-fakten">[\s\S]*?<\/div>\s*<\/div>/) || [''])[0]);
  if (!fakten.includes('8 Einzelbetten 4 Schlafzimmer 1 Küche 1,5 Bäder')) liste.push(`Wohnungsseite KF6: Felder „8 Einzelbetten · 4 Schlafzimmer · 1 Küche · 1,5 Bäder“ fehlen: ${fakten || 'leer'}.`);
  if (/Bäder|> Bad</.test((lies('a/cs3').match(/<div class="l8-fakten">[\s\S]*?<\/div>\s*<\/div>/) || [''])[0])) liste.push('Wohnungsseite CS3: Bäder-Zahl ohne Angabe im Sheet (geraten).');
  if (/Gesamte Monteurwohnung mit eigener Küche|<li>Voll ausgestattete Küche<\/li>/.test(kf6) || !/class="l8-ausstattung"/.test(kf6) || !text(kf6).includes('WLAN gratis')) liste.push('Wohnungsseite KF6: Ausstattung nicht als kurze Häkchen-Liste (weniger Text).');
  if (!/id="l8-galerie-zahl"[^>]*>1 \/ 5</.test(kf6)) liste.push('Wohnungsseite KF6: Foto-Zähler „1 / 5“ fehlt.');
  web_alltag_pruefe_leiste(kf6, lies('a/mu1'), text, liste);
}

// Feste Leiste unten (nur Handy): Preis, „Frei …“, Knopf „Zeitraum wählen“ -> Buchungsformular; erst per Skript sichtbar (nie über Formular/Cookie-Hinweis)
export function web_alltag_pruefe_leiste(kf6, ohne, text, liste = fehler) {
  const leiste = (kf6.match(/<div id="l8-leiste"[\s\S]*?<\/div>\s*<\/div>/) || [''])[0];
  if (!/<div id="l8-leiste" class="l8-leiste" hidden>/.test(leiste)) liste.push('Wohnungsseite KF6: feste Leiste fehlt oder ist nicht zuerst verborgen.');
  if (!text(leiste).includes('ab 11 € pro Person/Nacht') || !/Frei/.test(leiste)) liste.push(`Leiste KF6: „ab 11 € pro Person/Nacht“ oder „Frei …“ fehlt: ${text(leiste)}.`);
  if (!/<a href="#booking-form" role="button">Zeitraum wählen<\/a>/.test(leiste)) liste.push('Leiste KF6: Knopf „Zeitraum wählen“ zum Buchungsformular fehlt.');
  if (!text((ohne.match(/<div id="l8-leiste"[\s\S]*?<\/div>\s*<\/div>/) || [''])[0]).includes('ab 70 € pro Nacht')) liste.push('Leiste MU1 (ohne Bettenzahl): „ab 70 € pro Nacht“ fehlt (kein geratener Preis pro Person).');
  if (!/<form id="booking-form" onsubmit="handleBookingSubmit\(event\)">/.test(kf6) || !/Jetzt verbindlich buchen/.test(kf6)) liste.push('Wohnungsseite KF6: Buchungsformular verändert.');
  if (!/l8LeistePruefe/.test(kf6) || !/cookie-banner/.test((kf6.match(/function l8LeistePruefe[\s\S]*?\n    \}/) || [''])[0])) liste.push('Leiste: Skript blendet sie nicht aus, solange Formular/Preis im Bild oder der Cookie-Hinweis offen ist.');
}

// -----------------------------------------------------------------
// 14. ALLTAGSFALL OBEN STRAFFEN: eine Überschrift, Formular ohne Doppelung, keine Stecknadeln
// -----------------------------------------------------------------
export function web_alltag_pruefe_oben(start, stadt, liste = fehler) {
  const held = (start.match(/<div class="l8-held"[\s\S]*?<section id="angebot"/) || [''])[0];
  if (!/<h1[^>]*>Monteurwohnungen für Firmen (&amp;|&) Teams<\/h1>/.test(held)) liste.push('Startseite: Überschrift „Monteurwohnungen für Firmen & Teams“ fehlt.');
  if (/<p/.test(held.replace(/<p[^>]*class="l8-held-bewertung"/, ''))) liste.push('Startseite: zusätzlicher Text unter der Überschrift (nur Bewertung erlaubt).');
  if (!/class="l8-bewertung-fest"/.test(held)) liste.push('Startseite: Bewertung direkt unter der Überschrift fehlt.');
  const formular = (html) => (html.match(/<section id="angebot"[\s\S]*?<\/section>/) || [''])[0];
  if (/<h3|l8-anfrage-unter|wir melden uns schnell/.test(formular(start))) liste.push('Startseite: Formular hat noch eigene Überschrift oder Erklärtext.');
  if (!/aria-label="Angebot anfordern"/.test(formular(start))) liste.push('Startseite: Formular ohne Namen für Vorleseprogramme.');
  if (!/<h3>Angebot anfordern<\/h3>/.test(formular(stadt))) liste.push('Stadtseite: Formular-Überschrift „Angebot anfordern“ fehlt (Sprungziel unten).');
  [start, stadt].forEach((html, i) => { if (!/Unverbindlich (&amp;|&) kostenlos/.test(formular(html))) liste.push(`${i ? 'Stadtseite' : 'Startseite'}: Hinweis „Unverbindlich & kostenlos“ am Knopf fehlt.`); });
  // Inhaber 18.12. (abends): Startseite oben wieder ganz ohne Foto – weder hinter noch neben dem Formular
  const oben = (start.match(/<div class="l8-oben[^>]*>/) || [''])[0];
  if (!oben || /style=|l8-oben-geteilt/.test(oben) || /l8-oben-foto|--l8-foto/.test(start)) liste.push('Startseite: oben steht noch ein Foto (soll ganz weg, wie vorher).');
  // Inhaber 18.12.: fester Knopf erst nach etwas Scrollen – verdeckt beim ersten Aufruf keine Wohnung
  if (!/window\.scrollY > 500/.test(stadt)) liste.push('Stadtseite: fester Knopf erscheint schon ohne Scrollen und verdeckt die erste Wohnung.');
  if (/📍/.test(start) || /📍/.test(stadt)) liste.push('Stecknadel-Symbol 📍 noch auf Start- oder Stadtseite.');
  if (!/name="format-detection" content="[^"]*address=no/.test(start) || !/name="format-detection"/.test(stadt)) liste.push('Adressen werden am iPhone weiter als Link erkannt (format-detection fehlt).');
  if (/unpkg\.com/.test(start)) liste.push('Startseite lädt noch das Symbol-Skript von unpkg.');
}

// -----------------------------------------------------------------
// 15. ALLTAGSFALL REGIONEN + FOOTER: Nachbarstädte ein Block, Footer ohne Leerraum, fester Knopf am Handy
// -----------------------------------------------------------------
export function web_alltag_pruefe_regionen(start, impressum, liste = fehler) {
  const block = start.split('class="cluster-card"').find(b => b.includes('cluster-main-link">Stuttgart<')) || '';
  if (!/href="\/sindelfingen\/" class="cluster-main-link">Sindelfingen</.test(block)) liste.push('Startseite: Stuttgart und Sindelfingen stehen nicht in einem Block.');
  if (start.split('Testweg 5').length !== 2) liste.push('Startseite: Wohnung ST1 erscheint nicht genau einmal (Region zusammengelegt).');
  if (!block.includes('class="sub-region-btn">Böblingen<')) liste.push('Startseite: „Böblingen“ fehlt im Block Stuttgart · Sindelfingen.');
  const fuss = (start.match(/<footer[\s\S]*?<\/footer>/) || [''])[0];
  if (!/class="container l8-fuss"/.test(fuss) || /margin-top: 2rem/.test(fuss)) liste.push('Footer: nicht im kompakten Stil (l8-fuss).');
  ['/stuttgart/', '/pforzheim/', '/gera/'].filter(o => !fuss.includes(`href="${o}"`)).forEach(o => liste.push(`Footer: Ort ${o} fehlt.`));
  if (fuss.includes('href="/karlsruhe/"') || /L8_ORTE/.test(fuss)) liste.push('Footer: Link auf eine Stadtseite, die es nicht gibt (Karlsruhe in den Testdaten).');
  if (!/Impressum/.test(fuss) || !/>Cookies</.test(fuss) || !/wa\.me\/4917684801295/.test(fuss)) liste.push('Footer: Kontakt oder Rechtliches fehlt.');
  // Inhaber 17.12.: Orte im Footer alphabetisch, Rechtliches in einer Zeile mit „Cookies“
  const fussOrte = [...((fuss.match(/l8-fuss-orte[\s\S]*?<\/div>/) || [''])[0]).matchAll(/<a href="\/[a-z0-9]+\/">([^<]+)<\/a>/g)].map(m => m[1]);
  if (fussOrte.join() !== [...fussOrte].sort((a, b) => a.localeCompare(b, 'de')).join()) liste.push(`Footer: Orte nicht alphabetisch (${fussOrte.join(', ')}).`);
  if (!/AGB<\/a> · <a [^>]*>Cookies<\/a><\/span>/.test(fuss) || /Cookie-Einstellungen/.test(fuss)) liste.push('Footer: „Cookies“ nicht in der Zeile Impressum · Datenschutz · AGB.');
  if (!/\.l8-fuss-spalten a \{ white-space: nowrap; \}/.test(start) || !/max-width: 575px\) \{ \.l8-fuss-spalten \{ grid-template-columns: 1fr; \}/.test(start)) liste.push('Footer: Rechtliches bricht am Handy mitten im Link um (nowrap / eine Spalte fehlt).');
  if (/padding-bottom: 70px/.test(start)) liste.push('Seite: fester Leerraum (70px) unter dem Footer ist noch da.');
  if (!/<a href="#angebot" id="l8-fest"[^>]*hidden[^>]*>Angebot anfordern<\/a>/.test(start)) liste.push('Startseite: fester Knopf „Angebot anfordern“ (Handy) fehlt.');
  if (/id="l8-fest"/.test(impressum)) liste.push('Impressum: fester Knopf ohne Formular auf der Seite.');
  // Inhaber 17.12.: Gera, Kaiserslautern, Aschaffenburg ohne Vorschau – nur Knopf unter „Weitere Orte“, im Footer bleiben sie
  const weitere = start.split('class="cluster-card"').find(b => b.includes('cluster-main-link">Weitere Orte<')) || '';
  if (/cluster-main-link">Gera</.test(start) || start.includes('Gagarinstraße')) liste.push('Startseite: Gera hat noch einen Block mit Wohnungskarten.');
  if (!/href="\/gera\/" class="sub-region-btn">Gera</.test(weitere)) liste.push('Startseite: Knopf „Gera“ fehlt unter „Weitere Orte“.');
}

// -----------------------------------------------------------------
// 16. ALLTAGSFALL FUSSZEILE (Inhaber 18.12.): wie Limehome, kleine Orte aus Spalte W als kleiner Text
// -----------------------------------------------------------------
export function web_alltag_pruefe_fuss(start, liste = fehler) {
  const fuss = (start.match(/<footer[\s\S]*?<\/footer>/) || [''])[0];
  const klein = (fuss.match(/class="l8-fuss-klein"[\s\S]*?<\/p>/) || [''])[0];
  const kleinOrte = [...klein.matchAll(/<a href="\/[a-z0-9]+\/">([^<]+)<\/a>/g)].map(m => m[1]);
  ['Böblingen', 'Mühlacker', 'Tübingen'].filter(o => !kleinOrte.includes(o)).forEach(o => liste.push(`Fußzeile: kleiner Ort „${o}“ fehlt.`));
  ['Pforzheim', 'Stuttgart', 'Gera'].filter(o => kleinOrte.includes(o)).forEach(o => liste.push(`Fußzeile: großer Ort „${o}“ doppelt im kleinen Text.`));
  if (kleinOrte.join() !== [...kleinOrte].sort((a, b) => a.localeCompare(b, 'de')).join()) liste.push('Fußzeile: kleine Orte nicht alphabetisch.');
  if (!/<strong>Monteurwohnungen<\/strong>/.test(fuss) || !/<strong>Hilfe<\/strong>/.test(fuss) || !/class="l8-fuss-marke"/.test(fuss)) liste.push('Fußzeile: Spalten Marke, Monteurwohnungen, Hilfe fehlen.');
  const jahr = String(new Date().getFullYear());
  if (!new RegExp(`class="l8-fuss-leiste"[\\s\\S]*© ${jahr} L8 Street GmbH[\\s\\S]*Impressum`).test(fuss) || /L8_/.test(fuss)) liste.push('Fußzeile: untere Leiste „© Jahr L8 Street GmbH“ mit Rechtlichem fehlt.');
  if (!/\.l8-fuss \{[^}]*background: #f5f5f4[^}]*box-shadow: 0 0 0 100vmax #f5f5f4/.test(start)) liste.push('Fußzeile: grauer Grund über die ganze Breite fehlt.');
}

// -----------------------------------------------------------------
// 17. ALLTAGSFALL INFOSEITEN (Inhaber 18.12.): kurze Seiten wie bei Limehome, alle in der Fußzeile verlinkt
// -----------------------------------------------------------------
export const WEB_ALLTAG_INFOSEITEN = ['ueber-uns', 'nachhaltigkeit', 'hilfe', 'gruppenbuchung', 'kontakt', 'vermieten', 'verkaufen'];
export function web_alltag_pruefe_infoseiten(ziel, start, liste = fehler) {
  const fuss = (start.match(/<footer[\s\S]*?<\/footer>/) || [''])[0];
  WEB_ALLTAG_INFOSEITEN.forEach(o => {
    const datei = path.join(ziel, o, 'index.html');
    if (!fs.existsSync(datei)) return liste.push(`Infoseite /${o}/ fehlt.`);
    const html = fs.readFileSync(datei, 'utf8');
    if (!html.includes(`<link rel="canonical" href="https://www.l8street.com/${o}/">`) || !/<h1>/.test(html)) liste.push(`Infoseite /${o}/: Überschrift oder kanonische Adresse fehlt.`);
    if (!/<footer class="container l8-fuss"/.test(html) || !/wa\.me\/4917684801295/.test((html.match(/<main[\s\S]*?<\/main>/) || [''])[0])) liste.push(`Infoseite /${o}/: Fußzeile oder WhatsApp-Kontakt im Inhalt fehlt.`);
    if (!fuss.includes(`href="/${o}/"`)) liste.push(`Fußzeile: Link auf /${o}/ fehlt.`);
    const held = (html.match(/<section class="l8-info-held"[\s\S]*?<\/section>/) || [''])[0];
    if (!/<h1>/.test(held) || !/l8-info-lead/.test(held)) liste.push(`Infoseite /${o}/: Kopfbereich mit Titel und Einleitung (l8-info-held) fehlt.`);
    if (/!/.test(html.split('<main')[1]?.split('</main>')[0]?.replace(/<!--[\s\S]*?-->/g, '') || '')) liste.push(`Infoseite /${o}/: Ausrufezeichen im Text – bitte sachlich.`);
    if (!/<p class="l8-info-lead">[^<]{40,}/.test(html) || !/\.legal-content \.l8-info-lead \{ font-size: 1\.2rem/.test(html)) liste.push(`Infoseite /${o}/: persönlicher Einleitungssatz (l8-info-lead) fehlt.`);
  });
  ['impressum', ...WEB_ALLTAG_INFOSEITEN].forEach(o => {
    const datei = path.join(ziel, o, 'index.html');
    if (fs.existsSync(datei) && /Zurück zur Startseite/.test(fs.readFileSync(datei, 'utf8'))) liste.push(`/${o}/: Knopf „Zurück zur Startseite“ noch da.`);
  });
  if (!/<a href="\/" class="l8-logo"[^>]*>L8 Street<\/a>/.test(start)) liste.push('Kopf: Logo „L8 Street“ ist kein Link auf die Startseite.');
  const ueber = fs.existsSync(path.join(ziel, 'ueber-uns', 'index.html')) ? fs.readFileSync(path.join(ziel, 'ueber-uns', 'index.html'), 'utf8') : '';
  if (!/über 150 Apartments/.test(ueber) || !/über 600 Betten/.test(ueber)) liste.push('Über uns: Zahlen 150 Apartments / 600 Betten fehlen.');
  if (!/\.legal-content \{ background: transparent; box-shadow: none; padding: 0;/.test(ueber)) liste.push('Unterseiten: Inhalt steht noch in einem abgesetzten Kasten (wirkt wie Pop-up).');
  if ((ueber.match(/class="l8-info-kachel"/g) || []).length !== 2 || (ueber.match(/class="l8-info-zahl"/g) || []).length !== 3) liste.push('Über uns: zwei Kacheln (Ziel, Versprechen) und drei Zahlen fehlen.');
  const hilfe = fs.existsSync(path.join(ziel, 'hilfe', 'index.html')) ? fs.readFileSync(path.join(ziel, 'hilfe', 'index.html'), 'utf8') : '';
  if (!/ab 16 Uhr/.test(hilfe) || !/bis 10 Uhr/.test(hilfe) || !/href="\/agb\/"/.test(hilfe)) liste.push('Hilfe & FAQ: Anreise 16 Uhr, Abreise 10 Uhr oder Verweis auf die AGB fehlt.');
}

// -----------------------------------------------------------------
// 18. ALLTAGSFALL BEWERTUNG FEST (Inhaber 18.12.): kleine Bewertungszeile ohne Widget, Klick springt zu den Bewertungen
// -----------------------------------------------------------------
export function web_alltag_pruefe_bewertung_fest(ziel, liste = fehler) {
  const lies = (d) => fs.readFileSync(path.join(ziel, d, 'index.html'), 'utf8');
  const start = lies('.'), stadt = lies('pforzheim'), wohnung = lies('a/kf6');
  const zeile = (html) => (html.match(/<a [^>]*class="l8-bewertung-fest"[\s\S]*?<\/a>/) || [''])[0];
  if (!/href="#bewertungen"/.test(zeile(start)) || !/4,4/.test(zeile(start)) || !/642/.test(zeile(start))) liste.push('Startseite: feste Bewertungszeile (4,4, 642, Link #bewertungen) fehlt.');
  if (!/<section id="bewertungen"[^>]*>[\s\S]*?elfsight-app-e9d907f2/.test(start)) liste.push('Startseite: großes Bewertungs-Widget mit Sprungziel #bewertungen fehlt.');
  [['Stadtseite', stadt], ['Wohnungsseite', wohnung]].forEach(([name, html]) => {
    if (!/href="\/#bewertungen"/.test(zeile(html))) liste.push(`${name}: Bewertungszeile führt nicht zu /#bewertungen.`);
    if (/elfsight-app-166ccf9b/.test(html)) liste.push(`${name}: kleines Elfsight-Widget noch eingebunden.`);
  });
  if (/elfsight-app-166ccf9b/.test(start)) liste.push('Startseite: kleines Elfsight-Widget noch eingebunden.');
  // Inhaber 18.12.: Zeile exakt wie sein Screenshot (echte Logos) – als Bild, nicht nachgebaut
  if (!/<img src="\/bewertung_zeile\.png"[^>]*alt="[^"]*4,4[^"]*"/.test(zeile(start))) liste.push('Startseite: Bewertungszeile ist nicht das Bild /bewertung_zeile.png mit Alt-Text 4,4.');
  if (!fs.existsSync(path.join(ziel, 'bewertung_zeile.png'))) liste.push('Bild bewertung_zeile.png fehlt in der gebauten Seite.');
  // Inhaber 18.12.: Zeile wieder so groß wie vorher (rund 250 px breit) und scharf (Bild mindestens 3-fach aufgelöst)
  const breite = Number((zeile(start).match(/<img[^>]*width="(\d+)"/) || [])[1]);
  const bild = fs.readFileSync(path.join(ziel, 'bewertung_zeile.png'));
  if (!(breite >= 240 && breite <= 270)) liste.push(`Startseite: Bewertungszeile ${breite} px breit statt rund 250 px.`);
  if (bild.readUInt32BE(16) < breite * 3) liste.push('Bewertungsbild zu klein aufgelöst – wird auf dem Handy unscharf.');
  if (/Zurück zur Übersicht|smartBack/.test(wohnung)) liste.push('Wohnungsseite: Knopf „Zurück zur Übersicht“ noch da.');
  web_alltag_pruefe_wohnung_preis(wohnung, liste);
  web_alltag_pruefe_titelfoto(liste);
  web_alltag_pruefe_fotos(ziel, liste);
}

// Eigene Fotos (Inhaber 25.12.: Fotos weg von Wix, „Beide ja“): Liegt von einem Wix-Foto eine verkleinerte Kopie in fotos/,
// zeigt die Seite die eigene Kopie; fehlt sie (neues Foto), bleibt der Wix-Link. Drive-Fotos bleiben, wie sie sind.
export function web_alltag_pruefe_fotos(ziel, liste = fehler) {
  const mu1 = fs.readFileSync(path.join(ziel, 'a', 'mu1', 'index.html'), 'utf8');
  if (!mu1.includes('src="/fotos/b4d81a_c2b37726c6684e4291cacd688aad6994~mv2.jpg"')) liste.push('Fotos MU1: eigene Kopie wird in der Galerie nicht gezeigt.');
  if (mu1.includes(FOTOS_WIX[0])) liste.push('Fotos MU1: Wix-Link steht noch da, obwohl es eine eigene Kopie gibt.');
  if (!mu1.includes(FOTOS_WIX[1])) liste.push('Fotos MU1: Foto ohne eigene Kopie muss weiter von Wix kommen (sonst fehlt es).');
  if (!mu1.includes(FOTOS[2])) liste.push('Fotos MU1: Drive-Foto fehlt oder wurde verändert.');
  const { fotoDateiname, fotoEigen, fotoQuelle, fotoAbsolut, fotosFehlende, fotoIstJpeg } = createRequire(import.meta.url)(path.join(WURZEL, 'fotos_eigen.js'));
  const da = new Set(['b4d81a_c2b37726c6684e4291cacd688aad6994~mv2.jpg']);
  if (fotoDateiname(FOTOS_WIX[0].replace('.jpeg', '.png')) !== 'b4d81a_c2b37726c6684e4291cacd688aad6994~mv2.jpg') liste.push('Fotos: PNG von Wix bekommt keinen .jpg-Namen.');
  if (fotoDateiname(FOTOS[0]) !== '' || fotoDateiname('https://static.wixstatic.com.example.org/media/a.jpg') !== '') liste.push('Fotos: fremde Adresse gilt als Wix-Foto.');
  if (fotoDateiname('https://static.wixstatic.com/media/../../x.jpg') !== '') liste.push('Fotos: Adresse mit „..“ ergibt einen Dateinamen.');
  if (fotoEigen(FOTOS_WIX[1], da) !== FOTOS_WIX[1] || fotoEigen(FOTOS[0], da) !== FOTOS[0]) liste.push('Fotos: ohne Kopie muss die Adresse unverändert bleiben.');
  if (!/^https:\/\/static\.wixstatic\.com\/media\/b4d81a_c2b3[^/]+~mv2\.jpeg\/v1\/fit\/w_1000,h_1000,q_75\/[^/]+\.jpg$/.test(fotoQuelle(FOTOS_WIX[0]))) liste.push('Fotos: Adresse der verkleinerten Fassung stimmt nicht.');
  // Kopieren: nur Wix-Fotos ohne Kopie, jedes einmal; gespeichert wird nur ein echtes JPEG (keine Fehlerseite von Wix)
  const offen = fotosFehlende([{ images: [...FOTOS_WIX, FOTOS[0]] }, { images: JSON.stringify([FOTOS_WIX[1]]) }, { images: '' }], da);
  if (offen.length !== 1 || offen[0].url !== FOTOS_WIX[1] || offen[0].name !== 'b4d81a_e0d3d99ceba44c659da3f07a65217050~mv2.jpg') liste.push(`Fotos: fehlende Kopien falsch ermittelt: ${JSON.stringify(offen)}`);
  const ganz = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(3000), Buffer.from([0xff, 0xd9])]);
  if (!fotoIstJpeg(ganz) || fotoIstJpeg(Buffer.from('<html>Fehler</html>'.repeat(200)))) liste.push('Fotos: JPEG-Prüfung falsch.');
  if (fotoIstJpeg(ganz.subarray(0, 2500))) liste.push('Fotos: abgeschnittenes Foto (Verbindung abgebrochen, Endmarke fehlt) gilt als fertig.');
  if (fotoIstJpeg(Buffer.from([0xff, 0xd8, 0xff]))) liste.push('Fotos: winzige Datei gilt als Foto.');
  if (fotoAbsolut('/fotos/a.jpg') !== 'https://www.l8street.com/fotos/a.jpg' || fotoAbsolut(FOTOS[0]) !== FOTOS[0]) liste.push('Fotos: Adresse für Suchmaschinen nicht vollständig.');
}

// Titelfoto der Karte (Inhaber 18.12.): für Wohnungen mit unschönem ersten Foto (schwarzer Rand, Grundriss, Außenansicht)
// steht ein festes Innenfoto; fehlt es in der Liste oder ist die Wohnung nicht eingetragen, bleibt das erste Foto.
export function web_alltag_pruefe_titelfoto(liste = fehler) {
  const { titelfotoWaehle, TITELFOTOS } = createRequire(import.meta.url)(path.join(WURZEL, 'titelfotos.js'));
  const fotos = ['https://lh3.googleusercontent.com/d/AAA', 'https://lh3.googleusercontent.com/d/12X4bHt9hxW5pYvLOl5Pc0FBsQUq_azn-'];
  if (titelfotoWaehle('a/hsf3', fotos) !== fotos[1]) liste.push('Titelfoto HSF3: festes Innenfoto statt Grundriss wird nicht gewählt.');
  if (titelfotoWaehle('/a/HSF3/', fotos) !== fotos[1]) liste.push('Titelfoto HSF3: Pfad mit Schrägstrichen/Großschreibung wird nicht erkannt.');
  if (titelfotoWaehle('a/hsf3', [fotos[0]]) !== fotos[0]) liste.push('Titelfoto HSF3: fehlt das feste Foto, muss das erste Foto bleiben.');
  if (titelfotoWaehle('a/kf6', fotos) !== fotos[0]) liste.push('Titelfoto KF6: nicht eingetragene Wohnung muss das erste Foto behalten.');
  if (titelfotoWaehle('a/kf6', []) !== undefined) liste.push('Titelfoto: ohne Fotos muss leer bleiben.');
  if (Object.keys(TITELFOTOS).length < 10) liste.push('Titelfotos: Liste der 10 geprüften Wohnungen unvollständig.');
}

// Wohnungsseite KF6 (89 €, 8 Betten): zuerst groß „ab 11 € pro Person/Nacht“, darunter der Wohnungspreis (Inhaber 18.12.)
export function web_alltag_pruefe_wohnung_preis(wohnung, liste = fehler) {
  const text = wohnung.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const pp = text.indexOf('ab 11 € pro Person/Nacht'), ganz = text.indexOf('Ganze Wohnung ab 89 € pro Nacht');
  if (/Festpreis/.test(text)) liste.push('Wohnungsseite KF6: „Festpreis“ steht noch da, obwohl der Preis „ab“ heißt (Inhaber 23.12.).');
  if (!/<h3[^>]*>ab 11 € pro Person\/Nacht<\/h3>/.test(wohnung)) liste.push('Wohnungsseite KF6: „ab 11 € pro Person/Nacht“ nicht als große Zeile oben.');
  if (ganz < 0 || pp < 0 || ganz < pp) liste.push('Wohnungsseite KF6: „Ganze Wohnung ab 89 € pro Nacht“ fehlt oder steht nicht unter dem Preis pro Person.');
  // Inhaber 18.12.: Text logisch – „bei 8 Personen“ gehört zum Preis pro Person, kein doppeltes „gesamt für alle Personen“
  if (!text.includes('ab 11 € pro Person/Nacht bei 8 Personen')) liste.push('Wohnungsseite KF6: „bei 8 Personen“ steht nicht beim Preis pro Person.');
  if (/gesamt für alle Personen|unabhängig von Anzahl/.test(text)) liste.push('Wohnungsseite KF6: doppelter Hinweis „gesamt für alle Personen“ noch da.');
}

// -----------------------------------------------------------------
// 19. ALLTAGSFALL KUNDENPORTAL (Inhaber 20.12.)
// -----------------------------------------------------------------
export function web_alltag_pruefe_portal(ziel, liste = fehler) {
  const datei = path.join(ziel, 'portal', 'index.html');
  if (!fs.existsSync(datei)) return liste.push('Kundenportal /portal/ fehlt.');
  const html = fs.readFileSync(datei, 'utf8');
  if (!html.includes('pico@2/css/pico.slate.min.css') || !/id="cookie-banner"/.test(html) || !/<footer/.test(html)) liste.push('Portal: Pico v2, Kopf oder Fuß fehlt.');
  if (!/<meta name="robots" content="noindex">/.test(html)) liste.push('Portal: noindex fehlt.');
  const kopf = html.split('<body')[0];
  if (!/history\.replaceState/.test(kopf)) liste.push('Portal: Marke aus der Mail wird nicht sofort (im Kopf) aus der Adresse entfernt.');
  ['/anmelden', '/bestaetigen', '/stand', '/melden', 'Problem melden', 'Änderung anfragen', 'p-dialog', 'heizung_wasser', 'internet', 'verlaengern', 'storno', 'Eingegangen: Nr.', 'randomUUID', 'Code erneut senden', 'Andere E-Mail-Adresse', 'meist in 1–2 Minuten', 'Code geht nicht?', 'portalMeldeZugang', 'p-kacheln', 'Kopieren', 'Ihre Meldungen', 'portal-dienst-478994595357.europe-west3.run.app'].forEach(t => { if (!html.includes(t)) liste.push(`Portal: ${t} fehlt im Skript.`); });
  if (/innerHTML/.test((html.match(/<script id="portal-skript">[\s\S]*?<\/script>/) || [''])[0])) liste.push('Portal: Kundendaten nicht per innerHTML einsetzen.');
  if (!/Code per E-Mail senden/.test(html) || !/wa\.me\/4917684801295/.test(html)) liste.push('Portal: E-Mail-Anmeldung oder WhatsApp-Ausweg fehlt.');
  // Copilot #88: Antwort einer alten Sitzung verwerfen (Abmelden/Kontowechsel); abgelaufener Link führt zurück zur E-Mail-Anmeldung
  if (!/sitzung\.lies\(\) !== s/.test(html)) liste.push('Portal: Antwort nach Abmelden wird nicht verworfen.');
  if (!/linkUngueltig/.test(html)) liste.push('Portal: abgelaufener Link führt nicht zurück zur Anmeldung.');
  if (!/function abmelden/.test(html) || !/p-buchungen'\)\.replaceChildren\(\)/.test(html)) liste.push('Portal: Abmelden löscht Karten (Türcodes) nicht.');
  if (!/meldeSichtbar/.test(html)) liste.push('Portal: Fehler beim erneuten Senden nicht sichtbar.');
  if (!/addEventListener\('storage'/.test(html)) liste.push('Portal: Abmelden in anderem Tab räumt diesen Tab nicht (Copilot #88).');
  if (!/kontoVon\(e\.newValue\) !== kontoVon\(e\.oldValue\)/.test(html)) liste.push('Portal: Kontowechsel in anderem Tab lässt Karten des alten Kontos stehen (Copilot #88).');
  const sitemap = fs.existsSync(path.join(ziel, 'sitemap.xml')) ? fs.readFileSync(path.join(ziel, 'sitemap.xml'), 'utf8') : '';
  if (sitemap.includes('/portal/')) liste.push('Portal steht in der Sitemap.');
  if (/href="\/portal\/"/.test(fs.readFileSync(path.join(ziel, 'index.html'), 'utf8'))) liste.push('Portal ist schon auf der Startseite verlinkt (erst nach OK des Inhabers).');
  if (!/indexOf\('\/portal'\) === 0\) return/.test(html)) liste.push('Portal: GA4 wird im Kundenbereich nicht abgeschaltet.');
  web_alltag_pruefe_portal_design(html, liste);
  web_alltag_pruefe_portal_anzeige(liste);
}

// Anzeige einer Buchung aus dem Stand des Dienstes (Fall Kunde2: Beleg geprüft -> Code sichtbar; Kunde3: offen -> Rechnung, kein Code)
export function web_alltag_pruefe_portal_design(html, liste = fehler) {
  ['l8-held', 'l8-titel', 'badge-success', 'badge-warning', 'badge-danger'].forEach(k => { if (!html.includes(k)) liste.push(`Portal-Design: Website-Klasse „${k}“ fehlt.`); });
  if (/<ul class="l8-vorteile"/.test(html)) liste.push('Portal-Design: Haken-Liste unter der Anmeldung entfernt lassen (Inhaber 20.12.).');
  const eigen = (html.match(/<style id="portal-stil">([\s\S]*?)<\/style>/) || [, null])[1];
  if (eigen === null) return liste.push('Portal-Design: eigener Stil-Block <style id="portal-stil"> fehlt.');
  if (/#[0-9a-fA-F]{3,6}\b|rgb\(/.test(eigen)) liste.push('Portal-Design: eigene Farbwerte – nur Farben der Website (Pico-Variablen, Badges).');
}

export function web_alltag_pruefe_portal_anzeige(liste = fehler) {
  const { portalBuchungTeile, portalStandText } = createRequire(import.meta.url)(path.join(WURZEL, 'portal_seite.js'));
  // Stand mit Uhrzeit (NN/g Status-Tracker: Zeitpunkt nennen), nicht nur „vor X Min.“
  const standText = portalStandText('2026-12-20T13:05:00Z', Date.parse('2026-12-20T13:08:00Z'));
  if (!/\d{1,2}:05 Uhr/.test(standText) || !/vor 3 Min\./.test(standText)) liste.push(`Portal-Anzeige: Stand ohne Uhrzeit („${standText}“).`);
  const frei = portalBuchungTeile({ schluessel: '24671550', kuerzel: 'besigheim0', anreise: '06.01.2027', abreise: '20.01.2027', lodgify: '24671550', phase: 'CODE_ERHALTEN',
    labels: { rechnung: 'BELEG_DA' }, anzeige: { ton: 'erfolg', status: 'Zugangscode bereit', naechstes: 'Ihr Code steht unten. Anreise ab 16 Uhr.' },
    zahlung: { text: 'Zahlungsbeleg geprüft – vielen Dank.', beleg: 'GEPRUEFT', link: '' },
    wohnung: { adresse: 'Friedrichstraße 9, 74354 Besigheim', etage: 'EG, Mitte' },
    checkin: { code: 'CODE-besigheim0', code2: 'CODE2-besigheim0', hinweis: '', parken: 'Own parking on the property.', box: 'Links neben dem Eingang an der Wand', box2: '', zeiten: 'Anreise am Anreisetag ab 16 Uhr, Abreise bis 10 Uhr.' },
    verlaengerungen: [] });
  const text = frei.map(t => t.text).join(' | ');
  ['Friedrichstraße 9, 74354 Besigheim', '06.01.2027', '20.01.2027', 'Zugangscode bereit', 'CODE-besigheim0', 'CODE2-besigheim0', 'ab 16 Uhr', 'Own parking', 'Schlüsselbox: Links neben dem Eingang an der Wand'].forEach(t => {
    if (!text.includes(t)) liste.push(`Portal-Anzeige (Code bereit): „${t}“ fehlt.`);
  });
  // Forschung (NN/g Status-Tracker, GOV.UK): Status + „was als Nächstes“ ganz oben, dann Handlung, dann Code, dann Adresse
  const reihe = frei.map(t => t.art);
  if (reihe.indexOf('status') !== 1 || reihe.indexOf('naechstes') !== 2) liste.push('Portal-Anzeige: Status und „was als Nächstes“ stehen nicht direkt unter der Adresse.');
  if (reihe.indexOf('code') > reihe.indexOf('adresse-link')) liste.push('Portal-Anzeige: Code muss vor Adresse/Route stehen.');
  if (frei.some(t => /2\. Schlüsselbox/.test(t.text))) liste.push('Portal-Anzeige: leere 2. Box-Position wird angezeigt.');
  if (!frei.some(t => t.art === 'code-hilfe')) liste.push('Portal-Anzeige: Knopf „Code geht nicht?“ beim Zugangscode fehlt (echte Fälle: Box leer/Code öffnet nicht).');
  if (frei.find(t => t.art === 'status').ton !== 'erfolg') liste.push('Portal-Anzeige: Ton des Status fehlt (Farbe + Text).');
  const offen = portalBuchungTeile({ schluessel: '24929989', kuerzel: 'cs0', anreise: '21.12.2026', abreise: '30.01.2027', lodgify: '24929989', phase: 'CODE_FEHLT',
    labels: { rechnung: 'GESENDET' }, anzeige: { ton: 'handeln', status: 'Rechnung offen', naechstes: 'Sobald die Zahlung da ist oder Ihr Beleg geprüft ist, erscheint hier Ihr Zugangscode.' },
    zahlung: { text: 'Rechnung offen.', beleg: '', link: 'https://drive.google.com/uc?export=download&id=RE3' }, wohnung: { adresse: 'Calwer Straße 112, 75175 Pforzheim', etage: '' },
    checkin: null, verlaengerungen: [] });
  if (!offen.some(t => t.link === 'https://drive.google.com/uc?export=download&id=RE3' && t.art === 'aktion')) liste.push('Portal-Anzeige (offen): Rechnung als Handlung (Knopf) fehlt.');
  if (!offen.some(t => t.art === 'code-wartet' && /nach Zahlungseingang/.test(t.text))) liste.push('Portal-Anzeige (offen): Platzhalter „Code nach Zahlungseingang“ fehlt.');
  if (offen.some(t => /CODE/.test(t.text))) liste.push('Portal-Anzeige (offen): Code sichtbar, obwohl nicht freigegeben.');
  // Abreisetag nach 10 Uhr: bezahlt, Code schon weg -> kein „nach Zahlungseingang“ (Claude/Gemini #88)
  const ausgezogen = portalBuchungTeile({ schluessel: '24583061', kuerzel: 'bsf4r', anreise: '20.12.2026', abreise: '01.02.2027', lodgify: '24583061', phase: 'ABREISE_NAHT',
    labels: { rechnung: 'BEZAHLT' }, anzeige: { ton: 'warten', status: 'Abreise bald', naechstes: 'Abreise am 01.02.2027 bis 10 Uhr.' },
    zahlung: { text: 'Bezahlt.', beleg: '', link: '', frei: true }, wohnung: { adresse: 'Musterweg 1, 74321 Bietigheim', etage: '' }, checkin: null, verlaengerungen: [] });
  if (ausgezogen.some(t => t.art === 'code-wartet')) liste.push('Portal-Anzeige (bezahlt, nach Auszug): „Code nach Zahlungseingang“ irreführend.');
}
