// =================================================================
// GADS VORSCHAU – Pflicht vor jedem Merge mit Änderung in ads/ (Inhaber 07.12.2026)
// Anlass: Vorschau „monteurzimmer heilbronn“ zeigte Zusatzlinks zu Mannheim, Kaiserslautern, Pforzheim.
// Liest den echten Stand aus Google Ads (nur lesen), wendet den Plan von gads_stadt_anzeige.mjs an (Stand NACH dem Merge)
// und baut je Anzeigengruppe eine Karte wie in der Google-Suche: Titel, Text, Zusatzlinks, Preise.
// Regeln (rot): Zusatzlink zu fremder Website (z. B. wa.me – Google-Ablehnung 08.12.), Zusatzlink/Ziel zu fremder Stadt, Link auf die alte Adresse a.l8street.com (Umzug auf www, 25.12.), Texte zu lang,
// Stadt-Anzeige ohne Stadtnamen im Titel. Bilder + KI-Bewertung: pruefungen/56_ads_vorschau.mjs (Workflow ads-vorschau.yml).
// Zusatzlinks: Google mischt Anzeigengruppe, Kampagne und Konto (Vorschau Inhaber 07.12. inkognito: Heilbronn-Gruppe mit eigenen
// Links zeigte trotzdem Konto-Links Mannheim/Kaiserslautern) – darum zählt jeder Link aller drei Ebenen.
// =================================================================
import { gads_hole_token, gads_frage_ab } from './gads_api.mjs';
import { stadt_lies_stand, stadt_baue_plan } from './gads_stadt_anzeige.mjs';
import { ziel_wandle_url } from './gads_ziel_www.mjs';
import { richtlinien_plan_laeuft } from './gads_richtlinien.mjs';

// Orte, die in Zusatzlinks/Zielen einer anderen Stadt nichts zu suchen haben (eigene Städte + alte Wix-Orte)
export const ORTE = ['Pforzheim', 'Karlsruhe', 'Heidelberg', 'Heilbronn', 'Gera', 'Mannheim', 'Kaiserslautern', 'Göppingen', 'Stuttgart', 'Sindelfingen', 'Ludwigsburg'];
const GRENZEN = { titel: 30, text: 90, link: 25 };

// ---------- Orchestrator ----------
// dateien = geänderte Dateien des PRs: die Umrechnung auf www zählt nur, wenn der Merge den schreibenden Lauf (gads.yml) auslöst
export async function vorschau_lies_karten(dateien) {
  if (!process.env.G_ADS_KEY || !process.env.GCP_SA_KEY) throw new Error('Secrets G_ADS_KEY und/oder Dienstkonto-Schlüssel fehlen.');
  const token = await gads_hole_token();
  const stand = await vorschau_lies_stand(token);
  const plan = stadt_baue_plan(await stadt_lies_stand(token));
  const nachPlan = vorschau_wende_plan_an(stand, plan);
  return vorschau_baue_karten(richtlinien_plan_laeuft(dateien) ? vorschau_wende_umzug_an(nachPlan) : nachPlan);
}

async function vorschau_lies_stand(token) {
  const frage = (gaql) => gads_frage_ab(token, gaql);
  const link = (r) => ({ asset: r.asset?.resourceName, text: r.asset?.sitelinkAsset?.linkText || '', url: (r.asset?.finalUrls || [])[0] || '',
    beschreibung: [r.asset?.sitelinkAsset?.description1, r.asset?.sitelinkAsset?.description2].filter(Boolean).join(' ') });
  const felder = 'asset.resource_name, asset.sitelink_asset.link_text, asset.sitelink_asset.description1, asset.sitelink_asset.description2, asset.final_urls';
  const anzeigen = vorschau_waehle_anzeigen(await frage(`SELECT campaign.resource_name, campaign.name, campaign.status, ad_group.resource_name, ad_group.name, ad_group.status, ad_group_ad.status, ad_group_ad.ad.id,
    ad_group_ad.ad.final_urls, ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.ad.responsive_search_ad.descriptions FROM ad_group_ad
    WHERE ad_group_ad.status = 'ENABLED' AND ad_group.status = 'ENABLED' AND campaign.status IN ('ENABLED', 'PAUSED')`));
  const gruppe = await frage(`SELECT ad_group_asset.ad_group, ad_group_asset.resource_name, ${felder} FROM ad_group_asset WHERE ad_group_asset.field_type = 'SITELINK' AND ad_group_asset.status = 'ENABLED'`);
  const kampagne = await frage(`SELECT campaign_asset.campaign, campaign_asset.resource_name, ${felder} FROM campaign_asset WHERE campaign_asset.field_type = 'SITELINK' AND campaign_asset.status = 'ENABLED'`);
  const konto = await frage(`SELECT customer_asset.resource_name, ${felder} FROM customer_asset WHERE customer_asset.field_type = 'SITELINK' AND customer_asset.status = 'ENABLED'`);
  return {
    anzeigen: anzeigen.map(r => ({ kampagne: r.campaign?.name, kampagneRes: r.campaign?.resourceName, gruppe: r.adGroup?.name, gruppeRes: r.adGroup?.resourceName,
      id: String(r.adGroupAd?.ad?.id), ziel: (r.adGroupAd?.ad?.finalUrls || [])[0] || '',
      titel: (r.adGroupAd?.ad?.responsiveSearchAd?.headlines || []).map(t => ({ text: t.text, pin: t.pinnedField })),
      texte: (r.adGroupAd?.ad?.responsiveSearchAd?.descriptions || []).map(t => t.text) })),
    gruppenLinks: gruppe.map(r => ({ ebene: r.adGroupAsset?.adGroup, verknuepfung: r.adGroupAsset?.resourceName, ...link(r) })),
    kampagnenLinks: kampagne.map(r => ({ ebene: r.campaignAsset?.campaign, verknuepfung: r.campaignAsset?.resourceName, ...link(r) })),
    kontoLinks: konto.map(r => ({ ebene: 'Konto', verknuepfung: r.customerAsset?.resourceName, ...link(r) }))
  };
}

// ---------- Reine Logik (getestet) ----------
// Aktive Kampagnen zählen. Sind alle pausiert (Umschalten der Website 25.12.), zählen die pausierten – sonst fiele die Prüfung aus.
export function vorschau_waehle_anzeigen(zeilen) {
  const aktiv = (zeilen || []).filter(r => r.campaign?.status === 'ENABLED');
  return aktiv.length ? aktiv : (zeilen || []).filter(r => r.campaign?.status === 'PAUSED');
}

// Umzug auf www (25.12.): gads_ziel_www.mjs stellt im selben Lauf alle Adressen von a.l8street.com um -> Vorschau zeigt den Stand danach
export function vorschau_wende_umzug_an(stand) {
  const neu = (l) => ({ ...l, url: ziel_wandle_url(l.url) || l.url });
  return { ...stand, anzeigen: stand.anzeigen.map(a => ({ ...a, ziel: ziel_wandle_url(a.ziel) || a.ziel })),
    gruppenLinks: stand.gruppenLinks.map(neu), kampagnenLinks: stand.kampagnenLinks.map(neu), kontoLinks: stand.kontoLinks.map(neu) };
}

// Plan von gads_stadt_anzeige anwenden: neue Zusatzlinks an Anzeigengruppen, gelöste Kampagnen-/Konto-Links, neue Anzeigentexte
export function vorschau_wende_plan_an(stand, plan) {
  const neu = Object.fromEntries((plan || []).filter(o => o.assetOperation?.create?.sitelinkAsset)
    .map(o => [o.assetOperation.create.resourceName, o.assetOperation.create]));
  const dazu = (plan || []).filter(o => o.adGroupAssetOperation?.create?.fieldType === 'SITELINK' && neu[o.adGroupAssetOperation.create.asset])
    .map(o => { const a = neu[o.adGroupAssetOperation.create.asset];
      return { ebene: o.adGroupAssetOperation.create.adGroup, asset: a.resourceName, text: a.sitelinkAsset.linkText, url: a.finalUrls[0], beschreibung: '' }; });
  const weg = new Set((plan || []).map(o => o.customerAssetOperation?.remove || o.campaignAssetOperation?.remove || o.adGroupAssetOperation?.remove).filter(Boolean)); // auch abgelehnte Gruppen-Links (08.12.)
  const texte = Object.fromEntries((plan || []).filter(o => o.adOperation?.update).map(o => [o.adOperation.update.resourceName.split('/').pop(), o.adOperation.update.responsiveSearchAd]));
  return { ...stand,
    anzeigen: stand.anzeigen.map(a => (texte[a.id] ? { ...a, titel: texte[a.id].headlines.map(t => ({ text: t.text, pin: t.pinnedField })),
      texte: texte[a.id].descriptions.map(t => t.text) } : a)),
    gruppenLinks: [...stand.gruppenLinks.filter(l => !weg.has(l.verknuepfung)), ...dazu],
    kampagnenLinks: stand.kampagnenLinks.filter(l => !weg.has(l.verknuepfung)),
    kontoLinks: stand.kontoLinks.filter(l => !weg.has(l.verknuepfung)) };
}

// Je aktiver Anzeige eine Karte (Google kann jede ausliefern – Copilot-Review #46); weitere Anzeigen der Gruppe heißen „… (Anzeige 2)“.
// Zusatzlinks aller Ebenen, gleiche Texte nur einmal (die spezifischste Ebene)
export function vorschau_baue_karten(stand) {
  const zahl = {};
  return stand.anzeigen.map(a => {
    const nr = zahl[a.gruppeRes] = (zahl[a.gruppeRes] || 0) + 1;
    const texte = new Set();
    const links = [[stand.gruppenLinks.filter(l => l.ebene === a.gruppeRes), 'Anzeigengruppe'], [stand.kampagnenLinks.filter(l => l.ebene === a.kampagneRes), 'Kampagne'],
      [stand.kontoLinks, 'Konto']].flatMap(([liste, herkunft]) => liste.map(l => ({ ...l, herkunft })))
      .filter(l => !texte.has(l.text) && texte.add(l.text));
    return { kampagne: a.kampagne, gruppe: nr > 1 ? `${a.gruppe} (Anzeige ${nr})` : a.gruppe, stadt: vorschau_stadt(a.gruppe), ziel: a.ziel, titel: a.titel, texte: a.texte, links };
  });
}

// Stadt der Anzeigengruppe („Heilbronn“, „Nähe Heilbronn“) – nur bekannte Orte, sonst ''
export function vorschau_stadt(gruppe) {
  const name = String(gruppe || '').replace(/^Nähe\s+/, '').trim();
  return ORTE.includes(name) ? name : '';
}

// Regeln je Karte -> Liste von Fehlern (leer = grün)
export function vorschau_pruefe(karten) {
  const fehler = [];
  for (const k of karten) {
    const wo = `${k.kampagne} › ${k.gruppe}`;
    const fremd = (s) => ORTE.filter(o => o !== k.stadt && vorschau_enthaelt(s, o));
    for (const l of k.links) {
      if (k.stadt && fremd(`${l.text} ${l.beschreibung} ${l.url}`).length) fehler.push(`${wo}: Zusatzlink „${l.text}“ (${l.herkunft}) gehört zu ${fremd(`${l.text} ${l.beschreibung} ${l.url}`).join(', ')}`);
      if (vorschau_ist_alte_adresse(l.url)) fehler.push(`${wo}: Zusatzlink „${l.text}“ (${l.herkunft}) führt auf die alte Adresse ${l.url}`);
      if (!vorschau_ist_alte_adresse(l.url) && !vorschau_ist_eigene_seite(l.url)) fehler.push(`${wo}: Zusatzlink „${l.text}“ (${l.herkunft}) führt nicht auf www.l8street.com (${l.url}) – Google lehnt das als „Abweichendes Ziel“ ab`);
      if (l.text.length > GRENZEN.link) fehler.push(`${wo}: Zusatzlink „${l.text}“ länger als ${GRENZEN.link} Zeichen`);
    }
    if (vorschau_ist_alte_adresse(k.ziel)) fehler.push(`${wo}: Anzeige führt auf die alte Adresse ${k.ziel}`);
    if (k.stadt && fremd(k.ziel).length) fehler.push(`${wo}: Anzeige führt auf ${k.ziel} (andere Stadt)`);
    k.titel.filter(t => t.text.length > GRENZEN.titel).forEach(t => fehler.push(`${wo}: Titel „${t.text}“ länger als ${GRENZEN.titel} Zeichen`));
    k.texte.filter(t => t.length > GRENZEN.text).forEach(t => fehler.push(`${wo}: Text länger als ${GRENZEN.text} Zeichen`));
    if (k.stadt && k.links.length < 2) fehler.push(`${wo}: nur ${k.links.length} Zusatzlink(s) – Google zeigt erst ab 2`);
    if (k.stadt && !k.titel.some(t => vorschau_enthaelt(t.text, k.stadt))) fehler.push(`${wo}: kein Titel mit „${k.stadt}“`);
  }
  return fehler;
}

// ganzer Ortsname ab Wortanfang ("Gera", "Geraer"), nicht mitten im Wort ("gerade", "Geräumige") – Claude-Review #46
export function vorschau_enthaelt(text, ort) {
  const klein = (s) => String(s || '').toLowerCase();
  const um = (s) => klein(s).replace(/ö/g, 'oe').replace(/ä/g, 'ae').replace(/ü/g, 'ue');
  const wort = (o) => new RegExp('(^|[^a-zäöüß])' + o + '(er|s)?(?![a-zäöüß])'); // Ortsnamen ohne Sonderzeichen
  return wort(klein(ort)).test(klein(text)) || wort(um(ort)).test(um(text));
}

// Zusatzlinks müssen auf die eigene Website führen (Google-Ablehnung „Abweichendes Ziel“ für wa.me-Links, 08.12.)
export function vorschau_ist_eigene_seite(url) {
  return /^https:\/\/www\.l8street\.com(\/|$|#|\?)/i.test(String(url || '').trim());
}

// Alte Adresse der Website bis 25.12. (leitet nur noch weiter)
export function vorschau_ist_alte_adresse(url) {
  return /^https?:\/\/a\.l8street\.com(\/|$|#|\?)/i.test(String(url || '').trim());
}
