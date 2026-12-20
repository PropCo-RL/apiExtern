// Alltagsfälle Kundenportal (Inhaber 20.12.): Kunde meldet sich an und sieht sofort Buchung, Zahlung und – nach Freigabe – den Code.
// Freigaberegel wie heute im Check-in (07.2 7_Gmail_Senden.js:72): RE Status „Bezahlt“ ODER Beleg geprüft (Gemini „ERFOLGREICH“), nie bei „Storniert“.
import test from 'node:test';
import assert from 'node:assert';
import { RE, D, OUTPUT } from './Portal_Testdaten.mjs';
import { portal_stand_baue, portal_stand_hat_email } from './Portal_Stand_Bauen.mjs';
import { KATALOG_ORCHESTRATOR } from './Portal_Katalog.mjs';

const JETZT = new Date('2026-12-20T08:00:00+01:00');
const tabellen = { re: RE, vl: [RE[0]], d: D, output: OUTPUT, archiv: [OUTPUT[0]] };
const stand = email => portal_stand_baue(tabellen, email, JETZT);

test('Bezahlt -> Code und Adresse sichtbar', () => {
  const [b] = stand('kunde1@beispiel.de').buchungen;
  assert.deepStrictEqual(b.labels, { rechnung: 'BEZAHLT' });
  assert.strictEqual(b.phase, 'CODE_ERHALTEN', 'Anreise in der Zukunft, Code sichtbar');
  assert.strictEqual(b.checkin.code, 'CODE-bsf4r');
  assert.strictEqual(b.checkin.code2, 'CODE2-bsf4r');
  assert.match(b.wohnung.adresse, /Bleichstraße 35, 75173 Pforzheim/);
  assert.strictEqual(b.checkin.parken, 'Goldschmiedeschulstraße 6, 75173 Pforzheim, Germany');
  // Zugang vor Ort (echte Fälle: „wo ist die Box?“, falsche Box): Position der Schlüsselbox aus 'd'
  assert.strictEqual(b.checkin.box, 'Links neben dem Eingang an der Wand');
  assert.strictEqual(b.checkin.box2, 'Rechts neben dem Eingang an der Wand');
  // Status nennt das Anreisedatum (Forschung: „wann kommt was“ statt nur „ab 16 Uhr“)
  assert.match(b.anzeige.naechstes, new RegExp(`Anreise am ${b.anreise.replace(/\./g, '\\.')} ab 16 Uhr`));
});

test('Beleg geprüft (Gemini ERFOLGREICH), Rechnung noch Offen -> Code sofort sichtbar', () => {
  const [b] = stand('kunde2@beispiel.de').buchungen;
  assert.deepStrictEqual(b.labels, { rechnung: 'BELEG_DA' });
  assert.strictEqual(b.zahlung.beleg, 'GEPRUEFT');
  assert.strictEqual(b.checkin.code, 'CODE-besigheim0');
});

test('Offen ohne Beleg -> kein Code, Rechnungslink', () => {
  const s = stand('kunde3@beispiel.de');
  assert.strictEqual(s.buchungen.length, 1, 'alter Aufenthalt (Abreise > 7 Tage vorbei) wird ausgeblendet');
  const [b] = s.buchungen;
  assert.deepStrictEqual(b.labels, { rechnung: 'GESENDET' });
  assert.strictEqual(b.phase, 'CODE_FEHLT');
  assert.strictEqual(b.zahlung.link, 'https://drive.google.com/uc?export=download&id=RE3');
  assert.strictEqual(b.checkin, null);
  assert.strictEqual(b.lodgify, '24929989');
});

test('Beleg abgelehnt -> Hinweis, kein Code', () => {
  const [b] = stand('kunde5b@beispiel.eu').buchungen;
  assert.deepStrictEqual(b.labels, { rechnung: 'GESENDET' }, 'abgelehnter Beleg: Rechnung bleibt GESENDET (kein eigener Status im Katalog)');
  assert.strictEqual(b.zahlung.beleg, 'ABGELEHNT');
  assert.strictEqual(b.checkin, null);
});

test('Kürzel mit Großbuchstaben findet die Wohnung trotzdem', () => {
  const [b] = stand('KUNDE4@beispiel.lt ').buchungen;
  assert.match(b.wohnung.adresse, /Friedrichstraße 9/);
});

test('Multi-Rechnung ohne Lodgify-Nummer: Status aus RE', () => {
  const [b] = stand('kunde6@beispiel.de').buchungen;
  assert.deepStrictEqual(b.labels, { rechnung: 'GESENDET' });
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
  assert.strictEqual(b.phase, 'UNBEKANNT', 'RE storniert, Zeitraum nicht vorbei: wie Orchestrator nicht raten');
  assert.deepStrictEqual(b.labels, {});
  assert.strictEqual(b.checkin, null);
});

test('Verlängerung verlängert die Abreise der Buchung', () => {
  const kopfVl = [...RE[0]].map((k, i) => (i === 10 ? 'Anreise ' : i === 11 ? 'Abreise (Neu)' : k));
  const vl = [...RE[3]].map((w, i) => (i === 10 ? '30.01.2027' : i === 11 ? '28.02.2027' : i === 31 ? 'Offen' : w));
  const [b] = portal_stand_baue({ ...tabellen, vl: [kopfVl, vl] }, 'kunde3@beispiel.de', JETZT).buchungen;
  assert.strictEqual(b.abreise, '28.02.2027');
  assert.strictEqual(b.verlaengerungen.length, 1);
  assert.strictEqual(b.labels.verlaengerung, 'EINGETRAGEN');
  assert.strictEqual(b.verlaengerungen[0].labels.rechnung, 'GESENDET');
});

test('Phase und Label-Status nur aus dem Katalog des Threads-Orchestrators (1:1, AppScripts_Write Threads_Nachrichten_Katalog.mjs)', () => {
  for (const email of ['kunde1@beispiel.de', 'kunde2@beispiel.de', 'kunde3@beispiel.de', 'kunde4@beispiel.lt', 'kunde5b@beispiel.eu', 'kunde6@beispiel.de']) {
    for (const b of stand(email).buchungen) {
      assert.ok(KATALOG_ORCHESTRATOR.phasen.includes(b.phase), `${email}: Phase ${b.phase}`);
      Object.entries(b.labels).forEach(([label, wert]) => assert.ok((KATALOG_ORCHESTRATOR.labels[label] || []).includes(wert), `${email}: ${label}:${wert}`));
    }
  }
});

test('Phase nach Datum: im Aufenthalt, Abreise naht, abgereist', () => {
  const am = d => portal_stand_baue(tabellen, 'kunde3@beispiel.de', new Date(d)).buchungen[0];
  assert.strictEqual(am('2027-01-05T09:00:00+01:00').phase, 'IM_AUFENTHALT');
  assert.strictEqual(am('2027-01-28T09:00:00+01:00').phase, 'ABREISE_NAHT');
  assert.strictEqual(am('2027-02-03T09:00:00+01:00').phase, 'ABGEREIST');
});

test('Türcode nach der Abreise nicht mehr sichtbar (Codes je Wohnung fest; Claude-Prüfer #88)', () => {
  const am = d => portal_stand_baue(tabellen, 'kunde1@beispiel.de', new Date(d)).buchungen[0];
  assert.ok(am('2026-12-20T08:00:00+01:00').checkin, 'vor der Abreise sichtbar');
  assert.strictEqual(am('2027-02-03T09:00:00+01:00').phase, 'ABGEREIST');
  assert.strictEqual(am('2027-02-03T09:00:00+01:00').checkin, null, 'nach Abreise weg');
  const ohneDatum = z => (z[8] === 'kunde1@beispiel.de' ? Object.assign([...z], { 11: '2027-02-01' }) : z);
  const kaputt = { ...tabellen, re: tabellen.re.map(ohneDatum), vl: [] };
  const b = portal_stand_baue(kaputt, 'kunde1@beispiel.de', JETZT).buchungen[0];
  assert.strictEqual(b.phase, 'UNBEKANNT');
  assert.strictEqual(b.checkin, null, 'Abreise unlesbar -> kein Code');
});

test('Anzeige je Buchung (UX-Forschung): ein Status in Gastsprache + was als Nächstes passiert; Rot nur, wenn der Gast handeln muss', () => {
  const a = email => stand(email).buchungen[0].anzeige;
  assert.deepStrictEqual([a('kunde3@beispiel.de').ton, a('kunde3@beispiel.de').status], ['handeln', 'Rechnung offen']);
  assert.match(a('kunde3@beispiel.de').naechstes, /Zugangscode/);
  assert.deepStrictEqual([a('kunde2@beispiel.de').ton, a('kunde2@beispiel.de').status], ['erfolg', 'Zugangscode bereit']);
  const imAufenthalt = portal_stand_baue(tabellen, 'kunde2@beispiel.de', new Date('2027-01-10T09:00:00+01:00')).buchungen[0].anzeige;
  assert.deepStrictEqual([imAufenthalt.ton, imAufenthalt.status], ['neutral', 'Im Aufenthalt']);
  const abreise = portal_stand_baue(tabellen, 'kunde2@beispiel.de', new Date('2027-01-18T09:00:00+01:00')).buchungen[0].anzeige;
  assert.match(abreise.naechstes, /20\.01\.2027 bis 10 Uhr/);
});

test('Katalog-Abgleich: je Label genau dieselben Status, Phasen in beide Richtungen (Copilot #88)', async () => {
  const { katalog_abgleich, KATALOG_ORCHESTRATOR: K } = await import('./Portal_Katalog.mjs');
  const zeile = ([l, st]) => `| \`${l}\` (Text) | ${st.join(' · ')} (Lodgify) | Quelle |`;
  const haken = K.haken.map(h => `    ${h}: h('x', GAST),`).join('\n');
  const gut = `export const PHASEN = [${K.phasen.map(p => `'${p}'`).join(', ')}];\n${haken}\n${Object.entries(K.labels).map(zeile).join('\n')}`;
  assert.deepStrictEqual(katalog_abgleich(gut), []);
  const ohneStatus = gut.replace('ALTERNATIVE_ANGEBOTEN · ', '');
  assert.deepStrictEqual(katalog_abgleich(ohneStatus), ['umbuchung:ALTERNATIVE_ANGEBOTEN']);
  assert.deepStrictEqual(katalog_abgleich(gut.replace('`umbuchung` (Text) | ', '`umbuchung` (Text) | VERSCHOBEN · ')), ['neu bei Orchestrator: umbuchung:VERSCHOBEN']);
  assert.deepStrictEqual(katalog_abgleich(gut.replace("'ABGEREIST']", "'ABGEREIST', 'NEU']")), ['neu bei Orchestrator: NEU']);
});

test('Stornierte Verlängerung verschiebt die Abreise nicht (Copilot #88)', () => {
  const kopf = Object.assign([...RE[0]], { 11: 'Abreise (neu)' });
  const zeile = status => Object.assign([...RE[1]], { 11: '15.03.2027', 31: status });
  const mit = status => portal_stand_baue({ ...tabellen, vl: [kopf, zeile(status)] }, 'kunde1@beispiel.de', JETZT).buchungen[0];
  assert.strictEqual(mit('Bezahlt').abreise, '15.03.2027', 'gültige Verlängerung zählt');
  const b = mit('Storniert');
  assert.strictEqual(b.abreise, '01.02.2027');
  assert.strictEqual(b.labels.verlaengerung, undefined);
});

test('Ungültiges Kalenderdatum (31.02.) gilt als unlesbar -> kein Code (Copilot #88)', async () => {
  const { portal_stand_datum } = await import('./Portal_Stand_Bauen.mjs');
  assert.strictEqual(portal_stand_datum('31.02.2027'), null);
  assert.strictEqual(portal_stand_datum('01.02.2027').getDate(), 1);
});

test('Abreisetag: Türcode bis 10 Uhr sichtbar, danach weg (nächster Gast kann anreisen; Copilot #88)', () => {
  const am = d => portal_stand_baue(tabellen, 'kunde1@beispiel.de', new Date(d)).buchungen[0];
  assert.ok(am('2027-02-01T09:30:00+01:00').checkin, 'Abreisetag vor 10 Uhr');
  assert.strictEqual(am('2027-02-01T11:30:00+01:00').checkin, null, 'nach 10 Uhr kein Code (Dienst läuft mit TZ=Europe/Berlin)');
  assert.strictEqual(am('2027-02-01T18:00:00+01:00').checkin, null, 'abends kein Code');
  assert.strictEqual(am('2027-02-01T18:00:00+01:00').zahlung.frei, true, 'bezahlt bleibt bezahlt (kein „nach Zahlungseingang“)');
});
