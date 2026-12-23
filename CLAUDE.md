# Regeln für dieses Repo (apiExtern – Website a.l8street.com + Ads-Abläufe)

Gilt für alle PRs. Feste Prüfung: `pruefungen/web_regeln.mjs` (im Job `typpruefung`). Claude-Prüfer liest den Abschnitt „Code“.

## Ablauf
- Nie direkt auf `main`. Branch + PR, mergen nur nach OK des Inhabers und wenn `typpruefung`, `geheimnisse`, `claude-pflicht` grün sind.
- Jeder PR mit Website-Änderung (Inhaber 29.11.): erst den Alltagsfall in `pruefungen/web_alltag.mjs` als Test, dann Code. Job `screenshot-pruefung` (`screenshots.yml`) macht Screenshots Desktop + Handy (Start-, Stadt-, Wohnungsseite) und lässt Claude die Darstellung bewerten – rot bei KRITISCH. Claude schickt dem Inhaber die Screenshots vor dem Merge.
- Design-Standard (Inhaber 23.12.): `DESIGN.md` gilt für jede Website-Änderung. Job `design-pflicht` (`pruefungen.yml`, bei jedem PR; `pruefungen/57_design.mjs`) misst im Browser Kontrast, Tippflächen, Querscrollen, Bildbeschreibungen und Zoom – rot bei neuen Fehlern, Geschmack nur Hinweis; bekannte Funde in `pruefungen/design_bestand.json` (wird nur kürzer). Neue Design-Entscheidung des Inhabers im selben PR in `DESIGN.md` eintragen.
- BigQuery-Auswertungen (Inhaber 09.12.): zuerst `DATENVERZEICHNIS.md` im Repo AppScripts_Write lesen – dort steht, was in welcher Tabelle liegt (z. B. Buchungen mit gehashten Kontaktdaten in `buchungen.ua_buchung`).
- `build-pages.yml` baut die Seite per Zeitplan (ca. alle 15–30 Min.), bei Sheet-Änderung oder von Hand neu.
- Pflicht nach dem Merge (Inhaber 30.11.): `live-pruefung.yml` startet nach jedem Merge mit Website-Änderung den Neubau, wartet bis die Seite live ist, macht Screenshots Desktop + Handy der echten Seite und lässt Claude bewerten (Kommentar am gemergten PR). KRITISCH → roter Check auf `main` + Issue „Website live fehlerhaft“ – dann sofort per Folge-PR beheben.

## Pflicht-Prüfungen wie AppScripts_Write (Inhaber 20.12.)
- Jobs: `regeln-pflicht` (`pruefungen/60_regeln.js`: neue Datei ≤ 330 Zeilen, neue Funktion ≤ 30, fetch/JSON.parse in try, Status nur OK/RUECKFRAGE/FEHLER/„Manuell prüfen“, Mail-Versand nur mit Freigabe oder `// live-ok: <Grund>`, Testpflicht je Bereich ads/ · portal_dienst/ · pruefungen/ · Website = `web_alltag.mjs`), `copilot-pflicht` (22, Freigabe ohne Copilot nur Label `copilot-ok` durch Inhaber), `gemini-pflicht` (40), `semgrep` (16). Nur Neues zählt, Bestand bleibt grün.
- Hooks (`.claude/settings.json`, `pruefungen/34_hooks.js`): nie auf main, Test zuerst, vor jedem Push Selbstprüfung gegen `pruefungen/HAEUFIGE_FUNDE.md` und alle festen Prüfungen lokal.

## Code
Pflicht (PR rot):
- Stylesheet nur Pico v2: `https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.slate.min.css`. Kein zweites CSS-Framework (Bootstrap, Tailwind …). Eigene Styles in `css.js` (SHARED_CSS) oder kleinen Style-Blöcken.
- Jede Seite nutzt `HEADER_HTML`/`FOOTER_HTML` aus `header_footer.html` (Kopf, Fuß, Cookie-Banner, Link „Cookies“). Keine eigenen Kopf-/Fußzeilen.
- GA4 (`G-NVRSB6NDXZ`) und Google-Klick-ID (gclid) nur nach Zustimmung über `header_footer.html`. Ereignisse nur über `l8MeldeAnfrage()`, kein `gtag(` oder Google-Tag-Skript in anderen Dateien. Ablehnen/Widerruf schaltet GA4 sofort ab.
- `generate.js` muss mit den Daten aus dem Apps-Script (`getAllApartments`, `getAvailability`) alle Seiten bauen: Startseite, Stadtseiten (`/<stadt>/`), Wohnungsseiten (`/a/<kürzel>/`), Rechtsseiten.
- Keine Schlüssel, Tokens oder Passwörter im Code – nur GitHub-Secrets (gitleaks prüft).
- Buchungsformular: „Jetzt verbindlich buchen“ legt eine echte Buchung an (Apps-Script 08.1, Tab `sites`). Nichts ändern, was Testbuchungen oder Doppelbuchungen auslöst. Anfragen ohne Buchung nur über WhatsApp-Knopf.
- `ads/` Tests (Inhaber 02.12., wie AppScripts_Write): `testpruefer-pflicht` (Gemini, sind die Tests echt? rot bei KRITISCH, Fehlalarm nur Inhaber per Label `testpruefer-ok`) und `mutation-pflicht` (baut Fehler in geänderte Zeilen, rot unter 60 % gefunden). Testfälle aus echten alten Anfragen mit Quelle, Sollwert aus der Regel – nicht ausgedacht.
- `ads/` Vorschau (Inhaber 07.12.): Job `ads-vorschau-pflicht` (`ads-vorschau.yml`) liest den echten Google-Ads-Stand, wendet den Plan an und baut je Anzeigengruppe ein Bild wie in der Google-Suche (Titel, Text, Zusatzlinks). Rot bei Zusatzlink zu fremder Website (z. B. wa.me, Google-Ablehnung 08.12.), Zusatzlink/Ziel zu fremder Stadt, Link auf die alte Wix-Seite, zu langen Texten, Stadt-Anzeige ohne Stadt im Titel, KI-Urteil KRITISCH oder (Inhaber 08.12.) wenn Google eine Anzeige/ein Asset abgelehnt hat, das noch an Anzeigengruppe, Kampagne oder Konto hängt – auch Maps-Standorte über Standort-Gruppen (`ads/gads_richtlinien.mjs`; Abgelehntes ohne Verknüpfung und Eingeschränktes nur als Hinweis). Claude schickt dem Inhaber die Bilder vor dem Merge.
- `ads/`: Anfragen nach BigQuery `kommunikation.google_ads_anfragen` (MERGE über `anfrage_id`, Status OK nur ab 2 Personen und ab 6 Tagen, unklar = „Manuell prüfen“), Google-Ads-Bericht nach `google_ads.kosten_taeglich`. Kontaktdaten nur als SHA-256. Reine Logik mit Tests (`npm test` in `ads/`).

Hinweis (PR bleibt grün):
- Fremd-Skripte mit fester Version statt `@latest`.
- Neue Fremddienste (Skript/Stylesheet von fremder Domain) in `legal.html` (Datenschutz) nennen. Elfsight-Bewertungen laden bewusst immer (Entscheidung Inhaber 27.11.).
- Dateien über 350 Zeilen bei Änderungen eher aufteilen.
- Deutsche Namen für Neues, ein Zweck je Funktion, unklare Fälle „Manuell prüfen“ statt raten.
