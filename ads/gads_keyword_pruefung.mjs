// =================================================================
// GADS KEYWORD-PRÜFUNG – liest nur (Inhaber 14.12.: „Keywords prüfen, ob alles ok ist“)
// Aufruf: node gads_keyword_pruefung.mjs  -> gibt Kampagnen, Anzeigengruppen, Keywords, Suchbegriffe
//         und ausgeschlossene Begriffe der letzten 90 Tage als JSON ins Protokoll. Schreibt nichts.
// Lauf: .github/workflows/ads-keyword-pruefung.yml (Push auf claude/** oder von Hand)
// =================================================================
import { gads_hole_token, gads_frage_ab } from './gads_api.mjs';

// -----------------------------------------------------------------
// 1. ORCHESTRATOR
// -----------------------------------------------------------------
export async function pruefung_starte_lauf() {
  if (!process.env.G_ADS_KEY || !process.env.GCP_SA_KEY) throw new Error('Secrets fehlen – nichts gelesen.');
  const token = await gads_hole_token();
  const zeitraum = pruefung_baue_zeitraum(new Date());
  const ergebnis = {};
  for (const [name, gaql] of Object.entries(pruefung_abfragen(zeitraum))) {
    try {
      ergebnis[name] = (await gads_frage_ab(token, gaql)).map(pruefung_flache_zeile);
    } catch (fehler) {
      ergebnis[name] = { fehler: fehler.message };
    }
    console.log(`${name}: ${Array.isArray(ergebnis[name]) ? ergebnis[name].length : 'FEHLER'} Zeilen`);
  }
  console.log('===JSON_START===');
  console.log(Buffer.from(JSON.stringify(ergebnis)).toString('base64')); // Base64: GitHub blendet sonst Klammern aus
  console.log('===JSON_ENDE===');
}

// -----------------------------------------------------------------
// 2. REINE LOGIK
// -----------------------------------------------------------------
export function pruefung_baue_zeitraum(heute) {
  const tag = (versatz) => new Date(heute.getTime() - versatz * 86400000).toISOString().slice(0, 10);
  return `segments.date BETWEEN '${tag(90)}' AND '${tag(1)}'`;
}

export function pruefung_fasse_zeile(zeile) {
  const m = zeile.metrics || {};
  const kosten = Math.round(Number(m.costMicros || 0) / 10000) / 100;
  const conversions = Number(m.conversions || 0);
  return { kosten, klicks: Number(m.clicks || 0), impressionen: Number(m.impressions || 0),
    conversions, ohne_anfrage: kosten > 0 && conversions === 0 };
}

function pruefung_flache_zeile(zeile) {
  const { metrics, ...rest } = zeile;
  return metrics ? { ...rest, ...pruefung_fasse_zeile(zeile) } : rest;
}

// -----------------------------------------------------------------
// 3. ABFRAGEN (nur SELECT)
// -----------------------------------------------------------------
function pruefung_abfragen(zeitraum) {
  const kennzahlen = 'metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions';
  return {
    kampagnen: `SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type,
      campaign.bidding_strategy_type, campaign_budget.amount_micros, campaign.network_settings.target_search_network,
      campaign.network_settings.target_content_network, ${kennzahlen} FROM campaign WHERE ${zeitraum}`,
    anzeigengruppen: `SELECT campaign.name, ad_group.id, ad_group.name, ad_group.status, ad_group.cpc_bid_micros
      FROM ad_group WHERE campaign.status != 'REMOVED' AND ad_group.status != 'REMOVED'`,
    keywords_alle: `SELECT campaign.name, campaign.status, ad_group.name, ad_group.status, ad_group_criterion.criterion_id,
      ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status,
      ad_group_criterion.negative, ad_group_criterion.system_serving_status,
      ad_group_criterion.approval_status, ad_group_criterion.quality_info.quality_score,
      ad_group_criterion.quality_info.creative_quality_score, ad_group_criterion.quality_info.post_click_quality_score,
      ad_group_criterion.quality_info.search_predicted_ctr, ad_group_criterion.final_urls
      FROM ad_group_criterion WHERE ad_group_criterion.type = 'KEYWORD' AND ad_group_criterion.status != 'REMOVED'
      AND campaign.status != 'REMOVED'`,
    keywords_kennzahlen: `SELECT campaign.name, ad_group.name, ad_group_criterion.keyword.text,
      ad_group_criterion.keyword.match_type, ${kennzahlen} FROM keyword_view WHERE ${zeitraum}`,
    suchbegriffe: `SELECT campaign.name, ad_group.name, search_term_view.search_term, search_term_view.status,
      segments.search_term_match_type, ${kennzahlen} FROM search_term_view WHERE ${zeitraum}
      ORDER BY metrics.cost_micros DESC LIMIT 800`,
    ausschluesse_kampagne: `SELECT campaign.name, campaign_criterion.keyword.text, campaign_criterion.keyword.match_type
      FROM campaign_criterion WHERE campaign_criterion.negative = TRUE AND campaign_criterion.type = 'KEYWORD'`,
    ausschluss_listen: `SELECT campaign.name, shared_set.name, shared_set.type FROM campaign_shared_set
      WHERE campaign_shared_set.status = 'ENABLED'`,
    ausschluss_listen_begriffe: `SELECT shared_set.name, shared_criterion.keyword.text, shared_criterion.keyword.match_type
      FROM shared_criterion WHERE shared_criterion.type = 'KEYWORD'`,
    standorte: `SELECT campaign.name, campaign_criterion.location.geo_target_constant, campaign_criterion.negative,
      campaign_criterion.proximity.radius FROM campaign_criterion
      WHERE campaign_criterion.type IN ('LOCATION', 'PROXIMITY') AND campaign.status != 'REMOVED'`,
    sprachen: `SELECT campaign.name, campaign_criterion.language.language_constant FROM campaign_criterion
      WHERE campaign_criterion.type = 'LANGUAGE' AND campaign.status != 'REMOVED'`,
    // Gegenprobe (Inhaber 14.12.: „sicherstellen, dass alles richtig eingelesen wurde“)
    konto_summe: `SELECT customer.id, ${kennzahlen} FROM customer WHERE ${zeitraum}`,
    konto_ausschluesse: `SELECT customer_negative_criterion.type, customer_negative_criterion.resource_name
      FROM customer_negative_criterion`,
    listen: `SELECT shared_set.name, shared_set.type, shared_set.status, shared_set.member_count FROM shared_set`,
    kampagnen_monat: `SELECT campaign.name, campaign.start_date, segments.month, ${kennzahlen} FROM campaign WHERE ${zeitraum}`,
    conversions_aktion: `SELECT campaign.name, segments.conversion_action_name, metrics.conversions, metrics.all_conversions
      FROM campaign WHERE ${zeitraum}`,
    gebiet_art: `SELECT campaign.name, campaign.geo_target_type_setting.positive_geo_target_type FROM campaign
      WHERE campaign.status = 'ENABLED'`
  };
}

if (process.argv[1] && process.argv[1].endsWith('gads_keyword_pruefung.mjs')) {
  pruefung_starte_lauf().catch((fehler) => { console.error(fehler.message); process.exit(1); });
}
