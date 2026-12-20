# Übergabe apiExtern – Kundenportal (Stand 20.12.2026)

## Idee (Inhaber, Chat vom 19./20.12.)
- Früher gab es eigene Repos/Portale für Check-in usw. Sie wurden von Kunden schlecht angenommen:
  - **Login-Probleme** → jetzt Anmeldung ohne Passwort: Knopf („magic Link“) in der Mail + 6-stelliger Code.
  - **Verzögerung nach dem Login** („ich habe keine Buchung“, „kein Zahlungsbeleg“), weil die alten Portale Kopien lasen, die nur ~3× am Tag erneuert wurden → jetzt **live** aus den Sheets, Ziel max. 5 Min., höchstens 10 Min.
- Neuer Login-Bereich auf **a.l8street.com/portal/**, Pico v2 Pflicht, Design nativ wie die Website (an der Website selbst nichts ändern, nur am Portal).
- Ziel für den Kunden: Zugangscode so schnell und einfach wie möglich, Probleme beim Check-in und im Aufenthalt melden, per Knopf Änderungen an der Buchung anfragen – zusätzlich zu WhatsApp und E-Mail.
- Status, Labels und Label-Status je eingeloggtem Kunden müssen **1:1** dem Threads-Orchestrator (Nachrichten-Verarbeitung, AppScripts_Write `projects/01.15_Threads/Threads_Orchestrator/`) entsprechen; Kopie: `portal_dienst/Portal_Katalog.mjs`. **Achtung:** CI prüft nur die Abgleich-Logik, nicht den echten Orchestrator (kein Lesezugriff auf AppScripts_Write). Nach jeder Orchestrator-Änderung lokal: `node portal_dienst/Portal_Katalog.mjs --abgleich`.

## Entscheidungen des Inhabers
- 1a Login-Mail wird automatisch gesendet (einzige erlaubte Kunden-Mail ohne Entwurf).
- 2a Meldungen → BigQuery `kommunikation.portal_meldungen`, danach 01.15 'Threads'.
- 3 Code sichtbar, sobald 07.2 „Gemini Status“ = ERFOLGREICH (Beleg geprüft) ODER Bezahlt (01.1 'RE' „RE Status“ oder 07.2 „Rechnung Status“); nie bei Storniert. Unterschiede zur Code-Mail in 07.2 (`7_Gmail_Senden.js:72`): die Mail schließt „Storniert“ nicht aus, und der zusätzliche Weg über 07.2 „Rechnung Status“ ist mit dem Inhaber noch zu klären (PARKPLATZ). Nur in Phasen CODE_ERHALTEN/IM_AUFENTHALT/ABREISE_NAHT und bis 10 Uhr am Abreisetag.
- 4a /portal/ ist live, aber nicht verlinkt (nicht in Menü/Sitemap), bis der Inhaber es freigibt.
- 5a Cloud Run mit min-instances 1 (kein Kaltstart).
- 20.12.: drei Haken („Ohne Passwort …“) unter dem Login entfernt.

## Stand (alles gemergt)
| PR | Inhalt |
|---|---|
| #87 | Pflicht-Prüfungen wie AppScripts_Write: `regeln-pflicht` (60_regeln.js), `copilot-pflicht`, `gemini-pflicht`, `semgrep`; Hooks in `.claude/settings.json` (`pruefungen/34_hooks.js`) |
| #88 | Portal: Seite `portal_seite.js` + Browser-Skript `portal_skript.js`, Dienst `portal_dienst/` (Cloud Run `portal-dienst`, europe-west3, Workflow `portal-dienst.yml`) |
| #89 | PARKPLATZ: Restpunkte aus #88 |
| #90 | Haken unter dem Login entfernt |
| #91 | Hinweis „Mail kommt meist in 1–2 Min.“, Stand mit Uhrzeit, Anreisedatum im Status, Schlüsselbox-Position aus 'd', Knopf „Code geht nicht?“ → Melden direkt bei „Zugang / Code“ |

**To-do Inhaber:** in GitHub als Pflicht-Checks eintragen: `regeln-pflicht`, `copilot-pflicht`, `gemini-pflicht`, `semgrep` (dazu bestehende `typpruefung`, `geheimnisse`, `claude-pflicht`). Danach Portal ansehen und über Verlinkung entscheiden.

## Aufbau
- Quellen live (nur lesen, 60 s gemerkt): 01.1 'RE', 'VL', 'd'; 07.2 'output', 'archive' (`Portal_Daten_Lesen.mjs`). Kopfzeilen werden über den Text gesucht.
- `Portal_Stand_Bauen.mjs`: Buchungen je E-Mail (exakter Treffer), Phase, Labels, Anzeige (ein Status in Gastsprache + „was als Nächstes“; Rot nur, wenn der Gast handeln muss), Code-Freigabe.
- Anmeldung: `/anmelden` antwortet immer sofort 202 (verrät nicht, ob die Adresse Kunde ist), Mail im Hintergrund; `/bestaetigen` (Code oder Marke aus dem Link; Link öffnet erst Seite „Jetzt anmelden“, Schutz vor Mail-Scannern in Firmen-Outlook); `/stand` alle 60 s; `/melden` mit Anfrage-ID gegen Doppel.
- Tests: `node --test portal_dienst/*.test.mjs pruefungen/*.test.js`, `node pruefungen/web_alltag.mjs` (Fall 19 Portal), `node pruefungen/web_regeln.mjs`, `node pruefungen/60_regeln.js`.
- Repo ist **öffentlich**: nur anonymisierte Testdaten (kunde1@beispiel.de, CODE-…).

## UX-Forschung (Kurzfassung, Quellen im PR #88/#91 und unten)
- NN/g Status-Tracker: neuester Stand oben, Zeitpunkt nennen, „was als Nächstes“, keine internen Begriffe.
- GOV.UK: Code-Feld numerisch + `one-time-code`, eine Frage je Schritt, Link verfällt mit klarer Erklärung, „neu senden“ und „andere Adresse“.
- Baymard: nie leerer/widersprüchlicher Status; Self-Service wichtigste Kontofunktion.
- mySociety: Meldungen mit Foto ~15 % häufiger behoben. WCAG 2.2: Tippflächen ≥ 44 px.
- Branche (Touch Stay, Hosthub, Guesty): häufigste Gastfrage „wann/wo ist mein Code“, Box/Code geht nicht, Eingang nicht gefunden.

## Historische Fälle (20.12., nur gelesen, anonymisiert)
- Stichprobe: 743 Zendesk-Tickets 2022–2026 (449 Kundennachrichten) von Hand eingeordnet, 330 WhatsApp aus `threads_archiv`, 260 WhatsApp-Chats 03/2025–11/2026, 36 ganze Verläufe zu Code/Zahlung/Zugang.
- Anteile Bestandskunden (ohne Neuanfragen): Code wann/wo 26 %, Änderung 14 %, Mangel 13,5 %, Rechnung 12 %, Zahlung/Beleg 10 %, Anreise-Info 9 %, Zugang vor Ort 4 %, Sonstiges 11,5 %. **Rund 50–55 % hätte das Portal ohne Menschen lösen können.**
- Erste Antwort schnell (2–5 Min.), aber ein Fall braucht 6–9 Nachrichten; fehlender Beleg verzögert den Code um 2,5–24 h, oft stehen Arbeiter schon vor dem Haus. Zugang vor Ort: 57 % abends/Wochenende.
- Wer schreibt: 58 % Büro (Rechnung, Änderung, Zahlung), 42 % Arbeiter vor Ort (Mangel, Zugang, Code). Infos vom Büro kommen oft nicht beim Arbeiter an.
- Sprachen: Deutsch 73–86 %, Englisch 4–15 %, Polnisch 2–4 %, Rumänisch/Spanisch/Tschechisch je ~2 %.
- Lücken in 01.1 'd': Box-Position nur ~50 % gefüllt, Parken ~56 %, Fotos/Anreise-Dateien fast nie; nicht strukturiert: WLAN, Hausordnung, Abreise-Ablauf, Heizung/Boiler-Bedienung, Müll, Notfallkontakt.
- Echte Fälle zu Portal-Login gibt es nicht (bisher kein eigenes Portal).

## Nächste Schritte (Vorschlag, noch nicht beauftragt – nach erwarteten eingesparten Nachrichten)
1. Check-in-Liste vor dem Code: Hausordnung per Klick bestätigen, Rechnungsdaten eintragen (~18 %).
2. Code-Status mit Grund + Link, den das Büro an die Arbeiter weitergibt (~10 %, Stunden-Verzug beim Beleg).
3. Verlängern selbst buchen mit Preis, Verfügbarkeit, Folgerechnung (~14 %).
4. Zahlstand je Rechnung + Knopf „schon bezahlt“ (hält Mahnung an) (~10 %); Beleg-Upload im Portal.
5. Anreise-/Hausinfos (Parken, WLAN, Abreise-Ablauf, Ausstattung) – erst Felder in 'd' füllen (~9–11 %).
6. Rechnungsbereich: Kopie, Adresse ändern, Korrektur anfragen (~7 %).
7. Box-Finder: Foto, „Box 1 von 2“, Ersatzbox (~5–6 %, meist abends/Wochenende).
8. Problem melden mit Foto + Rückmeldung zum Hausmeister-Termin.
- Arbeiter-Ansicht (2, 5, 7, 8) auf Deutsch, Englisch, Polnisch.
- Sobald der Threads-Orchestrator Labels je Nachricht liefert: Label-Status je Meldung im Portal zeigen (PARKPLATZ).
- Schreiben außerhalb GitHub (Upload-Ablage, neue Spalten/Tabs in 'd') nur nach Klick des Inhabers.
