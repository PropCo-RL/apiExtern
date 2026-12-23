// =================================================================
// „WUNSCHTERMIN HIER BELEGT?“ (Inhaber 23.12.): Ist eine Wohnung nicht durchgehend frei, zeigt ihre Seite zwischen Preis-Kasten und
// Buchungsformular bis zu zwei andere Wohnungen im selben Ort – mit Foto, Betten/Zimmer, Preis und „Sofort frei“ / „Frei ab <Datum>“.
// Keine Sackgasse: der Kunde bleibt auf der Seite, statt zurück zur Suche zu gehen (Baymard/NN-g: Alternativen bei „nicht verfügbar“).
// Nichts raten: nur derselbe Ort (Schreibweisen zusammengeführt), Preis nur mit Nachtpreis aus dem Sheet, nur Wohnungen mit bekannter Verfügbarkeit (keine dauerhaft belegten, keine ohne Angabe);
// ohne Vorschlag kein Kasten. Wird beim Bau erzeugt (kein Browser-Skript); Reihenfolge: früheste Verfügbarkeit, dann Preis.
// Getestet in pruefungen/web_alltag.mjs (Fall 7c).
// =================================================================
const ALTERNATIVEN_HOECHSTENS = 2;

const ALTERNATIVEN_CSS = `
    .l8-alt { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.1rem; margin: 1.5rem 0 0; }
    .l8-alt h3 { font-size: 1.1rem; margin: 0 0 .2rem; color: #1e293b; }
    .l8-alt-text { font-size: .9rem; color: var(--pico-muted-color); margin: 0 0 .4rem; }
    .l8-alt-karte { display: flex; gap: .9rem; align-items: center; padding: .7rem 0; border-top: 1px solid #e2e8f0; text-decoration: none; color: #1e293b; }
    .l8-alt-karte img { width: 92px; height: 70px; object-fit: cover; border-radius: 10px; flex: none; background: #e2e8f0; }
    .l8-alt-karte strong { display: block; font-size: .95rem; }
    .l8-alt-karte span { display: block; font-size: .85rem; color: var(--pico-muted-color); }
    .l8-alt-karte .l8-alt-preis { color: #1e293b; font-weight: 600; }
    .l8-alt-karte .l8-alt-frei { color: #15803d; font-weight: 600; }
    .l8-alt-alle { display: block; text-align: center; margin: .5rem 0 0; padding: .7rem; border: 1px solid var(--pico-primary); border-radius: 10px; text-decoration: none; }`;

function altSicher(text) {
  return String(text == null ? '' : text).replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
}

function altDeutsch(iso) { return iso.split('-').reverse().join('.'); }

// Zahl aus dem Sheet, auch mit deutschem Komma („90,50“); keine Zahl -> 0
function altZahl(wert) { return Number(String(wert == null ? '' : wert).replace(',', '.')) || 0; }

// Braucht die Seite den Kasten? Ja, wenn die Wohnung nicht ab heute durchgehend frei ist (oder die Verfügbarkeit fehlt).
function alternativenNoetig(zeitraeume, heute) {
  if (!zeitraeume || !zeitraeume.length) return true;
  return zeitraeume[0][0] > heute || zeitraeume.length > 1 || zeitraeume[0][1] !== '';
}

// eintraege: { pfad, stadt, zeitraeume, preis, ... } aller Wohnungen -> höchstens zwei andere im selben Ort, früheste zuerst
function alternativenWaehle(eintraege, pfad, heute) {
  const selbst = eintraege.find(e => e.pfad === pfad);
  if (!selbst || !selbst.stadt || !alternativenNoetig(selbst.zeitraeume, heute)) return [];
  const ab = e => (e.zeitraeume[0][0] > heute ? e.zeitraeume[0][0] : heute);
  const ort = e => e.ortKey || e.stadt; // ortKey führt Schreibweisen zusammen („Mühlacker“ / „Muehlacker“)
  const preis = e => altZahl(e.preis) || Infinity; // ohne Preis ans Ende
  return eintraege
    .filter(e => e.pfad !== pfad && ort(e) === ort(selbst) && e.zeitraeume && e.zeitraeume.length)
    .sort((a, b) => (ab(a) < ab(b) ? -1 : ab(a) > ab(b) ? 1 : preis(a) === preis(b) ? 0 : preis(a) < preis(b) ? -1 : 1))
    .slice(0, ALTERNATIVEN_HOECHSTENS)
    .map(e => ({ ...e, freiAb: ab(e) > heute ? ab(e) : '' }));
}

function alternativeKarteHtml(e) {
  const betten = altZahl(e.betten), zimmer = altZahl(e.zimmer);
  const fakten = [betten ? `${betten} ${betten === 1 ? 'Bett' : 'Betten'}` : '', zimmer ? `${String(zimmer).replace('.', ',')} Zimmer` : ''].filter(Boolean).join(' · ');
  // Preis nur mit echtem Nachtpreis aus dem Sheet (proPerson kann sonst aus einem Ersatzwert stammen)
  const preis = !altZahl(e.preis) ? '' : e.proPerson ? `ab ${e.proPerson} € pro Person/Nacht` : `ab ${e.preis} € pro Nacht`;
  const ganz = altZahl(e.preis) && e.proPerson ? `Ganze Wohnung ab ${e.preis} € pro Nacht` : ''; // Design-Standard: zweite Preiszeile
  const frei = e.freiAb ? `Frei ab ${altDeutsch(e.freiAb)}` : 'Sofort frei';
  const bild = e.bild ? `<img src="${altSicher(e.bild)}" alt="${altSicher(e.titel)}" loading="lazy" width="92" height="70">` : '';
  return `
          <a class="l8-alt-karte" href="/${altSicher(e.pfad)}/">${bild}
            <div><strong>${altSicher(e.titel)}</strong>${fakten ? `<span>${altSicher(fakten)}</span>` : ''}${preis ? `<span class="l8-alt-preis">${altSicher(preis)}</span>` : ''}${ganz ? `<span>${altSicher(ganz)}</span>` : ''}<span class="l8-alt-frei">${frei}</span></div>
          </a>`;
}

// -> HTML des Kastens oder '' (keine Vorschläge)
function alternativenHtml(eintraege, pfad, heute) {
  const liste = alternativenWaehle(eintraege, pfad, heute);
  if (!liste.length) return '';
  const stadt = liste[0].stadt, stadtKey = liste[0].stadtKey;
  const alle = stadtKey ? `
          <a class="l8-alt-alle" href="/${altSicher(stadtKey)}/">Alle Wohnungen in ${altSicher(stadt)}</a>` : '';
  return `
        <section class="l8-alt" aria-label="Weitere Wohnungen in ${altSicher(stadt)}">
          <h3>Wunschtermin hier belegt?</h3>
          <p class="l8-alt-text">Weitere Wohnungen in ${altSicher(stadt)}:</p>${liste.map(alternativeKarteHtml).join('')}${alle}
        </section>`;
}

const ALTERNATIVEN_PLATZ = '<!-- L8-ALTERNATIVEN -->';

module.exports = { ALTERNATIVEN_CSS, ALTERNATIVEN_PLATZ, alternativenNoetig, alternativenWaehle, alternativenHtml };
