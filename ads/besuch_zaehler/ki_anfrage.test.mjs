// Tests KI-Anfrage + Benachrichtigung (Inhaber 09.12., Stufe 2) – echte Werte mit Quelle:
// - Anfrage: echte Buchung 01.12.2026 (Tab 'sites', BK-SITE-276409: Karlsruhe, 01.12.–17.12.2026, 2 Personen), wie website_anfrage.test.mjs
// - Kontakt: eigene öffentliche Angaben der Website (+49 176 8480 1295, support@L8Street.com) – keine Kundendaten im Repo
// - Kundentest 09.12.2026 über llms.txt: Pforzheim, 15.–20.12.2026, 4 Personen
// Regel (Inhaber 09.12.): Assistenten schicken eine Anfrage, nie eine Buchung; jede neue Anfrage (Formular und Assistent)
// meldet sich per Mail an benachrichtigung@l8street.com; scheitert die Mail, bleibt die Anfrage trotzdem gespeichert.
import test from 'node:test';
import assert from 'node:assert/strict';
import { besuch_bearbeite_anfrage } from './besuch_zaehler.mjs';
import { ki_anfrage_baue_zeile, ki_grenze_erreicht, KI_GRENZE } from './ki_anfrage.mjs';
import { mail_baue_text, mail_baue_roh, MAIL_KONFIG } from './anfrage_mail.mjs';

const JETZT = new Date('2026-12-09T15:00:00Z');
const KARLSRUHE_01_12 = { stadt: 'Karlsruhe', von: '2026-12-01', bis: '2026-12-17', personen: 2, kontakt: '+49 176 8480 1295',
  einverstanden: true, assistent: 'ChatGPT', wohnung: 'https://a.l8street.com/a/eb13/' };

function merker() {
  const m = { zeilen: [], mails: [] };
  m.schreibe = async (zeile, ziel) => m.zeilen.push({ zeile, ziel });
  m.melde = async (zeile) => m.mails.push(zeile);
  return m;
}

test('Alltagsfall: Assistent schickt Anfrage Karlsruhe 01.–17.12., 2 Personen -> gespeichert und gemeldet, keine Buchung', async () => {
  const m = merker();
  const status = await besuch_bearbeite_anfrage('POST', {}, JSON.stringify(KARLSRUHE_01_12), JETZT, m.schreibe, '/ki-anfrage', m.melde, []);
  assert.equal(status, 201);
  assert.deepEqual(m.zeilen[0].ziel, { datensatz: 'kommunikation', tabelle: 'website_anfragen' });
  const { anfrage_id, ...rest } = m.zeilen[0].zeile;
  assert.match(anfrage_id, /^ki:[0-9a-f-]{36}$/);
  assert.deepEqual(rest, { eingang: '2026-12-09T15:00:00.000Z', stadt: 'Karlsruhe', seite: 'ki:chatgpt /a/eb13/', von: '2026-12-01', bis: '2026-12-17',
    unbefristet: false, personen: 2, email: null, telefon: '+49 176 8480 1295', gclid: null });
  assert.equal(m.mails.length, 1);
  const mail = mail_baue_text(m.mails[0]);
  assert.equal(mail.betreff, 'Neue Anfrage (KI-Assistent): Karlsruhe, 01.12.2026–17.12.2026, 2 Personen');
  assert.match(mail.text, /Kontakt: \+49 176 8480 1295/);
  assert.match(mail.text, /Quelle: ki:chatgpt \/a\/eb13\//);
  assert.match(mail.text, /keine Buchung/);
});

test('Formular der Website meldet sich genauso; E-Mail-Kontakt und unbefristet stehen in der Mail', async () => {
  const m = merker();
  const formular = { stadt: 'Pforzheim', von: '2026-12-15', bis: '', unbefristet: true, personen: 4, kontakt: 'support@L8Street.com', seite: '/pforzheim/', gclid: '', falle: '' };
  assert.equal(await besuch_bearbeite_anfrage('POST', { origin: 'https://a.l8street.com' }, JSON.stringify(formular), JETZT, m.schreibe, '/anfrage', m.melde), 201);
  const mail = mail_baue_text(m.mails[0]);
  assert.equal(mail.betreff, 'Neue Anfrage (Website): Pforzheim, ab 15.12.2026 unbefristet, 4 Personen');
  assert.match(mail.text, /Kontakt: support@l8street\.com/);
  assert.match(m.zeilen[0].zeile.anfrage_id, /^web:/);
});

test('Mail scheitert -> Anfrage bleibt gespeichert und bestätigt; ein Besuch löst keine Mail aus', async () => {
  const m = merker();
  const kaputt = async () => { throw new Error('Gmail 403'); };
  assert.equal(await besuch_bearbeite_anfrage('POST', {}, JSON.stringify(KARLSRUHE_01_12), JETZT, m.schreibe, '/ki-anfrage', kaputt, []), 201);
  assert.equal(m.zeilen.length, 1);
  assert.equal(await besuch_bearbeite_anfrage('POST', { origin: 'https://a.l8street.com' }, JSON.stringify({ seite: '/karlsruhe/' }), JETZT, m.schreibe, '/', m.melde), 204);
  assert.equal(m.mails.length, 0);
});

test('Ungültig -> nichts speichern, nichts melden: ohne Einverständnis, ohne Kontakt, falscher Zeitraum, GET', async () => {
  const m = merker();
  for (const k of [{ einverstanden: false }, { einverstanden: 'ja' }, { kontakt: '' }, { von: '01.12.2026' }, { bis: '2026-11-30' }, { personen: 0 }, { stadt: '' }]) {
    assert.equal(await besuch_bearbeite_anfrage('POST', {}, JSON.stringify({ ...KARLSRUHE_01_12, ...k }), JETZT, m.schreibe, '/ki-anfrage', m.melde, []), 400, JSON.stringify(k));
  }
  assert.equal(await besuch_bearbeite_anfrage('GET', {}, '', JETZT, m.schreibe, '/ki-anfrage', m.melde, []), 403);
  assert.equal(await besuch_bearbeite_anfrage('POST', {}, JSON.stringify(KARLSRUHE_01_12), JETZT, m.schreibe, '/anfrage', m.melde), 403); // Formular-Weg bleibt nur für die Website
  assert.deepEqual([m.zeilen.length, m.mails.length], [0, 0]);
});

test('Kundentest 09.12.: Pforzheim 15.–20.12., 4 Personen, E-Mail, ohne Assistent-Name und Wohnung; unbefristet geht auch', () => {
  const z = ki_anfrage_baue_zeile({ stadt: ' Pforzheim ', von: '2026-12-15', bis: '2026-12-20', personen: 4, kontakt: 'support@L8Street.com', einverstanden: true }, JETZT, 'x');
  assert.deepEqual([z.anfrage_id, z.seite, z.email, z.telefon, z.stadt, z.personen], ['ki:x', 'ki:unbekannt', 'support@l8street.com', null, 'Pforzheim', 4]);
  const offen = ki_anfrage_baue_zeile({ ...KARLSRUHE_01_12, bis: undefined, unbefristet: true }, JETZT, 'x');
  assert.deepEqual([offen.bis, offen.unbefristet], [null, true]);
  assert.equal(ki_anfrage_baue_zeile({ ...KARLSRUHE_01_12, assistent: 'Böser <script> Name mit sehr langem Text 1234567890' }, JETZT, 'x').seite, 'ki:bserscriptnamemitseh /a/eb13/');
  assert.equal(ki_anfrage_baue_zeile({ ...KARLSRUHE_01_12, wohnung: 'https://evil.example/a/x/' }, JETZT, 'x').seite, 'ki:chatgpt');
});

test('Schutz vor Flut: höchstens 30 KI-Anfragen je Stunde, danach 429 und nichts gespeichert; nach einer Stunde wieder frei', async () => {
  const m = merker(), zeiten = [];
  for (let i = 0; i < KI_GRENZE.jeStunde; i++) assert.equal(await besuch_bearbeite_anfrage('POST', {}, JSON.stringify(KARLSRUHE_01_12), JETZT, m.schreibe, '/ki-anfrage', m.melde, zeiten), 201);
  assert.equal(await besuch_bearbeite_anfrage('POST', {}, JSON.stringify(KARLSRUHE_01_12), JETZT, m.schreibe, '/ki-anfrage', m.melde, zeiten), 429);
  assert.equal(m.zeilen.length, 30);
  assert.equal(KI_GRENZE.jeStunde, 30);
  assert.equal(ki_grenze_erreicht(zeiten, new Date(JETZT.getTime() + 3600001)), false);
  assert.equal(ki_grenze_erreicht(zeiten, new Date(JETZT.getTime() + 3599000)), true);
});

test('Mail: Empfänger benachrichtigung@l8street.com, Betreff mit Umlauten lesbar kodiert, Text als UTF-8', () => {
  assert.equal(MAIL_KONFIG.an, 'benachrichtigung@l8street.com');
  // Inhaber 18.12.: dieselbe Freigabe wie die Jobs im Write-Repo (gmail.modify) – gmail.send ist für das Dienstkonto nicht freigegeben (401)
  assert.equal(MAIL_KONFIG.scope, 'https://www.googleapis.com/auth/gmail.modify');
  const roh = Buffer.from(mail_baue_roh({ betreff: 'Neue Anfrage (Website): Mühlacker, 2 Personen', text: 'Größe: 2' }), 'base64url').toString('utf8');
  assert.match(roh, /^To: benachrichtigung@l8street\.com\r\n/m);
  assert.match(roh, new RegExp(`Subject: =\\?UTF-8\\?B\\?${Buffer.from('Neue Anfrage (Website): Mühlacker, 2 Personen').toString('base64')}\\?=`));
  assert.match(roh, /Content-Type: text\/plain; charset=UTF-8\r\n/);
  assert.ok(roh.endsWith('\r\n\r\nGröße: 2'));
});

test('Antwort an den Assistenten: Erfolg nennt „keine Buchung“, Fehler nennt die Pflichtfelder bzw. den Telefonweg', async () => {
  const { besuch_ki_antwort } = await import('./besuch_zaehler.mjs');
  assert.deepEqual([JSON.parse(besuch_ki_antwort(201)).ok, JSON.parse(besuch_ki_antwort(400)).ok, JSON.parse(besuch_ki_antwort(500)).ok], [true, false, false]);
  assert.match(JSON.parse(besuch_ki_antwort(201)).hinweis, /keine Buchung/);
  assert.match(JSON.parse(besuch_ki_antwort(400)).hinweis, /einverstanden = true/);
  assert.match(JSON.parse(besuch_ki_antwort(429)).hinweis, /\+49 176 8480 1295/);
  assert.match(JSON.parse(besuch_ki_antwort(500)).hinweis, /\+49 176 8480 1295/);
});

test('Schutz des Postfachs (Claude-Review #55): höchstens 30 Mails je Stunde, auch über das Formular – Anfragen bleiben trotzdem gespeichert', async () => {
  const m = merker(), mailZeiten = [];
  const formular = { stadt: 'Karlsruhe', von: '2026-12-01', bis: '2026-12-17', unbefristet: false, personen: 2, kontakt: '+49 176 8480 1295', seite: '/karlsruhe/', gclid: '', falle: '' };
  for (let i = 0; i < 32; i++) assert.equal(await besuch_bearbeite_anfrage('POST', { origin: 'https://a.l8street.com' }, JSON.stringify(formular), JETZT, m.schreibe, '/anfrage', m.melde, [], mailZeiten), 201);
  assert.deepEqual([m.zeilen.length, m.mails.length], [32, 30]);
  const spaeter = new Date(JETZT.getTime() + 3600001);
  assert.equal(await besuch_bearbeite_anfrage('POST', { origin: 'https://a.l8street.com' }, JSON.stringify(formular), spaeter, m.schreibe, '/anfrage', m.melde, [], mailZeiten), 201);
  assert.equal(m.mails.length, 31);
});

test('Copilot-Review #55: gleichzeitige Flut hält die Grenze; Schreibfehler gibt den Platz frei; 30.02. -> 400; hängende Mail blockiert nicht', async () => {
  const { KONFIG } = await import('./besuch_zaehler.mjs');
  const m = merker(), zeiten = [];
  const alle = await Promise.all(Array.from({ length: 40 }, () => besuch_bearbeite_anfrage('POST', {}, JSON.stringify(KARLSRUHE_01_12), JETZT, m.schreibe, '/ki-anfrage', null, zeiten)));
  assert.deepEqual([alle.filter(s => s === 201).length, alle.filter(s => s === 429).length, m.zeilen.length], [30, 10, 30]);
  const frei = [];
  await assert.rejects(besuch_bearbeite_anfrage('POST', {}, JSON.stringify(KARLSRUHE_01_12), JETZT, async () => { throw new Error('BigQuery 500'); }, '/ki-anfrage', m.melde, frei, []));
  assert.equal(frei.length, 0);
  assert.equal(await besuch_bearbeite_anfrage('POST', {}, JSON.stringify({ ...KARLSRUHE_01_12, von: '2026-02-30', bis: '2026-03-05' }), JETZT, m.schreibe, '/ki-anfrage', m.melde, [], []), 400);
  assert.equal(await besuch_bearbeite_anfrage('POST', {}, JSON.stringify({ ...KARLSRUHE_01_12, bis: '2026-12-32' }), JETZT, m.schreibe, '/ki-anfrage', m.melde, [], []), 400);
  const vorher = KONFIG.mailWarteMs; KONFIG.mailWarteMs = 20;
  const haengt = () => new Promise(() => {});
  assert.equal(await besuch_bearbeite_anfrage('POST', {}, JSON.stringify(KARLSRUHE_01_12), JETZT, m.schreibe, '/ki-anfrage', haengt, [], []), 201);
  KONFIG.mailWarteMs = vorher;
});
