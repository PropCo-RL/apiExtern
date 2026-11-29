// =================================================================
// SEO – Sitemap, robots.txt und maschinenlesbare Angaben (JSON-LD) für a.l8street.com
// Ziel: Suchmaschinen und KI-Suchen (Google, Bing/ChatGPT) finden alle Stadt- und Wohnungsseiten mit Ort und Preis.
// Bewusst OHNE Bewertungs-Markup: Bewertungen stammen von Booking/Google/Airbnb (fremd) – Google erlaubt dafür kein Rating-Markup.
// Aufruf aus generate.js: seoWohnungJsonLd(...) beim Bau der Wohnungsseite, seoSchreibeSitemap(ordner) am Ende.
// =================================================================
const fs = require('fs');
const path = require('path');

const SEO = {
  BASIS: 'https://a.l8street.com',
  TELEFON: '+4917684801295',
  ANBIETER: 'L8 Street GmbH'
};

// Wohnung -> <script type="application/ld+json"> (LodgingBusiness); anonyme Wohnungen nur mit Ort, ohne Straße
function seoWohnungJsonLd({ title, pfad, city, displayAddress, isAnonymous, price, beds, bedrooms, images }) {
  const daten = {
    '@context': 'https://schema.org',
    '@type': 'LodgingBusiness',
    name: title,
    url: `${SEO.BASIS}/${pfad}/`, // gleicher Pfad wie Seite und Sitemap
    telephone: SEO.TELEFON,
    brand: { '@type': 'Organization', name: SEO.ANBIETER },
    address: seoAdresse(city, displayAddress, isAnonymous),
    priceRange: price ? `ab ${price} € pro Nacht` : undefined,
    numberOfRooms: Number(bedrooms) || undefined,
    image: (images || []).slice(0, 3),
    description: `Monteurwohnung in ${city || 'der Region'}${beds ? ` mit ${beds} Betten` : ''}.` // nur Angaben aus dem Sheet
  };
  return `<script type="application/ld+json">${JSON.stringify(daten).replace(/</g, '\\u003c')}</script>`;
}

// „Straße Nr, PLZ Ort“ -> PostalAddress; unklar -> nur Ort
function seoAdresse(city, displayAddress, isAnonymous) {
  const adresse = { '@type': 'PostalAddress', addressLocality: city || undefined, addressCountry: 'DE' };
  const treffer = !isAnonymous && String(displayAddress || '').replace(/<[^>]*>/g, '').match(/^(.+?),\s*(\d{5})\s+(.+)$/);
  if (treffer) Object.assign(adresse, { streetAddress: treffer[1].trim(), postalCode: treffer[2], addressLocality: treffer[3].trim() });
  return adresse;
}

// JSON-LD vor </head> einsetzen
function seoFuegeEin(html, jsonLd) {
  return html.includes('</head>') ? html.replace('</head>', `  ${jsonLd}\n</head>`) : html;
}

// Alle gebauten Seiten (ohne Weiterleitungen) -> sitemap.xml + robots.txt
function seoSchreibeSitemap(ordner) {
  const heute = new Date().toISOString().slice(0, 10);
  const urls = seoFindeSeiten(ordner, ordner).sort();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    urls.map(u => `  <url><loc>${SEO.BASIS}${u}</loc><lastmod>${heute}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(ordner, 'sitemap.xml'), xml);
  fs.writeFileSync(path.join(ordner, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SEO.BASIS}/sitemap.xml\n`);
  return urls;
}

function seoFindeSeiten(wurzel, ordner) {
  return fs.readdirSync(ordner, { withFileTypes: true }).flatMap(e => {
    const p = path.join(ordner, e.name);
    if (e.isDirectory()) return e.name.startsWith('.') || e.name === 'node_modules' ? [] : seoFindeSeiten(wurzel, p);
    if (e.name !== 'index.html' || /http-equiv="refresh"/.test(fs.readFileSync(p, 'utf8'))) return [];
    const rel = path.relative(wurzel, path.dirname(p)).split(path.sep).join('/');
    return [rel ? `/${rel}/` : '/'];
  });
}

module.exports = { seoWohnungJsonLd, seoFuegeEin, seoSchreibeSitemap };
