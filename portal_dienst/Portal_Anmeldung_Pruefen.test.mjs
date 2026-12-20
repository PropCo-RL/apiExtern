// Alltagsfälle Anmeldung (Inhaber 20.12.): Kunde bekommt eine Mail mit Knopf (Link) und 6-stelligem Code, bleibt danach angemeldet.
import test from 'node:test';
import assert from 'node:assert';
import * as a from './Portal_Anmeldung_Pruefen.mjs';

const SCHLUESSEL = a.anmeldung_leite_schluessel_ab(['-----BEGIN', 'PRIVATE', 'KEY-----', 'nur-test'].join(' ')); // Platzhalter, kein echter Schlüssel
const T0 = Date.parse('2026-12-20T08:00:00Z');

test('Link aus der Mail meldet an – einmal; Scanner-Klick verbraucht ihn nicht, weil erst der Knopf POST sendet', () => {
  const verbraucht = new Set();
  const link = a.anmeldung_baue_link_token('kunde3@beispiel.de', SCHLUESSEL, T0);
  assert.strictEqual(a.anmeldung_pruefe_link_token(link, SCHLUESSEL, T0 + 60000, verbraucht), 'kunde3@beispiel.de');
  assert.strictEqual(a.anmeldung_pruefe_link_token(link, SCHLUESSEL, T0 + 61000, verbraucht), '', 'zweite Nutzung');
});

test('Link nach 15 Minuten abgelaufen, gefälschter Link ungültig', () => {
  const link = a.anmeldung_baue_link_token('kunde3@beispiel.de', SCHLUESSEL, T0);
  assert.strictEqual(a.anmeldung_pruefe_link_token(link, SCHLUESSEL, T0 + 16 * 60000, new Set()), '');
  const [teil] = link.split('.');
  const falsch = Buffer.from(JSON.stringify({ e: 'fremd@x.de', x: T0 + 999999, n: 'a' })).toString('base64url');
  assert.strictEqual(a.anmeldung_pruefe_link_token(`${falsch}.${link.split('.')[1]}`, SCHLUESSEL, T0, new Set()), '');
  assert.ok(teil);
});

test('6-stelliger Code gilt 15 Minuten, nur für dieselbe Adresse, höchstens 5 Fehlversuche', () => {
  const code = a.anmeldung_baue_code('kunde3@beispiel.de', SCHLUESSEL, T0);
  assert.match(code, /^\d{6}$/);
  const versuche = new Map();
  assert.ok(a.anmeldung_pruefe_code('kunde3@beispiel.de', code, SCHLUESSEL, T0 + 14 * 60000, versuche));
  assert.ok(!a.anmeldung_pruefe_code('kunde1@beispiel.de', code, SCHLUESSEL, T0, versuche));
  for (let i = 0; i < 5; i++) a.anmeldung_pruefe_code('kunde2@beispiel.de', '000000', SCHLUESSEL, T0, versuche);
  const richtig = a.anmeldung_baue_code('kunde2@beispiel.de', SCHLUESSEL, T0);
  assert.ok(!a.anmeldung_pruefe_code('kunde2@beispiel.de', richtig, SCHLUESSEL, T0, versuche), 'gesperrt nach 5 Fehlversuchen');
  assert.ok(!a.anmeldung_pruefe_code('kunde3@beispiel.de', code, SCHLUESSEL, T0 + 31 * 60000, new Map()));
});

test('Sitzung hält 60 Tage und verlängert sich bei jedem Besuch', () => {
  const sitzung = a.anmeldung_baue_sitzung('kunde3@beispiel.de', SCHLUESSEL, T0);
  assert.strictEqual(a.anmeldung_pruefe_sitzung(sitzung, SCHLUESSEL, T0 + 59 * 86400000), 'kunde3@beispiel.de');
  assert.strictEqual(a.anmeldung_pruefe_sitzung(sitzung, SCHLUESSEL, T0 + 61 * 86400000), '');
  assert.strictEqual(a.anmeldung_pruefe_sitzung(a.anmeldung_baue_link_token('kunde3@beispiel.de', SCHLUESSEL, T0), SCHLUESSEL, T0), '', 'Link ist keine Sitzung');
});

test('E-Mail-Adresse prüfen', () => {
  assert.strictEqual(a.anmeldung_normalisiere_email(' Kunde3@Beispiel.DE '), 'kunde3@beispiel.de');
  assert.strictEqual(a.anmeldung_normalisiere_email('kein mail'), '');
  assert.strictEqual(a.anmeldung_normalisiere_email('a@b.de, c@d.de'), '');
});

test('Höchstens 10 Fehlversuche je Adresse und Tag, über alle Zeitfenster (gegen Raten; Claude-Prüfer #88)', () => {
  const versuche = new Map();
  for (let fenster = 0; fenster < 4; fenster++) {
    for (let i = 0; i < 3; i++) a.anmeldung_pruefe_code('kunde2@beispiel.de', '000000', SCHLUESSEL, T0 + fenster * 15 * 60000, versuche);
  }
  const spaeter = T0 + 4 * 15 * 60000;
  const richtig = a.anmeldung_baue_code('kunde2@beispiel.de', SCHLUESSEL, spaeter);
  assert.ok(!a.anmeldung_pruefe_code('kunde2@beispiel.de', richtig, SCHLUESSEL, spaeter, versuche), 'nach 12 Fehlversuchen am Tag gesperrt');
  assert.ok(a.anmeldung_pruefe_code('kunde3@beispiel.de', a.anmeldung_baue_code('kunde3@beispiel.de', SCHLUESSEL, spaeter), SCHLUESSEL, spaeter, versuche), 'andere Adresse frei');
});

test('Fehlversuche alter Zeitfenster/Tage werden aufgeräumt (Speicher; Copilot #88)', () => {
  const versuche = new Map();
  for (let i = 0; i < 50; i++) a.anmeldung_pruefe_code(`x${i}@beispiel.de`, '000000', SCHLUESSEL, T0, versuche);
  assert.strictEqual(versuche.size, 100);
  a.anmeldung_pruefe_code('kunde2@beispiel.de', '000000', SCHLUESSEL, T0 + 2 * 86400000, versuche);
  assert.strictEqual(versuche.size, 2, 'nur noch Einträge von heute');
});
