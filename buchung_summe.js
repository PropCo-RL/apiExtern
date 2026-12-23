// =================================================================
// GESAMTPREIS IM BUCHUNGSFORMULAR (Inhaber 23.12.): nach der Datumswahl steht unter dem Kalender, was der Aufenthalt kostet,
// und vor „Jetzt verbindlich buchen“ dieselbe Rechnung als „Bitte prüfen“ (Baymard: fehlender Gesamtpreis = häufiger Abbruchgrund;
// GOV.UK „Check answers“). Rechnung: Nächte × Preis je Nacht + einmalige Endreinigung (= ein Tagespreis, steht so in der Rechnung).
// Nur Anzeige: gesendet wird weiter nur pricePerNight (apartment_template.js), an der Buchung selbst ändert sich nichts.
// Preise sind netto (AGB: „netto zzgl. MwSt. und Endreinigung“) – der Betrag heißt deshalb „Gesamt netto“.
// Nichts raten: ohne Abreise oder ohne echten Preis aus dem Sheet keine Summe; ohne Personenzahl, ohne Bettenzahl oder bei mehr Personen als Betten kein Preis pro Person;
// „kostenfrei stornierbar bis“ nach AGB: 14 Tage vor Anreise, bei Aufenthalt unter 7 Nächten 7 Tage; danach „Nicht kostenfrei stornierbar“.
// Rechen-Teil l8Rechne läuft im Browser und im Test (pruefungen/web_alltag.mjs Fall 7b).
// =================================================================
const SUMME_CSS = `
    .l8-summe { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1rem 1.1rem; margin: 0 0 1.25rem; }
    .l8-summe-titel { font-weight: 700; font-size: 1.05rem; margin: 0 0 .4rem; color: #1e293b; }
    .l8-summe-zeile { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1rem; padding: .3rem 0; margin: 0; font-size: .95rem; color: #1e293b; }
    .l8-summe-zeile span:first-child { color: var(--pico-muted-color); }
    .l8-summe-zeile span:last-child { text-align: right; margin-left: auto; }
    .l8-summe-gesamt { border-top: 1px solid #e2e8f0; margin-top: .4rem; padding-top: .6rem; font-weight: 700; font-size: 1.1rem; }
    .l8-summe-gesamt span:first-child { color: #1e293b; }
    .l8-summe-storno { color: #15803d; font-weight: 600; font-size: .9rem; margin: .5rem 0 0; }
    .l8-summe-storno-nein { color: #b91c1c; }
    .l8-summe-klein { font-size: .85rem; color: var(--pico-muted-color); margin: .4rem 0 0; }`;

const SUMME_HTML = `
          <div class="l8-summe" id="l8-summe" aria-live="polite" hidden></div>`;

const PRUEFEN_HTML = `
          <div class="l8-summe" id="l8-pruefen" hidden></div>`;

// Browser-Teil (als Text, damit er auch im Test läuft); Preis pro Person wie auf den Kacheln auf volle Euro abgerundet (Inhaber 18.12.)
const SUMME_BROWSER = `
    // -> { naechte, miete, reinigung, gesamt, proPerson (0 = unbekannt), stornoBis ('' = nicht mehr kostenfrei, null = Datum unbekannt) } oder null
    function l8Rechne(start, ende, preis, personen, heute, betten) {
      var je = Number(String(preis).replace(',', '.'));
      if (!start || !ende || ende <= start || !(je > 0)) return null;
      var tag = function (iso) { return new Date(iso + 'T12:00:00Z').getTime(); };
      var naechte = Math.round((tag(ende) - tag(start)) / 86400000);
      var anzahl = Number(personen), passt = anzahl >= 2 && anzahl <= Number(betten); // wie Kachel: erst ab 2; mehr Personen als Betten: kein Preis pro Person
      var stornoTage = naechte < 7 ? 7 : 14; // AGB: bis 14 Tage vor Start, bei Aufenthalt unter 7 Nächten bis 7 Tage
      var frist = new Date(tag(start) - stornoTage * 86400000).toISOString().slice(0, 10);
      return {
        naechte: naechte, miete: naechte * je, reinigung: je, gesamt: (naechte + 1) * je,
        proPerson: passt ? Math.floor(je / anzahl) : 0, stornoBis: !heute ? null : frist >= heute ? frist : ''
      };
    }
    // Stornofrist gilt nach deutschem Datum, nicht nach der Uhr des Geräts (Kunde im Ausland)
    function l8HeuteBerlin() {
      try { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }); } catch (e) { return ''; } // unbekannt -> keine Aussage zur Frist
    }
    function l8Euro(zahl) { return zahl.toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' €'; }
    function l8SummeZeile(kasten, links, rechts, klasse) {
      var p = document.createElement('p'), a = document.createElement('span'), b = document.createElement('span');
      p.className = 'l8-summe-zeile' + (klasse ? ' ' + klasse : '');
      a.textContent = links; b.textContent = rechts;
      p.append(a, b); kasten.append(p);
    }
    function l8SummeText(kasten, klasse, text) {
      var p = document.createElement('p');
      p.className = klasse; p.textContent = text; kasten.append(p);
    }
    function l8SummeRechnung(kasten, r, personen) {
      l8SummeZeile(kasten, r.naechte + (r.naechte === 1 ? ' Nacht' : ' Nächte') + ' × ' + l8Euro(r.reinigung), l8Euro(r.miete));
      l8SummeZeile(kasten, 'Einmalige Endreinigung', l8Euro(r.reinigung));
      l8SummeZeile(kasten, 'Gesamt netto', l8Euro(r.gesamt), 'l8-summe-gesamt');
      if (r.proPerson) l8SummeText(kasten, 'l8-summe-klein', '(ab ' + l8Euro(r.proPerson) + ' pro Person/Nacht bei ' + personen + ' Personen)');
      l8SummeText(kasten, 'l8-summe-klein', 'Netto-Preise, zzgl. MwSt.');
      if (r.stornoBis) l8SummeText(kasten, 'l8-summe-storno', '✓ Kostenfrei stornierbar bis ' + l8Deutsch(r.stornoBis));
      else if (r.stornoBis === null) l8SummeText(kasten, 'l8-summe-klein', 'Stornierung: es gelten die AGB.');
      else l8SummeText(kasten, 'l8-summe-storno l8-summe-storno-nein', '✕ Nicht kostenfrei stornierbar');
    }
    // Zeichnet beide Kästen neu: unter dem Kalender („Ihr Zeitraum“) und vor dem Buchen-Knopf („Bitte prüfen“)
    function l8ZeigeSumme() {
      var oben = document.getElementById('l8-summe'), unten = document.getElementById('l8-pruefen');
      if (!oben || !unten) return;
      var start = document.getElementById('form-start').value, ende = document.getElementById('form-end').value;
      var personen = document.getElementById('form-guests').value, zyklus = document.getElementById('form-billing-cycle');
      var r = l8Rechne(start, ende, L8_PREIS, personen, l8HeuteBerlin(), L8_BETTEN);
      oben.replaceChildren(); unten.replaceChildren();
      oben.hidden = unten.hidden = !r;
      if (!r) return;
      var zeitraum = l8Deutsch(start).slice(0, 6) + ' – ' + l8Deutsch(ende);
      l8SummeText(oben, 'l8-summe-titel', 'Ihr Zeitraum: ' + zeitraum);
      l8SummeRechnung(oben, r, personen);
      l8SummeText(oben, 'l8-summe-klein', 'Zahlung auf Rechnung.');
      l8SummeText(unten, 'l8-summe-titel', 'Bitte prüfen');
      l8SummeZeile(unten, 'Wohnung', document.getElementById('form-apt-title').value);
      l8SummeZeile(unten, 'Zeitraum', zeitraum);
      if (Number(personen) > 0) l8SummeZeile(unten, 'Personen', personen);
      l8SummeZeile(unten, 'Abrechnung', zyklus.options[zyklus.selectedIndex].text);
      l8SummeRechnung(unten, r, personen);
    }
    document.addEventListener('DOMContentLoaded', function () {
      var personen = document.getElementById('form-guests'), zyklus = document.getElementById('form-billing-cycle');
      if (personen) personen.addEventListener('input', l8ZeigeSumme);
      if (zyklus) zyklus.addEventListener('change', l8ZeigeSumme);
    });
`;

// preis = '' (kein echter Preis im Sheet) -> keine Rechnung, die Kästen bleiben zu; betten leer -> kein Preis pro Person
function summeSkript(preis, betten) {
  return `<script>
    // L8-SUMME
    var L8_PREIS = ${JSON.stringify(String(preis == null ? '' : preis))};
    var L8_BETTEN = ${Number(betten) > 0 ? Number(betten) : 0};
${SUMME_BROWSER}  </script>`;
}

module.exports = { SUMME_CSS, SUMME_HTML, PRUEFEN_HTML, summeSkript };
