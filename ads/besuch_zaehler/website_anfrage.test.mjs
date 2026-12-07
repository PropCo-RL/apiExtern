// Tests Website-Anfrage (Formular „Angebot anfordern“) – echte Werte mit Quelle:
// - Zeitraum/Personen/Stadt: echte Buchung 01.12.2026 (Tab 'sites', BK-SITE-276409: Karlsruhe, 01.12.–17.12.2026, 2 Personen)
// - Kontakt: eigene öffentliche Angaben aus Kopf/Fuß der Website (+49 176 8480 1295, support@L8Street.com) – keine Kundendaten im Repo
// - Klick-ID-Format: wie gclid aus Google Ads (Buchstaben, Ziffern, _ und -)
// Regel (Inhaber 07.12.): 4 Felder, Kontakt Handy ODER E-Mail in einem Feld, Zeitraum oder „unbefristet“
import test from 'node:test';
import assert from 'node:assert/strict';
import { anfrage_baue_zeile, anfrage_kontakt_art, anfrage_pruefe_zeitraum, ANFRAGE_TABELLE } from './website_anfrage.mjs';
import { besuch_bearbeite_anfrage } from './besuch_zaehler.mjs';

const JETZT = new Date('2026-12-07T15:00:00Z');
const KARLSRUHE_01_12 = { stadt: 'Karlsruhe', von: '2026-12-01', bis: '2026-12-17', unbefristet: false, personen: 2,
  kontakt: '+49 176 8480 1295', seite: '/karlsruhe/', gclid: '', falle: '' };

test('Alltagsfall: Anfrage Karlsruhe 01.–17.12., 2 Personen, Handy -> Zeile in kommunikation.website_anfragen', async () => {
  const geschrieben = [];
  const status = await besuch_bearbeite_anfrage('POST', { origin: 'https://a.l8street.com' }, JSON.stringify(KARLSRUHE_01_12), JETZT,
    async (zeile, ziel) => geschrieben.push({ zeile, ziel }), '/anfrage');
  assert.equal(status, 201); // eindeutige Bestätigung: nur dann zeigt das Formular „Danke“ (Claude-Review #42)
  assert.deepEqual(geschrieben[0].ziel, ANFRAGE_TABELLE);
  const { anfrage_id, ...rest } = geschrieben[0].zeile;
  assert.match(anfrage_id, /^web:[0-9a-f-]{36}$/);
  assert.deepEqual(rest, { eingang: '2026-12-07T15:00:00.000Z', stadt: 'Karlsruhe', seite: '/karlsruhe/', von: '2026-12-01', bis: '2026-12-17',
    unbefristet: false, personen: 2, email: null, telefon: '+49 176 8480 1295', gclid: null });
});

test('E-Mail statt Handy, unbefristet, Klick-ID nach Zustimmung', () => {
  const z = anfrage_baue_zeile({ ...KARLSRUHE_01_12, kontakt: ' support@L8Street.com ', bis: '', unbefristet: true, gclid: 'Cj0KCQiA_abc-123' }, JETZT, 'x');
  assert.deepEqual([z.anfrage_id, z.email, z.telefon, z.bis, z.unbefristet, z.gclid], ['web:x', 'support@l8street.com', null, null, true, 'Cj0KCQiA_abc-123']);
  assert.equal(anfrage_baue_zeile({ ...KARLSRUHE_01_12, gclid: 'kaputt<script>' }, JETZT, 'x').gclid, null);
});

test('Ungültig -> nichts speichern: Kontakt, Personen, Stadt, Zeitraum, Spam-Falle', () => {
  const kaputt = [{ kontakt: '12345' }, { kontakt: 'name@firma' }, { kontakt: '' }, { personen: 0 }, { personen: 51 }, { personen: 2.5 },
    { stadt: '' }, { stadt: 7 }, { von: '01.12.2026' }, { bis: '2026-12-01' }, { bis: '' }, { falle: 'http://spam' }];
  for (const k of kaputt) assert.equal(anfrage_baue_zeile({ ...KARLSRUHE_01_12, ...k }, JETZT, 'x'), null, JSON.stringify(k));
  assert.equal(anfrage_baue_zeile(null, JETZT), null);
  assert.equal(anfrage_baue_zeile({ ...KARLSRUHE_01_12, personen: 50 }, JETZT, 'x').personen, 50);
  assert.equal(anfrage_baue_zeile({ ...KARLSRUHE_01_12, personen: 1 }, JETZT, 'x').personen, 1);
});

test('Kontakt-Art: Handy ab 7 Ziffern, E-Mail mit Domain, Länge begrenzt', () => {
  assert.equal(anfrage_kontakt_art('0176 84801295'), 'telefon');
  assert.equal(anfrage_kontakt_art('+49 (176) 848-01295'), 'telefon');
  assert.equal(anfrage_kontakt_art('123 456'), '');
  assert.equal(anfrage_kontakt_art('support@L8Street.com'), 'email');
  assert.equal(anfrage_kontakt_art(`${'a'.repeat(115)}@l8.de`), '');
  assert.equal(anfrage_kontakt_art(undefined), '');
  assert.deepEqual(anfrage_pruefe_zeitraum('2026-12-01', '2026-12-17', false), { von: '2026-12-01', bis: '2026-12-17', unbefristet: false });
  assert.equal(anfrage_pruefe_zeitraum('2026-12-17', '2026-12-17', false), null);
});

test('Formular nur von der eigenen Website; Besuch-Pfad bleibt Besuch', async () => {
  const ziele = [];
  const schreibe = async (z, ziel) => ziele.push(ziel.tabelle);
  assert.equal(await besuch_bearbeite_anfrage('POST', { origin: 'https://evil.example' }, JSON.stringify(KARLSRUHE_01_12), JETZT, schreibe, '/anfrage'), 403);
  assert.equal(await besuch_bearbeite_anfrage('POST', { origin: 'https://a.l8street.com' }, JSON.stringify({ seite: '/karlsruhe/' }), JETZT, schreibe, '/'), 204);
  assert.equal(await besuch_bearbeite_anfrage('POST', { origin: 'https://a.l8street.com' }, JSON.stringify({ seite: '/karlsruhe/' }), JETZT, schreibe, '/anfrage'), 400);
  assert.equal(await besuch_bearbeite_anfrage('POST', { origin: 'https://a.l8street.com' }, JSON.stringify(KARLSRUHE_01_12), JETZT, schreibe, '/anfrage?x=1'), 201);
  assert.deepEqual(ziele, ['website_besuche', 'website_anfragen']);
});
