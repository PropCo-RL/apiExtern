// =================================================================
// GADS EXTRAS – Maps-Standorte und Bilder je Stadt (Inhaber 07.12.2026)
// Schritt 1 „lesen“: zeigt nur, welche Maps-Standorte (Unternehmensprofil) und Bilder mit welchen Kampagnen
// verknüpft sind – ändert nichts.
// Aufruf: node gads_extras.mjs lesen  (Workflow gads.yml, Aktion „extras“)
// =================================================================
import { gads_hole_token, gads_frage_ab } from './gads_api.mjs';

export const ABFRAGEN = {
  'Maps-Standorte (Assets)': `SELECT asset.id, asset.name, asset.location_asset.place_id, asset.location_asset.business_profile_locations
    FROM asset WHERE asset.type = 'LOCATION'`,
  'Standort-Sammlungen': `SELECT asset_set.id, asset_set.name, asset_set.type, asset_set.status FROM asset_set
    WHERE asset_set.type IN ('LOCATION_SYNC', 'STATIC_LOCATION_GROUP', 'BUSINESS_PROFILE_DYNAMIC_LOCATION_GROUP')`,
  'Sammlungen am Konto': 'SELECT customer_asset_set.asset_set, customer_asset_set.status FROM customer_asset_set',
  'Sammlungen an Kampagnen': 'SELECT campaign.name, campaign_asset_set.asset_set, campaign_asset_set.status FROM campaign_asset_set',
  'Bilder am Konto': `SELECT customer_asset.asset, customer_asset.status FROM customer_asset WHERE customer_asset.field_type = 'AD_IMAGE'`,
  'Bilder an Kampagnen': `SELECT campaign.name, campaign_asset.asset, campaign_asset.status FROM campaign_asset
    WHERE campaign_asset.field_type = 'AD_IMAGE'`,
  'Bilder an Anzeigengruppen': `SELECT campaign.name, ad_group.name, ad_group_asset.asset, ad_group_asset.status FROM ad_group_asset
    WHERE ad_group_asset.field_type = 'AD_IMAGE'`,
  'Kampagnen': `SELECT campaign.name, campaign.status, campaign.primary_status, campaign.primary_status_reasons FROM campaign
    WHERE campaign.status != 'REMOVED'`,
  'Anzeigen Heilbronn': `SELECT campaign.name, ad_group.name, ad_group_ad.policy_summary.approval_status, ad_group_ad.policy_summary.review_status
    FROM ad_group_ad WHERE ad_group.name LIKE '%Heilbronn%'`
};

export async function extras_lies_alles() {
  const token = await gads_hole_token();
  for (const [titel, gaql] of Object.entries(ABFRAGEN)) {
    console.log(`\n== ${titel}`);
    try {
      const zeilen = await gads_frage_ab(token, gaql);
      console.log(zeilen.length ? zeilen.map(z => JSON.stringify(z)).join('\n') : '(keine)');
    } catch (fehler) {
      console.log(`Abfrage nicht möglich: ${fehler.message.slice(0, 300)}`);
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  extras_lies_alles().catch(fehler => {
    console.error(`Google Ads Extras: ${fehler.message}`);
    process.exit(1);
  });
}
