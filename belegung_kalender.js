// =================================================================
// BELEGUNG + KALENDER (Inhaber 01.12.2026)
// Beim Bau (generate.js, alle 15 Min.) werden die Belegungen aus 08.1 Tab 'cal' gelesen
// (A Wohnung = interner Titel, B Anreise, C Abreise) und je Wohnungsseite fest eingebaut.
// Die Seite zeigt einen Kalender, in dem belegte Nächte grau und nicht wählbar sind –
// ohne zusätzliche Abfrage beim Laden (Geschwindigkeit wie bisher).
// Kann 'cal' nicht gelesen werden, bricht der Bau ab: der letzte Stand mit grauen Tagen bleibt live (Lauf rot).
// =================================================================
const BELEGUNG_KONFIG = {
  sheetId: '1Aq9doxAkEw435bRCpXafayRwdNeaP9LVMU1YwWG7z70', // 08.1 (gleiches Sheet wie getAllApartments)
  bereich: 'cal!A2:C',
  bereichBaeder: 'M!A1:Q', // Kopf „Title“ … „Badezimmer“ (Wohnungsseite: Feld „Bäder“)
  nutzer: 'support@l8street.com',
  scopeLesen: 'https://www.googleapis.com/auth/spreadsheets.readonly',
  scopeDelegation: 'https://www.googleapis.com/auth/spreadsheets' // wie Cloud-Run-Jobs; nur wenn direkter Lesezugriff scheitert
};

// -----------------------------------------------------------------
// 1. BAU: 'cal' lesen und je Wohnung zusammenfassen
// -----------------------------------------------------------------
// Fehler (Zugang, Netz, leeres 'cal') werfen: generate.js bricht ab, die zuletzt veröffentlichte Seite bleibt
async function belegungLies() {
  let zeilen;
  try {
    zeilen = process.env.L8_BELEGUNG_JSON ? JSON.parse(process.env.L8_BELEGUNG_JSON) : await belegungLiesSheet(BELEGUNG_KONFIG.bereich);
  } catch (fehler) {
    throw new Error(`Belegung aus 'cal' nicht lesbar – Bau abgebrochen, alter Stand bleibt live: ${fehler.message}`);
  }
  if (!Array.isArray(zeilen) || zeilen.length === 0) throw new Error("Tab 'cal' ist leer – Bau abgebrochen, alter Stand bleibt live.");
  if (!zeilen.some(z => String(z[0] || '').trim() && belegungIso(z[1]) && belegungIso(z[2]))) {
    throw new Error("Tab 'cal': kein Datum lesbar (Format geändert?) – Bau abgebrochen, alter Stand bleibt live.");
  }
  const karte = belegungBaue(zeilen, process.env.L8_HEUTE || belegungHeute());
  console.log(`Belegung: ${Object.keys(karte).length} Wohnungen mit Buchungen aus 'cal'.`);
  return karte;
}

// Erst direkt als Dienstkonto (nur lesen), sonst über die Delegation wie die Cloud-Run-Jobs
async function belegungLiesSheet(bereich) {
  if (!process.env.GCP_SA_KEY) throw new Error('GCP_SA_KEY fehlt');
  const zugang = JSON.parse(process.env.GCP_SA_KEY);
  try {
    return await belegungLiesMit(zugang, BELEGUNG_KONFIG.scopeLesen, undefined, bereich);
  } catch (fehler) {
    console.log(`Direkter Lesezugriff auf '${bereich}' nicht möglich (${fehler.message}) – versuche Delegation.`);
    return belegungLiesMit(zugang, BELEGUNG_KONFIG.scopeDelegation, BELEGUNG_KONFIG.nutzer, bereich);
  }
}

// Bäder je Wohnung aus 08.1 Tab 'M' (Spalten nach Kopf gesucht) -> { wohnungKlein: '1.5' }.
// Nicht lesbar -> {} mit Warnung: die Seite zeigt dann kein Feld „Bäder“ (nichts raten), der Bau läuft weiter.
async function baederLies() {
  try {
    const zeilen = process.env.L8_BAEDER_JSON ? JSON.parse(process.env.L8_BAEDER_JSON) : await belegungLiesSheet(BELEGUNG_KONFIG.bereichBaeder);
    const kopf = (zeilen[0] || []).map(k => String(k).trim());
    const titel = kopf.indexOf('Title'), bad = kopf.indexOf('Badezimmer');
    if (titel < 0 || bad < 0) throw new Error('Kopf „Title“/„Badezimmer“ fehlt');
    const karte = {};
    zeilen.slice(1).forEach(z => { if (String(z[titel] || '').trim()) karte[String(z[titel]).trim().toLowerCase()] = String(z[bad] || '').trim(); });
    return karte;
  } catch (fehler) {
    console.log(`::warning::Bäder aus 'M' nicht lesbar – Wohnungsseiten ohne Feld „Bäder“: ${fehler.message}`);
    return {};
  }
}

async function belegungLiesMit(zugang, scope, subject, bereich) {
  const { JWT } = require('google-auth-library'); // im Bau außerhalb des Seiten-Ordners installiert (NODE_PATH)
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${BELEGUNG_KONFIG.sheetId}/values/${encodeURIComponent(bereich)}`;
  const client = new JWT({ email: zugang.client_email, key: zugang.private_key, scopes: [scope], subject });
  const antwort = await client.request({ url });
  return antwort.data.values || [];
}

// Zeilen -> { wohnungKlein: [[anreiseIso, abreiseIso], …] }, nur Buchungen mit Abreise ab heute
function belegungBaue(zeilen, heute) {
  const karte = {};
  for (const [name, von, bis] of zeilen) {
    const schluessel = String(name || '').trim().toLowerCase();
    const start = belegungIso(von), ende = belegungIso(bis);
    if (schluessel && (!start || !ende || ende <= start)) console.log(`::warning::'cal': Zeile ${name} ${von}–${bis} nicht lesbar, ausgelassen.`);
    if (!schluessel || !start || !ende || ende <= start || ende <= heute) continue;
    (karte[schluessel] = karte[schluessel] || []).push([start, ende]);
  }
  Object.values(karte).forEach(liste => liste.sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  return karte;
}

// "01.12.2026" oder "2026-12-01" -> "2026-12-01", sonst ''
function belegungIso(wert) {
  const text = String(wert || '').trim();
  let t = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (t) return `${t[1]}-${t[2].padStart(2, '0')}-${t[3].padStart(2, '0')}`;
  t = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  return t ? `${t[3]}-${t[2].padStart(2, '0')}-${t[1].padStart(2, '0')}` : '';
}

function belegungHeute() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
}

// -----------------------------------------------------------------
// 2. SEITE: Aussehen (Pico-Farben, passt zu Hell/Dunkel)
// -----------------------------------------------------------------
const KALENDER_CSS = `
    .l8-kal { --l8-text: var(--pico-color); --l8-leise: var(--pico-muted-color); border: 1px solid var(--pico-border-color); border-radius: 12px; padding: .8rem; margin-bottom: 1rem; background: var(--pico-card-background-color); max-width: 26rem; }
    .l8-kal-kopf { display: flex; justify-content: space-between; align-items: center; margin-bottom: .5rem; font-weight: 600; }
    .l8-kal-kopf button { width: auto; margin: 0; padding: .15rem .7rem; }
    .l8-kal-tage { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center; }
    .l8-kal-tage span { font-size: .75rem; color: var(--pico-muted-color); padding: .2rem 0; }
    .l8-kal-tage button[type=button] { margin: 0; padding: .45rem 0; font-size: .9rem; border: none; border-radius: 8px; background: transparent; color: var(--l8-text); box-shadow: none; }
    .l8-kal-tage button[type=button]:hover:not(:disabled) { background: var(--pico-primary-focus); }
    .l8-kal-tage button[type=button]:disabled { cursor: not-allowed; color: var(--l8-leise); opacity: .45; }
    .l8-kal-tage button[type=button].l8-belegt { background: var(--pico-muted-border-color); text-decoration: line-through; opacity: .7; }
    .l8-kal-tage button[type=button].l8-zwischen { background: var(--pico-primary-focus); border-radius: 0; }
    .l8-kal-tage button[type=button].l8-gewaehlt { background: var(--pico-primary-background); color: var(--pico-primary-inverse); opacity: 1; }
    .l8-kal-fuss { display: flex; justify-content: space-between; align-items: center; font-size: .75rem; color: var(--pico-muted-color); margin-top: .5rem; }
    .l8-kal-fuss button.l8-kal-leeren { width: auto; margin: 0; padding: 0; border: none; background: none; box-shadow: none; font-size: .75rem; color: var(--pico-primary); text-decoration: underline; }
    .l8-kal-muster { display: inline-block; width: .8rem; height: .8rem; border-radius: 3px; background: var(--pico-muted-border-color); vertical-align: middle; margin-right: .3rem; }
    .l8-datum[readonly] { cursor: pointer; background-color: var(--pico-form-element-background-color); }`;

const KALENDER_HTML = `
          <div class="l8-kal" id="l8-kal" aria-label="Reisedaten wählen">
            <div class="l8-kal-kopf"><button type="button" class="secondary outline" id="l8-kal-zurueck" aria-label="Voriger Monat">‹</button><span id="l8-kal-monat"></span><button type="button" class="secondary outline" id="l8-kal-vor" aria-label="Nächster Monat">›</button></div>
            <div class="l8-kal-tage" id="l8-kal-tage"></div>
            <div class="l8-kal-fuss"><span><span class="l8-kal-muster"></span>belegt</span><button type="button" class="l8-kal-leeren" id="l8-kal-leeren">Daten löschen</button></div>
          </div>`;

// -----------------------------------------------------------------
// 3. SEITE: Kalender-Logik (läuft im Browser; reine Funktionen oben, Anzeige unten)
// -----------------------------------------------------------------
function kalenderSkript(belegt) {
  return `<script>
    // L8-KALENDER
    var L8_BELEGT = ${JSON.stringify(belegt || [])};
    var l8Auswahl = { start: '', ende: '' };
    var l8Monat = '';

    function l8Plus(iso, tage) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + tage); return d.toISOString().slice(0, 10); }
    function l8NachtBelegt(iso, belegt) { return belegt.some(function (b) { return b[0] <= iso && iso < b[1]; }); }
    // Zeitraum frei, wenn er keine Buchung überschneidet (Anreise am Abreisetag einer Buchung ist erlaubt)
    function l8BereichFrei(von, bis, belegt) {
      if (!von || !bis || bis <= von) return false;
      return belegt.every(function (b) { return !(von < b[1] && bis > b[0]); });
    }
    // 'vergangen' | 'belegt' | 'gesperrt' (Abreise über Belegung hinweg) | 'frei'
    function l8TagStatus(iso, auswahl, belegt, heute) {
      if (iso < heute) return 'vergangen';
      var sucheEnde = auswahl.start && !auswahl.ende;
      if (sucheEnde && iso > auswahl.start) return l8BereichFrei(auswahl.start, iso, belegt) ? 'frei' : 'gesperrt';
      return l8NachtBelegt(iso, belegt) ? 'belegt' : 'frei';
    }
    function l8Heute() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function l8Deutsch(iso) { return iso ? iso.split('-').reverse().join('.') : ''; }

    function l8Waehle(iso) {
      if (!l8Auswahl.start || l8Auswahl.ende || iso <= l8Auswahl.start) l8Auswahl = { start: iso, ende: '' };
      else l8Auswahl.ende = iso;
      l8UebernehmeAuswahl();
    }
    function l8UebernehmeAuswahl() {
      document.getElementById('form-start').value = l8Auswahl.start;
      document.getElementById('form-end').value = l8Auswahl.ende;
      document.getElementById('form-start-anzeige').value = l8Deutsch(l8Auswahl.start);
      document.getElementById('form-end-anzeige').value = l8Deutsch(l8Auswahl.ende);
      l8ZeigeMonat();
      if (typeof l8ZeigeSumme === 'function') l8ZeigeSumme(); // Gesamtpreis unter dem Kalender (buchung_summe.js)
    }
    function l8TagKnopf(iso, heute) {
      var status = l8TagStatus(iso, l8Auswahl, L8_BELEGT, heute);
      var klasse = status === 'belegt' ? 'l8-belegt' : '';
      if (iso === l8Auswahl.start || iso === l8Auswahl.ende) klasse = 'l8-gewaehlt';
      else if (l8Auswahl.ende && iso > l8Auswahl.start && iso < l8Auswahl.ende) klasse = 'l8-zwischen';
      var zu = status !== 'frei' ? ' disabled' : '';
      return '<button type="button" class="' + klasse + '" data-tag="' + iso + '"' + zu + '>' + Number(iso.slice(8)) + '</button>';
    }
    function l8ZeigeMonat() {
      var heute = l8Heute();
      if (!l8Monat) l8Monat = (l8Auswahl.start || heute).slice(0, 7);
      var erster = l8Monat + '-01', leer = (new Date(erster + 'T12:00:00Z').getUTCDay() + 6) % 7;
      var html = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(function (t) { return '<span>' + t + '</span>'; }).join('');
      for (var i = 0; i < leer; i++) html += '<span></span>';
      for (var d = erster; d.slice(0, 7) === l8Monat; d = l8Plus(d, 1)) html += l8TagKnopf(d, heute);
      document.getElementById('l8-kal-tage').innerHTML = html;
      var name = new Date(erster + 'T12:00:00Z').toLocaleDateString('de-DE', { month: 'long', year: 'numeric', timeZone: 'UTC' });
      document.getElementById('l8-kal-monat').textContent = name;
      document.getElementById('l8-kal-zurueck').disabled = l8Monat <= heute.slice(0, 7);
    }
    function l8BlaettereMonat(schritt) { l8Monat = l8Plus(l8Monat + '-15', schritt * 30).slice(0, 7); l8ZeigeMonat(); }
    function l8StarteKalender() {
      if (!document.getElementById('l8-kal')) return;
      document.getElementById('l8-kal-tage').addEventListener('click', function (e) {
        var tag = e.target.closest('button[data-tag]');
        if (tag && !tag.disabled) l8Waehle(tag.getAttribute('data-tag'));
      });
      document.getElementById('l8-kal-zurueck').addEventListener('click', function () { l8BlaettereMonat(-1); });
      document.getElementById('l8-kal-vor').addEventListener('click', function () { l8BlaettereMonat(1); });
      document.getElementById('l8-kal-leeren').addEventListener('click', function () { l8Auswahl = { start: '', ende: '' }; l8UebernehmeAuswahl(); });
      ['form-start-anzeige', 'form-end-anzeige'].forEach(function (id) {
        document.getElementById(id).addEventListener('click', function () { document.getElementById('l8-kal').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
      });
      l8ZeigeMonat();
    }
    document.addEventListener('DOMContentLoaded', l8StarteKalender);
  </script>`;
}

module.exports = { belegungLies, baederLies, belegungBaue, belegungIso, KALENDER_CSS, KALENDER_HTML, kalenderSkript };
