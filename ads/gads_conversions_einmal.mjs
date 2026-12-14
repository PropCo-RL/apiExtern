// =================================================================
// GOOGLE ADS: FORMULAR-ANFRAGE NUR EINMAL ZÄHLEN (Inhaber 14.12.)
// - Lese-Lauf 14.12.: eine Formular-Anfrage zählte doppelt, weil „Angebot anfordern (Website-Formular)“ und
//   „google_ads_anfragen - Alle Datensätze …“ beide primär waren. Laut GOOGLE_ADS.md ist „Alle Datensätze“ nur Beobachtung.
// - Stellt nur diese eine Aktion auf Beobachtung (primary_for_goal = false). Anrufe, WhatsApp-Klick, „Conversation started“ bleiben.
// - Fehlt die Formular-Aktion oder ist sie nicht primär: nichts ändern, „Manuell prüfen“ (sonst zählt keine Formular-Anfrage mehr).
// - Ein zweiter Lauf ändert nichts. NUR_PRUEFEN=1: Google prüft nur (Arbeits-Branches), nach dem Merge echt.
// AUFRUF: gads.yml (push auf diese Datei; per Hand Aktion „conversions_einmal“)
// =================================================================
import { gads_hole_token, gads_rufe_auf, gads_url, gads_frage_ab } from './gads_api.mjs';

export const KONFIG = {
  PRIMAER: 'Angebot anfordern (Website-Formular)',
  BEOBACHTUNG: 'google_ads_anfragen - Alle Datensätze aus google_ads_anfragen'
};
const ABFRAGE = `SELECT conversion_action.resource_name, conversion_action.name, conversion_action.status,
  conversion_action.primary_for_goal FROM conversion_action WHERE conversion_action.status != 'REMOVED'`;

// ---------- Orchestrator ----------
export async function einmal_starte_lauf() {
  if (!process.env.G_ADS_KEY || !process.env.GCP_SA_KEY) throw new Error('Secrets G_ADS_KEY und/oder Dienstkonto-Schlüssel fehlen – nichts geändert.');
  const token = await gads_hole_token(), nurPruefen = process.env.NUR_PRUEFEN === '1';
  const aktionen = (await gads_frage_ab(token, ABFRAGE)).map(z => z.conversionAction || {});
  aktionen.forEach(a => console.log(`Conversion: ${a.name} | ${a.status} | primär=${a.primaryForGoal}`));
  const { plan, hinweis } = einmal_baue_plan(aktionen);
  if (hinweis) console.log(`::warning::Google Ads Conversions: ${hinweis}`);
  if (plan.length === 0) return console.log('Google Ads Conversions: nichts zu tun.');
  await gads_rufe_auf(gads_url('googleAds:mutate'), token, { mutateOperations: plan, validateOnly: nurPruefen },
    { 'developer-token': process.env.G_ADS_KEY });
  console.log(`Google Ads Conversions: „${KONFIG.BEOBACHTUNG}“ ${nurPruefen ? 'von Google geprüft (nichts geändert)' : 'auf Beobachtung gestellt'}.`);
}

// ---------- Reine Logik (getestet) ----------
export function einmal_baue_plan(aktionen) {
  const aktiv = (name) => aktionen.find(a => a.name === name && a.status === 'ENABLED');
  const ziel = aktiv(KONFIG.BEOBACHTUNG), formular = aktiv(KONFIG.PRIMAER);
  // Formular-Aktion zuerst prüfen – auch in Folgeläufen warnen, wenn keine Formular-Anfrage mehr primär zählt (Copilot #62)
  const warnung = formular && formular.primaryForGoal === true ? null : `„${KONFIG.PRIMAER}“ fehlt oder ist nicht primär – nichts geändert, Manuell prüfen.`;
  if (!ziel) {
    const da = aktionen.some(a => a.name === KONFIG.BEOBACHTUNG);
    return { plan: [], hinweis: warnung || (da ? null : `„${KONFIG.BEOBACHTUNG}“ nicht gefunden – Manuell prüfen.`) };
  }
  if (warnung || ziel.primaryForGoal !== true) return { plan: [], hinweis: warnung };
  return { plan: [{ conversionActionOperation: { update: { resourceName: ziel.resourceName, primaryForGoal: false }, updateMask: 'primary_for_goal' } }], hinweis: null };
}

if (process.argv[1] && process.argv[1].endsWith('gads_conversions_einmal.mjs')) {
  einmal_starte_lauf().catch(fehler => { console.error(`FEHLER: ${fehler.message}`); process.exit(1); });
}
