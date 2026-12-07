// =================================================================
// ANFRAGE-FORMULAR „Angebot anfordern“ (Inhaber 07.12.: Ersatz für das Wix-Formular, nur 4 Felder)
// Ort frei eintippbar mit Vorschlägen (auf der Stadtseite vorausgefüllt), Zeitraum von–bis oder „unbefristet“, Personen, Handy ODER E-Mail.
// Senden an den Dienst besuch-zaehler (/anfrage) -> BigQuery kommunikation.website_anfragen. Keine Buchung.
// Klappt das Senden nicht, öffnet sich WhatsApp mit denselben Angaben – keine Anfrage geht verloren.
// =================================================================
const ANFRAGE_URL = 'https://besuch-zaehler-478994595357.europe-west3.run.app/anfrage';
const WHATSAPP_NR = '4917684801295';

// Orchestrator: Formular-Block für Start- oder Stadtseite
function anfrageFormularHtml(staedte, vorauswahl) {
  return `<section id="angebot" style="border: 1px solid var(--pico-border-color); border-radius: 12px; padding: 1rem 1.2rem; margin: 1.5rem 0; background: var(--pico-card-background-color);">
  <style>${anfrageCss()}</style>
  <h3 style="margin-bottom: 0.2rem;">Angebot anfordern</h3>
  <p style="color: var(--pico-muted-color); margin-bottom: 0.8rem;">Unverbindlich – wir melden uns schnell mit freien Wohnungen und Preis.</p>
  <form id="l8-anfrage" onsubmit="return l8SendeAnfrage(event)" novalidate>
    ${anfrageFelderHtml(staedte, vorauswahl)}
    <p id="anfrage-meldung" role="status" style="margin: 0.3rem 0 0;"></p>
  </form>
</section>
<script>${anfrageSkript()}</script>`;
}

// Inhaber 07.12.: auf dem Desktop kompakt wie bei Wix (Ort, Personen, Von, Bis in einer Zeile; Kontakt + Knopf daneben),
// damit darunter schon die Bewertungen sichtbar sind. Handy: Felder untereinander.
function anfrageCss() {
  return `#angebot label { margin-bottom: 0.2rem; } #angebot input:not([type=checkbox]), #angebot button { margin-bottom: 0.6rem; }
    .l8-anfrage-felder, .l8-anfrage-senden { display: grid; gap: 0 0.8rem; grid-template-columns: 1fr; }
    .l8-anfrage-offen, .l8-anfrage-agb { margin-bottom: 0.6rem; } .l8-anfrage-offen label, .l8-anfrage-agb label { white-space: nowrap; }
    .l8-anfrage-senden > div:nth-child(2) { order: 2; } /* Handy: AGB-Haken vor dem Knopf */
    @media (min-width: 768px) { .l8-anfrage-felder { grid-template-columns: 2fr 0.6fr 1fr 1fr auto; align-items: end; }
      .l8-anfrage-offen, .l8-anfrage-agb { align-self: center; margin-top: 1.4rem; }
      .l8-anfrage-senden { grid-template-columns: 1.4fr 1fr auto; align-items: end; } .l8-anfrage-senden > div:nth-child(2) { order: 0; } }`;
}

function anfrageFelderHtml(staedte, vorauswahl) {
  // Inhaber 07.12.: Ort frei eintippen wie bei Wix; unsere Städte nur als Vorschlag (07.2 Ortsabgleich sucht die nächsten Wohnungen)
  // Inhaber 07.12. (Screenshot): „unbefristet“ direkt hinter „Bis“, Personen schmal, Kontakt schmaler, AGB-Haken neben dem Knopf
  const vorschlaege = staedte.map(s => `<option value="${anfrageText(s)}">`).join('');
  return `<div class="l8-anfrage-felder">
      <div><label for="anfrage-stadt">Wo suchen Sie?</label><input type="text" id="anfrage-stadt" list="anfrage-staedte" value="${anfrageText(vorauswahl || '')}" placeholder="Ort eintippen, z. B. Pforzheim" maxlength="60" autocomplete="off" required><datalist id="anfrage-staedte">${vorschlaege}</datalist></div>
      <div><label for="anfrage-personen">Personen</label><input type="number" id="anfrage-personen" min="1" max="50" value="2" required></div>
      <div><label for="anfrage-von">Von</label><input type="date" id="anfrage-von" required></div>
      <div><label for="anfrage-bis">Bis</label><input type="date" id="anfrage-bis"></div>
      <div class="l8-anfrage-offen"><label><input type="checkbox" id="anfrage-unbefristet" onchange="document.getElementById('anfrage-bis').disabled = this.checked"> unbefristet</label></div>
    </div>
    <div class="l8-anfrage-senden">
      <div><label for="anfrage-kontakt">Handy oder E-Mail</label><input type="text" id="anfrage-kontakt" placeholder="Handy oder E-Mail" autocomplete="tel" required></div>
      <div><button type="submit" id="anfrage-knopf" style="width: 100%;">Angebot anfordern</button></div>
      <div class="l8-anfrage-agb"><label><input type="checkbox" id="anfrage-agb" required> Ich akzeptiere die <a href="https://a.l8street.com/agb" target="_blank" rel="noopener">AGB</a></label></div>
    </div>
    <input type="text" id="anfrage-webseite" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute; left:-9999px;">
    <small style="display:block;">Mit dem Absenden stimmen Sie zu, dass wir Ihre Angaben zur Beantwortung nutzen (siehe <a href="/datenschutz/">Datenschutz</a>).</small>`;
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
    if (!l8AnfrageKontaktArt(a.kontakt)) return 'Bitte eine Handynummer oder E-Mail-Adresse angeben.';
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
  }`;
}

module.exports = { anfrageFormularHtml, ANFRAGE_URL };
