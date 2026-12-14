// =================================================================
// GADS RICHTLINIEN – Teil der Pflicht-Prüfung vor jedem Merge mit Änderung in ads/ (Inhaber 08.12.2026)
// Anlass: Google-Mails „Richtlinienverstöße“ 08.12. (Zusatzlinks „Anfrage per WhatsApp“ -> wa.me abgelehnt, „Abweichendes Ziel“);
// Inhaber: „vorsichtig, damit wir nicht gesperrt werden“ und „in Pflicht-Kontrolle diese Richtlinienverstöße mit aufnehmen“.
// Liest (nur lesen), was Google abgelehnt oder eingeschränkt hat: Anzeigen und alle Assets an Anzeigengruppe, Kampagne, Konto –
// auch Maps-Standorte, die über Standort-Gruppen (Asset-Sets) verknüpft sind.
// Rot: Abgelehntes hängt noch an einer nicht entfernten Anzeigengruppe/Kampagne oder am Konto (und der Plan löst es nicht).
// Hinweis: eingeschränkt freigegeben, oder abgelehnt ohne Verknüpfung (Rest im Konto, wird nicht ausgeliefert).
// Aufruf: pruefungen/56_ads_vorschau.mjs (Workflow ads-vorschau.yml).
// =================================================================
import { GADS, gads_hole_token, gads_frage_ab } from './gads_api.mjs';
import { stadt_lies_stand, stadt_baue_plan } from './gads_stadt_anzeige.mjs';

const ABGELEHNT = 'DISAPPROVED', EINGESCHRAENKT = ['APPROVED_LIMITED', 'AREA_OF_INTEREST_ONLY'];
// Googles Namen der Richtlinien, die bisher vorkamen (Lauf „extras“ 08.12.); unbekannte bleiben im Original stehen
const THEMEN = { DESTINATION_MISMATCH: 'Abweichendes Ziel', PHONE_NUMBER_IN_AD_TEXT: 'Telefonnummer im Text', IMAGE_EXTENSIONS_TEXT_OR_GRAPHIC_OVERLAY: 'Text oder Grafik im Bild' };

// Dateien, bei denen gads.yml nach dem Merge schreibend läuft (dort: on.push.paths) – nur dann führt der Merge den Plan auch aus
const PLAN_PFADE = ['ads/gads_standorte.mjs', 'ads/gads_extras.mjs', 'ads/gads_stadt_anzeige.mjs', 'ads/gads_ziel_a_seite.mjs', 'ads/gads_naehe_ausschluesse.mjs', 'ads/gads_conversions_einmal.mjs'];

// ---------- Orchestrator ----------
// dateien: im PR geänderte Dateien. Der Plan zählt nur, wenn der Merge ihn auch ausführt (Copilot-Review #51) – sonst gilt der Stand, wie er ist.
export async function richtlinien_lies_befund(dateien) {
  if (!process.env.G_ADS_KEY || !process.env.GCP_SA_KEY) throw new Error('Secrets G_ADS_KEY und/oder Dienstkonto-Schlüssel fehlen.');
  const token = await gads_hole_token();
  return richtlinien_pruefe(await richtlinien_lies_stand(token), richtlinien_plan_laeuft(dateien) ? stadt_baue_plan(await stadt_lies_stand(token)) : []);
}

async function richtlinien_lies_stand(token) {
  const frage = (gaql) => gads_frage_ab(token, gaql);
  const asset = 'asset.id, asset.type, asset.name, asset.final_urls, asset.sitelink_asset.link_text, asset.policy_summary.approval_status, asset.policy_summary.policy_topic_entries, asset.field_type_policy_summaries';
  const lebt = `ad_group.status != 'REMOVED' AND campaign.status != 'REMOVED'`;
  const anzeigen = await frage(`SELECT campaign.name, campaign.status, ad_group.name, ad_group.status, ad_group_ad.resource_name, ad_group_ad.ad.id, ad_group_ad.policy_summary.approval_status,
    ad_group_ad.policy_summary.policy_topic_entries FROM ad_group_ad WHERE ad_group_ad.status != 'REMOVED' AND ${lebt}`);
  const gruppe = await frage(`SELECT campaign.name, campaign.status, ad_group.name, ad_group.status, ad_group_asset.resource_name, ad_group_asset.field_type, ${asset} FROM ad_group_asset
    WHERE ad_group_asset.status = 'ENABLED' AND ${lebt}`);
  const kampagne = await frage(`SELECT campaign.name, campaign.status, campaign_asset.resource_name, campaign_asset.field_type, ${asset} FROM campaign_asset
    WHERE campaign_asset.status = 'ENABLED' AND campaign.status != 'REMOVED'`);
  const konto = await frage(`SELECT customer_asset.resource_name, customer_asset.field_type, ${asset} FROM customer_asset WHERE customer_asset.status = 'ENABLED'`);
  const reste = await frage(`SELECT ${asset} FROM asset WHERE asset.policy_summary.approval_status = '${ABGELEHNT}'`);
  const a = (r, wo, v) => ({ wo, verknuepfung: v?.resourceName, id: String(r.asset?.id), was: richtlinien_name(r.asset, v?.fieldType),
    ...richtlinien_freigabe(r.asset, v?.fieldType) });
  // Maps-Standorte hängen nicht direkt, sondern über Standort-Gruppen (Asset-Sets) an Konto, Kampagne, Anzeigengruppe (Copilot-Review #51)
  const set = 'asset_set.resource_name, asset_set.name, asset_set.location_group_parent_asset_set_id';
  const mitglieder = await frage(`SELECT asset_set.resource_name, asset_set_asset.status, ${asset} FROM asset_set_asset WHERE asset_set_asset.status = 'ENABLED'`);
  const setGruppe = await frage(`SELECT campaign.name, campaign.status, ad_group.name, ad_group.status, ad_group_asset_set.resource_name, ad_group_asset_set.status, ${set}
    FROM ad_group_asset_set WHERE ad_group_asset_set.status = 'ENABLED' AND ${lebt}`);
  const setKampagne = await frage(`SELECT campaign.name, campaign.status, campaign_asset_set.resource_name, campaign_asset_set.status, ${set}
    FROM campaign_asset_set WHERE campaign_asset_set.status = 'ENABLED' AND campaign.status != 'REMOVED'`);
  const setKonto = await frage(`SELECT customer_asset_set.resource_name, customer_asset_set.status, ${set} FROM customer_asset_set WHERE customer_asset_set.status = 'ENABLED'`);
  const eltern = (r) => (r.assetSet?.locationGroupParentAssetSetId ? `customers/${GADS.KUNDE}/assetSets/${r.assetSet.locationGroupParentAssetSetId}` : null);
  const sl = (r, wo, v) => ({ wo, verknuepfung: v?.resourceName, set: r.assetSet?.resourceName, name: r.assetSet?.name || '', eltern: eltern(r) });
  const ueberSets = richtlinien_set_eintraege(mitglieder.map(r => ({ set: r.assetSet?.resourceName, ...a(r, '', null) })),
    [...setGruppe.map(r => sl(r, `${r.campaign?.name} › ${r.adGroup?.name}`, r.adGroupAssetSet)), ...setKampagne.map(r => sl(r, `Kampagne ${r.campaign?.name}`, r.campaignAssetSet)),
      ...setKonto.map(r => sl(r, 'Konto', r.customerAssetSet))]);
  return {
    anzeigen: anzeigen.map(r => ({ wo: `${r.campaign?.name} › ${r.adGroup?.name}`, verknuepfung: r.adGroupAd?.resourceName, id: String(r.adGroupAd?.ad?.id),
      was: `Anzeige ${r.adGroupAd?.ad?.id}`, status: r.adGroupAd?.policySummary?.approvalStatus, themen: richtlinien_themen(r.adGroupAd?.policySummary) })),
    assets: [...gruppe.map(r => a(r, `${r.campaign?.name} › ${r.adGroup?.name}`, r.adGroupAsset)), ...kampagne.map(r => a(r, `Kampagne ${r.campaign?.name}`, r.campaignAsset)),
      ...konto.map(r => a(r, 'Konto', r.customerAsset)), ...ueberSets],
    reste: reste.map(r => a(r, '', null))
  };
}

// ---------- Reine Logik (getestet) ----------
// Löst der Merge den schreibenden Lauf aus? (gleiche Pfade wie gads.yml; unbekannt/leer -> nein, also streng prüfen)
export function richtlinien_plan_laeuft(dateien) {
  return (dateien || []).some(d => PLAN_PFADE.includes(d) || d.startsWith('ads/bilder/'));
}

// Assets, die über eine Standort-Gruppe verknüpft sind: Mitglied der verknüpften Gruppe oder ihrer Eltern-Sammlung
// (dynamische Gruppe „L8 <Stadt> Standorte“ filtert die Sammlung aus dem Unternehmensprofil – streng: ganze Sammlung zählt)
export function richtlinien_set_eintraege(mitglieder, links) {
  return (links || []).flatMap(l => (mitglieder || []).filter(m => m.set && (m.set === l.set || m.set === l.eltern))
    .map(({ set, ...m }) => ({ ...m, wo: `${l.wo}${l.name ? ` (Standort-Gruppe „${l.name}“)` : ' (Standort-Sammlung)'}`, verknuepfung: l.verknuepfung })));
}

// Lesbarer Name eines Assets: „Zusatzlink „Text“ (Ziel)“, sonst Art + Name/ID
export function richtlinien_name(asset, feld) {
  const art = { SITELINK: 'Zusatzlink', AD_IMAGE: 'Bild', IMAGE: 'Bild', PRICE: 'Preis-Block', CALLOUT: 'Zusatztext', LOCATION: 'Maps-Standort' }[feld || asset?.type] || feld || asset?.type || 'Asset';
  const text = asset?.sitelinkAsset?.linkText || asset?.name || '', ziel = (asset?.finalUrls || [])[0];
  return `${art}${text ? ` „${text}“` : ''} (${ziel || `ID ${asset?.id}`})`;
}

// Freigabe eines Assets in seiner Verwendung (z. B. AD_IMAGE): Google speichert die Ablehnung von Bildern je Verwendung
// (field_type_policy_summaries, Mail 14.12.). Streng: der schlechteste Eintrag zählt – allgemein oder je Verwendung, jede Quelle
// (Copilot-Review #60: Einträge gibt es je Quelle; eingeschränkt je Verwendung muss als Hinweis erscheinen)
export function richtlinien_freigabe(asset, feld) {
  const je = (asset?.fieldTypePolicySummaries || []).filter(f => feld && f.assetFieldType === feld).map(f => f.policySummaryInfo);
  const rang = (s) => (s?.approvalStatus === ABGELEHNT ? 2 : EINGESCHRAENKT.includes(s?.approvalStatus) ? 1 : 0);
  const summary = [asset?.policySummary, ...je].filter(Boolean).reduce((a, b) => (rang(b) > rang(a) ? b : a), asset?.policySummary);
  return { status: summary?.approvalStatus, themen: richtlinien_themen(summary) };
}

// Richtlinien-Themen aus Googles policy_summary, deutsch wo bekannt, ohne Doppelte
export function richtlinien_themen(summary) {
  return [...new Set((summary?.policyTopicEntries || []).map(e => THEMEN[e.topic] || e.topic).filter(Boolean))];
}

// Befund: { fehler: rot, hinweise: nur melden }. Was der Plan (gads_stadt_anzeige) ohnehin löst, zählt nicht mehr.
export function richtlinien_pruefe(stand, plan) {
  const weg = new Set((plan || []).map(o => o.customerAssetOperation?.remove || o.campaignAssetOperation?.remove || o.adGroupAssetOperation?.remove).filter(Boolean));
  const bleibt = [...(stand?.anzeigen || []), ...(stand?.assets || [])].filter(e => !weg.has(e.verknuepfung));
  const grund = (e) => (e.themen.length ? e.themen.join(', ') : 'ohne Angabe');
  const fehler = bleibt.filter(e => e.status === ABGELEHNT).map(e => `${e.wo}: ${e.was} von Google abgelehnt (Richtlinie: ${grund(e)})`);
  const haengt = new Set(bleibt.filter(e => e.status === ABGELEHNT).map(e => e.id));
  const hinweise = [...bleibt.filter(e => EINGESCHRAENKT.includes(e.status)).map(e => `${e.wo}: ${e.was} nur eingeschränkt freigegeben (Richtlinie: ${grund(e)})`),
    ...(stand?.reste || []).filter(e => !haengt.has(e.id)).map(e => `${e.was}, Asset ${e.id}, ist abgelehnt (Richtlinie: ${grund(e)}), hängt aber an nichts Aktivem`)];
  return { fehler: [...new Set(fehler)], hinweise: [...new Set(hinweise)] };
}
