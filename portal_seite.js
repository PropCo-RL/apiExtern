// =================================================================
// KUNDENPORTAL-SEITE /portal/ (Inhaber 20.12.): Anmeldung per E-Mail (Knopf + Code), danach Buchung, Zahlung und – nach
// Freigabe – Zugangscode, live vom Dienst 'portal-dienst' (portal_dienst/). Pico v2, Kopf/Fuß aus header_footer.html,
// kein GA4 (header_footer.html schaltet es auf /portal ab), nicht in Sitemap/Menü (Entscheidung 4a).
// Die Anzeige-Logik (portalBuchungTeile) läuft im Browser und im Test (pruefungen/web_alltag.mjs Fall 19).
// =================================================================
const PORTAL_DIENST = 'https://portal-dienst-478994595357.europe-west3.run.app';
const PORTAL_WHATSAPP = 'https://wa.me/4917684801295';

// Buchung -> Liste von Anzeige-Teilen { text, art, link } (nur Text, nie HTML)
function portalBuchungTeile(b) {
  const teile = [{ art: 'titel', text: (b.wohnung && b.wohnung.adresse) || b.kuerzel }];
  teile.push({ art: 'klein', text: `${b.anreise} – ${b.abreise}${b.wohnung && b.wohnung.etage ? ' · ' + b.wohnung.etage : ''}${b.lodgify ? ' · Buchung ' + b.lodgify : ''}` });
  teile.push({ art: 'zahlung-' + String(b.zahlung.art).toLowerCase(), text: b.zahlung.text });
  if (b.zahlung.rechnung) teile.push({ art: 'link', text: 'Rechnung öffnen', link: b.zahlung.rechnung });
  (b.verlaengerungen || []).forEach(v => teile.push({ art: 'klein', text: `Verlängerung bis ${v.abreise}: ${v.zahlung.text}` }));
  if (!b.checkin) {
    if (b.zahlung.art !== 'STORNIERT') teile.push({ art: 'hinweis', text: 'Ihr Zugangscode erscheint hier, sobald die Zahlung da ist oder Ihr Zahlungsbeleg geprüft wurde.' });
    return teile;
  }
  teile.push({ art: 'label', text: 'Ihr Zugang:' });
  teile.push({ art: 'code', text: b.checkin.code || 'Code folgt – bitte kurz per WhatsApp melden.' });
  if (b.checkin.code2) teile.push({ art: 'code2', text: b.checkin.code2 });
  if (b.checkin.hinweis) teile.push({ art: 'hinweis', text: b.checkin.hinweis });
  if (b.checkin.parken) teile.push({ art: 'klein', text: 'Parken: ' + b.checkin.parken });
  teile.push({ art: 'klein', text: b.checkin.zeiten });
  if (b.wohnung && b.wohnung.adresse) teile.push({ art: 'link', text: 'Route in Google Maps', link: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(b.wohnung.adresse) });
  return teile;
}

// „Stand: vor X Min.“ (Forschung: Zeitpunkt der Daten zeigen, Vertrauen)
function portalStandText(iso, jetzt) {
  const min = Math.max(0, Math.round((jetzt - new Date(iso).getTime()) / 60000));
  return min < 1 ? 'Stand: gerade eben' : `Stand: vor ${min} Min.`;
}

// Browser-Teil (wird als Text in die Seite geschrieben)
// funktion-ok: Browser-Skript wird als Ganzes in die Seite geschrieben; die inneren Funktionen haben je höchstens 30 Zeilen
function portalStarte(DIENST) {
  const $ = id => document.getElementById(id);
  const zeige = id => ['p-anmelden', 'p-link', 'p-stand'].forEach(x => { $(x).hidden = x !== id; });
  const sitzung = { lies: () => localStorage.getItem('l8_portal_sitzung') || '', setze: s => localStorage.setItem('l8_portal_sitzung', s), weg: () => localStorage.removeItem('l8_portal_sitzung') };
  const sende = (pfad, daten) => fetch(DIENST + pfad, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten) });
  const meldung = (id, text) => { $(id).textContent = text; };
  async function anmelden(e) {
    e.preventDefault();
    meldung('p-meldung', 'Wird gesendet …');
    try {
      const antwort = await sende('/anmelden', { email: $('p-email').value });
      if (antwort.status === 400) return meldung('p-meldung', 'Bitte prüfen Sie die E-Mail-Adresse.');
      if (!antwort.ok) throw new Error(String(antwort.status));
      meldung('p-meldung', 'Wenn zu dieser Adresse eine Buchung besteht, ist die Mail in etwa 1 Minute da (auch im Spam-Ordner nachsehen). Klicken Sie dort auf „Zum Kundenportal“ oder geben Sie den Code hier ein. Keine Mail? Dann bitte die E-Mail aus Ihrer Buchungsbestätigung verwenden oder per WhatsApp melden.');
      $('p-code-form').hidden = false;
    } catch (fehler) { meldung('p-meldung', 'Gerade nicht erreichbar – bitte in einer Minute erneut versuchen oder per WhatsApp melden.'); }
  }
  async function bestaetige(daten, meldeId) {
    try {
      const antwort = await sende('/bestaetigen', daten);
      const inhalt = await antwort.json().catch(() => ({}));
      if (!antwort.ok) return meldung(meldeId, inhalt.fehler || 'Link oder Code ungültig – bitte neu anfordern.');
      sitzung.setze(inhalt.sitzung);
      lade();
    } catch (fehler) { meldung(meldeId, 'Gerade nicht erreichbar – bitte erneut versuchen.'); }
  }
  function zeichne(stand) {
    const ziel = $('p-buchungen');
    ziel.replaceChildren();
    if (!stand.buchungen.length) ziel.append(Object.assign(document.createElement('p'), { textContent: 'Zu Ihrer E-Mail finden wir gerade keine laufende oder kommende Buchung. Bitte melden Sie sich per WhatsApp.' }));
    stand.buchungen.forEach(b => {
      const karte = document.createElement('article');
      window.portalBuchungTeile(b).forEach(t => {
        const el = document.createElement(t.link ? 'a' : t.art === 'titel' ? 'h3' : t.art.startsWith('code') ? 'p' : 'p');
        el.textContent = t.text;
        el.className = 'p-' + t.art;
        if (t.link) { el.href = t.link; el.target = '_blank'; el.rel = 'noopener'; el.setAttribute('role', 'button'); }
        karte.append(el);
      });
      ziel.append(karte);
    });
    $('p-zeit').dataset.stand = stand.gelesen;
    $('p-zeit').textContent = window.portalStandText(stand.gelesen, Date.now());
  }
  async function lade() {
    const s = sitzung.lies();
    if (!s) return zeige('p-anmelden');
    zeige('p-stand');
    try {
      const antwort = await fetch(DIENST + '/stand', { headers: { Authorization: 'Bearer ' + s } });
      if (antwort.status === 401) { sitzung.weg(); return zeige('p-anmelden'); }
      if (!antwort.ok) throw new Error(String(antwort.status));
      const stand = await antwort.json();
      if (stand.sitzung) sitzung.setze(stand.sitzung);
      zeichne(stand);
    } catch (fehler) { $('p-zeit').textContent = 'Gerade nicht erreichbar – wir versuchen es gleich erneut.'; }
  }
  $('p-form').addEventListener('submit', anmelden);
  $('p-code-form').addEventListener('submit', e => { e.preventDefault(); bestaetige({ email: $('p-email').value, code: $('p-code').value }, 'p-meldung'); });
  $('p-neu').addEventListener('click', lade);
  $('p-ab').addEventListener('click', () => { sitzung.weg(); zeige('p-anmelden'); });
  const marke = window.L8_PORTAL_MARKE;
  if (marke) {
    zeige('p-link');
    $('p-link-knopf').addEventListener('click', () => bestaetige({ marke }, 'p-link-meldung'));
  } else lade();
  setInterval(() => { if (!document.hidden && sitzung.lies() && !$('p-stand').hidden) lade(); }, 60000);
  setInterval(() => { const z = $('p-zeit'); if (z.dataset.stand) z.textContent = window.portalStandText(z.dataset.stand, Date.now()); }, 20000);
}

// Kopf: Marke aus der Mail (#t=…) sofort merken und aus der Adresse entfernen – bevor irgendein anderes Skript läuft
const PORTAL_KOPF_SKRIPT = `<script>(function(){var m=(location.hash.match(/[#&]t=([^&]+)/)||[])[1];window.L8_PORTAL_MARKE=m||'';if(m)history.replaceState(null,'',location.pathname);})();</script>`;

const PORTAL_INHALT = `
<section id="p-anmelden">
  <h1>Kundenportal</h1>
  <p>Ihre Buchung, Zahlung und Ihr Zugangscode an einem Ort – ohne Passwort.</p>
  <form id="p-form">
    <label>E-Mail-Adresse aus Ihrer Buchung<input type="email" id="p-email" name="email" autocomplete="email" required></label>
    <button type="submit">Zugang per E-Mail senden</button>
  </form>
  <p id="p-meldung" aria-live="polite"></p>
  <form id="p-code-form" hidden>
    <label>Code aus der Mail<input id="p-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label>
    <button type="submit">Anmelden</button>
  </form>
  <p><small>Fragen? <a href="${PORTAL_WHATSAPP}">Per WhatsApp schreiben</a></small></p>
</section>
<section id="p-link" hidden>
  <h1>Kundenportal</h1>
  <p>Ein Klick, und Sie sind angemeldet.</p>
  <button type="button" id="p-link-knopf">Jetzt anmelden</button>
  <p id="p-link-meldung" aria-live="polite"></p>
</section>
<section id="p-stand" hidden>
  <h1>Ihre Buchungen</h1>
  <p><small id="p-zeit">Wird geladen …</small> · <a href="#" id="p-neu" onclick="return false">Aktualisieren</a> · <a href="#" id="p-ab" onclick="return false">Abmelden</a></p>
  <div id="p-buchungen"></div>
  <p><a href="${PORTAL_WHATSAPP}" role="button" class="secondary">Frage oder Problem? WhatsApp</a></p>
</section>`;

const PORTAL_CSS = `
  .p-label { font-weight: 600; margin-bottom: .3rem; }
  .p-code { font-size: 1.15rem; font-weight: 700; padding: .6rem .8rem; border: 2px solid var(--pico-primary); border-radius: .5rem; }
  .p-code2 { font-size: 1.1rem; font-weight: 600; }
  .p-klein { font-size: .9rem; color: var(--pico-muted-color); margin-bottom: .4rem; }
  .p-zahlung-bezahlt, .p-zahlung-beleg_geprueft { color: #1b7f3b; font-weight: 600; }
  .p-zahlung-beleg_in_pruefung, .p-zahlung-in_bearbeitung { color: #8a6d00; font-weight: 600; }
  .p-zahlung-offen, .p-zahlung-beleg_abgelehnt, .p-zahlung-storniert { color: #b3261e; font-weight: 600; }
  #p-buchungen article a[role=button] { margin: .3rem .5rem .3rem 0; }`;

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
  <link rel="canonical" href="https://a.l8street.com/portal/">
  ${FAVICON_HTML}
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.slate.min.css">
  <style>${SHARED_CSS}${PORTAL_CSS}</style>
</head>
<body>
  ${HEADER_HTML}
  <main class="container">${PORTAL_INHALT}</main>
  ${FOOTER_HTML}
  <script id="portal-skript">window.portalBuchungTeile = ${portalBuchungTeile.toString()};
window.portalStandText = ${portalStandText.toString()};
(${portalStarte.toString()})('${PORTAL_DIENST}');</script>
</body>
</html>`;
}

module.exports = { portalSeiteHtml, portalBuchungTeile, portalStandText, PORTAL_DIENST };
