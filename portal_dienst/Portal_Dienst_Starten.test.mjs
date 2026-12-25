// Alltagsfall Dienst (Inhaber 20.12.): Kunde gibt E-Mail ein -> Mail; klickt Knopf -> angemeldet; Seite zeigt sofort den Stand.
import test from 'node:test';
import assert from 'node:assert';
import { RE, D, OUTPUT } from './Portal_Testdaten.mjs';
import { dienst_bearbeite, dienst_erlaubte_herkunft } from './Portal_Dienst_Starten.mjs';
import { anmeldung_leite_schluessel_ab } from './Portal_Anmeldung_Pruefen.mjs';

const HERKUNFT = { origin: 'https://a.l8street.com' };
function umgebung() {
  const mails = [];
  return { mails, jetzt: () => new Date('2026-12-20T08:00:00+01:00'), schluessel: anmeldung_leite_schluessel_ab('TEST'),
    tabellen: async () => ({ re: RE, vl: [RE[0]], d: D, output: OUTPUT, archiv: [OUTPUT[0]], hinweise: [] }),
    sendeMail: async (email, marke, code) => mails.push({ email, marke, code }), verbraucht: new Set(), versuche: new Map(), mailZeiten: [],
    meldungZeiten: [], neueMeldungen: [], speichereMeldung: async () => {}, lieseMeldungen: async () => [] };
}
// Versand läuft im Hintergrund (Antwort immer sofort 202); Tests warten auf alle laufenden Versände
const post = async (u, pfad, daten) => {
  const ergebnis = await dienst_bearbeite({ methode: 'POST', pfad, kopf: HERKUNFT, text: JSON.stringify(daten) }, u);
  await Promise.all([...(u.versaende || [])]);
  return ergebnis;
};

test('Ganzer Weg: E-Mail -> Mail -> Knopf -> Stand mit Code', async () => {
  const u = umgebung();
  assert.strictEqual((await post(u, '/anmelden', { email: 'Kunde2@beispiel.de' })).status, 202);
  assert.strictEqual(u.mails.length, 1);
  const angemeldet = await post(u, '/bestaetigen', { marke: u.mails[0].marke });
  assert.strictEqual(angemeldet.status, 200);
  const stand = await dienst_bearbeite({ methode: 'GET', pfad: '/stand', kopf: { ...HERKUNFT, authorization: `Bearer ${angemeldet.daten.sitzung}` } }, u);
  assert.strictEqual(stand.status, 200);
  assert.strictEqual(stand.daten.buchungen[0].checkin.code, 'CODE-besigheim0');
  assert.ok(stand.daten.sitzung, 'Sitzung verlängert');
});

test('Anmeldung mit Code auf anderem Gerät', async () => {
  const u = umgebung();
  await post(u, '/anmelden', { email: 'kunde3@beispiel.de' });
  assert.strictEqual((await post(u, '/bestaetigen', { email: 'kunde3@beispiel.de', code: u.mails[0].code })).status, 200);
  assert.strictEqual((await post(u, '/bestaetigen', { email: 'kunde3@beispiel.de', code: '999999' })).status, 401);
});

test('Unbekannte Adresse: gleiche Antwort, aber keine Mail', async () => {
  const u = umgebung();
  assert.strictEqual((await post(u, '/anmelden', { email: 'fremd@beispiel.de' })).status, 202);
  assert.strictEqual(u.mails.length, 0);
});

test('Höchstens 3 Mails je Adresse in 15 Minuten', async () => {
  const u = umgebung();
  for (let i = 0; i < 5; i++) await post(u, '/anmelden', { email: 'kunde3@beispiel.de' });
  assert.strictEqual(u.mails.length, 3);
});

// Umzug a.l8street.com -> www.l8street.com (Inhaber 23.12.): Portal läuft in der Übergangszeit unter beiden Adressen
test('Umzug: Anmeldung von a. und www. möglich, fremde Adressen nicht', async () => {
  for (const adresse of ['https://a.l8street.com', 'https://www.l8street.com']) {
    const anfrage = { methode: 'POST', pfad: '/anmelden', kopf: { origin: adresse }, text: JSON.stringify({ email: 'fremd@beispiel.de' }) };
    assert.strictEqual((await dienst_bearbeite(anfrage, umgebung())).status, 202);
    assert.strictEqual(dienst_erlaubte_herkunft(adresse), adresse);
  }
  for (const fremd of ['http://www.l8street.com', 'https://www.l8street.com.boese.de', undefined]) {
    assert.strictEqual((await dienst_bearbeite({ methode: 'GET', pfad: '/stand', kopf: { origin: fremd } }, umgebung())).status, 403);
    assert.strictEqual(dienst_erlaubte_herkunft(fremd), 'https://a.l8street.com');
  }
});

test('Fremde Herkunft, ohne Sitzung, falsche Eingabe', async () => {
  const u = umgebung();
  assert.strictEqual((await dienst_bearbeite({ methode: 'POST', pfad: '/anmelden', kopf: { origin: 'https://boese.de' }, text: '{}' }, u)).status, 403);
  assert.strictEqual((await dienst_bearbeite({ methode: 'GET', pfad: '/stand', kopf: HERKUNFT }, u)).status, 401);
  assert.strictEqual((await post(u, '/anmelden', { email: 'kein mail' })).status, 400);
  assert.strictEqual((await dienst_bearbeite({ methode: 'POST', pfad: '/anmelden', kopf: HERKUNFT, text: '{kaputt' }, u)).status, 400);
});

test('Angemeldeter Gast meldet „Heizung“ per Knopf -> gespeichert, Nummer zurück; Doppelklick ergibt dieselbe Nummer', async () => {
  const u = umgebung();
  const gespeichert = [];
  u.speichereMeldung = async m => gespeichert.push(m);
  await post(u, '/anmelden', { email: 'kunde1@beispiel.de' });
  const { sitzung } = (await post(u, '/bestaetigen', { marke: u.mails[0].marke })).daten;
  const melde = daten => dienst_bearbeite({ methode: 'POST', pfad: '/melden', kopf: { ...HERKUNFT, authorization: `Bearer ${sitzung}` }, text: JSON.stringify(daten) }, u);
  const daten = { buchung: '24583061', kategorie: 'heizung_wasser', text: 'Heizung im Bad kalt', anfrageId: 'abcd1234' };
  const erste = await melde(daten), zweite = await melde(daten);
  assert.strictEqual(erste.status, 200);
  assert.match(erste.daten.nummer, /^P-/);
  assert.strictEqual(zweite.daten.nummer, erste.daten.nummer);
  assert.strictEqual(gespeichert[0].wohnung, 'bsf4r');
  const stand = await dienst_bearbeite({ methode: 'GET', pfad: '/stand', kopf: { ...HERKUNFT, authorization: `Bearer ${sitzung}` } }, u);
  assert.strictEqual(stand.daten.meldungen.length, 1, 'Meldung bleibt an der Buchung sichtbar, auch vor BigQuery');
  assert.deepStrictEqual(stand.daten.meldungen[0].label, ['hausmeister_fall', 'GEMELDET']);
  assert.strictEqual((await melde({ ...daten, buchung: '24671550' })).status, 400, 'fremde Buchung');
  assert.strictEqual((await dienst_bearbeite({ methode: 'POST', pfad: '/melden', kopf: HERKUNFT, text: JSON.stringify(daten) }, u)).status, 401);
});

test('Gleichzeitige Anmeldungen überschreiten die Mail-Grenze nicht (Copilot #88)', async () => {
  const u = umgebung();
  await Promise.all(Array.from({ length: 6 }, () => post(u, '/anmelden', { email: 'kunde3@beispiel.de' })));
  assert.strictEqual(u.mails.length, 3);
});

test('Gleichzeitige Meldungen überschreiten die Tagesgrenze nicht; Fehler beim Speichern gibt den Platz frei (Copilot #88)', async () => {
  const u = umgebung();
  await post(u, '/anmelden', { email: 'kunde1@beispiel.de' });
  const { sitzung } = (await post(u, '/bestaetigen', { marke: u.mails[0].marke })).daten;
  const melde = id => dienst_bearbeite({ methode: 'POST', pfad: '/melden', kopf: { ...HERKUNFT, authorization: `Bearer ${sitzung}` },
    text: JSON.stringify({ buchung: '24583061', kategorie: 'defekt', text: 'Lampe kaputt', anfrageId: `anfrage-${id}` }) }, u);
  u.speichereMeldung = async () => { throw new Error('BigQuery weg'); };
  await melde('fehler1').catch(() => null);
  assert.strictEqual(u.meldungZeiten.length, 0, 'Platz wieder frei');
  u.speichereMeldung = async () => new Promise(r => setTimeout(r, 5));
  const antworten = await Promise.all(Array.from({ length: 14 }, (_, i) => melde(String(1000 + i))));
  assert.strictEqual(antworten.filter(a => a.status === 200).length, 10);
});

test('Nach zu vielen Fehlversuchen klarer Hinweis auf den Knopf in der Mail statt „neu anfordern“ (Claude-Prüfer #88)', async () => {
  const u = umgebung();
  for (let i = 0; i < 10; i++) await post(u, '/bestaetigen', { email: 'kunde3@beispiel.de', code: '000000' });
  const antwort = await post(u, '/bestaetigen', { email: 'kunde3@beispiel.de', code: '000000' });
  assert.strictEqual(antwort.status, 429);
  assert.match(antwort.daten.fehler, /Knopf in der E-Mail/);
});

test('Gmail-Ausfall beim Senden: Antwort trotzdem 202 (kein Hinweis, ob Kunde), Platz wieder frei, danach kommt die Mail (Copilot/Claude #88)', async () => {
  const u = umgebung();
  const senden = u.sendeMail;
  u.sendeMail = async () => { throw new Error('Gmail nicht erreichbar'); };
  for (let i = 0; i < 3; i++) assert.strictEqual((await post(u, '/anmelden', { email: 'kunde2@beispiel.de' })).status, 202);
  assert.strictEqual(u.mailZeiten.length, 0);
  u.sendeMail = senden;
  assert.strictEqual((await post(u, '/anmelden', { email: 'kunde2@beispiel.de' })).status, 202);
  assert.strictEqual(u.mails.length, 1);
});

test('Antwort kommt, bevor die Tabellen gelesen sind: bekannte und unbekannte Adresse gleich schnell (Claude #88)', async () => {
  const u = umgebung();
  u.tabellen = () => new Promise(() => {}); // Tabellen hängen
  const ergebnis = await dienst_bearbeite({ methode: 'POST', pfad: '/anmelden', kopf: HERKUNFT, text: JSON.stringify({ email: 'kunde2@beispiel.de' }) }, u);
  assert.strictEqual(ergebnis.status, 202);
});

test('Meldung ist in BigQuery angekommen -> Merker im Dienst wird geleert (kein Speicher-Wachstum, Gemini #88)', async () => {
  const u = umgebung();
  u.neueMeldungen.push({ meldung_id: 'PM-1', email: 'kunde2@beispiel.de' });
  u.lieseMeldungen = async () => [{ meldung_id: 'PM-1', email: 'kunde2@beispiel.de' }];
  await post(u, '/anmelden', { email: 'kunde2@beispiel.de' });
  const angemeldet = await post(u, '/bestaetigen', { marke: u.mails[0].marke });
  await dienst_bearbeite({ methode: 'GET', pfad: '/stand', kopf: { ...HERKUNFT, authorization: `Bearer ${angemeldet.daten.sitzung}` } }, u);
  assert.strictEqual(u.neueMeldungen.length, 0);
});
