// =================================================================
// PORTAL KATALOG (Inhaber 20.12.: „nur Status, Labels und Status je Label 1:1 wie der Threads-Orchestrator“)
// Abschrift aus AppScripts_Write projects/01.15_Threads: Threads_Orchestrator/Threads_Nachrichten_Katalog.mjs (PHASEN, LABELS)
// und ORCHESTRATOR.md Tabelle „Labels“ (Stand 20.12., PR #1013). Ändert der Orchestrator eine Phase, ein Label oder einen Status,
// muss diese Datei im selben Schritt nachgezogen werden – Abgleich: node portal_dienst/Portal_Katalog.mjs --abgleich (liest AppScripts_Write per gh).
// Kundentexte sind nur die Anzeige; gespeichert und übergeben werden immer die Schlüssel.
// =================================================================
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const KATALOG_ORCHESTRATOR = {
  phasen: ['UNBEKANNT', 'ANFRAGE', 'ANGEBOT_OFFEN', 'CODE_FEHLT', 'CODE_ERHALTEN', 'IM_AUFENTHALT', 'ABREISE_NAHT', 'ABGEREIST'],
  labels: {
    rechnung: ['GESENDET', 'FAELLIG', 'UEBERFAELLIG', 'GEMAHNT', 'BELEG_DA', 'BEZAHLT', 'KORREKTUR_ANGEFRAGT'],
    zahlungsstreit: ['BESTRITTEN', 'RUECKBUCHUNG', 'ERSTATTUNG_GEFORDERT', 'GEKLAERT'],
    zahlung_massnahme: ['ANGEDROHT', 'AKTIV', 'AUFGEHOBEN'],
    hausmeister_fall: ['GEMELDET', 'TERMIN_ANGEFRAGT', 'TERMIN_BESTAETIGT', 'GAST_INFORMIERT', 'ERGEBNIS_OFFEN', 'GELOEST', 'NEUER_TERMIN_NOETIG', 'EXTERN_NOETIG'],
    verlaengerung: ['GEFRAGT', 'ANGEBOTEN', 'ZUGESAGT', 'EINGETRAGEN', 'ABGELEHNT', 'ZURUECKGENOMMEN'],
    abreise_frage: ['GEFRAGT', 'BESTAETIGT', 'VERLAENGERN', 'UNENTSCHLOSSEN', 'FALSCH_GEFRAGT'],
    folgebuchung: ['ANGEFRAGT', 'ANGEBOTEN', 'ZUGESAGT', 'EINGETRAGEN'],
    zugang_problem: ['OFFEN', 'GELOEST'],
    beschwerde: ['OFFEN', 'ERLEDIGT'],
    storno: ['ANGEFRAGT', 'BESTAETIGT', 'STRITTIG'],
    owner_termin: ['ANGEKUENDIGT', 'GAST_INFORMIERT', 'ERLEDIGT'],
    abbruch: ['DROHT', 'ABGEWENDET', 'BESTAETIGT'],
    umbuchung: ['ANGEFRAGT', 'ALTERNATIVE_ANGEBOTEN', 'ZUGESAGT', 'EINGETRAGEN', 'ABGELEHNT'],
    anwesenheit: ['NICHT_ANGEREIST', 'VORZEITIG_ABGEREIST', 'NOCH_DA_NACH_ABREISE', 'GEKLAERT']
  },
  // Haken (Katalog KATALOG.HAKEN), die eine Portal-Meldung auslöst; Absender-Art 'gast' (Kanal Portal), nie 'portal' (= Buchungsportale)
  haken: ['zugang_problem', 'mangel', 'wlan', 'verlaengerung', 'umbuchung', 'storno', 'rechnung_korrektur', 'unklar']
};

// Anzeige für den Gast (einfache Sprache); Schlüssel = Katalog
export const PHASE_TEXTE = {
  UNBEKANNT: 'Wir prüfen Ihre Buchung – bitte kurz per WhatsApp melden.',
  CODE_FEHLT: 'Gebucht – Ihr Zugangscode kommt nach der Zahlung.',
  CODE_ERHALTEN: 'Gebucht – Ihr Zugangscode ist bereit.',
  IM_AUFENTHALT: 'Sie wohnen gerade hier.',
  ABREISE_NAHT: 'Ihre Abreise ist bald.',
  ABGEREIST: 'Aufenthalt beendet.'
};

export const LABEL_TEXTE = {
  rechnung: { GESENDET: 'Rechnung offen', BELEG_DA: 'Zahlungsbeleg erhalten', BEZAHLT: 'Bezahlt', KORREKTUR_ANGEFRAGT: 'Rechnungsänderung angefragt' },
  verlaengerung: { GEFRAGT: 'Verlängerung angefragt', EINGETRAGEN: 'Verlängerung eingetragen' },
  hausmeister_fall: { GEMELDET: 'Gemeldet', GELOEST: 'Erledigt' },
  zugang_problem: { OFFEN: 'Gemeldet', GELOEST: 'Erledigt' },
  umbuchung: { ANGEFRAGT: 'Änderung angefragt', EINGETRAGEN: 'Änderung eingetragen' },
  storno: { ANGEFRAGT: 'Storno angefragt', BESTAETIGT: 'Storniert' }
};

// Abgleich mit dem Orchestrator (nur lokal/mit Zugriff auf AppScripts_Write), in beide Richtungen:
// PHASEN-Liste des Katalogs und je Label die Status-Zelle seiner Zeile in der Tabelle „Labels“ (ORCHESTRATOR.md)
export function katalog_abgleich(orchesterText) {
  const phasenText = (orchesterText.match(/export const PHASEN = \[([^\]]*)\]/) || [])[1];
  const fehlt = katalog_vergleiche('', KATALOG_ORCHESTRATOR.phasen, phasenText === undefined ? null : (phasenText.match(/[A-Z_]{3,}/g) || []));
  Object.entries(KATALOG_ORCHESTRATOR.labels).forEach(([label, status]) => {
    const zelle = (orchesterText.match(new RegExp('^\\|\\s*`' + label + '`[^|]*\\|([^|]*)\\|', 'm')) || [])[1];
    fehlt.push(...katalog_vergleiche(`${label}:`, status, zelle === undefined ? null : (zelle.match(/\b[A-Z][A-Z_]{2,}\b/g) || [])));
  });
  KATALOG_ORCHESTRATOR.haken.forEach(h => { if (!new RegExp(`\\b${h}: h\\(`).test(orchesterText)) fehlt.push(`haken ${h}`); });
  return fehlt;
}

function katalog_vergleiche(vorsatz, unsere, dort) {
  if (!dort) return [vorsatz ? vorsatz.slice(0, -1) : 'PHASEN'];
  return unsere.filter(x => !dort.includes(x)).map(x => vorsatz + x)
    .concat([...new Set(dort)].filter(x => !unsere.includes(x)).map(x => `neu bei Orchestrator: ${vorsatz}${x}`));
}

function katalog_lies_orchestrator(zweig) {
  const lies = pfad => {
    try {
      return Buffer.from(execFileSync('gh', ['api', `repos/PropCo-RL/AppScripts_Write/contents/${encodeURIComponent(pfad).replace(/%2F/g, '/')}?ref=${zweig}`, '--jq', '.content'], { encoding: 'utf8' }), 'base64').toString('utf8');
    } catch (fehler) {
      throw new Error(`AppScripts_Write nicht lesbar (${pfad}): ${fehler.message.slice(0, 120)}`);
    }
  };
  return lies('projects/01.15_Threads/Threads_Orchestrator/Threads_Nachrichten_Katalog.mjs') + lies('projects/01.15_Threads/ORCHESTRATOR.md');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv[2] === '--abgleich') {
  const fehlt = katalog_abgleich(katalog_lies_orchestrator(process.argv[3] || 'main'));
  console.log(fehlt.length ? `Abweichung zum Orchestrator: ${fehlt.join(', ')}` : 'Katalog wie im Orchestrator.');
  process.exitCode = fehlt.length ? 1 : 0;
}
