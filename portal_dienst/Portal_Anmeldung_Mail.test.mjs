// Alltagsfall Anmelde-Mail (Inhaber 20.12., Frage 1a: wird automatisch gesendet, weil der Kunde sie selbst anfordert)
import test from 'node:test';
import assert from 'node:assert';
import { mail_baue_anmeldung, mail_baue_roh } from './Portal_Anmeldung_Mail.mjs';

test('Mail hat großen Knopf mit Link hinter # und den Code', () => {
  const mail = mail_baue_anmeldung('kunde3@beispiel.de', 'MARKE.SIG', '123456');
  assert.match(mail.html, /href="https:\/\/a\.l8street\.com\/portal\/#t=MARKE\.SIG"/);
  assert.match(mail.html, /123456/);
  assert.match(mail.text, /https:\/\/a\.l8street\.com\/portal\/#t=MARKE\.SIG/);
  assert.match(mail.text, /123456/);
  assert.match(mail.betreff, /Kundenportal/);
});

test('Rohmail: an die angefragte Adresse, Betreff kodiert, Text und HTML', () => {
  const roh = Buffer.from(mail_baue_roh('kunde3@beispiel.de', mail_baue_anmeldung('kunde3@beispiel.de', 'M.S', '000111')), 'base64url').toString('utf8');
  assert.match(roh, /^From: L8 Street <support@l8street\.com>/);
  assert.match(roh, /\r\nTo: kunde3@beispiel\.de\r\n/);
  assert.match(roh, /Subject: =\?UTF-8\?B\?/);
  assert.match(roh, /multipart\/alternative/);
  assert.match(roh, /text\/html/);
});

test('Keine Kopfzeilen-Einschleusung über die Adresse', () => {
  assert.throws(() => mail_baue_roh('a@b.de\r\nBcc: x@y.de', mail_baue_anmeldung('a@b.de', 'M.S', '1')));
});
