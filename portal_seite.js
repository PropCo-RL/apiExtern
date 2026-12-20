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
  const sende = (pfad, daten) => fetch(DIENST + pfad, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten) }); // try-ok: alle Aufrufer (anmelden, bestaetige) rufen sende() in try/catch auf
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
  const BADGE = { bezahlt: 'success', beleg_geprueft: 'success', beleg_in_pruefung: 'warning', in_bearbeitung: 'warning' };
  function baueTeil(t, knoepfe) {
    if (t.link) {
      const a = Object.assign(document.createElement('a'), { textContent: t.text, href: t.link, target: '_blank', rel: 'noopener', className: 'sub-region-btn' });
      return knoepfe.append(a);
    }
    const zahlung = t.art.startsWith('zahlung-') ? t.art.slice(8) : '';
    const el = document.createElement(t.art === 'titel' ? 'h3' : zahlung ? 'span' : 'p');
    el.textContent = t.text;
    el.className = zahlung ? 'badge badge-' + (BADGE[zahlung] || 'danger') : 'p-' + t.art;
    return el;
  }
  function zeichne(stand) {
    const ziel = $('p-buchungen');
    ziel.replaceChildren();
    if (!stand.buchungen.length) ziel.append(Object.assign(document.createElement('article'), { className: 'p-buchung', textContent: 'Zu Ihrer E-Mail finden wir gerade keine laufende oder kommende Buchung. Bitte melden Sie sich per WhatsApp.' }));
    stand.buchungen.forEach(b => {
      const karte = Object.assign(document.createElement('article'), { className: 'p-buchung' });
      const knoepfe = Object.assign(document.createElement('div'), { className: 'p-knoepfe' });
      window.portalBuchungTeile(b).forEach(t => { const el = baueTeil(t, knoepfe); if (el) karte.append(el); });
      [['PROBLEM', 'Problem melden'], ['AENDERUNG', 'Änderung anfragen']].forEach(([art, text]) => {
        const knopf = Object.assign(document.createElement('button'), { type: 'button', textContent: text, className: 'outline p-melde-knopf' });
        knopf.addEventListener('click', () => window.portalMelde(b.schluessel, art));
        knoepfe.append(knopf);
      });
      karte.append(knoepfe);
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

// Auswahl im Fenster – gleiche Schlüssel wie portal_dienst/Portal_Meldung_Speichern.mjs (MELDUNG_KATEGORIEN)
const PORTAL_KATEGORIEN = {
  PROBLEM: [['zugang', 'Zugang / Code funktioniert nicht'], ['heizung_wasser', 'Heizung / Warmwasser'], ['strom_internet', 'Strom / Internet'],
    ['defekt', 'Gerät oder Möbel defekt'], ['sauberkeit', 'Sauberkeit'], ['sonstiges', 'Sonstiges']],
  AENDERUNG: [['verlaengern', 'Aufenthalt verlängern'], ['umbuchen', 'Datum oder Personen ändern'], ['storno', 'Buchung stornieren']]
};

// Fenster „Problem melden“ / „Änderung anfragen“: eine Anfrage-ID je geöffnetem Fenster -> Doppelklick ergibt keine zweite Meldung
function portalMeldenStarte(DIENST, KATEGORIEN) {
  const $ = id => document.getElementById(id);
  const fall = { buchung: '', anfrageId: '' };
  window.portalMelde = (buchung, art) => {
    Object.assign(fall, { buchung, anfrageId: crypto.randomUUID() });
    $('p-d-titel').textContent = art === 'AENDERUNG' ? 'Änderung anfragen' : 'Problem melden';
    $('p-d-art').replaceChildren(...KATEGORIEN[art].map(([wert, text]) => Object.assign(document.createElement('option'), { value: wert, textContent: text })));
    $('p-d-text').value = '';
    $('p-d-meldung').textContent = '';
    $('p-d-senden').disabled = false;
    $('p-dialog').showModal();
  };
  $('p-d-zu').addEventListener('click', () => $('p-dialog').close());
  $('p-d-form').addEventListener('submit', async e => {
    e.preventDefault();
    $('p-d-senden').disabled = true;
    try {
      const antwort = await fetch(DIENST + '/melden', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (localStorage.getItem('l8_portal_sitzung') || '') },
        body: JSON.stringify({ ...fall, kategorie: $('p-d-art').value, text: $('p-d-text').value }) });
      const inhalt = await antwort.json().catch(() => ({}));
      if (!antwort.ok) { $('p-d-senden').disabled = false; $('p-d-meldung').textContent = inhalt.fehler || 'Nicht gesendet – bitte erneut versuchen oder per WhatsApp.'; return; }
      $('p-d-meldung').textContent = `Eingegangen: Nr. ${inhalt.nummer}. Wir melden uns per WhatsApp oder E-Mail.`;
    } catch (fehler) { $('p-d-senden').disabled = false; $('p-d-meldung').textContent = 'Gerade nicht erreichbar – bitte erneut versuchen oder per WhatsApp.'; }
  });
}

// Kopf: Marke aus der Mail (#t=…) sofort merken und aus der Adresse entfernen – bevor irgendein anderes Skript läuft
const PORTAL_KOPF_SKRIPT = `<script>(function(){var m=(location.hash.match(/[#&]t=([^&]+)/)||[])[1];window.L8_PORTAL_MARKE=m||'';if(m)history.replaceState(null,'',location.pathname);})();</script>`;

const PORTAL_HAKEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PORTAL_VORTEILE = ['Ohne Passwort', 'Code sofort nach Zahlung', 'Hilfe per WhatsApp'].map(t => `<li class="l8-vorteil">${PORTAL_HAKEN}${t}</li>`).join('');

// Aufbau wie die Startseite (Überschrift l8-held, weiße Karte wie das Suchformular, Häkchen-Zeile l8-vorteile)
const PORTAL_INHALT = `
<section id="p-anmelden" class="p-schmal">
  <div class="l8-held"><h1 class="l8-titel">Kundenportal</h1><p class="p-unter">Buchung, Zahlung und Zugangscode an einem Ort.</p></div>
  <article class="p-karte">
    <form id="p-form">
      <label for="p-email">E-Mail-Adresse aus Ihrer Buchung</label>
      <input type="email" id="p-email" name="email" autocomplete="email" placeholder="z. B. info@firma.de" required>
      <button type="submit">Zugang per E-Mail senden</button>
    </form>
    <p id="p-meldung" class="p-meldung" aria-live="polite"></p>
    <form id="p-code-form" hidden>
      <label for="p-code">Code aus der Mail</label>
      <input id="p-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="6 Ziffern" required>
      <button type="submit">Anmelden</button>
    </form>
  </article>
  <ul class="l8-vorteile">${PORTAL_VORTEILE}</ul>
</section>
<section id="p-link" class="p-schmal" hidden>
  <div class="l8-held"><h1 class="l8-titel">Kundenportal</h1><p class="p-unter">Ein Klick, und Sie sind angemeldet.</p></div>
  <article class="p-karte">
    <button type="button" id="p-link-knopf">Jetzt anmelden</button>
    <p id="p-link-meldung" class="p-meldung" aria-live="polite"></p>
  </article>
</section>
<section id="p-stand" class="p-schmal" hidden>
  <div class="l8-held"><h1 class="l8-titel">Ihre Buchungen</h1>
    <p class="p-unter"><span id="p-zeit">Wird geladen …</span> · <a href="#" id="p-neu" onclick="return false">Aktualisieren</a> · <a href="#" id="p-ab" onclick="return false">Abmelden</a></p></div>
  <div id="p-buchungen"></div>
  <div class="l8-info-kontakt"><a href="${PORTAL_WHATSAPP}" role="button">Frage oder Problem? WhatsApp</a></div>
</section>
<dialog id="p-dialog">
  <article class="p-karte">
    <h3 id="p-d-titel">Problem melden</h3>
    <form id="p-d-form">
      <label for="p-d-art">Worum geht es?</label>
      <select id="p-d-art" required></select>
      <label for="p-d-text">Kurz beschreiben</label>
      <textarea id="p-d-text" rows="4" maxlength="1000" placeholder="z. B. seit wann, welcher Raum, neues Datum" required></textarea>
      <button type="submit" id="p-d-senden">Senden</button>
      <button type="button" class="secondary outline" id="p-d-zu">Schließen</button>
    </form>
    <p id="p-d-meldung" class="p-meldung" aria-live="polite"></p>
  </article>
</dialog>`;

// Nur Abstände und Größen – Farben, Karten, Badges und Knöpfe kommen aus SHARED_CSS (css.js) und Pico
const PORTAL_CSS = `
  .p-schmal { max-width: 640px; margin: 0 auto; }
  .p-unter { color: var(--pico-muted-color); margin: 0; }
  .p-karte { padding: 1.25rem; }
  .p-karte label { font-size: 0.9rem; font-weight: 600; }
  .p-karte button { width: 100%; margin-bottom: 0; }
  .p-meldung { font-size: 0.9rem; margin: 0.8rem 0 0; }
  .p-meldung:empty { display: none; }
  #p-code-form { margin-top: 1rem; }
  .p-buchung { padding: 1.1rem 1.25rem; margin-bottom: 1.25rem; }
  .p-buchung h3 { font-size: 1.15rem; margin-bottom: 0.2rem; }
  .p-buchung .badge { margin: 0.2rem 0 0.6rem; }
  .p-klein { font-size: 0.85rem; color: var(--pico-muted-color); margin-bottom: 0.4rem; }
  .p-hinweis { font-size: 0.9rem; margin-bottom: 0.4rem; }
  .p-label { font-size: 0.8rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--pico-muted-color); margin: 0.6rem 0 0.3rem; }
  .p-code { font-size: 1.1rem; font-weight: 700; padding: 0.7rem 0.9rem; border: 1px solid var(--pico-border-color); border-radius: var(--pico-border-radius);
    background: var(--pico-background-color); margin-bottom: 0.5rem; overflow-wrap: anywhere; }
  .p-code2 { font-weight: 600; margin-bottom: 0.5rem; }
  .p-knoepfe { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.7rem; }
  .p-knoepfe .sub-region-btn { font-weight: 600; }
  .p-melde-knopf { width: auto; padding: 0.5rem 0.9rem; font-size: 0.88rem; margin: 0; }
  #p-dialog article { max-width: 520px; width: 100%; }
  #p-dialog button { width: 100%; }`;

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
  <style>${SHARED_CSS}</style>
  <style id="portal-stil">${PORTAL_CSS}</style>
</head>
<body>
  ${HEADER_HTML}
  <main class="container">${PORTAL_INHALT}</main>
  ${FOOTER_HTML}
  <script id="portal-skript">window.portalBuchungTeile = ${portalBuchungTeile.toString()};
window.portalStandText = ${portalStandText.toString()};
(${portalStarte.toString()})('${PORTAL_DIENST}');
(${portalMeldenStarte.toString()})('${PORTAL_DIENST}', ${JSON.stringify(PORTAL_KATEGORIEN)});</script>
</body>
</html>`;
}

module.exports = { portalSeiteHtml, portalBuchungTeile, portalStandText, PORTAL_DIENST };
