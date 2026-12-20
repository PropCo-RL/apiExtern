// =================================================================
// KUNDENPORTAL – BROWSER-SKRIPT (Inhaber 20.12.): wird als Text in /portal/ geschrieben (portal_seite.js).
// Anmeldung (Knopf aus der Mail oder 6-stelliger Code), Stand laden (alle 60 s), Karten zeichnen, Melden in 3 Schritten.
// Kundendaten nur per textContent, nie innerHTML. Aufbau nach UX-Forschung (NN/g, GOV.UK, Baymard; Quellen im PR-Text).
// =================================================================

// Anmeldung und Laden
// funktion-ok: Browser-Skript wird als Ganzes in die Seite geschrieben; die inneren Funktionen haben je höchstens 30 Zeilen
function portalStarte(DIENST) {
  const $ = id => document.getElementById(id);
  const zeige = id => ['p-anmelden', 'p-link', 'p-stand'].forEach(x => { $(x).hidden = x !== id; });
  const sitzung = { lies: () => localStorage.getItem('l8_portal_sitzung') || '', setze: s => localStorage.setItem('l8_portal_sitzung', s), weg: () => localStorage.removeItem('l8_portal_sitzung') };
  const sende = (pfad, daten) => fetch(DIENST + pfad, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten) }); // try-ok: alle Aufrufer rufen sende() in try/catch auf
  const melde = (id, text) => { $(id).textContent = text; };
  // Meldung dort zeigen, wo der Gast gerade ist (nach dem ersten Versand ist der E-Mail-Schritt verborgen)
  const meldeSichtbar = text => melde($('p-schritt-code').hidden ? 'p-meldung' : 'p-code-meldung', text);
  // Abmelden/Sitzung abgelaufen: Karten (Türcodes, Rechnungslinks) und Stand-Zeit aus der Seite entfernen
  function abmelden() {
    sitzung.weg();
    $('p-buchungen').replaceChildren();
    $('p-zeit').textContent = '';
    zeige('p-anmelden');
  }
  async function mailAnfordern(e) {
    if (e) e.preventDefault();
    melde('p-meldung', 'Wird gesendet …');
    try {
      const antwort = await sende('/anmelden', { email: $('p-email').value });
      if (antwort.status === 400) return meldeSichtbar('Diese E-Mail-Adresse ist nicht vollständig. Bitte prüfen, z. B. name@firma.de.');
      if (!antwort.ok) throw new Error(String(antwort.status));
      melde('p-meldung', '');
      $('p-an-adresse').textContent = $('p-email').value.trim();
      $('p-schritt-email').hidden = true;
      $('p-schritt-code').hidden = false;
      $('p-code').focus();
    } catch (fehler) { meldeSichtbar('Gerade nicht erreichbar – bitte in einer Minute erneut versuchen oder per WhatsApp melden.'); }
  }
  async function bestaetige(daten, meldeId) {
    try {
      const antwort = await sende('/bestaetigen', daten);
      const inhalt = await antwort.json().catch(() => ({}));
      if (!antwort.ok && daten.marke) return linkUngueltig(inhalt.fehler);
      if (!antwort.ok) return melde(meldeId, inhalt.fehler || 'Code abgelaufen oder falsch – tippen Sie auf „Code erneut senden“.');
      sitzung.setze(inhalt.sitzung);
      lade();
    } catch (fehler) { melde(meldeId, 'Gerade nicht erreichbar – bitte erneut versuchen.'); }
  }
  // Link aus der Mail abgelaufen oder schon benutzt -> zurück zur E-Mail-Anmeldung mit Hinweis (sonst steckt der Gast fest)
  function linkUngueltig(text) {
    zeige('p-anmelden');
    melde('p-meldung', text || 'Dieser Link ist abgelaufen oder wurde schon benutzt. Bitte hier neu anfordern.');
    $('p-email').focus();
  }
  async function lade() {
    const s = sitzung.lies();
    if (!s) return zeige('p-anmelden');
    zeige('p-stand');
    try {
      const antwort = await fetch(DIENST + '/stand', { headers: { Authorization: 'Bearer ' + s } });
      if (sitzung.lies() !== s) return; // inzwischen abgemeldet oder anderes Konto: alte Antwort verwerfen
      if (antwort.status === 401) return abmelden();
      if (!antwort.ok) throw new Error(String(antwort.status));
      const stand = await antwort.json();
      if (sitzung.lies() !== s) return;
      if (stand.sitzung) sitzung.setze(stand.sitzung);
      window.portalZeichne(stand);
    } catch (fehler) { $('p-zeit').textContent = 'Gerade nicht erreichbar – wir versuchen es gleich erneut.'; }
  }
  window.portalLade = lade;
  $('p-form').addEventListener('submit', mailAnfordern);
  $('p-code-form').addEventListener('submit', e => { e.preventDefault(); bestaetige({ email: $('p-email').value, code: $('p-code').value }, 'p-code-meldung'); });
  $('p-erneut').addEventListener('click', () => { melde('p-code-meldung', 'Neuer Code ist unterwegs.'); mailAnfordern(); });
  $('p-andere').addEventListener('click', () => { $('p-schritt-code').hidden = true; $('p-schritt-email').hidden = false; $('p-email').focus(); });
  $('p-neu').addEventListener('click', lade);
  $('p-ab').addEventListener('click', abmelden);
  // Anderer Tab: abgemeldet -> Karten weg; anderes Konto angemeldet -> Karten weg und neu laden; reine Verlängerung -> nichts
  function kontoVon(s) {
    try {
      return JSON.parse(atob(String(s || '').split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).e || '';
    } catch (fehler) {
      return '';
    }
  }
  window.addEventListener('storage', e => {
    if (e.key !== 'l8_portal_sitzung' || $('p-stand').hidden) return;
    if (!e.newValue) return abmelden();
    if (kontoVon(e.newValue) !== kontoVon(e.oldValue)) { $('p-buchungen').replaceChildren(); $('p-zeit').textContent = ''; lade(); }
  });
  const marke = window.L8_PORTAL_MARKE;
  if (marke) { zeige('p-link'); $('p-link-knopf').addEventListener('click', () => bestaetige({ marke }, 'p-link-meldung')); } else lade();
  setInterval(() => { if (!document.hidden && sitzung.lies() && !$('p-stand').hidden && !$('p-dialog').open) lade(); }, 60000);
  setInterval(() => { const z = $('p-zeit'); if (z.dataset.stand) z.textContent = window.portalStandText(z.dataset.stand, Date.now()); }, 20000);
}

// Karten: Teile aus portalBuchungTeile, dann Knöpfe, dann „Ihre Meldungen“ (bleiben sichtbar, Baymard: kurze Hinweise werden übersehen)
// funktion-ok: Browser-Skript wird als Ganzes in die Seite geschrieben; die inneren Funktionen haben je höchstens 30 Zeilen
function portalZeichne(stand) {
  const neu = (tag, eigenschaften) => Object.assign(document.createElement(tag), eigenschaften || {});
  const TON = { erfolg: 'badge badge-success', warten: 'badge badge-warning', handeln: 'badge badge-danger', neutral: 'badge p-neutral' };
  const ZEICHEN = { erfolg: '✓ ', warten: '⏳ ', handeln: '! ', neutral: '' };
  function teil(t) {
    if (t.art === 'status') return neu('p', { className: TON[t.ton] || 'badge p-neutral', textContent: (ZEICHEN[t.ton] || '') + t.text });
    if (t.link) {
      const a = neu('a', { textContent: t.text, href: t.link, target: '_blank', rel: 'noopener', className: t.art === 'aktion' ? 'p-aktion' : 'sub-region-btn' });
      if (t.art === 'aktion') a.setAttribute('role', 'button');
      return a;
    }
    const el = neu(t.art === 'titel' ? 'h3' : 'p', { className: 'p-' + t.art, textContent: t.text });
    if (t.art === 'code-hilfe') return neu('button', { type: 'button', className: 'outline secondary p-melde-knopf p-code-hilfe', textContent: t.text, onclick: () => window.portalMeldeZugang(t.schluessel) });
    if (t.art === 'code' && navigator.clipboard) el.append(neu('button', { type: 'button', className: 'outline p-kopieren', textContent: 'Kopieren', onclick: () => navigator.clipboard.writeText(t.text) }));
    return el;
  }
  function meldungen(b) {
    const eigene = (stand.meldungen || []).filter(m => m.schluessel === b.schluessel);
    if (!eigene.length) return null;
    const box = neu('div', { className: 'p-meldungen' });
    box.append(neu('p', { className: 'p-label', textContent: 'Ihre Meldungen' }));
    eigene.forEach(m => {
      const zeile = neu('p', { className: 'p-klein', textContent: `${new Date(m.eingang).toLocaleDateString('de-DE')} · ${m.titel} · Nr. ${m.nummer} ` });
      zeile.append(neu('span', { className: 'badge p-neutral', textContent: m.statusText }));
      box.append(zeile);
    });
    return box;
  }
  const ziel = document.getElementById('p-buchungen');
  ziel.replaceChildren();
  if (!stand.buchungen.length) ziel.append(neu('article', { className: 'p-buchung', textContent: 'Zu Ihrer E-Mail finden wir gerade keine laufende oder kommende Buchung. Bitte schreiben Sie uns per WhatsApp.' }));
  stand.buchungen.forEach(b => {
    const karte = neu('article', { className: 'p-buchung' }), knoepfe = neu('div', { className: 'p-knoepfe' });
    window.portalBuchungTeile(b).forEach(t => karte.append(teil({ ...t, schluessel: b.schluessel })));
    [['PROBLEM', 'Problem melden'], ['AENDERUNG', 'Änderung anfragen']].forEach(([art, text]) => knoepfe.append(neu('button', { type: 'button', textContent: text, className: 'outline p-melde-knopf', onclick: () => window.portalMelde(b.schluessel, art) })));
    karte.append(knoepfe);
    const liste = meldungen(b);
    if (liste) karte.append(liste);
    ziel.append(karte);
  });
  const zeit = document.getElementById('p-zeit');
  zeit.dataset.stand = stand.gelesen;
  zeit.textContent = window.portalStandText(stand.gelesen, Date.now());
}

// Melden in 3 Schritten (GOV.UK: eine Frage je Schritt): Art als Kachel -> kurz beschreiben -> Bestätigung mit Nummer.
// Eine Anfrage-ID je geöffnetem Fenster -> Doppelklick ergibt keine zweite Meldung.
// funktion-ok: Browser-Skript wird als Ganzes in die Seite geschrieben; die inneren Funktionen haben je höchstens 30 Zeilen
function portalMeldenStarte(DIENST, KATEGORIEN, WHATSAPP) {
  const $ = id => document.getElementById(id);
  const fall = { buchung: '', anfrageId: '', kategorie: '' };
  const schritt = n => ['p-d-1', 'p-d-2', 'p-d-3'].forEach((id, i) => { $(id).hidden = i !== n - 1; });
  window.portalMelde = (buchung, art) => {
    Object.assign(fall, { buchung, anfrageId: crypto.randomUUID(), kategorie: '' });
    $('p-d-titel').textContent = art === 'AENDERUNG' ? 'Änderung anfragen' : 'Problem melden';
    $('p-d-kacheln').replaceChildren(...KATEGORIEN[art].map(([wert, text, zeichen]) => Object.assign(document.createElement('button'), {
      type: 'button', className: 'outline p-kachel', textContent: `${zeichen} ${text}`, onclick: () => waehle(wert, text) })));
    $('p-d-text').value = '';
    $('p-d-meldung').textContent = '';
    schritt(1);
    $('p-dialog').showModal();
  };
  // „Code geht nicht?“ am Zugangscode: Melden direkt bei Schritt 2 mit Art „Zugang / Code“ (spart einen Schritt vor der Tür)
  window.portalMeldeZugang = buchung => {
    window.portalMelde(buchung, 'PROBLEM');
    const [wert, text] = KATEGORIEN.PROBLEM.find(k => k[0] === 'zugang');
    waehle(wert, text);
  };
  function waehle(wert, text) {
    fall.kategorie = wert;
    $('p-d-gewaehlt').textContent = text;
    $('p-d-senden').disabled = false;
    $('p-d-sofort').hidden = wert !== 'zugang';
    schritt(2);
    $('p-d-text').focus();
  }
  async function sende(e) {
    e.preventDefault();
    $('p-d-senden').disabled = true;
    try {
      const antwort = await fetch(DIENST + '/melden', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (localStorage.getItem('l8_portal_sitzung') || '') },
        body: JSON.stringify({ ...fall, text: $('p-d-text').value }) });
      const inhalt = await antwort.json().catch(() => ({}));
      if (!antwort.ok) { $('p-d-senden').disabled = false; $('p-d-meldung').textContent = inhalt.fehler || 'Nicht gesendet – bitte erneut versuchen oder per WhatsApp.'; return; }
      $('p-d-nummer').textContent = `Eingegangen: Nr. ${inhalt.nummer}`;
      $('p-d-wa').href = WHATSAPP + '?text=' + encodeURIComponent(`Meldung Nr. ${inhalt.nummer}`);
      schritt(3);
      window.portalLade();
    } catch (fehler) { $('p-d-senden').disabled = false; $('p-d-meldung').textContent = 'Gerade nicht erreichbar – bitte erneut versuchen oder per WhatsApp.'; }
  }
  $('p-d-zurueck').addEventListener('click', () => schritt(1));
  document.querySelectorAll('.p-d-zu').forEach(k => k.addEventListener('click', () => $('p-dialog').close()));
  $('p-d-form').addEventListener('submit', sende);
}

module.exports = { portalStarte, portalZeichne, portalMeldenStarte };
