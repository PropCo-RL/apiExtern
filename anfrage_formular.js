// =================================================================
// ANFRAGE-FORMULAR „Angebot anfordern“ (Inhaber 07.12.: Ersatz für das Wix-Formular, nur 4 Felder)
// Ort frei eintippbar mit Vorschlägen (auf der Stadtseite vorausgefüllt), Zeitraum von–bis oder „unbefristet“, Personen, Handy ODER E-Mail.
// Senden an den Dienst besuch-zaehler (/anfrage) -> BigQuery kommunikation.website_anfragen. Keine Buchung.
// Klappt das Senden nicht, öffnet sich WhatsApp mit denselben Angaben – keine Anfrage geht verloren.
// =================================================================
const { HAUPTADRESSE } = require('./adresse');
const ANFRAGE_URL = 'https://besuch-zaehler-478994595357.europe-west3.run.app/anfrage';
const WHATSAPP_NR = '4917684801295';

// Orchestrator: Formular-Block für Start- oder Stadtseite. Startseite (ohne Vorauswahl) ohne eigene Überschrift –
// Inhaber 17.12.: dort steht es direkt unter der Seitenüberschrift, der Knopf sagt schon „Angebot anfordern“.
function anfrageFormularHtml(staedte, vorauswahl) {
  return `<section id="angebot">
  <style>${anfrageCss()}</style>
  ${vorauswahl ? '<h3>Angebot anfordern</h3>' : ''}
  <form id="l8-anfrage" aria-label="Angebot anfordern" onsubmit="return l8SendeAnfrage(event)" novalidate>
    ${anfrageFelderHtml(staedte, vorauswahl)}
    <p id="anfrage-meldung" role="status"></p>
  </form>
  <a href="#angebot" id="l8-fest" role="button" hidden>Angebot anfordern</a>
</section>
<script>${anfrageSkript()}</script>`;
}

// Inhaber 07.12. („big picture aus Kundensicht“): ein ruhiger Block, Reihenfolge wo – wann – wie viele – Kontakt.
// 12er-Raster: Desktop 2 Zeilen mit bündigen Kanten (Ort | Von | Bis, darunter Personen | Kontakt | großer Knopf),
// Handy kurz (Von|Bis und Personen|Kontakt nebeneinander). „unbefristet“ sitzt in der Beschriftung des Bis-Felds.
function anfrageCss() {
  return `#angebot { border: 1px solid var(--pico-border-color); border-radius: 14px; padding: 1.3rem 1.4rem 1.1rem; margin: 1.5rem 0;
      background: var(--pico-card-background-color); box-shadow: 0 6px 24px rgba(30, 41, 59, 0.08); }
    #angebot h3 { margin-bottom: 0.8rem; }
    #angebot { scroll-margin-top: 1rem; }
    #l8-fest { display: none; }
    @media (max-width: 767px) {
      #l8-fest:not([hidden]) { display: block; position: fixed; left: 12px; right: 12px; bottom: 10px; z-index: 900; margin: 0; padding: 0.7rem; text-align: center;
        font-weight: 600; box-shadow: 0 6px 20px rgba(30, 41, 59, 0.28); }
      body { padding-bottom: 4.2rem; }
    }
    .l8-f-hinweis { order: 3; text-align: center; font-size: 0.85rem; color: var(--pico-muted-color); }
    .l8-anfrage-raster { display: grid; grid-template-columns: repeat(12, 1fr); gap: 0.9rem 0.8rem; align-items: end; }
    .l8-anfrage-raster > * { grid-column: span 12; min-width: 0; }
    .l8-f-von, .l8-f-bis { grid-column: span 6; } .l8-f-pers { grid-column: span 4; } .l8-f-kontakt { grid-column: span 8; }
    #angebot input::placeholder { color: #6b7280; opacity: 1; }
    #angebot label { margin-bottom: 0.25rem; font-size: 0.9rem; font-weight: 600; }
    #angebot input:not([type=checkbox]), #angebot button { margin-bottom: 0; }
    .l8-anfrage-kopf { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; }
    #angebot .l8-anfrage-offen { font-weight: 400; font-size: 0.85rem; white-space: nowrap; color: var(--pico-muted-color); }
    #angebot input[type=checkbox] { width: 1.05em; height: 1.05em; margin-right: 0.3em; border-radius: 4px; }
    #angebot .l8-f-agb { font-size: 0.85rem; color: var(--pico-muted-color); } #angebot .l8-f-agb label { font-weight: 400; font-size: inherit; margin: 0; }
    #angebot .l8-f-knopf { order: 2; } #anfrage-knopf { width: 100%; font-weight: 600; }
    #anfrage-meldung { margin: 0.6rem 0 0; } #anfrage-meldung:empty { display: none; }
    @media (min-width: 768px) {
      .l8-f-ort { grid-column: span 6; } .l8-f-von, .l8-f-bis { grid-column: span 3; }
      .l8-f-pers { grid-column: span 2; } .l8-f-kontakt { grid-column: span 4; } #angebot .l8-f-knopf { grid-column: span 6; order: 0; }
      #angebot .l8-f-agb, .l8-f-hinweis { grid-column: span 6; order: 0; }
    }`;
}

function anfrageFelderHtml(staedte, vorauswahl) {
  // Inhaber 07.12.: Ort frei eintippen wie bei Wix; unsere Städte nur als Vorschlag (07.2 Ortsabgleich sucht die nächsten Wohnungen)
  const vorschlaege = staedte.map(s => `<option value="${anfrageText(s)}">`).join('');
  return `<div class="l8-anfrage-raster">
      <div class="l8-f-ort"><label for="anfrage-stadt">Wo suchen Sie?</label><input type="text" id="anfrage-stadt" list="anfrage-staedte" value="${anfrageText(vorauswahl || '')}" placeholder="Ort eintippen, z. B. Pforzheim" maxlength="60" autocomplete="off" required><datalist id="anfrage-staedte">${vorschlaege}</datalist></div>
      <div class="l8-f-von"><label for="anfrage-von">Von</label><input type="date" id="anfrage-von" required></div>
      <div class="l8-f-bis"><div class="l8-anfrage-kopf"><label for="anfrage-bis">Bis</label><label class="l8-anfrage-offen"><input type="checkbox" id="anfrage-unbefristet" onchange="document.getElementById('anfrage-bis').disabled = this.checked"> unbefristet</label></div><input type="date" id="anfrage-bis"></div>
      <div class="l8-f-pers"><label for="anfrage-personen">Personen</label><input type="number" id="anfrage-personen" min="1" max="50" value="2" required></div>
      <div class="l8-f-kontakt"><label for="anfrage-kontakt">E-Mail oder Handy</label><input type="text" id="anfrage-kontakt" placeholder="z. B. info@firma.de" autocomplete="email" required></div>
      <div class="l8-f-knopf"><button type="submit" id="anfrage-knopf">Angebot anfordern</button></div>
      <div class="l8-f-agb"><label><input type="checkbox" id="anfrage-agb" required> Ich akzeptiere die <a href="${HAUPTADRESSE}/agb" target="_blank" rel="noopener">AGB</a>. Ihre Angaben nutzen wir nur für Ihr Angebot (<a href="/datenschutz/">Datenschutz</a>).</label></div>
      <div class="l8-f-hinweis">Unverbindlich &amp; kostenlos</div>
    </div>
    <input type="text" id="anfrage-webseite" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute; left:-9999px;">`;
}

function anfrageText(s) {
  return String(s).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));
}

// Prüft im Browser (gleiche Regel wie der Dienst): Handy = mind. 7 Ziffern, E-Mail = etwas@etwas.de
function anfrageSkript() {
  return `
  function l8AnfrageKontaktArt(k) {
    k = String(k || '').trim();
    if (/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(k)) return 'email';
    return /^\\+?[\\d\\s\\/()-]{7,25}$/.test(k) && k.replace(/\\D/g, '').length >= 7 ? 'telefon' : '';
  }
  function l8LiesAnfrage() {
    const wert = id => document.getElementById(id).value.trim();
    const unbefristet = document.getElementById('anfrage-unbefristet').checked;
    return { stadt: wert('anfrage-stadt'), von: wert('anfrage-von'), bis: unbefristet ? '' : wert('anfrage-bis'), unbefristet: unbefristet,
      personen: Number(wert('anfrage-personen')), kontakt: wert('anfrage-kontakt'), falle: wert('anfrage-webseite'),
      seite: location.pathname, gclid: (typeof l8HoleGclid === 'function') ? l8HoleGclid() : '' };
  }
  function l8PruefeAnfrage(a) {
    if (!a.stadt) return 'Bitte den Ort angeben, wo Sie suchen.';
    if (!a.von) return 'Bitte das Anreisedatum angeben.';
    if (!a.unbefristet && (!a.bis || a.bis <= a.von)) return 'Bitte ein Abreisedatum nach der Anreise angeben oder „unbefristet“ wählen.';
    if (!(a.personen >= 1 && a.personen <= 50)) return 'Bitte die Anzahl Personen angeben.';
    if (!l8AnfrageKontaktArt(a.kontakt)) return 'Bitte eine E-Mail-Adresse oder Handynummer angeben.';
    if (!document.getElementById('anfrage-agb').checked) return 'Bitte die AGB bestätigen.';
    return '';
  }
  function l8AnfrageWhatsappText(a) {
    const datum = d => d.split('-').reverse().join('.');
    return 'Hallo, ich möchte ein Angebot für ' + a.stadt + '\\nZeitraum: ' + datum(a.von) + ' – ' + (a.unbefristet ? 'unbefristet' : datum(a.bis))
      + '\\nPersonen: ' + a.personen + '\\nKontakt: ' + a.kontakt;
  }
  async function l8SendeAnfrage(e) {
    e.preventDefault();
    const a = l8LiesAnfrage(), meldung = document.getElementById('anfrage-meldung'), knopf = document.getElementById('anfrage-knopf');
    const fehler = l8PruefeAnfrage(a);
    if (fehler) { meldung.innerText = fehler; meldung.style.color = 'var(--pico-del-color)'; return false; }
    knopf.disabled = true; meldung.innerText = 'Wird gesendet …'; meldung.style.color = 'var(--pico-muted-color)';
    let ok = false;
    try {
      const antwort = await fetch('${ANFRAGE_URL}', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(a) });
      ok = antwort.status === 201; // alter Dienst ohne /anfrage antwortet 204 -> WhatsApp statt stiller Verlust
    } catch (f) { ok = false; }
    const tage = a.unbefristet ? 0 : Math.round((new Date(a.bis) - new Date(a.von)) / 86400000);
    if (typeof l8MeldeAnfrage === 'function') l8MeldeAnfrage({ anfrage_art: 'formular', personen: a.personen, tage: tage });
    if (ok) {
      document.getElementById('l8-anfrage').innerHTML = '<p style="font-weight:600;">Danke! Ihre Anfrage ist angekommen – wir melden uns in Kürze per '
        + (l8AnfrageKontaktArt(a.kontakt) === 'email' ? 'E-Mail' : 'Telefon/WhatsApp') + '.</p>';
    } else {
      meldung.innerText = 'Senden hat nicht geklappt – wir öffnen WhatsApp mit Ihren Angaben.'; knopf.disabled = false;
      window.location.href = 'https://wa.me/${WHATSAPP_NR}?text=' + encodeURIComponent(l8AnfrageWhatsappText(a));
    }
    return false;
  }
  // Inhaber 07.12.: Von = heute, Bis = heute + 7 Tage vorbelegt (leere Datumsfelder wirkten unruhig); Eingaben bleiben
  function l8BelegeDatumVor() {
    const tag = plus => { const d = new Date(); d.setDate(d.getDate() + plus);
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const von = document.getElementById('anfrage-von'), bis = document.getElementById('anfrage-bis');
    if (von && !von.value) von.value = tag(0);
    if (bis && !bis.value) bis.value = tag(7);
  }
  // Inhaber 09.12.: Link vom KI-Assistenten (?von=2026-12-15&bis=2026-12-20&personen=4) füllt Zeitraum und Personen vor; Kaputtes wird übergangen
  function l8BelegeAusLink() {
    const p = new URLSearchParams(location.search || ''), iso = /^\\d{4}-\\d{2}-\\d{2}$/;
    const von = p.get('von') || '', bis = p.get('bis') || '', personen = Number(p.get('personen'));
    if (iso.test(von)) document.getElementById('anfrage-von').value = von;
    if (iso.test(von) && iso.test(bis) && bis > von) document.getElementById('anfrage-bis').value = bis;
    if (Number.isInteger(personen) && personen >= 1 && personen <= 50) document.getElementById('anfrage-personen').value = String(personen);
  }
  // Fester Knopf am Handy (Inhaber 17.12./18.12.): erst nach etwas Scrollen und nur, wenn das Formular aus dem Bild ist
  function l8ZeigeFestenKnopf() {
    const knopf = document.getElementById('l8-fest'), formular = document.getElementById('angebot');
    if (!knopf || !formular || !window.IntersectionObserver) return;
    let formularSichtbar = false;
    const pruefe = () => { knopf.hidden = formularSichtbar || !(window.scrollY > 500); };
    new IntersectionObserver(e => { formularSichtbar = e[0].isIntersecting; pruefe(); }).observe(formular);
    window.addEventListener('scroll', pruefe, { passive: true });
  }
  l8BelegeAusLink();
  l8BelegeDatumVor();
  l8ZeigeFestenKnopf();`;
}

module.exports = { anfrageFormularHtml, ANFRAGE_URL };
