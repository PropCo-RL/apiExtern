// =================================================================
// WOHNUNG-ANSICHT (Inhaber 23.12., Entwurf 3): Felder mit Zahlen (Betten, Zimmer, Küche, Bäder), Ausstattung als kurze
// Häkchen-Liste, Foto-Zähler und feste Leiste unten am Handy (Preis, „Frei …“, „Zeitraum wählen“).
// Nichts raten: ein Feld erscheint nur mit Angabe aus dem Sheet. Das Buchungsformular bleibt unverändert.
// Aufruf aus generate.js (Kachel) und apartment_template.js (Wohnungsseite).
// =================================================================
const AUSSTATTUNG_KURZ = ['Nur Einzelbetten', 'Küche voll ausgestattet', 'Eigenes Bad', 'Smart TV', 'WLAN gratis', 'Waschmaschine gratis', 'Parkmöglichkeiten'];
const HAKEN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Zahl wie im Sheet, deutsches Komma („2.5“ -> „2,5“); leer/0 -> ''
function ansichtZahl(wert) {
  const zahl = Number(String(wert == null ? '' : wert).replace(',', '.'));
  return zahl > 0 ? String(zahl).replace('.', ',') : '';
}

function ansichtFeld(wert, einzahl, mehrzahl) {
  const zahl = ansichtZahl(wert);
  return zahl ? `<div><b>${zahl}</b> ${zahl === '1' ? einzahl : mehrzahl}</div>` : '';
}

// Kachel (Start- und Stadtseite): „8 Betten | 4 Zimmer“ als zwei Felder; ohne Angabe im Sheet keine Zeile
function kartenFaktenHtml(beds, bedrooms) {
  const felder = ansichtFeld(beds, 'Bett', 'Betten') + ansichtFeld(bedrooms, 'Zimmer', 'Zimmer');
  return felder ? `<div class="l8-karte-fakten">${felder}</div>` : '';
}

// Wohnungsseite: Einzelbetten · Schlafzimmer · 1 Küche · Bäder (Bäder nur, wenn das Sheet sie liefert)
function wohnungFaktenHtml({ beds, bedrooms, bathrooms }) {
  const zimmer = ansichtFeld(beds, 'Einzelbett', 'Einzelbetten') + ansichtFeld(bedrooms, 'Schlafzimmer', 'Schlafzimmer');
  const bad = ansichtFeld(bathrooms, 'Bad', 'Bäder');
  if (!zimmer && !bad) return '';
  return `<div class="l8-fakten">${zimmer}<div><b>1</b> Küche</div>${bad}</div>`;
}

function wohnungAusstattungHtml() {
  return `<div class="l8-ausstattung">${AUSSTATTUNG_KURZ.map(a => `<div>${HAKEN_SVG}${a}</div>`).join('')}</div>`;
}

// Feste Leiste (nur Handy, zuerst verborgen – das Skript zeigt sie, solange Preis-Kasten und Formular nicht im Bild sind);
// von mehreren freien Zeiten nur die erste (eine Zeile), alle stehen im Preis-Kasten
function wohnungLeisteHtml({ proPerson, price, freiText }) {
  const preis = proPerson ? `<b>ab ${proPerson} €</b> <small>pro Person/Nacht</small>` : `<b>ab ${price} €</b> <small>pro Nacht</small>`;
  return `<div id="l8-leiste" class="l8-leiste" hidden>
    <div>${preis}${freiText ? `<span>${String(freiText).split(',')[0]}</span>` : ''}</div>
    <a href="#booking-form" role="button">Zeitraum wählen</a>
  </div>${LEISTE_SKRIPT}`;
}

const LEISTE_SKRIPT = `
  <script>
    function l8ImBild(el) {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.bottom > 80 && r.top < window.innerHeight - 80; // erst „im Bild“, wenn mehr als ein Rand zu sehen ist
    }
    // Leiste nur zeigen, wenn sie hilft: nicht über Preis-Kasten, Formular, offener Tastatur oder dem Cookie-Hinweis
    function l8LeistePruefe() {
      const leiste = document.getElementById('l8-leiste'), banner = document.getElementById('cookie-banner');
      const tippt = /^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
      const verdeckt = l8ImBild(document.getElementById('l8-preis')) || l8ImBild(document.getElementById('booking-form'));
      leiste.hidden = tippt || verdeckt || !!(banner && getComputedStyle(banner).display !== 'none');
    }
    function l8GalerieZaehle() {
      const galerie = document.getElementById('detail-gallery-grid'), zahl = document.getElementById('l8-galerie-zahl');
      if (!galerie || !zahl || !galerie.children.length) return;
      const breite = galerie.children[0].getBoundingClientRect().width || 1;
      zahl.textContent = (Math.min(galerie.children.length, Math.round(galerie.scrollLeft / breite) + 1)) + ' / ' + galerie.children.length;
    }
    ['scroll', 'resize', 'focusin', 'focusout', 'click'].forEach(e => window.addEventListener(e, l8LeistePruefe, { passive: true }));
    document.getElementById('detail-gallery-grid').addEventListener('scroll', l8GalerieZaehle, { passive: true });
    l8LeistePruefe();
  </script>`;

const WOHNUNG_CSS = `
    .l8-galerie { position: relative; }
    .l8-galerie-zahl { display: none; }
    .l8-fakten { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; max-width: 30rem; margin: 0.4rem 0 1.2rem; text-align: center;
      border: 1px solid #e2e8f0; border-radius: 14px; background: var(--pico-card-background-color); }
    .l8-fakten div { padding: 0.7rem 0.2rem; font-size: 0.8rem; line-height: 1.3; color: var(--pico-muted-color); }
    .l8-fakten div + div { border-left: 1px solid #e2e8f0; }
    .l8-fakten b { display: block; font-size: 1.1rem; color: var(--pico-h3-color, #1e293b); }
    .l8-ausstattung { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem 0.5rem; margin: 0 0 1.2rem; font-size: 0.92rem; font-weight: 500; }
    .l8-ausstattung div { display: flex; align-items: center; gap: 0.45rem; }
    .l8-ausstattung svg { width: 1.1rem; height: 1.1rem; color: #16a34a; flex-shrink: 0; }
    #booking-form { scroll-margin-top: 9rem; }
    .l8-leiste { display: none; }
    @media (max-width: 768px) {
      main.container { padding-top: 0 !important; }
      main.container > article { background: none; box-shadow: none; padding: 0; }
      .l8-galerie { margin: 0 -15px; }
      .l8-galerie .gallery-grid { height: 290px; border-radius: 0; gap: 0; margin-bottom: 1rem; }
      .l8-galerie .gallery-grid-item { flex: 0 0 100%; }
      .l8-galerie-zahl:not([hidden]) { display: block; position: absolute; right: 15px; bottom: 12px; padding: 0.2rem 0.65rem; border-radius: 8px;
        background: rgba(15, 23, 42, 0.75); color: #fff; font-size: 0.8rem; font-weight: 600; pointer-events: none; }
      .l8-leiste:not([hidden]) { display: flex; position: fixed; left: 0; right: 0; bottom: 0; z-index: 900; justify-content: space-between; align-items: center; gap: 0.75rem;
        padding: 0.6rem 15px calc(0.6rem + env(safe-area-inset-bottom)); background: var(--pico-card-background-color); border-top: 1px solid #e2e8f0; box-shadow: 0 -2px 10px rgba(30, 41, 59, 0.06); }
      .l8-leiste b { font-size: 1.1rem; }
      .l8-leiste span { display: block; font-size: 0.8rem; font-weight: 600; color: #15803d; }
      .l8-leiste a { margin: 0; padding: 0.7rem 1.1rem; font-weight: 600; white-space: nowrap; }
      .step-item { background: var(--pico-background-color); }
      .l8-fuss { padding-bottom: 5.5rem !important; }
      html { scroll-padding-bottom: 5rem; }
    }
`;

module.exports = { AUSSTATTUNG_KURZ, kartenFaktenHtml, wohnungFaktenHtml, wohnungAusstattungHtml, wohnungLeisteHtml, WOHNUNG_CSS };
