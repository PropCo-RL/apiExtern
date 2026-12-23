// Tests Besuch-Zähler – echte Werte mit Quelle:
// - Ziel-URLs der Anzeigen: Google Ads Lauf „extras“ 07.12.2026 (z. B. https://a.l8street.com/heilbronn/, /pforzheim/)
// - Wohnungsseite /a/ks15f1/ und /a/gg23f2l/: Sitelinks Heilbronn (gads_stadt_anzeige.mjs, live seit 07.12.)
// - Browser-Typen: echte Buchungen 01.12.2026 (Tab 'sites', BK-SITE-276409 Android, BK-SITE-962086 iPhone)
// Regel (Inhaber 07.12.): zählen ohne Cookies und ohne Kennung; nichts Persönliches speichern (keine IP, keine Klick-ID)
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { KONFIG, besuch_bearbeite_anfrage, besuch_baue_zeile, besuch_pruefe_seite, besuch_stadt_aus_seite,
  besuch_pruefe_herkunft, besuch_pruefe_aktion, besuch_geraet, besuch_lies_json, besuch_baue_jwt, besuch_erlaubte_herkunft, besuch_baue_kopf } from './besuch_zaehler.mjs';

const ANDROID_01_12 = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36';
const IPHONE_01_12 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.35 Mobile/15E148 Safari/604.1';
const JETZT = new Date('2026-12-07T12:37:00Z');
const kopf = (o) => ({ origin: 'https://a.l8street.com', 'user-agent': ANDROID_01_12, ...o });

test('Alltagsfall: Anzeigenklick auf Stadtseite Heilbronn vom Handy -> eine Zeile ohne Klick-ID und ohne IP', async () => {
  const zeilen = [];
  const text = JSON.stringify({ seite: '/heilbronn/?gclid=Cj0KCQiA', anzeige: true, einstieg: true, herkunft: 'www.google.com' });
  assert.equal(await besuch_bearbeite_anfrage('POST', kopf({ 'x-forwarded-for': '176.1.167.170' }), text, JETZT, async (z) => zeilen.push(z)), 204);
  assert.deepEqual(zeilen, [{ zeit: '2026-12-07T12:37:00.000Z', datum: '2026-12-07', seite: '/heilbronn/', stadt: 'heilbronn',
    aktion: 'aufruf', anzeige: true, einstieg: true, herkunft: 'www.google.com', geraet: 'handy' }]);
  assert.ok(!JSON.stringify(zeilen).includes('Cj0K') && !JSON.stringify(zeilen).includes('176.1'));
});

test('Weiterklick auf Wohnungsseite: kein Einstieg, keine Stadt, Gerät aus echtem iPhone-Browser', () => {
  const z = besuch_baue_zeile({ seite: '/a/ks15f1/', anzeige: false, einstieg: false, herkunft: '' }, IPHONE_01_12, JETZT);
  assert.equal(z.stadt, null);
  assert.equal(z.einstieg, false);
  assert.equal(z.herkunft, null);
  assert.equal(z.geraet, 'handy');
  assert.equal(besuch_geraet('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36'), 'computer');
  assert.equal(besuch_geraet(undefined), null);
});

test('Nur echte Seiten der eigenen Website; fremde Herkunft, falsche Methode, Müll -> nichts schreiben', async () => {
  const nie = async () => assert.fail('darf nicht schreiben');
  const gut = JSON.stringify({ seite: '/pforzheim/' });
  for (const fremd of ['https://evil.example', 'http://www.l8street.com', 'https://www.l8street.com.evil.example', 'https://l8street.com', 'null']) {
    assert.equal(await besuch_bearbeite_anfrage('POST', kopf({ origin: fremd }), gut, JETZT, nie), 403, fremd);
  }
  assert.equal(await besuch_bearbeite_anfrage('POST', kopf({ origin: undefined }), gut, JETZT, nie), 403);
  assert.equal(await besuch_bearbeite_anfrage('GET', kopf(), gut, JETZT, nie), 403);
  assert.equal(await besuch_bearbeite_anfrage('OPTIONS', kopf({ origin: undefined }), '', JETZT, nie), 204);
  assert.equal(await besuch_bearbeite_anfrage('POST', kopf(), '{kaputt', JETZT, nie), 400);
  assert.equal(await besuch_bearbeite_anfrage('POST', kopf(), JSON.stringify({ seite: 'https://evil.example/' }), JETZT, nie), 400);
  assert.equal(besuch_lies_json('x'.repeat(KONFIG.maxBytes + 1)), null);
  assert.equal(besuch_lies_json(''), null);
  assert.equal(besuch_lies_json('{"seite":"/"}').seite, '/');
});

// Umzug a.l8street.com -> www.l8street.com (Inhaber 23.12.): in der Übergangszeit zählen beide Adressen, sonst fehlen Besuche und Anfragen
test('Umzug: Aufruf und Formular von a. und www. werden angenommen, Antwort nennt genau die anfragende Adresse', async () => {
  const formular = JSON.stringify({ stadt: 'Heilbronn', seite: '/heilbronn/', von: '2026-12-15', bis: '2026-12-22', personen: 4, kontakt: 'support@l8street.com' });
  for (const adresse of ['https://a.l8street.com', 'https://www.l8street.com']) {
    const zeilen = [];
    const schreibe = async (z) => zeilen.push(z);
    assert.equal(await besuch_bearbeite_anfrage('POST', kopf({ origin: adresse }), JSON.stringify({ seite: '/heilbronn/' }), JETZT, schreibe), 204);
    assert.equal(await besuch_bearbeite_anfrage('POST', kopf({ origin: adresse }), formular, JETZT, schreibe, '/anfrage', null), 201);
    assert.deepEqual(zeilen.map(z => z.stadt), ['heilbronn', 'Heilbronn']);
    assert.equal(besuch_erlaubte_herkunft(adresse), adresse);
    assert.deepEqual([besuch_baue_kopf(adresse)['Access-Control-Allow-Origin'], besuch_baue_kopf(adresse).Vary], [adresse, 'Origin']);
  }
  assert.equal(besuch_erlaubte_herkunft('https://evil.example'), 'https://a.l8street.com');
  assert.equal(besuch_erlaubte_herkunft(undefined), 'https://a.l8street.com');
});

test('Seite: nur Pfad, Länge begrenzt; Stadt nur bei Stadtseiten', () => {
  assert.equal(besuch_pruefe_seite('/a/gg23f2l/#fotos'), '/a/gg23f2l/');
  assert.equal(besuch_pruefe_seite('/'), '/');
  assert.equal(besuch_pruefe_seite('/' + 'a'.repeat(KONFIG.maxSeite)), null);
  assert.equal(besuch_pruefe_seite('/' + 'a'.repeat(KONFIG.maxSeite - 1)).length, KONFIG.maxSeite);
  assert.equal(besuch_pruefe_seite('/<script>/'), null);
  assert.equal(besuch_pruefe_seite(42), null);
  assert.equal(besuch_stadt_aus_seite('/karlsruhe/'), 'karlsruhe');
  assert.equal(besuch_stadt_aus_seite('/niefern-oeschelbronn/'), 'niefern-oeschelbronn');
  for (const s of ['/', '/a/', '/datenschutz/', '/impressum/', '/agb/', '/a/kf6/']) assert.equal(besuch_stadt_aus_seite(s), null);
});

test('Herkunft: nur Domainname, sonst leer; Werte nur true zählen als ja', () => {
  assert.equal(besuch_pruefe_herkunft('WWW.Google.COM'), 'www.google.com');
  assert.equal(besuch_pruefe_herkunft('https://x.de/pfad'), null);
  assert.equal(besuch_pruefe_herkunft(null), null);
  assert.equal(besuch_pruefe_herkunft('a'.repeat(101)), null);
  const z = besuch_baue_zeile({ seite: '/', anzeige: 'true', einstieg: 1 }, ANDROID_01_12, JETZT);
  assert.equal(z.anzeige, false);
  assert.equal(z.einstieg, false);
  assert.equal(besuch_baue_zeile(null, ANDROID_01_12, JETZT), null);
});

test('Zugang: Token-Anfrage ist mit dem Dienstkonto-Schlüssel signiert und nur fürs Schreiben in BigQuery', () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const zugang = { client_email: 'dienst@beispiel.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
  const [k, i, s] = besuch_baue_jwt(zugang, 1796650000).split('.');
  assert.ok(crypto.verify('RSA-SHA256', Buffer.from(`${k}.${i}`), publicKey, Buffer.from(s, 'base64url')));
  const inhalt = JSON.parse(Buffer.from(i, 'base64url').toString());
  assert.deepEqual([inhalt.iss, inhalt.scope, inhalt.exp - inhalt.iat], [zugang.client_email, 'https://www.googleapis.com/auth/bigquery.insertdata', 3600]);
});

test('Anfrage zählt mit: WhatsApp-Knopf und Buchung (wie generate_lead 05.12. auf /a/…/), Unbekanntes = Aufruf', () => {
  assert.equal(besuch_baue_zeile({ seite: '/a/ks15f1/', aktion: 'whatsapp' }, IPHONE_01_12, JETZT).aktion, 'whatsapp');
  assert.equal(besuch_pruefe_aktion('buchung'), 'buchung');
  assert.equal(besuch_pruefe_aktion('kaufen'), 'aufruf');
  assert.equal(besuch_pruefe_aktion(undefined), 'aufruf');
});
