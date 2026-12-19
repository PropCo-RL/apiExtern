// Tests: node --test pruefungen/59_60_urteil_ladezeit.test.mjs (Inhaber 19.12.)
// Alltagsfall: PR 86 ändert die Startseite, Prüfung legt 6 Screenshots ab; der Inhaber antwortet im Chat „alles gut, nur
// Handy-Startseite schlecht: zu viel Text oben“ -> Claude trägt ein, erst dann wird der Check grün.
// Nach dem Merge misst die Live-Prüfung die Ladezeit (Messwerte a.l8street.com 19.12.: LCP 2,0 s, CLS 0,002, TBT 330 ms).
import test from 'node:test';
import assert from 'node:assert';
import { urteil_pruefe, urteil_plane_eintrag } from './59_design_urteil.mjs';
import { ladezeit_bewerte, ladezeit_median, ladezeit_werte_aus_feld } from './60_ladezeit_live.mjs';

const P = 'PR86_abcdef1_';
const zeilen = [
  ['inhaber_20261219_handy_01', 'gut', 'Stand OK'],
  [`${P}startseite_desktop`, '', ''], [`${P}startseite_handy`, '', ''],
  ['PR86_0000000_startseite_handy', '', '']]; // älterer Commit zählt nicht

test('Urteil: rot solange eine Zeile des Commits offen ist, rot ohne Ablage, grün wenn alles entschieden', () => {
  assert.strictEqual(urteil_pruefe(zeilen, P).code, 1);
  assert.match(urteil_pruefe(zeilen, P).text, /2 von 2/);
  assert.match(urteil_pruefe(zeilen, 'PR99_x_').text, /Ablage fehlt/);
  const fertig = zeilen.map(z => (z[0].startsWith(P) ? [z[0], 'Gut ', ''] : z));
  assert.strictEqual(urteil_pruefe(fertig, P).code, 0);
});

test('Eintragen: Einzelurteil vor Gesamturteil, Wortlaut als Begründung, Zeilennummer im Sheet', () => {
  const plan = urteil_plane_eintrag(zeilen, P, { urteil: 'gut', begruendung: 'zu viel Text oben', einzeln: { startseite_handy: 'schlecht' } });
  assert.deepStrictEqual(plan.aenderungen, [
    { zeile: 3, urteil: 'gut', begruendung: 'zu viel Text oben' },
    { zeile: 4, urteil: 'schlecht', begruendung: 'zu viel Text oben' }]);
});

test('Eintragen: ohne gültiges Urteil oder ohne Zeilen wird nichts geschrieben', () => {
  assert.match(urteil_plane_eintrag(zeilen, P, { urteil: 'ok' }).fehler, /Kein gültiges Urteil/);
  assert.match(urteil_plane_eintrag(zeilen, 'PR99_x_', { urteil: 'gut' }).fehler, /Keine Zeilen/);
});

test('Ladezeit: Messwerte 19.12. sind OK, Blockierzeit nur Hinweis; LCP > 2,5 s oder CLS > 0,1 Pflicht', () => {
  const heute = ladezeit_median([{ lcp: 2016, cls: 0.002, tbt: 330 }, { lcp: 2400, cls: 0.01, tbt: 280 }, { lcp: 1900, cls: 0, tbt: 350 }]);
  assert.strictEqual(heute.lcp, 2016);
  const e = ladezeit_bewerte(heute);
  assert.deepStrictEqual(e.pflicht, []);
  assert.strictEqual(e.hinweis.length, 1);
  assert.strictEqual(ladezeit_bewerte({ lcp: 3100, cls: 0.2 }).pflicht.length, 2);
  assert.strictEqual(ladezeit_median([]), null);
  assert.strictEqual(ladezeit_median([{ lcp: undefined, cls: 0, tbt: 0 }]), null, 'LCP fehlt = Lauf ausgefallen');
  assert.strictEqual(ladezeit_median([{ lcp: 2000, cls: 0, tbt: 0 }, { lcp: 2800, cls: 0, tbt: 0 }]).lcp, 2400, 'ein Lauf ausgefallen: Mittel der beiden');
});

test('Ladezeit: echte Nutzerdaten (Seite vor Domain), INP Pflicht, ohne LCP/CLS keine Aussage', () => {
  const psi = { originLoadingExperience: { metrics: { LARGEST_CONTENTFUL_PAINT_MS: { percentile: 2100 }, CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 5 }, INTERACTION_TO_NEXT_PAINT: { percentile: 250 } } } };
  const w = ladezeit_werte_aus_feld(psi);
  assert.strictEqual(w.art, 'echte Nutzer (Domain)');
  assert.strictEqual(w.cls, 0.05);
  assert.match(ladezeit_bewerte(w).pflicht[0], /250 ms/);
  assert.strictEqual(ladezeit_werte_aus_feld({ loadingExperience: { metrics: {} } }), null);
});
