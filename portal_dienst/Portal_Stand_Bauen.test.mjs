// Alltagsfälle Kundenportal (Inhaber 20.12.): Kunde meldet sich an und sieht sofort Buchung, Zahlung und – nach Freigabe – den Code.
// Freigaberegel wie heute im Check-in (07.2 7_Gmail_Senden.js:72): RE Status „Bezahlt“ ODER Beleg geprüft (Gemini „ERFOLGREICH“), nie bei „Storniert“.
import test from 'node:test';
import assert from 'node:assert';
import { RE, D, OUTPUT } from './Portal_Testdaten.mjs';
import { portal_stand_baue, portal_stand_hat_email } from './Portal_Stand_Bauen.mjs';

const JETZT = new Date('2026-12-20T08:00:00+01:00');
const tabellen = { re: RE, vl: [RE[0]], d: D, output: OUTPUT, archiv: [OUTPUT[0]] };
const stand = email => portal_stand_baue(tabellen, email, JETZT);

test('Bezahlt -> Code und Adresse sichtbar', () => {
  const [b] = stand('kunde1@beispiel.de').buchungen;
  assert.strictEqual(b.zahlung.art, 'BEZAHLT');
  assert.strictEqual(b.checkin.code, 'CODE-bsf4r');
  assert.strictEqual(b.checkin.code2, 'CODE2-bsf4r');
  assert.match(b.wohnung.adresse, /Bleichstraße 35, 75173 Pforzheim/);
  assert.strictEqual(b.checkin.parken, 'Goldschmiedeschulstraße 6, 75173 Pforzheim, Germany');
});

test('Beleg geprüft (Gemini ERFOLGREICH), Rechnung noch Offen -> Code sofort sichtbar', () => {
  const [b] = stand('kunde2@beispiel.de').buchungen;
  assert.strictEqual(b.zahlung.art, 'BELEG_GEPRUEFT');
  assert.strictEqual(b.checkin.code, 'CODE-besigheim0');
});

test('Offen ohne Beleg -> kein Code, Rechnungslink', () => {
  const s = stand('kunde3@beispiel.de');
  assert.strictEqual(s.buchungen.length, 1, 'alter Aufenthalt (Abreise > 7 Tage vorbei) wird ausgeblendet');
  const [b] = s.buchungen;
  assert.strictEqual(b.zahlung.art, 'OFFEN');
  assert.strictEqual(b.zahlung.rechnung, 'https://drive.google.com/uc?export=download&id=RE3');
  assert.strictEqual(b.checkin, null);
  assert.strictEqual(b.lodgify, '24929989');
});

test('Beleg abgelehnt -> Hinweis, kein Code', () => {
  const [b] = stand('kunde5b@beispiel.eu').buchungen;
  assert.strictEqual(b.zahlung.art, 'BELEG_ABGELEHNT');
  assert.strictEqual(b.checkin, null);
});

test('Kürzel mit Großbuchstaben findet die Wohnung trotzdem', () => {
  const [b] = stand('KUNDE4@beispiel.lt ').buchungen;
  assert.match(b.wohnung.adresse, /Friedrichstraße 9/);
});

test('Multi-Rechnung ohne Lodgify-Nummer: Status aus RE', () => {
  const [b] = stand('kunde6@beispiel.de').buchungen;
  assert.strictEqual(b.zahlung.art, 'OFFEN');
  assert.strictEqual(b.lodgify, '');
});

test('Unbekannte oder Teil-Adresse findet nichts (keine Teiltreffer)', () => {
  assert.strictEqual(stand('kunde5@beispiel').buchungen.length, 0);
  assert.strictEqual(stand('nicht@da.de').buchungen.length, 0);
  assert.ok(portal_stand_hat_email('kunde5@beispiel.eu, kunde5b@beispiel.eu', 'kunde5b@beispiel.eu'));
  assert.ok(!portal_stand_hat_email('xkunde5@beispiel.eu', 'kunde5@beispiel.eu'));
});

test('Storniert -> kein Code, auch wenn ein Beleg geprüft wäre', () => {
  const t = { ...tabellen, re: [RE[0], [...RE[4]].map((w, i) => (i === 8 ? 'kunde7@beispiel.de' : w))], output: [OUTPUT[0], [...OUTPUT[1]].map((w, i) => (i === 6 ? '24579810' : i === 18 ? 'ERFOLGREICH' : w))] };
  const [b] = portal_stand_baue(t, 'kunde7@beispiel.de', JETZT).buchungen;
  assert.strictEqual(b.zahlung.art, 'STORNIERT');
  assert.strictEqual(b.checkin, null);
});

test('Verlängerung verlängert die Abreise der Buchung', () => {
  const kopfVl = [...RE[0]].map((k, i) => (i === 10 ? 'Anreise ' : i === 11 ? 'Abreise (Neu)' : k));
  const vl = [...RE[3]].map((w, i) => (i === 10 ? '30.01.2027' : i === 11 ? '28.02.2027' : i === 31 ? 'Offen' : w));
  const [b] = portal_stand_baue({ ...tabellen, vl: [kopfVl, vl] }, 'kunde3@beispiel.de', JETZT).buchungen;
  assert.strictEqual(b.abreise, '28.02.2027');
  assert.strictEqual(b.verlaengerungen.length, 1);
  assert.strictEqual(b.verlaengerungen[0].zahlung.art, 'OFFEN');
});
