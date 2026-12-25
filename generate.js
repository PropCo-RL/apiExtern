const fs = require('fs');
const path = require('path');
const { SHARED_CSS } = require('./css');
const { renderApartmentHtml } = require('./apartment_template');
const { startseiteOrteHtml, startseiteFussHtml } = require('./startseite_orte');
const { INFO_SEITEN, infoSeiteHtml } = require('./infoseiten');
const { titelfotoWaehle } = require('./titelfotos');
const { belegungLies, baederLies } = require('./belegung_kalender');
const { ALTERNATIVEN_PLATZ, alternativenHtml } = require('./wohnung_alternativen');
const { seoWohnungJsonLd, seoFuegeEin, seoSchreibeSitemap } = require('./seo');
const { anfrageFormularHtml } = require('./anfrage_formular');
const { kiFreieZeitraeume, kiFreiText, kiFreiAbText, kiAnfragePfad, kiSchreibeLlmsTxt } = require('./ki_lesbar');
const { kiSchreibeWohnungenJson, kiSchreibeOpenApi } = require('./ki_schnittstelle');
const { portalSeiteHtml } = require('./portal_seite');
const { umzugWege } = require('./umzug_wix');
const { UMZUG_SEITEN_WIX, umzugFehlerseiteHtml, umzugOhneGoogle } = require('./umzug_seiten');
const { HAUPTADRESSE, ADRESSE_BESTAETIGUNG_HTML } = require('./adresse');
const { kartenFaktenHtml } = require('./wohnung_ansicht');
const { fotosVorhanden, fotoEigen, fotoAbsolut } = require('./fotos_eigen');
const FOTOS_DA = fotosVorhanden(); // eigene Kopien der Wix-Fotos (Ordner fotos/)

const API_URL = "https://script.google.com/macros/s/AKfycbyMD7mGXRmW9IQFIK9gRLUBRWwprCudXEhfWEDDGk9iyvNe0yyK6w5gIuhLXZOFue8Z3w/exec";

let HEADER_HTML = "", FOOTER_HTML = "", FAVICON_HTML = "";
// Kleine Bewertungszeile oben (Inhaber 18.12.): fester Teil der Seite statt Elfsight-Widget, steht sofort da;
// Klick springt zu den Bewertungen unten auf der Startseite. Werte = Stand Elfsight 18.12. – bei neuem Stand hier ändern.
const BEWERTUNG_WERT = '4,4', BEWERTUNG_ANZAHL = '642';
function bewertungFestHtml(ziel) {
  // Bild = Ausschnitt aus dem Screenshot des Inhabers (18.12.), echte Logos von Booking, Airbnb und Google
  return `<a href="${ziel}" class="l8-bewertung-fest"><img src="/bewertung_zeile.png" width="250" height="26" alt="Bewertung ${BEWERTUNG_WERT} von 5 aus ${BEWERTUNG_ANZAHL} Bewertungen auf Booking.com, Airbnb und Google – zu den Bewertungen"></a>`;
}
const BEWERTUNG_KLEIN_HTML = bewertungFestHtml('/#bewertungen');
try {
  const hfContent = fs.readFileSync(path.join(__dirname, 'header_footer.html'), 'utf8');
  FAVICON_HTML = hfContent.split('<!-- FAVICON -->')[1]?.split('<!-- /FAVICON -->')[0]?.trim() || '';
  HEADER_HTML = hfContent.split('<!-- HEADER -->')[1]?.split('<!-- /HEADER -->')[0] || '';
  FOOTER_HTML = hfContent.split('<!-- FOOTER -->')[1]?.split('<!-- /FOOTER -->')[0] || '';
} catch (e) { console.warn("header_footer.html nicht gefunden."); }

let IMPRESSUM_BODY = "", AGB_BODY = "", DATENSCHUTZ_BODY = "", PAUSCHALEN_BODY = "";
try {
  const legalContent = fs.readFileSync(path.join(__dirname, 'legal.html'), 'utf8');
  IMPRESSUM_BODY = legalContent.split('<!-- IMPRESSUM -->')[1]?.split('<!-- /IMPRESSUM -->')[0] || legalContent;
  AGB_BODY = legalContent.split('<!-- AGB -->')[1]?.split('<!-- /AGB -->')[0] || legalContent;
  DATENSCHUTZ_BODY = legalContent.split('<!-- DATENSCHUTZ -->')[1]?.split('<!-- /DATENSCHUTZ -->')[0] || legalContent;
  PAUSCHALEN_BODY = legalContent.split('<!-- PAUSCHALEN -->')[1]?.split('<!-- /PAUSCHALEN -->')[0] || '';
} catch (e) { console.warn("legal.html nicht gefunden."); }

// === NEU: Einzelne Sektions-Dateien laden ===
let FEATURE_GRID_HTML = "", REVIEWS_SECTION_HTML = "";

try {
  FEATURE_GRID_HTML = fs.readFileSync(path.join(__dirname, 'home_s_ausstattung_mitSpezialCss.html'), 'utf8');
} catch (e) { console.warn("home_s_ausstattung_mitSpezialCss.html nicht gefunden."); }

try {
  REVIEWS_SECTION_HTML = fs.readFileSync(path.join(__dirname, 'home_s_bewertungen_mitSpezialCss.html'), 'utf8');
} catch (e) { console.warn("home_s_bewertungen_mitSpezialCss.html nicht gefunden."); }

function optimizeImageUrl(url, width = 600) {
  if (!url) return 'https://via.placeholder.com/600x400?text=Bild+nicht+verf%C3%BCgbar';
  if (url.includes('googleusercontent.com') && !url.includes('=w')) {
    return `${url}=w${width}-h400-c`;
  }
  return url;
}

// Kopf-Foto der Infoseiten (Startseite seit 18.12. abends ohne Foto): helles Schlafzimmer mit Einzelbetten der Wohnung KF6
// (Pforzheim, Bertholdstraße); fehlt es im Sheet, das erste KF6-Bild
const START_FOTO_ID = '1DGSXuffx96ZB_bAGkeLTakKQ9TW_Hx6m';
function startseiteFotoUrl(apartments) {
  // über den Pfad a/kf6 suchen – der Name im Sheet lautet „Pforzheim KF F6“, nicht „KF6“ (deshalb fehlte das Foto live)
  const kf6 = apartments.find(a => String(a.Apartment || a.apartmentPath || a.apartment || '').replace(/^\/+|\/+$/g, '').toLowerCase() === 'a/kf6');
  const bilder = kf6 ? parseImages(kf6.images) : [];
  const url = bilder.find(b => b.includes(START_FOTO_ID)) || bilder[0] || '';
  if (!url || url.includes('placeholder')) return '';
  return url.includes('googleusercontent.com') && !url.includes('=w') ? `${url}=w1600` : url;
}

function parseImages(rawImages) {
  let images = rawImages;
  if (typeof images === 'string') {
    try { images = JSON.parse(images); } 
    catch (e) { images = images.split(',').map(s => s.trim()); }
  }

  if (Array.isArray(images)) {
    images = images
      .map(img => (typeof img === 'string' ? img.trim() : ''))
      .filter(img => img.length > 0 && /^https?:\/\//i.test(img))
      .map(img => fotoEigen(img, FOTOS_DA));
  } else {
    images = [];
  }

  if (images.length === 0) {
    images = ['https://via.placeholder.com/600x400?text=Apartment+L8+Street'];
  }
  return images;
}

// Kurzformen/Tippfehler aus dem Sheet -> richtiger Ort (Schlüssel wie stadtSchluessel)
const STANDORT_ALIAS = {
  niefern: 'Niefern-Öschelbronn',
  teubingen: 'Tübingen',
  vaihingen: 'Vaihingen an der Enz',
  st: 'St. Leon-Rot',
  stleonrot: 'St. Leon-Rot',
  sanktleonrot: 'St. Leon-Rot',
  stuttgartsued: 'Stuttgart-Süd'
};

function standortName(name) {
  return STANDORT_ALIAS[stadtSchluessel(name)] || String(name).trim();
}

function parseApartmentRegions(apt) {
  const rawW = apt.regions || apt.city || "";
  if (!rawW) return { regionList: [], rohNamen: [] };

  const rohNamen = rawW.replace(/[()]/g, '').split(',').map(s => s.trim()).filter(Boolean);
  return { regionList: rohNamen.map(standortName), rohNamen };
}

// Ort -> Schlüssel/URL: Umlaute wie ae/oe/ue/ss, damit „Mühlacker“ und „Muehlacker“ ein Standort sind
function stadtSchluessel(name) {
  return String(name).toLowerCase().trim()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]/g, '');
}

// Anzeige-Name je Standort: die Schreibweise mit Umlaut gewinnt
function bessererStadtName(bisher, neu) {
  if (!bisher) return neu;
  return /[äöüß]/i.test(neu) && !/[äöüß]/i.test(bisher) ? neu : bisher;
}

// Preis pro Person = Nachtpreis ÷ echte Bettenzahl, auf volle Euro abgerundet (Inhaber 18.12., z. B. 89 € / 6 = „14“); ohne Bettenzahl im Sheet leer (nicht raten)
function preisProPerson(apt, price) {
  const betten = Number(apt.beds || apt.Betten);
  const preis = Number(String(price).replace(',', '.'));
  if (!(betten >= 2) || !(preis > 0)) return '';
  return String(Math.floor(preis / betten));
}

const STADTSEITE_ZUERST = 12; // teilbar durch 2, 3 und 4 Spalten – keine einzelne Kachel in der letzten Zeile

// Eine Wohnungskachel (Stadtseite und Startseite)
function wohnungsKarteHtml(apt, info, ortName, index) {
  const title = apt.title || apt.Title || 'Monteurwohnung';
  const bedrooms = apt.bedrooms || apt.Schlafzimmer || '';
  const beds = apt.beds || apt.Betten || '';
  const price = apt.pricePerNight || apt.Preis || '49';
  const proPerson = preisProPerson(apt, price);
  const preisHtml = proPerson
    ? `<p class="l8-karte-preis">ab ${proPerson} € <small>pro Person/Nacht</small></p>
            <p class="l8-karte-preis-klein">Ganze Wohnung ab ${price} € pro Nacht</p>`
    : `<p class="l8-karte-preis">ab ${price} € <small>pro Nacht</small></p>`;
  const cleanPath = (apt.Apartment || apt.apartmentPath || apt.apartment || '').toString().replace(/^\/+|\/+$/g, '').trim();
  const addressDisplay = apt.isAnonymous
    ? `${apt.city || ortName} <br><small style="color:var(--pico-muted-color);">🔒 Genaue Adresse nach Buchung</small>`
    : apt.displayAddress;
  const firstImg = optimizeImageUrl(titelfotoWaehle(cleanPath, parseImages(apt.images)), 600);
  const loadingAttr = index === 0 ? 'fetchpriority="high"' : 'loading="lazy"';
  const badgeHtml = info.isDirectlyAvailable ? `<span class="badge badge-success">Sofort verfügbar</span>`
    : info.availableFromDate ? `<span class="badge badge-warning">Frei ab: ${info.availableFromDate}</span>`
    : `<span class="badge badge-danger">Dauerhaft belegt</span>`;

  return `
        <article class="apt-card">
          <img src="${firstImg}" alt="${title}" ${loadingAttr} onerror="this.onerror=null;this.src='https://via.placeholder.com/600x400?text=Bild+nicht+verf%C3%BCgbar';">
          ${badgeHtml}
          <div class="apt-card-content">
            <h4><a href="/${cleanPath}/" class="l8-karte-link">${title}</a></h4>
            <p class="l8-karte-adresse">${addressDisplay}</p>
            ${kartenFaktenHtml(beds, bedrooms)}
            ${preisHtml}
            <span class="l8-karte-details" aria-hidden="true">Details ansehen ›</span>
          </div>
        </article>
      `;
}

// Startseite: die ersten 4 freien Wohnungen eines Standorts (Reihenfolge wie Stadtseite) – genau eine Zeile am Desktop
function startseiteKachelnHtml(region, availMap) {
  if (!region) return '';
  const frei = region.list.filter(item => {
    const info = availMap[item.apt.internalTitle] || {};
    return info.isDirectlyAvailable || info.availableFromDate;
  }).slice(0, region.max || 4); // zusammengelegte Region: bis 8 zum Wischen, ab Tablet zeigt das CSS die ersten 4
  if (frei.length === 0) return '';
  return `<div class="kachel-reihe">${frei.map(item => wohnungsKarteHtml(item.apt, availMap[item.apt.internalTitle] || {}, region.name, 1)).join('')}</div>`;
}

// Frühere Adressen (vor Umlaut-/Kurzform-Bereinigung, z. B. /mhlacker/, /niefern/) -> neue Stadtseite
function merkeAlteAdressen(rohNamen, alteAdressen) {
  rohNamen.forEach(roh => {
    const alt = roh.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
    const neu = stadtSchluessel(standortName(roh));
    if (alt && neu && alt !== neu) alteAdressen[alt] = neu;
  });
}

// Weiterleitungsseite, damit alte Links und Lesezeichen nicht ins Leere laufen
function schreibeWeiterleitung(alt, neu, titel) {
  const ziel = neu ? `/${neu}/` : '/';
  const dir = path.join(process.cwd(), alt);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), `<!DOCTYPE html>
<html lang="de" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script>location.replace('${ziel}' + location.search + location.hash);</script>
  <noscript><meta http-equiv="refresh" content="0; url=${ziel}"></noscript>
  <meta name="robots" content="noindex">
  <link rel="canonical" href="${HAUPTADRESSE}${ziel}">
  <title>${titel} | L8 Street</title>
  ${FAVICON_HTML}
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.slate.min.css">
  <style>${SHARED_CSS}</style>
</head>
<body>
  ${HEADER_HTML}
  <main class="container"><p>Weiter zu <a href="${ziel}">${titel}</a> …</p></main>
  ${FOOTER_HTML}
</body>
</html>`);
}

function parseGermanDateStr(dateStr) {
  if (!dateStr) return 9999999999999;
  const parts = dateStr.split('.');
  if (parts.length === 3) {
    return new Date(parts[2], parts[1] - 1, parts[0]).getTime();
  }
  return 9999999999999;
}

async function buildSite() {
  console.log("Hole Daten aus Google Sheet...");
  const response = await fetch(`${API_URL}?action=getAllApartments`);
  const apartments = await response.json();

  if (!Array.isArray(apartments)) {
    console.error("Ungültige Daten empfangen:", apartments);
    return;
  }

  console.log(`${apartments.length} Apartments gefunden.`);

  console.log("Hole Verfügbarkeiten...");
  const allInternalTitles = apartments.map(a => a.internalTitle).filter(Boolean);
  let availMap = {};
  try {
    const param = encodeURIComponent(allInternalTitles.join(','));
    const availRes = await fetch(`${API_URL}?action=getAvailability&ids=${param}`);
    availMap = await availRes.json();
  } catch (err) {
    console.warn("Konnte Verfügbarkeiten nicht abrufen:", err);
  }

  const belegung = await belegungLies(); // 08.1 'cal' -> graue Tage im Buchungskalender
  const baeder = await baederLies(); // 08.1 'M' -> Feld „Bäder“ auf der Wohnungsseite
  const heute = process.env.L8_HEUTE || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
  const kiEintraege = []; // -> /llms.txt
  const wohnungspfade = []; // alle gebauten Wohnungsseiten, auch ohne Ort
  const wohnungsSeiten = []; // fertige Wohnungsseiten, geschrieben nach der Schleife
  // Nur auf eine Stadtseite verlinken, die es auch gibt (Stadtseiten entstehen aus regions bzw. city)
  const stadtSeiten = new Map(); // Schlüssel -> Name (Spalte W)
  apartments.forEach(a => parseApartmentRegions(a).regionList.forEach(n => {
    const k = stadtSchluessel(n);
    if (k) stadtSeiten.set(k, stadtSeiten.has(k) ? bessererStadtName(stadtSeiten.get(k), n) : n);
  }));
  FOOTER_HTML = startseiteFussHtml(FOOTER_HTML, stadtSeiten, new Date().getFullYear());

  // 1. APARTMENT-DETAILSEITEN GENERIEREN (/a/...) (Favicon-Stelle 1)
  apartments.forEach(apt => {
    const rawPath = apt.Apartment || apt.apartmentPath || apt.apartment || "";
    if (!rawPath) return;

    const cleanPath = rawPath.toString().replace(/^\/+|\/+$/g, '').trim(); 
    if (!cleanPath) return;

    wohnungspfade.push(cleanPath);
    const dir = path.join(process.cwd(), cleanPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const title = apt.title || apt.Title || 'Monteurwohnung';
    const city = apt.city || '';
    
    const fullAddress = apt.isAnonymous 
      ? `${city} <br><small style="color:var(--pico-muted-color);">🔒 Genaue Adresse erhalten Sie automatisch nach der Buchung.</small>`
      : apt.displayAddress;

    // Ohne Angabe im Sheet leer lassen (nicht raten) – die Seite blendet die Zeile dann aus
    const bedrooms = apt.bedrooms || apt.Schlafzimmer || '';
    const beds = apt.beds || apt.Betten || '';
    const price = apt.pricePerNight || apt.Preis || '49';
    const description = apt.description || '';
    const aptCode = apt.code || cleanPath.replace(/^a\//, '');

    const images = parseImages(apt.images);
    const placeholderImg = 'https://via.placeholder.com/600x400?text=Bild+nicht+verf%C3%BCgbar';

    let galleryItemsHtml = '';
    images.slice(0, 5).forEach((imgUrl, index) => {
      const optUrl = optimizeImageUrl(imgUrl, 800);
      const loadingAttr = index === 0 ? 'fetchpriority="high"' : 'loading="lazy"';
      galleryItemsHtml += `<img src="${optUrl}" class="gallery-grid-item" onclick="openLightbox(${index})" alt="${title}" ${loadingAttr} onerror="this.onerror=null;this.src='${placeholderImg}';">`;
    });

    const belegt = belegung[String(apt.internalTitle || '').trim().toLowerCase()] || [];
    const zeitraeume = kiFreieZeitraeume(belegt, availMap[apt.internalTitle], heute);
    const freiText = kiFreiText(zeitraeume); // alle Zeiträume -> /llms.txt
    const freiAb = kiFreiAbText(zeitraeume); // Seite + Suchmaschinen-Beschreibung: nur „Frei ab …“
    const stadt = city ? standortName(city) : '';
    const stadtKey = stadt && stadtSeiten.has(stadtSchluessel(stadt)) ? stadtSchluessel(stadt) : '';
    const proPerson = preisProPerson(apt, price);
    const htmlContent = renderApartmentHtml({
      title, fullAddress, bedrooms, beds, bathrooms: baeder[String(apt.internalTitle || '').trim().toLowerCase()] || '', price, proPerson, description, aptCode,
      galleryItemsHtml, images, SHARED_CSS, HEADER_HTML, FOOTER_HTML, API_URL, FAVICON_HTML, BEWERTUNG_KLEIN_HTML,
      belegt, pfad: cleanPath, preisBekannt: !!(apt.pricePerNight || apt.Preis), freiText: freiAb, anfragePfad: kiAnfragePfad(stadtKey)
    });
    if (stadt) kiEintraege.push({ titel: title, stadt, stadtKey, pfad: cleanPath, preis: apt.pricePerNight || apt.Preis || '', proPerson, zimmer: apt.bedrooms || apt.Schlafzimmer || '', betten: apt.beds || apt.Betten || '', freiText, zeitraeume, ortKey: stadtSchluessel(stadt), bild: images[0] ? optimizeImageUrl(images[0], 400) : '' }); // ohne Ersatzwerte – nicht raten

    const jsonLd = seoWohnungJsonLd({ title, pfad: cleanPath, city,
      price, beds: apt.beds || apt.Betten, bedrooms, images: images.map(u => fotoAbsolut(optimizeImageUrl(u, 800))), freiText: freiAb });
    wohnungsSeiten.push({ datei: path.join(dir, 'index.html'), html: seoFuegeEin(htmlContent, jsonLd), pfad: cleanPath });
  });
  // Erst jetzt schreiben: „Wunschtermin hier belegt?“ braucht die Verfügbarkeit aller Wohnungen im Ort (wohnung_alternativen.js)
  wohnungsSeiten.forEach(s => fs.writeFileSync(s.datei, s.html.split(ALTERNATIVEN_PLATZ).join(alternativenHtml(kiEintraege, s.pfad, heute))));

  // 2. REGIONEN-LANDINGPAGES GENERIEREN (Favicon-Stelle 2)
  const regionsMap = {};
  const alteAdressen = {};

  apartments.forEach(apt => {
    const { regionList, rohNamen } = parseApartmentRegions(apt);
    merkeAlteAdressen(rohNamen, alteAdressen);
    if (regionList.length === 0) return;

    regionList.forEach((regName, idx) => {
      const cleanKey = stadtSchluessel(regName);
      if (!cleanKey) return;

      if (!regionsMap[cleanKey]) {
        regionsMap[cleanKey] = { name: regName, list: [] };
      }
      regionsMap[cleanKey].name = bessererStadtName(regionsMap[cleanKey].name, regName);
      if (regionsMap[cleanKey].list.some(item => item.apt === apt)) return; // gleiche Wohnung, zweite Schreibweise

      regionsMap[cleanKey].list.push({
        apt: apt,
        distanceIndex: idx
      });
    });
  });

  Object.keys(regionsMap).forEach(regionKey => {
    const regionData = regionsMap[regionKey];
    const regionDir = path.join(process.cwd(), regionKey);
    if (!fs.existsSync(regionDir)) fs.mkdirSync(regionDir, { recursive: true });

    regionData.list.sort((itemA, itemB) => {
      const aptA = itemA.apt;
      const aptB = itemB.apt;
      const infoA = availMap[aptA.internalTitle] || {};
      const infoB = availMap[aptB.internalTitle] || {};

      const scoreA = infoA.isDirectlyAvailable ? 3 : (infoA.availableFromDate ? 2 : 1);
      const scoreB = infoB.isDirectlyAvailable ? 3 : (infoB.availableFromDate ? 2 : 1);

      if (scoreB !== scoreA) return scoreB - scoreA;

      if (scoreA === 2 && scoreB === 2) {
        const timeA = parseGermanDateStr(infoA.availableFromDate);
        const timeB = parseGermanDateStr(infoB.availableFromDate);
        if (timeA !== timeB) return timeA - timeB;
      }

      if (itemA.distanceIndex !== itemB.distanceIndex) return itemA.distanceIndex - itemB.distanceIndex;
      return (aptA.ranking || 999) - (aptB.ranking || 999);
    });

    const staedte = Object.values(regionsMap).map(r => r.name).sort((a, b) => a.localeCompare(b, 'de'));
    let cardsHtml = '';
    regionData.list.forEach((item, index) => {
      cardsHtml += wohnungsKarteHtml(item.apt, availMap[item.apt.internalTitle] || {}, regionData.name, index);
    });

    const mehr = regionData.list.length - STADTSEITE_ZUERST; // Inhaber 17.12.: lange Stadtseiten (Pforzheim 34) kürzen, Rest per Knopf

    const cityHtmlContent = `<!DOCTYPE html>
<html lang="de" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Monteurwohnungen in ${regionData.name} | L8 Street</title>
  <link rel="canonical" href="${HAUPTADRESSE}/${regionKey}/">
  ${FAVICON_HTML}
  <meta name="description" content="Monteurunterkünfte & Monteurwohnungen in ${regionData.name} mieten. Eigene Küche, Bad, WLAN & Waschmaschine inklusive. Jetzt Verfügbarkeit prüfen & buchen.">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.slate.min.css">
  <style>${SHARED_CSS}</style>
</head>
<body>
  ${HEADER_HTML}
  <main class="container">
    <div style="margin-bottom: 2rem;">
      <h1 style="margin-bottom: 0.5rem; font-size: 2rem; font-weight: 700;">Monteurwohnungen in ${regionData.name}</h1>
      ${BEWERTUNG_KLEIN_HTML}
      <p style="color: var(--pico-muted-color); font-size: 1.05rem; margin-bottom: 0.8rem;">
        Voll ausgestattete Unterkünfte für Handwerker & Teams direkt in ${regionData.name} und Umgebung.
      </p>
      <div class="trust-badges">
        <div class="trust-item"><span>✓</span> <strong>Eigene Küche & Bad</strong> (Keine geteilten Bereiche)</div>
        <div class="trust-item"><span>✓</span> <strong>Kostenloses WLAN & Waschmaschine</strong></div>
        <div class="trust-item"><span>✓</span> <strong>Rechnung mit ausgewiesener MwSt.</strong></div>
      </div>
      <a href="#angebot" role="button" class="outline" style="margin-top: 0.8rem;">Angebot anfordern</a>
    </div>
    <div class="catalog-grid${mehr > 0 ? ' l8-gekuerzt' : ''}" id="l8-wohnungen">${cardsHtml}</div>
    ${mehr > 0 ? `<button type="button" class="outline l8-mehr" onclick="document.getElementById('l8-wohnungen').classList.remove('l8-gekuerzt'); this.remove();">Weitere ${mehr} Wohnungen anzeigen</button>` : ''}
    ${anfrageFormularHtml(staedte, regionData.name)}
  </main>
  ${FOOTER_HTML}
</body>
</html>`;

    fs.writeFileSync(path.join(regionDir, 'index.html'), cityHtmlContent);
  });

  Object.entries(alteAdressen)
    .filter(([alt, neu]) => !regionsMap[alt] && regionsMap[neu])
    .forEach(([alt, neu]) => schreibeWeiterleitung(alt, neu, `Monteurwohnungen in ${regionsMap[neu].name}`));
  // Alte Wix-Adressen (Umzug, Inhaber 23.12.); eine Stadtseite mit gleichem Namen hat Vorrang
  umzugWege(wohnungspfade, regionsMap)
    .filter(([alt]) => !regionsMap[alt])
    .forEach(([alt, neu, titel]) => schreibeWeiterleitung(alt, neu, titel));

  // 3. HAUPT-STARTSEITE GENERIEREN (/index.html) (Favicon-Stelle 3)
  const homepageClustersHtml = startseiteOrteHtml(regionsMap, region => startseiteKachelnHtml(region, availMap));

  const homepageContent = `<!DOCTYPE html>
<html lang="de" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Monteurwohnungen L8 Street</title>
  <link rel="canonical" href="${HAUPTADRESSE}/">
  ${ADRESSE_BESTAETIGUNG_HTML}
  ${FAVICON_HTML}
  <meta name="description" content="Mieten Sie voll ausgestattete Monteurwohnungen & Monteurunterkünfte in über 20 Städten. Inklusive Küche, Bad, WLAN & Parkmöglichkeiten.">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.slate.min.css">
  <style>
    ${SHARED_CSS}
  </style>
</head>
<body>
  ${HEADER_HTML}
  <main class="container">
    <div class="l8-oben">
    <div class="l8-held">
      <h1 class="l8-titel">Monteurwohnungen für Firmen &amp; Teams</h1>
      ${bewertungFestHtml('#bewertungen')}
    </div>

    ${anfrageFormularHtml(Object.values(regionsMap).map(r => r.name).sort((a, b) => a.localeCompare(b, 'de')), '')}
    </div>

    ${FEATURE_GRID_HTML}

    ${REVIEWS_SECTION_HTML}

    <h2 style="font-size: 1.5rem; margin: 1rem 0 1.25rem;">Freie Wohnungen nach Standort</h2>
    <div class="clusters-container">
      ${homepageClustersHtml}
    </div>
  </main>
  ${FOOTER_HTML}

</body>
</html>`;

  fs.writeFileSync(path.join(process.cwd(), 'index.html'), homepageContent);

  // 4. RECHTLICHE SEITEN (Favicon-Stelle 4)
  const generateLegalPage = (folderName, titleStr, bodyHtml) => {
    const legalDir = path.join(process.cwd(), folderName);
    if (!fs.existsSync(legalDir)) fs.mkdirSync(legalDir, { recursive: true });

    const fullHtml = `<!DOCTYPE html>
<html lang="de" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${titleStr} | L8 Street</title>
  <link rel="canonical" href="${HAUPTADRESSE}/${folderName}/">
  ${FAVICON_HTML}
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.slate.min.css">
  <style>
    ${SHARED_CSS}
    .legal-content { background: transparent; box-shadow: none; padding: 0; line-height: 1.6; } /* Inhaber 18.12.: kein Kasten (wirkte wie Pop-up) */
    .legal-content h1 { font-size: 1.8rem; margin-bottom: 1rem; border-bottom: 2px solid var(--pico-border-color); padding-bottom: 0.5rem; }
    .legal-content h2 { font-size: 1.3rem; margin-top: 1.8rem; margin-bottom: 0.5rem; }
    .legal-content p, .legal-content li { font-size: 0.95rem; color: var(--pico-color); }
    .legal-content ol, .legal-content ul { padding-left: 1.2rem; }
  </style>
</head>
<body>
  ${HEADER_HTML}
  <main class="container">
    <article class="legal-content">
      ${bodyHtml}
    </article>
  </main>
  ${FOOTER_HTML}
</body>
</html>`;
    fs.writeFileSync(path.join(legalDir, 'index.html'), fullHtml);
  };

  generateLegalPage('impressum', 'Impressum', IMPRESSUM_BODY);
  generateLegalPage('agb', 'AGB - Allgemeine Geschäftsbedingungen', AGB_BODY);
  generateLegalPage('datenschutz', 'Datenschutzerklärung', DATENSCHUTZ_BODY);
  if (PAUSCHALEN_BODY) generateLegalPage('pauschalen', 'Pauschalen', PAUSCHALEN_BODY); // Preisliste zu den AGB, Punkt Haftung (bisher Wix)
  // Seiten, die es nur auf Wix gab (Umzug, Inhaber 25.12.): gleicher Text, gleiche Adresse, weiter ohne Google-Freigabe
  UMZUG_SEITEN_WIX.forEach(seite => { generateLegalPage(seite.ordner, seite.titel, seite.html); umzugOhneGoogle(path.join(process.cwd(), seite.ordner, 'index.html')); });
  fs.writeFileSync(path.join(process.cwd(), '404.html'), umzugFehlerseiteHtml({ FAVICON_HTML, SHARED_CSS, HEADER_HTML, FOOTER_HTML }));
  // Foto für den Kopf der Infoseiten: wie Startseite (KF6), sonst erstes echtes Wohnungsfoto
  const ersatzFoto = apartments.map(a => parseImages(a.images)[0] || '').find(u => u && !u.includes('placeholder')) || '';
  const infoFoto = startseiteFotoUrl(apartments) || (ersatzFoto.includes('googleusercontent.com') && !ersatzFoto.includes('=w') ? `${ersatzFoto}=w1600` : ersatzFoto);
  INFO_SEITEN.forEach(seite => generateLegalPage(seite.ordner, seite.titel, infoSeiteHtml(seite, infoFoto))); // Inhaber 18.12.: kurze Infoseiten

  // Kundenportal (Inhaber 20.12.): eigene Seite, Daten live vom Dienst portal-dienst
  fs.mkdirSync(path.join(process.cwd(), 'portal'), { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), 'portal', 'index.html'), portalSeiteHtml({ HEADER_HTML, FOOTER_HTML, FAVICON_HTML, SHARED_CSS }));
  seoSchreibeSitemap(process.cwd());
  kiSchreibeLlmsTxt(process.cwd(), kiEintraege, heute);
  kiSchreibeWohnungenJson(process.cwd(), kiEintraege, heute);
  kiSchreibeOpenApi(process.cwd());
  console.log("Startseite, Detailseiten, Stadtpages, Legal-Pages und Sitemap erfolgreich generiert!");
}

buildSite();
