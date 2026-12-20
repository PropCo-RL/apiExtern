// =================================================================
// PORTAL ANMELDE-MAIL (Inhaber 20.12., Entscheidung 1a): Der Kunde fordert sie selbst an, deshalb geht sie ohne Entwurf raus.
// Inhalt: großer Knopf „Zum Kundenportal“ (Link mit Marke hinter '#') + 6-stelliger Code für ein anderes Gerät.
// Versand über Gmail im Namen von support@l8street.com (Portal_Google_Zugang.mjs).
// =================================================================
import crypto from 'node:crypto';
import { zugang_hole_token } from './Portal_Google_Zugang.mjs';

export const MAIL_KONFIG = { absender: 'support@l8street.com', seite: 'https://a.l8street.com/portal/', scope: 'https://www.googleapis.com/auth/gmail.modify' };

export function mail_baue_anmeldung(email, marke, code) {
  const link = `${MAIL_KONFIG.seite}#t=${marke}`;
  const text = ['Guten Tag,', '', 'hier ist Ihr Zugang zum L8 Street Kundenportal (Buchung, Zahlung, Zugangscode, Probleme melden):', '', link, '',
    `Oder geben Sie diesen Code auf der Seite ein: ${code}`, '', 'Link und Code gelten 15 Minuten. Sie haben die Mail nicht angefordert? Dann ignorieren Sie sie einfach.',
    '', 'Viele Grüße', 'L8 Street'].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#222">
<p>Guten Tag,</p><p>hier ist Ihr Zugang zum <b>L8 Street Kundenportal</b> (Buchung, Zahlung, Zugangscode, Probleme melden):</p>
<p><a href="${link}" style="display:inline-block;background:#0172ad;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:18px">Zum Kundenportal</a></p>
<p>Oder geben Sie diesen Code auf der Seite ein:</p><p style="font-size:28px;letter-spacing:6px;font-weight:bold">${code}</p>
<p style="color:#666;font-size:13px">Link und Code gelten 15 Minuten. Sie haben die Mail nicht angefordert? Dann ignorieren Sie sie einfach.</p>
<p>Viele Grüße<br>L8 Street</p></div>`;
  return { betreff: `Ihr Zugang zum L8 Street Kundenportal (Code ${code})`, text, html };
}

export function mail_baue_roh(email, { betreff, text, html }) {
  if (/[\r\n]/.test(email)) throw new Error('Ungültige Adresse');
  const grenze = `l8-${crypto.randomBytes(8).toString('hex')}`;
  const kopf = [`From: L8 Street <${MAIL_KONFIG.absender}>`, `To: ${email}`, `Subject: =?UTF-8?B?${Buffer.from(betreff).toString('base64')}?=`,
    'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${grenze}"`];
  const teil = (art, inhalt) => `--${grenze}\r\nContent-Type: ${art}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from(inhalt).toString('base64')}\r\n`;
  return Buffer.from(`${kopf.join('\r\n')}\r\n\r\n${teil('text/plain', text)}${teil('text/html', html)}--${grenze}--\r\n`).toString('base64url');
}

export async function mail_sende_anmeldung(email, marke, code) {
  // live-ok: Kunde fordert die Anmelde-Mail selbst an (Inhaber 20.12., Entscheidung 1a)
  const token = await zugang_hole_token(MAIL_KONFIG.scope, MAIL_KONFIG.absender);
  let antwort;
  try {
    antwort = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: mail_baue_roh(email, mail_baue_anmeldung(email, marke, code)) }) });
  } catch (fehler) {
    throw new Error(`Gmail nicht erreichbar: ${fehler.message}`);
  }
  if (!antwort.ok) throw new Error(`Gmail: ${antwort.status}`);
}
