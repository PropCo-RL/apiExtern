// Bild und Bericht der Ads-Vorschau (Anlass Inhaber 07.12.: Heilbronn-Anzeige mit Mannheim/Kaiserslautern-Links)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ads_vorschau_html, ads_vorschau_bericht } from './56_ads_vorschau.mjs';

const KARTE = { kampagne: 'Search', gruppe: 'Heilbronn', stadt: 'Heilbronn', herkunft: 'Konto', ziel: 'https://a.l8street.com/heilbronn/',
  titel: [{ text: 'Monteurzimmer Heilbronn', pin: 'HEADLINE_2' }, { text: 'Ab 14 € pro Person/Nacht', pin: 'HEADLINE_1' }],
  texte: ['Ganze Wohnung in Heilbronn direkt vom Eigentümer – ab 14 € pro Person und Nacht.'],
  links: [{ text: 'L8 Q2 Nr. 16', url: 'https://www.l8street.com/#:~:text=L8%20Q2', beschreibung: '68161 Mannheim' }] };

test('Bild: angepinnter Titel 1 vorn, Zusatzlink mit Ort und Herkunft sichtbar, HTML maskiert', () => {
  const html = ads_vorschau_html({ ...KARTE, gruppe: 'Heilbronn <b>' });
  assert.ok(html.includes('Ab 14 € pro Person/Nacht - Monteurzimmer Heilbronn'));
  assert.ok(html.includes('68161 Mannheim') && html.includes('Zusatzlinks von: Konto') && html.includes('a.l8street.com</div>'));
  assert.ok(html.includes('Heilbronn &lt;b&gt;') && !html.includes('Heilbronn <b>'));
  assert.ok(ads_vorschau_html({ ...KARTE, links: [] }).includes('keine Zusatzlinks'));
});

test('Bericht: Verstöße rot mit Liste, sonst grün; Tabelle je Anzeigengruppe; Marker für PR-Kommentar', () => {
  const rot = ads_vorschau_bericht([KARTE], ['Search › Heilbronn: Zusatzlink „L8 Q2 Nr. 16“ (Konto) gehört zu Mannheim'], 'URTEIL: KRITISCH');
  assert.ok(rot.startsWith('<!-- ki-ads-vorschau -->') && rot.includes('🔴 Regeln: 1') && rot.includes('- Search › Heilbronn: Zusatzlink'));
  assert.ok(rot.includes('| Search › Heilbronn | Konto | L8 Q2 Nr. 16 |') && rot.includes('URTEIL: KRITISCH'));
  const gruen = ads_vorschau_bericht([{ ...KARTE, links: [] }], [], '');
  assert.ok(gruen.includes('🟢 Regeln: keine Verstöße') && gruen.includes('| Search › Heilbronn | Konto | – |') && gruen.includes('Ohne KI-Bewertung'));
});
