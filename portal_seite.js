// =================================================================
// KUNDENPORTAL-SEITE /portal/ (Inhaber 20.12.): Anmeldung per E-Mail (Knopf + Code), danach je Buchung Status, Zahlung,
// Zugangscode (nach Freigabe), Meldungen – live vom Dienst 'portal-dienst' (portal_dienst/). Pico v2, Kopf/Fuß aus header_footer.html,
// Design wie die Website (Klassen aus css.js), kein GA4 auf /portal, nicht in Sitemap/Menü (Entscheidung 4a).
// Aufbau nach UX-Forschung (NN/g Status-Tracker, GOV.UK Design System, Baymard, WCAG 2.2): Status + „was als Nächstes“ oben,
// dann Handlung, Code, Adresse; Farbe immer mit Zeichen und Text; Melden in 3 Schritten; Meldungen bleiben an der Buchung sichtbar.
// Anzeige-Logik (portalBuchungTeile) läuft im Browser und im Test (pruefungen/web_alltag.mjs Fall 19). Browser-Teil: portal_skript.js.
// =================================================================
const { HAUPTADRESSE } = require('./adresse');
const { portalStarte, portalZeichne, portalMeldenStarte } = require('./portal_skript');

const PORTAL_DIENST = 'https://portal-dienst-478994595357.europe-west3.run.app';
const PORTAL_WHATSAPP = 'https://wa.me/4917684801295';

// Buchung -> Anzeige-Teile { art, text, link?, ton? } in fester Reihenfolge (nur Text, nie HTML)
function portalBuchungTeile(b) {
  const teile = [{ art: 'titel', text: (b.wohnung && b.wohnung.adresse) || b.kuerzel }];
  teile.push({ art: 'status', ton: b.anzeige.ton, text: b.anzeige.status }, { art: 'naechstes', text: b.anzeige.naechstes });
  if (b.zahlung.link) teile.push({ art: 'aktion', text: 'Rechnung öffnen', link: b.zahlung.link });
  if (b.checkin) {
    teile.push({ art: 'label', text: 'Ihr Zugang' }, { art: 'code', text: b.checkin.code || 'Code folgt – bitte kurz per WhatsApp melden.' });
    if (b.checkin.code2) teile.push({ art: 'code2', text: b.checkin.code2 });
    if (b.checkin.box) teile.push({ art: 'klein', text: 'Schlüsselbox: ' + b.checkin.box });
    if (b.checkin.box2) teile.push({ art: 'klein', text: '2. Schlüsselbox: ' + b.checkin.box2 });
    teile.push({ art: 'code-hilfe', text: 'Code geht nicht?' });
    if (b.checkin.hinweis) teile.push({ art: 'hinweis', text: b.checkin.hinweis });
  } else if (!(b.zahlung || {}).frei && b.phase !== 'ABGEREIST' && b.phase !== 'UNBEKANNT') teile.push({ art: 'code-wartet', text: 'Zugangscode: erscheint hier nach Zahlungseingang' });
  teile.push({ art: 'klein', text: `Anreise ${b.anreise} ab 16 Uhr · Abreise ${b.abreise} bis 10 Uhr` });
  (b.verlaengerungen || []).forEach(v => teile.push({ art: 'klein', text: `Verlängert bis ${v.abreise}: ${v.zahlung.text}` }));
  const angaben = [b.wohnung && b.wohnung.etage, b.lodgify && 'Buchung ' + b.lodgify].filter(Boolean).join(' · ');
  if (angaben) teile.push({ art: 'klein', text: angaben });
  if (b.checkin && b.checkin.parken) teile.push({ art: 'klein', text: 'Parken: ' + b.checkin.parken });
  if (b.wohnung && b.wohnung.adresse) teile.push({ art: 'adresse-link', text: 'Route in Google Maps', link: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(b.wohnung.adresse) });
  return teile;
}

// „Stand: 14:05 Uhr · vor 3 Min.“ (NN/g Status-Tracker: Zeitpunkt der Daten nennen)
function portalStandText(iso, jetzt) {
  const zeit = new Date(iso);
  const min = Math.max(0, Math.round((jetzt - zeit.getTime()) / 60000));
  const uhr = zeit.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  return `Stand: ${uhr} · ${min < 1 ? 'gerade eben' : `vor ${min} Min.`}`;
}

// Auswahl beim Melden – gleiche Schlüssel wie portal_dienst/Portal_Meldung_Speichern.mjs (MELDUNG_KATEGORIEN); Zeichen + Text (NN/g: Symbole nie ohne Text)
const PORTAL_KATEGORIEN = {
  PROBLEM: [['zugang', 'Zugang / Code', '🔑'], ['heizung_wasser', 'Heizung / Wasser', '🔥'], ['strom', 'Strom / Licht', '💡'], ['internet', 'Internet / WLAN', '📶'],
    ['defekt', 'Gerät oder Möbel defekt', '🔧'], ['sauberkeit', 'Sauberkeit', '🧹'], ['sonstiges', 'Sonstiges', '💬']],
  AENDERUNG: [['verlaengern', 'Aufenthalt verlängern', '📅'], ['umbuchen', 'Datum oder Wohnung ändern', '🔁'], ['storno', 'Buchung stornieren', '✖'], ['rechnung', 'Rechnung ändern', '🧾']]
};

// Kopf: Marke aus der Mail (#t=…) sofort merken und aus der Adresse entfernen – bevor irgendein anderes Skript läuft
const PORTAL_KOPF_SKRIPT = `<script>(function(){var m=(location.hash.match(/[#&]t=([^&]+)/)||[])[1];window.L8_PORTAL_MARKE=m||'';if(m)history.replaceState(null,'',location.pathname);})();</script>`;


const PORTAL_ANMELDEN = `
<section id="p-anmelden" class="p-schmal">
  <div class="l8-held"><h1 class="l8-titel">Kundenportal</h1><p class="p-unter">Buchung, Zahlung und Zugangscode an einem Ort.</p></div>
  <article class="p-karte">
    <div id="p-schritt-email">
      <form id="p-form">
        <label for="p-email">E-Mail-Adresse aus Ihrer Buchung</label>
        <input type="email" id="p-email" name="email" autocomplete="email" placeholder="z. B. name@firma.de" required>
        <button type="submit">Code per E-Mail senden</button>
      </form>
      <p id="p-meldung" class="p-meldung" aria-live="polite"></p>
    </div>
    <div id="p-schritt-code" hidden>
      <p>Wir haben eine E-Mail an <strong id="p-an-adresse"></strong> geschickt. Tippen Sie dort auf „Zum Kundenportal“ oder geben Sie den Code ein.</p>
      <form id="p-code-form">
        <label for="p-code">6-stelliger Code</label>
        <input id="p-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="6 Ziffern" required>
        <button type="submit">Anmelden</button>
      </form>
      <p id="p-code-meldung" class="p-meldung" aria-live="polite"></p>
      <p class="p-klein">Die Mail kommt meist in 1–2 Minuten. Keine Mail? Bitte auch im Spam-Ordner nachsehen. Sie kommt nur, wenn die Adresse zu einer Buchung gehört.</p>
      <div class="p-knoepfe"><button type="button" class="outline p-melde-knopf" id="p-erneut">Code erneut senden</button>
        <button type="button" class="outline p-melde-knopf" id="p-andere">Andere E-Mail-Adresse</button></div>
    </div>
  </article>
</section>
<section id="p-link" class="p-schmal" hidden>
  <div class="l8-held"><h1 class="l8-titel">Kundenportal</h1><p class="p-unter">Ein Klick, und Sie sind angemeldet.</p></div>
  <article class="p-karte"><button type="button" id="p-link-knopf">Jetzt anmelden</button><p id="p-link-meldung" class="p-meldung" aria-live="polite"></p></article>
</section>`;

const PORTAL_STAND = `
<section id="p-stand" class="p-schmal" hidden>
  <div class="l8-held"><h1 class="l8-titel">Ihre Buchungen</h1>
    <p class="p-unter"><span id="p-zeit">Wird geladen …</span> · <a href="#" id="p-neu" onclick="return false">Aktualisieren</a> · <a href="#" id="p-ab" onclick="return false">Abmelden</a></p></div>
  <div id="p-buchungen"></div>
  <div class="l8-info-kontakt"><a href="${PORTAL_WHATSAPP}" role="button">Frage? Per WhatsApp schreiben</a></div>
</section>
<dialog id="p-dialog">
  <article class="p-karte">
    <h3 id="p-d-titel">Problem melden</h3>
    <div id="p-d-1"><p class="p-label">Schritt 1 von 2 · Worum geht es?</p><div id="p-d-kacheln" class="p-kacheln"></div>
      <button type="button" class="secondary outline p-d-zu">Abbrechen</button></div>
    <form id="p-d-form"><div id="p-d-2" hidden>
      <p class="p-label">Schritt 2 von 2 · <span id="p-d-gewaehlt"></span></p>
      <p id="p-d-sofort" class="p-hinweis" hidden>Sie stehen vor der Tür? Schreiben Sie uns zusätzlich sofort per <a href="${PORTAL_WHATSAPP}">WhatsApp</a>.</p>
      <label for="p-d-text">Kurz beschreiben</label>
      <textarea id="p-d-text" rows="4" maxlength="1000" placeholder="z. B. seit wann, welcher Raum, neues Datum" required></textarea>
      <button type="submit" id="p-d-senden">Senden</button>
      <button type="button" class="secondary outline" id="p-d-zurueck">Zurück</button>
      <p id="p-d-meldung" class="p-meldung" aria-live="polite"></p></div></form>
    <div id="p-d-3" hidden><p class="badge badge-success" id="p-d-nummer"></p>
      <p>Wir melden uns per WhatsApp oder E-Mail. Ihre Meldung steht ab jetzt bei Ihrer Buchung unter „Ihre Meldungen“.</p>
      <a id="p-d-wa" href="${PORTAL_WHATSAPP}" role="button" class="secondary">Dringend? Per WhatsApp schreiben</a>
      <button type="button" class="p-d-zu">Fertig</button></div>
  </article>
</dialog>`;

// Nur Abstände und Größen – Farben, Karten, Badges und Knöpfe aus SHARED_CSS (css.js) und Pico; Tippflächen ≥ 44 px
const PORTAL_CSS = `
  .p-schmal { max-width: 640px; margin: 0 auto; }
  .p-unter { color: var(--pico-muted-color); margin: 0; }
  .p-karte { padding: 1.25rem; }
  .p-karte label { font-size: 0.9rem; font-weight: 600; }
  .p-karte button, .p-karte [role=button] { width: 100%; margin-bottom: 0.5rem; }
  .p-meldung { font-size: 0.9rem; margin: 0.6rem 0 0; }
  .p-meldung:empty { display: none; }
  .p-buchung { padding: 1.1rem 1.25rem; margin-bottom: 1.25rem; }
  .p-buchung h3 { font-size: 1.15rem; margin-bottom: 0.4rem; }
  .p-buchung .badge { font-size: 0.85rem; margin: 0 0 0.3rem; }
  .p-neutral { border: 1px solid var(--pico-muted-border-color); color: var(--pico-color); }
  .p-naechstes { margin-bottom: 0.7rem; }
  .p-aktion { width: 100%; margin-bottom: 0.7rem; }
  .p-klein { font-size: 0.85rem; color: var(--pico-muted-color); margin-bottom: 0.35rem; }
  .p-hinweis { font-size: 0.9rem; margin-bottom: 0.4rem; }
  .p-label { font-size: 0.8rem; font-weight: 600; color: var(--pico-muted-color); margin: 0.6rem 0 0.3rem; }
  .p-code, .p-code-wartet { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; font-size: 1.1rem; font-weight: 700;
    padding: 0.7rem 0.9rem; border: 1px solid var(--pico-border-color); border-radius: var(--pico-border-radius); background: var(--pico-background-color);
    margin-bottom: 0.5rem; overflow-wrap: anywhere; }
  .p-code-wartet { font-size: 0.95rem; font-weight: 500; color: var(--pico-muted-color); border-style: dashed; }
  .p-kopieren { width: auto; flex-shrink: 0; padding: 0.35rem 0.7rem; font-size: 0.8rem; margin: 0; }
  .p-code2 { font-weight: 600; margin-bottom: 0.5rem; }
  .p-knoepfe { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.8rem; }
  .p-melde-knopf { flex: 1 1 12rem; min-height: 44px; padding: 0.5rem 0.9rem; font-size: 0.9rem; margin: 0; }
  .p-code-hilfe { margin: 0.2rem 0 0.8rem; min-height: 44px; }
  .p-meldungen { margin-top: 0.9rem; padding-top: 0.6rem; border-top: 1px solid var(--pico-muted-border-color); }
  .p-kacheln { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; margin-bottom: 0.8rem; }
  .p-kachel { min-height: 56px; margin: 0 !important; text-align: left; font-size: 0.9rem; }
  #p-dialog article { max-width: 520px; width: 100%; }
  @media (max-width: 420px) { .p-kacheln { grid-template-columns: 1fr; } }`;

function portalSeiteHtml({ HEADER_HTML, FOOTER_HTML, FAVICON_HTML, SHARED_CSS }) {
  return `<!DOCTYPE html>
<html lang="de" data-theme="light">
<head>
  ${PORTAL_KOPF_SKRIPT}
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <meta name="referrer" content="no-referrer">
  <title>Kundenportal | L8 Street</title>
  <link rel="canonical" href="${HAUPTADRESSE}/portal/">
  ${FAVICON_HTML}
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.slate.min.css">
  <style>${SHARED_CSS}</style>
  <style id="portal-stil">${PORTAL_CSS}</style>
</head>
<body>
  ${HEADER_HTML}
  <main class="container">${PORTAL_ANMELDEN}${PORTAL_STAND}</main>
  ${FOOTER_HTML}
  <script id="portal-skript">window.portalBuchungTeile = ${portalBuchungTeile.toString()};
window.portalStandText = ${portalStandText.toString()};
window.portalZeichne = ${portalZeichne.toString()};
(${portalMeldenStarte.toString()})('${PORTAL_DIENST}', ${JSON.stringify(PORTAL_KATEGORIEN)}, '${PORTAL_WHATSAPP}');
(${portalStarte.toString()})('${PORTAL_DIENST}');</script>
</body>
</html>`;
}

module.exports = { portalSeiteHtml, portalBuchungTeile, portalStandText, PORTAL_DIENST, PORTAL_KATEGORIEN };
