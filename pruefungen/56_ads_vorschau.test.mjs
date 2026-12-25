// Bild und Bericht der Ads-Vorschau (Anlass Inhaber 07.12.: Heilbronn-Anzeige mit Mannheim/Kaiserslautern-Links)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ads_vorschau_html, ads_vorschau_bericht } from './56_ads_vorschau.mjs';

const KARTE = { kampagne: 'Search', gruppe: 'Heilbronn', stadt: 'Heilbronn', ziel: 'https://www.l8street.com/heilbronn/',
  titel: [{ text: 'Monteurzimmer Heilbronn', pin: 'HEADLINE_2' }, { text: 'Ab 14 € pro Person/Nacht', pin: 'HEADLINE_1' }],
  texte: ['Ganze Wohnung in Heilbronn direkt vom Eigentümer – ab 14 € pro Person und Nacht.'],
  links: [{ text: 'L8 Q2 Nr. 16', url: 'https://www.l8street.com/#:~:text=L8%20Q2', beschreibung: '68161 Mannheim', herkunft: 'Konto' }] };

test('Bild: angepinnter Titel 1 vorn, Zusatzlink mit Ort und Herkunft sichtbar, HTML maskiert', () => {
  const html = ads_vorschau_html({ ...KARTE, gruppe: 'Heilbronn <b>' });
  assert.ok(html.includes('Ab 14 € pro Person/Nacht - Monteurzimmer Heilbronn'));
  assert.ok(html.includes('68161 Mannheim') && html.includes('· Konto</div>') && html.includes('www.l8street.com</div>'));
  assert.ok(html.includes('Heilbronn &lt;b&gt;') && !html.includes('Heilbronn <b>'));
  assert.ok(ads_vorschau_html({ ...KARTE, links: [] }).includes('keine Zusatzlinks'));
});

test('Bericht: Verstöße rot mit Liste, sonst grün; Tabelle je Anzeigengruppe; Marker für PR-Kommentar', () => {
  const rot = ads_vorschau_bericht([KARTE], ['Search › Heilbronn: Zusatzlink „L8 Q2 Nr. 16“ (Konto) gehört zu Mannheim'], 'URTEIL: KRITISCH');
  assert.ok(rot.startsWith('<!-- ki-ads-vorschau -->') && rot.includes('🔴 Regeln: 1') && rot.includes('- Search › Heilbronn: Zusatzlink'));
  assert.ok(rot.includes('| Search › Heilbronn | L8 Q2 Nr. 16 (Konto) |') && rot.includes('URTEIL: KRITISCH'));
  const gruen = ads_vorschau_bericht([{ ...KARTE, links: [] }], [], '');
  assert.ok(gruen.includes('🟢 Regeln: keine Verstöße') && gruen.includes('| Search › Heilbronn | – |') && gruen.includes('Ohne KI-Bewertung'));
});

// Inhaber 08.12.: Richtlinienverstöße in die Pflicht-Kontrolle. Hinweis-Text wie aus ads/gads_richtlinien.mjs für den echten Rest 446756702272.
test('Bericht: Richtlinien-Hinweise als eigene Liste, ohne Hinweise grüne Zeile; abgelehnte Verknüpfung steht bei den roten Regeln', () => {
  const hinweis = 'Zusatzlink „Anfrage per WhatsApp“ (https://wa.me/4917684801295), Asset 446756702272, ist abgelehnt (Richtlinie: Abweichendes Ziel), hängt aber an nichts Aktivem';
  const mit = ads_vorschau_bericht([KARTE], [], 'URTEIL: OK', [hinweis]);
  assert.ok(mit.includes('🟢 Regeln: keine Verstöße') && mit.includes(`### ℹ️ Google-Richtlinien: 1 Hinweis(e)\n- ${hinweis}`) && !mit.includes('nichts Abgelehntes'));
  const ohne = ads_vorschau_bericht([KARTE], [], 'URTEIL: OK');
  assert.ok(ohne.includes('### 🟢 Google-Richtlinien: nichts Abgelehntes im Konto') && !ohne.includes('Hinweis(e)'));
  const rot = ads_vorschau_bericht([KARTE], ['Search › Pforzheim: Zusatzlink „Anfrage per WhatsApp“ (https://wa.me/4917684801295) von Google abgelehnt (Richtlinie: Abweichendes Ziel)'], '', []);
  assert.ok(rot.includes('🔴 Regeln: 1') && rot.includes('von Google abgelehnt (Richtlinie: Abweichendes Ziel)'));
  // Copilot-Review #51: hängt Abgelehntes an Aktivem, gibt es keine grüne Entwarnung – auch ohne Hinweise
  const abgelehnt = ads_vorschau_bericht([KARTE], ['Search › Heilbronn: Anzeige 833849338314 von Google abgelehnt (Richtlinie: ohne Angabe)'], '', [], 1);
  assert.ok(abgelehnt.includes('### 🔴 Google-Richtlinien: 1 Ablehnung(en) an Aktivem') && !abgelehnt.includes('nichts Abgelehntes'));
  const beides = ads_vorschau_bericht([KARTE], ['x'], '', [hinweis], 1);
  assert.ok(beides.includes('### 🔴 Google-Richtlinien: 1 Ablehnung(en)') && beides.includes(`- ${hinweis}`) && !beides.includes('ℹ️'));
});
