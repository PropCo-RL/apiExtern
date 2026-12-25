// =================================================================
// GADS STANDORTE – neue Städte und „Nähe“-Kampagnen (Inhaber 01.12.2026)
// - Kampagne „Search“: je neuer Stadt (Gera, Heidelberg) eine Anzeigengruppe mit Stadt-Suchbegriffen (Wortgruppe)
//   und einer Anzeige auf a.l8street.com/<stadt>/. Texte aus der Karlsruhe-Anzeige, Ortsname ersetzt, fremde Orte raus.
// - Je Stadt eine Kampagne „Nähe <Stadt>“: nur Personen, die sich im Umkreis (25 km) aufhalten (PRESENCE),
//   Suchbegriffe ohne Ort („Monteurzimmer in der Nähe“), Ziel die Stadtseite. Alle teilen ein Budget (30 €/Tag, Inhaber 13.12.; vorher 50 €)
//   – neue Städte kommen in das vorhandene Budget, ein abweichender Betrag wird angepasst.
//   Ausnahme Inhaber 13.12. (Leerstand Heilbronn): „Nähe Heilbronn“ eigenes Budget 35 €/Tag.
// - Inhaber 13.12.: Heilbronn, Heidelberg, Gera, Ludwigsburg je eigene Kampagne „Search <Stadt>“ als Kopie von „Search“ (Gebiet,
//   ausgeschlossene Suchbegriffe, Höchstgebot, Assets) mit der Gruppe 1:1 (Suchbegriffe, Anzeige); alte Gruppe in „Search“ pausiert.
//   und deshalb auch EINE Gebotsstrategie „Klicks maximieren“ (sonst „falsch konfiguriert“, Google-Ads-Diagnose 03.12.).
// - Ziel-URL der bestehenden Anzeigen Pforzheim/Karlsruhe -> Stadtseite auf a.l8street.com (Inhaber 01.12.).
// - Legt nur an, was es noch nicht gibt (Name der Gruppe/Kampagne) – ein zweiter Lauf ändert nichts.
// - NUR_PRUEFEN=1: Google prüft alles (validateOnly), angelegt wird nichts (Lauf auf Arbeits-Branches).
// Aufruf: node gads_standorte.mjs  (Workflow gads.yml, Aktion „standorte“ bzw. automatisch nach dem Merge)
// =================================================================
import { GADS, gads_hole_token, gads_frage_ab, gads_rufe_auf, gads_url, gads_baue_zielseite_operation } from './gads_api.mjs';

export const STANDORTE = [
  { stadt: 'Gera', url: 'https://www.l8street.com/gera/', breite: 50.8805, laenge: 12.0822, neueGruppe: true },
  { stadt: 'Heidelberg', url: 'https://www.l8street.com/heidelberg/', breite: 49.3988, laenge: 8.6724, neueGruppe: true },
  { stadt: 'Heilbronn', url: 'https://www.l8street.com/heilbronn/', breite: 49.1427, laenge: 9.2109, neueGruppe: true }, // Inhaber 06.12. (Leerstand)
  { stadt: 'Karlsruhe', url: 'https://www.l8street.com/karlsruhe/', breite: 49.0069, laenge: 8.4037, neueGruppe: false },
  { stadt: 'Pforzheim', url: 'https://www.l8street.com/pforzheim/', breite: 48.8922, laenge: 8.6946, neueGruppe: false },
  // Inhaber 08.12.: Besigheim (Friedrichstraße 9) „lieber als Ludwigsburg und dort Werbung starten“; Stadtseite /ludwigsburg/ zeigt Besigheim
  { stadt: 'Ludwigsburg', url: 'https://www.l8street.com/ludwigsburg/', breite: 48.8975, laenge: 9.1916, neueGruppe: true }
];
const KONFIG = {
  vorlageAnzeige: '833052975533', vorlageStadt: 'Karlsruhe',
  objektAussagen: ['€', 'Türcode', 'Self-Check-in', 'WLAN', 'Waschmaschine', 'Parkplatz', 'Balkon'], // nur für Karlsruhe belegt (Claude-Prüfer #34)
  // Belegbare Grund-Texte für jede Stadt (wie Callouts/Pforzheim-Anzeige der Kampagne „Search“), {stadt} wird ersetzt
  grundTitel: ['Monteurwohnung {stadt}', 'Monteurzimmer {stadt}', 'Ganze Wohnung für Monteure', 'Eigene Küche & Bad', 'Rechnung mit MwSt.',
    'Ab 2 Personen', 'Anfrage per WhatsApp', 'Direkt vom Eigentümer'],
  grundTexte: ['Ganze Wohnung in {stadt} direkt vom Eigentümer – Rechnung mit MwSt.',
    'Eigene Küche & Bad, ab 2 Personen. Freie Wohnungen ansehen und unverbindlich anfragen.'],
  fremdeOrte: ['Ettlingen', 'Malsch', 'Pforzheim', 'Karlsruhe', 'Heidelberg', 'Gera', 'Heilbronn', 'Ludwigsburg'],
  strategieName: 'Nähe (gemeinsam) Klicks maximieren',
  budgetMicros: '30000000', cpcMaxMicros: '12000000', radiusKm: 25, sprache: 'languageConstants/1001', // Deutsch; max. 12 € je Klick wie Kampagne „Search“ (GOOGLE_ADS.md)
  // Inhaber 13.12.: Heilbronn stark mehr (Leerstand); Heidelberg, Gera, Ludwigsburg ebenfalls raus aus „Search“ in eigene Kampagnen (je 10 €)
  eigeneBudgets: { 'Nähe Heilbronn': '35000000', 'Search Heilbronn': '30000000', 'Search Heidelberg': '10000000', 'Search Gera': '10000000', 'Search Ludwigsburg': '10000000' },
  searchStaedte: ['Heilbronn', 'Heidelberg', 'Gera', 'Ludwigsburg'], searchBudgetMicros: '40000000', // „Search“ danach nur Pforzheim + Karlsruhe
  ohneHinweise: ['MwSt'], // Inhaber 13.12.: „Search <Stadt>“ wie „Search“ (Gebiet, Ausschlüsse, Gebot, Assets, Gruppe), ohne „Rechnung mit MwSt.“
  zielseiten: { '792916672225': 'https://www.l8street.com/pforzheim/', '833052975533': 'https://www.l8street.com/karlsruhe/' },
  stadtBegriffe: ['monteurzimmer', 'monteurwohnung', 'monteurunterkunft', 'unterkunft monteure'],
  naeheBegriffe: ['monteurzimmer', 'monteurwohnung', 'monteurunterkunft', 'monteurzimmer in der nähe', 'monteurwohnung in der nähe', 'unterkunft für monteure']
};

// ---------- Orchestrator ----------
export async function standorte_starte_lauf() {
  if (!process.env.G_ADS_KEY || !process.env.GCP_SA_KEY) throw new Error('Secrets G_ADS_KEY und/oder Dienstkonto-Schlüssel fehlen – nichts geändert.');
  const token = await gads_hole_token(), nurPruefen = process.env.NUR_PRUEFEN === '1';
  const stand = await standorte_lies_stand(token);
  const plan = [...standorte_baue_plan(stand), ...stand.zielseiten];
  if (plan.length === 0) return console.log('Google Ads Standorte: alles schon angelegt – nichts zu tun.');
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: plan, validateOnly: nurPruefen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads Standorte: ${plan.length} Änderung(en) ${nurPruefen ? 'von Google geprüft (nichts angelegt)' : 'gesendet (Anzeigen prüft Google)'}.`);
  standorte_melde(plan);
}

// Ist-Stand: Vorlage-Anzeige, vorhandene Gruppen in „Search“, vorhandene Kampagnen, Ziel-URL-Änderungen
async function standorte_lies_stand(token) {
  const ids = Object.keys(KONFIG.zielseiten).join(', ');
  const anzeigen = await gads_frage_ab(token, `SELECT ad_group_ad.ad.id, ad_group_ad.ad.final_urls, ad_group_ad.ad.responsive_search_ad.headlines,
    ad_group_ad.ad.responsive_search_ad.descriptions FROM ad_group_ad WHERE ad_group_ad.ad.id IN (${ids})`);
  const vorlage = anzeigen.map(r => r.adGroupAd?.ad).find(a => String(a?.id) === KONFIG.vorlageAnzeige)?.responsiveSearchAd;
  if (!vorlage) throw new Error(`Vorlage-Anzeige ${KONFIG.vorlageAnzeige} nicht gefunden – nichts geändert.`);
  const gruppen = await gads_frage_ab(token, `SELECT ad_group.name FROM ad_group WHERE campaign.id = ${GADS.KAMPAGNE} AND ad_group.status != 'REMOVED'`);
  const kampagnen = (await gads_frage_ab(token, `SELECT campaign.name, campaign.resource_name, campaign.bidding_strategy, campaign.campaign_budget,
    campaign_budget.amount_micros FROM campaign WHERE campaign.status != 'REMOVED'`)).map(r => ({ ...(r.campaign || {}), budgetBetrag: r.campaignBudget?.amountMicros }));
  const strategien = await gads_frage_ab(token, `SELECT bidding_strategy.resource_name FROM bidding_strategy
    WHERE bidding_strategy.name = '${KONFIG.strategieName}' AND bidding_strategy.status != 'REMOVED'`);
  const naeheNamen = STANDORTE.map(s => `Nähe ${s.stadt}`), search = await standorte_lies_search(token);
  return { kampagne: `customers/${GADS.KUNDE}/campaigns/${GADS.KAMPAGNE}`, vorlage,
    gruppen: gruppen.map(r => r.adGroup?.name), kampagnen: kampagnen.map(k => k.name), search,
    naehe: kampagnen.filter(k => naeheNamen.includes(k.name)), strategie: strategien[0]?.biddingStrategy?.resourceName || null,
    zielseiten: anzeigen.map(r => gads_baue_zielseite_operation(r.adGroupAd?.ad, KONFIG.zielseiten[r.adGroupAd?.ad?.id])).filter(Boolean) };
}

// „Search“ und „Search <Stadt>“: Einstellungen, Kriterien, Assets; Gruppen von „Search“ mit Suchbegriffen und Anzeige (Inhaber 13.12.)
async function standorte_lies_search(token) {
  const q = (gaql) => gads_frage_ab(token, gaql), wo = `campaign.name LIKE 'Search%' AND campaign.status != 'REMOVED'`;
  return standorte_ordne_search(
    await q(`SELECT campaign.name, campaign.status, campaign.resource_name, campaign.target_spend.cpc_bid_ceiling_micros,
      campaign.geo_target_type_setting.positive_geo_target_type, campaign.campaign_budget, campaign_budget.amount_micros FROM campaign WHERE ${wo}`),
    await q(`SELECT campaign.name, campaign.status, campaign_criterion.type, campaign_criterion.negative, campaign_criterion.keyword.text,
      campaign_criterion.keyword.match_type, campaign_criterion.location.geo_target_constant, campaign_criterion.language.language_constant
      FROM campaign_criterion WHERE ${wo} AND campaign_criterion.status != 'REMOVED' AND campaign_criterion.type IN ('LOCATION', 'LANGUAGE', 'KEYWORD')`),
    await q(`SELECT campaign.name, campaign.status, campaign_asset.asset, campaign_asset.field_type, asset.callout_asset.callout_text FROM campaign_asset
      WHERE ${wo} AND campaign_asset.status = 'ENABLED' AND campaign_asset.field_type IN ('CALLOUT', 'PRICE', 'SITELINK')`),
    await q(`SELECT campaign.id, ad_group.name, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status
      FROM ad_group_criterion WHERE campaign.id = ${GADS.KAMPAGNE} AND ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.negative = FALSE
      AND ad_group_criterion.status != 'REMOVED'`),
    await q(`SELECT campaign.id, ad_group.name, ad_group.resource_name, ad_group.status, ad_group_ad.status, ad_group_ad.ad.final_urls,
      ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.ad.responsive_search_ad.descriptions FROM ad_group_ad
      WHERE campaign.id = ${GADS.KAMPAGNE} AND ad_group_ad.status = 'ENABLED'`));
}

// Google-Zeilen -> { kampagnen: { <Name>: {...} }, gruppen: { <Stadt>: { resourceName, status, begriffe, anzeige } } } (reine Logik, getestet)
export function standorte_ordne_search(einstellungen, kriterien, assets, begriffe, anzeigen) {
  const kampagnen = {}, gruppen = {}, gruppe = (name) => (gruppen[name] = gruppen[name] || { begriffe: [] });
  for (const r of einstellungen) kampagnen[r.campaign.name] = { resourceName: r.campaign.resourceName, status: r.campaign.status, cpcMax: r.campaign.targetSpend?.cpcBidCeilingMicros,
    geoTyp: r.campaign.geoTargetTypeSetting?.positiveGeoTargetType, budget: r.campaign.campaignBudget, budgetBetrag: r.campaignBudget?.amountMicros, kriterien: [], assets: [] };
  for (const r of kriterien) { const k = standorte_kriterium(r.campaignCriterion); if (k && kampagnen[r.campaign.name]) kampagnen[r.campaign.name].kriterien.push(k); }
  for (const r of assets) kampagnen[r.campaign.name]?.assets.push({ asset: r.campaignAsset?.asset, fieldType: r.campaignAsset?.fieldType, text: r.asset?.calloutAsset?.calloutText });
  for (const r of begriffe) gruppe(r.adGroup.name).begriffe.push({ text: r.adGroupCriterion.keyword.text, matchType: r.adGroupCriterion.keyword.matchType, status: r.adGroupCriterion.status });
  for (const r of anzeigen) Object.assign(gruppe(r.adGroup.name), { resourceName: r.adGroup.resourceName, status: r.adGroup.status,
    anzeige: { finalUrls: r.adGroupAd.ad.finalUrls, headlines: r.adGroupAd.ad.responsiveSearchAd?.headlines, descriptions: r.adGroupAd.ad.responsiveSearchAd?.descriptions } });
  return { kampagnen, gruppen };
}

// Gelesenes Kriterium -> Kriterium zum Anlegen (Ort, Sprache, ausgeschlossener Suchbegriff; Geräte ohne Anpassung nicht)
function standorte_kriterium(k) {
  const ziel = k?.location?.geoTargetConstant ? { location: { geoTargetConstant: k.location.geoTargetConstant } }
    : k?.language?.languageConstant ? { language: { languageConstant: k.language.languageConstant } }
      : k?.keyword?.text ? { keyword: { text: k.keyword.text, matchType: k.keyword.matchType } } : null;
  return ziel && k.negative ? { ...ziel, negative: true } : ziel;
}

// ---------- Plan (reine Logik, getestet) ----------
// Stand -> alle fehlenden Operationen; temporäre IDs (-1, -2, …) sind in einer Anfrage eindeutig
export function standorte_baue_plan(stand) {
  const zaehler = { n: 0 }, ops = [];
  STANDORTE.filter(s => s.neueGruppe && !stand.gruppen.includes(s.stadt))
    .forEach(s => ops.push(...standorte_baue_gruppe(stand.kampagne, s, stand.vorlage, zaehler)));
  const fehlend = STANDORTE.filter(s => !stand.kampagnen.includes(`Nähe ${s.stadt}`));
  const vorhanden = (stand.naehe || []).find(k => k.campaignBudget && !KONFIG.eigeneBudgets[k.name]); // gemeinsames Budget der „Nähe“-Kampagnen
  const budget = vorhanden?.campaignBudget || `customers/${GADS.KUNDE}/campaignBudgets/${standorte_neue_id(zaehler)}`;
  const strategie = stand.strategie || `customers/${GADS.KUNDE}/biddingStrategies/${standorte_neue_id(zaehler)}`;
  const naehe = fehlend.flatMap(s => standorte_baue_naehe(budget, strategie, s, stand.vorlage, zaehler));
  const umstellen = standorte_baue_umstellung(stand.naehe, strategie);
  const strategieOps = !stand.strategie && (naehe.length || umstellen.length) ? [{ biddingStrategyOperation: { create: {
    resourceName: strategie, name: KONFIG.strategieName, targetSpend: { cpcBidCeilingMicros: KONFIG.cpcMaxMicros } } } }] : [];
  const eigene = [...standorte_baue_eigene_budgets(stand.naehe, vorhanden?.campaignBudget, zaehler), ...standorte_baue_search_staedte(stand, zaehler)];
  if (vorhanden) return [...ops, ...strategieOps, ...standorte_baue_budget_anpassung(vorhanden), ...naehe, ...umstellen, ...eigene];
  if (naehe.length === 0) return [...ops, ...strategieOps, ...umstellen, ...eigene]; // Budget nur, wenn daraus mindestens eine Kampagne entsteht (Claude-Prüfer #34)
  const staedte = naehe.filter(o => o.campaignOperation).map(o => o.campaignOperation.create.name.replace('Nähe ', ''));
  return [...ops, ...strategieOps, { campaignBudgetOperation: { create: { resourceName: budget, name: `Nähe (gemeinsam) ${staedte.join(', ')}`,
    amountMicros: KONFIG.budgetMicros, deliveryMethod: 'STANDARD', explicitlyShared: true } } }, ...naehe, ...umstellen, ...eigene];
}

// „Nähe“-Kampagne mit eigenem Budget (KONFIG.eigeneBudgets): noch im gemeinsamen Topf -> eigenes Budget anlegen und umhängen,
// sonst nur den Betrag angleichen (Inhaber 13.12.)
function standorte_baue_eigene_budgets(naehe, gemeinsam, zaehler) {
  return (naehe || []).filter(k => KONFIG.eigeneBudgets[k.name] && k.resourceName).flatMap(k => {
    const betrag = KONFIG.eigeneBudgets[k.name];
    if (k.campaignBudget && k.campaignBudget !== gemeinsam) return String(k.budgetBetrag) === betrag ? []
      : [{ campaignBudgetOperation: { update: { resourceName: k.campaignBudget, amountMicros: betrag }, updateMask: 'amount_micros' } }];
    const budget = standorte_baue_budget(k.name, zaehler);
    return [budget, { campaignOperation: { update: { resourceName: k.resourceName, campaignBudget: budget.campaignBudgetOperation.create.resourceName },
      updateMask: 'campaign_budget' } }];
  });
}

// Eigenes (nicht geteiltes) Budget nach KONFIG.eigeneBudgets
function standorte_baue_budget(name, zaehler) {
  return { campaignBudgetOperation: { create: { resourceName: `customers/${GADS.KUNDE}/campaignBudgets/${standorte_neue_id(zaehler)}`, name,
    amountMicros: KONFIG.eigeneBudgets[name], deliveryMethod: 'STANDARD', explicitlyShared: false } } };
}

// Je Stadt aus KONFIG.searchStaedte: „Search <Stadt>“ anlegen oder an „Search“ angleichen, alte Gruppe in „Search“ pausieren; „Search“-Budget (Inhaber 13.12.)
function standorte_baue_search_staedte(stand, zaehler) {
  const vorlage = stand.search?.kampagnen?.Search;
  if (!vorlage || !vorlage.kriterien.some(k => k.location && !k.negative)) return []; // Gebiet von „Search“ unbekannt -> nicht weltweit anlegen
  let alleUmgezogen = true; // Copilot #57: „Search“-Budget nur senken, wenn jede Stadt einen aktiven Ersatz hat
  const ops = KONFIG.searchStaedte.flatMap(stadt => {
    const ist = stand.search.kampagnen[`Search ${stadt}`];
    const eigene = ist ? standorte_gleiche_search_an(vorlage, ist) : standorte_baue_search_stadt(stand, vorlage, stadt, zaehler);
    const ersatz = ist ? ist.status === undefined || ist.status === 'ENABLED' : eigene.length > 0;
    alleUmgezogen = alleUmgezogen && ersatz;
    return ersatz ? [...eigene, ...standorte_pausiere_gruppe(stand.search.gruppen?.[stadt])] : eigene;
  });
  const budget = alleUmgezogen && vorlage.budget && String(vorlage.budgetBetrag) !== KONFIG.searchBudgetMicros
    ? [{ campaignBudgetOperation: { update: { resourceName: vorlage.budget, amountMicros: KONFIG.searchBudgetMicros }, updateMask: 'amount_micros' } }] : [];
  return [...ops, ...budget];
}

// Neue Kampagne „Search <Stadt>“: eigenes Budget, Einstellungen/Kriterien/Assets wie „Search“, Gruppe <Stadt> mit Suchbegriffen und Anzeige der alten Gruppe
function standorte_baue_search_stadt(stand, vorlage, stadt, zaehler) {
  const standort = STANDORTE.find(s => s.stadt === stadt), name = `Search ${stadt}`, alt = stand.search.gruppen?.[stadt];
  const texte = standorte_saubere_texte(alt?.anzeige || standorte_ersetze_texte(stand.vorlage, stadt) || {});
  if (!texte || !standort) return [];
  const begriffe = alt?.begriffe?.length ? alt.begriffe : standorte_stadt_begriffe(stadt);
  const kampagne = `customers/${GADS.KUNDE}/campaigns/${standorte_neue_id(zaehler)}`, budget = standorte_baue_budget(name, zaehler);
  return [budget, { campaignOperation: { create: { resourceName: kampagne, name, status: 'ENABLED', advertisingChannelType: 'SEARCH',
    campaignBudget: budget.campaignBudgetOperation.create.resourceName, targetSpend: { cpcBidCeilingMicros: vorlage.cpcMax || KONFIG.cpcMaxMicros },
    networkSettings: { targetGoogleSearch: true, targetSearchNetwork: false, targetContentNetwork: false, targetPartnerSearchNetwork: false },
    geoTargetTypeSetting: { positiveGeoTargetType: vorlage.geoTyp || 'PRESENCE_OR_INTEREST' },
    containsEuPoliticalAdvertising: 'DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING' } } }, ...standorte_kopiere_search(vorlage, kampagne, null),
  ...standorte_baue_anzeigengruppe(kampagne, stadt, begriffe, alt?.anzeige?.finalUrls?.[0] || standort.url, texte, zaehler)];
}

// Vorhandene „Search <Stadt>“: fehlende Kriterien/Assets von „Search“ nachtragen, Höchstgebot angleichen
function standorte_gleiche_search_an(vorlage, ist) {
  const gebot = vorlage.cpcMax && String(ist.cpcMax) !== String(vorlage.cpcMax) ? [{ campaignOperation: { update: { resourceName: ist.resourceName,
    targetSpend: { cpcBidCeilingMicros: vorlage.cpcMax } }, updateMask: 'target_spend.cpc_bid_ceiling_micros' } }] : [];
  return [...standorte_kopiere_search(vorlage, ist.resourceName, ist), ...gebot];
}

// Kriterien und Assets von „Search“, die der Kampagne noch fehlen (ohne Hinweise aus KONFIG.ohneHinweise)
function standorte_kopiere_search(vorlage, kampagne, ist) {
  const hat = new Set([...(ist?.kriterien || []).map(k => JSON.stringify(k)), ...(ist?.assets || []).map(a => a.asset)]);
  const kriterien = vorlage.kriterien.filter(k => !hat.has(JSON.stringify(k))).map(k => ({ campaignCriterionOperation: { create: { campaign: kampagne, ...k } } }));
  const assets = vorlage.assets.filter(a => a.asset && !hat.has(a.asset) && !KONFIG.ohneHinweise.some(w => (a.text || '').includes(w)))
    .map(a => ({ campaignAssetOperation: { create: { campaign: kampagne, asset: a.asset, fieldType: a.fieldType } } }));
  return [...kriterien, ...assets];
}

// Alte Gruppe <Stadt> in „Search“ pausieren (nicht löschen – umkehrbar)
function standorte_pausiere_gruppe(gruppe) {
  return gruppe?.resourceName && gruppe.status === 'ENABLED'
    ? [{ adGroupOperation: { update: { resourceName: gruppe.resourceName, status: 'PAUSED' }, updateMask: 'status' } }] : [];
}

// Anzeige der alten Gruppe 1:1 (nur Text und Pin), ohne Texte aus KONFIG.ohneHinweise
function standorte_saubere_texte(anzeige) {
  const sauber = (liste) => (liste || []).filter(t => !KONFIG.ohneHinweise.some(w => t.text.includes(w)))
    .map(t => (t.pinnedField ? { text: t.text, pinnedField: t.pinnedField } : { text: t.text }));
  const headlines = sauber(anzeige.headlines), descriptions = sauber(anzeige.descriptions);
  return headlines.length >= 3 && descriptions.length >= 2 ? { headlines, descriptions } : null;
}

function standorte_stadt_begriffe(stadt) {
  return KONFIG.stadtBegriffe.map(b => ({ text: `${b} ${stadt.toLowerCase()}`, matchType: 'PHRASE', status: 'ENABLED' }));
}

// Vorhandenes gemeinsames Budget mit anderem Betrag -> auf KONFIG.budgetMicros setzen (Inhaber 13.12.: 30 €/Tag)
function standorte_baue_budget_anpassung(kampagne) {
  if (String(kampagne.budgetBetrag) === KONFIG.budgetMicros) return [];
  return [{ campaignBudgetOperation: { update: { resourceName: kampagne.campaignBudget, amountMicros: KONFIG.budgetMicros }, updateMask: 'amount_micros' } }];
}

// Vorhandene „Nähe“-Kampagnen ohne die gemeinsame Strategie -> auf sie umstellen (Budget, Anzeigen, Suchbegriffe bleiben)
function standorte_baue_umstellung(naehe, strategie) {
  return (naehe || []).filter(k => k.resourceName && k.biddingStrategy !== strategie)
    .map(k => ({ campaignOperation: { update: { resourceName: k.resourceName, biddingStrategy: strategie }, updateMask: 'bidding_strategy' } }));
}

// Anzeigengruppe <Stadt> in „Search“: Gruppe + Stadt-Suchbegriffe + Anzeige
export function standorte_baue_gruppe(kampagne, standort, vorlage, zaehler) {
  const texte = standorte_ersetze_texte(vorlage, standort.stadt);
  if (!texte) return [];
  return standorte_baue_anzeigengruppe(kampagne, standort.stadt, standorte_stadt_begriffe(standort.stadt), standort.url, texte, zaehler);
}

// Kampagne „Nähe <Stadt>“: nur Personen im Umkreis, Suche ohne Ortsnamen
export function standorte_baue_naehe(budget, strategie, standort, vorlage, zaehler) {
  const texte = standorte_ersetze_texte(vorlage, standort.stadt);
  if (!texte) return [];
  const kampagne = `customers/${GADS.KUNDE}/campaigns/${standorte_neue_id(zaehler)}`;
  return [
    { campaignOperation: { create: { resourceName: kampagne, name: `Nähe ${standort.stadt}`, status: 'ENABLED', advertisingChannelType: 'SEARCH',
      campaignBudget: budget, biddingStrategy: strategie,
      networkSettings: { targetGoogleSearch: true, targetSearchNetwork: false, targetContentNetwork: false, targetPartnerSearchNetwork: false },
      geoTargetTypeSetting: { positiveGeoTargetType: 'PRESENCE', negativeGeoTargetType: 'PRESENCE' },
      containsEuPoliticalAdvertising: 'DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING' } } },
    { campaignCriterionOperation: { create: { campaign: kampagne, proximity: { radius: KONFIG.radiusKm, radiusUnits: 'KILOMETERS',
      geoPoint: { latitudeInMicroDegrees: Math.round(standort.breite * 1e6), longitudeInMicroDegrees: Math.round(standort.laenge * 1e6) } } } } },
    { campaignCriterionOperation: { create: { campaign: kampagne, language: { languageConstant: KONFIG.sprache } } } },
    ...standorte_baue_anzeigengruppe(kampagne, `Nähe ${standort.stadt}`, KONFIG.naeheBegriffe.map(text => ({ text, matchType: 'PHRASE', status: 'ENABLED' })), standort.url, texte, zaehler)
  ];
}

// Gruppe + Suchbegriffe ({ text, matchType, status }) + responsive Suchanzeige
function standorte_baue_anzeigengruppe(kampagne, name, begriffe, url, texte, zaehler) {
  const gruppe = `customers/${GADS.KUNDE}/adGroups/${standorte_neue_id(zaehler)}`;
  return [
    { adGroupOperation: { create: { resourceName: gruppe, campaign: kampagne, name, status: 'ENABLED', type: 'SEARCH_STANDARD' } } },
    ...begriffe.map(k => ({ adGroupCriterionOperation: { create: { adGroup: gruppe, status: k.status, keyword: { text: k.text, matchType: k.matchType } } } })),
    { adGroupAdOperation: { create: { adGroup: gruppe, status: 'ENABLED', ad: { finalUrls: [url], responsiveSearchAd: texte } } } }
  ];
}

// Vorlage-Texte -> Texte für die Stadt (Ortsname ersetzt, Texte mit anderen Orten raus); null wenn zu wenig übrig (min. 3 Titel, 2 Texte)
export function standorte_ersetze_texte(vorlage, stadt) {
  const fremd = KONFIG.fremdeOrte.filter(o => o !== KONFIG.vorlageStadt && o !== stadt);
  const verboten = stadt === KONFIG.vorlageStadt ? fremd : [...fremd, ...KONFIG.objektAussagen]; // Objekt-Aussagen nicht auf andere Städte übertragen
  const umbauen = (liste, max) => (liste || [])
    .filter(t => !verboten.some(o => t.text.includes(o)))
    .map(t => ({ ...(t.pinnedField ? { pinnedField: t.pinnedField } : {}), text: t.text.split(KONFIG.vorlageStadt).join(stadt) }))
    .filter(t => t.text.length <= max)
    .map(t => (t.pinnedField ? { text: t.text, pinnedField: t.pinnedField } : { text: t.text }));
  const grund = (liste) => liste.map(t => ({ text: t.split('{stadt}').join(stadt) }));
  const vereinige = (eigene, extra, max, anzahl) => [...eigene, ...extra.filter(e => e.text.length <= max && !eigene.some(t => t.text === e.text))].slice(0, anzahl);
  const headlines = vereinige(umbauen(vorlage?.headlines, 30), grund(KONFIG.grundTitel), 30, 15);
  const descriptions = vereinige(umbauen(vorlage?.descriptions, 90), grund(KONFIG.grundTexte), 90, 4);
  return headlines.length >= 3 && descriptions.length >= 2 ? { headlines, descriptions } : null;
}

function standorte_neue_id(zaehler) {
  zaehler.n += 1;
  return `-${zaehler.n}`;
}

// ---------- Log (nur Namen und Anzahlen) ----------
function standorte_melde(plan) {
  const namen = (art) => plan.filter(o => o[art]?.create?.name).map(o => o[art].create.name);
  console.log(`Anzeigengruppen: ${namen('adGroupOperation').join(', ') || '–'} | Kampagnen: ${namen('campaignOperation').join(', ') || '–'}` +
    ` | Budget angepasst: ${plan.filter(o => o.campaignBudgetOperation?.update).length}` +
    ` | Ziel-URL umgestellt: ${plan.filter(o => o.adOperation).length}` +
    ` | Gebotsstrategie: ${plan.filter(o => o.biddingStrategyOperation).length} neu, ${plan.filter(o => o.campaignOperation?.update).length} Kampagne(n) umgestellt`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  standorte_starte_lauf().catch(fehler => {
    console.error(`Google Ads Standorte: ${fehler.message}`);
    process.exit(1);
  });
}
