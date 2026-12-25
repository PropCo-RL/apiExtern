# Google Ads, Tracking und Auswertung – Stand 28.11.2026

Kurzüberblick über alles, was rund um Google Ads, GA4 und BigQuery eingerichtet ist.
Keine Schlüssel in dieser Datei – die stehen nur als GitHub-Secrets im Repo.

## Konten und Kennungen
| Was | Wert |
|---|---|
| Google-Ads-Werbekonto (L8 Street Gmbh) | 408-695-7872 |
| Google-Ads-Verwaltungskonto (MCC, hält den Developer-Token) | 858-991-8156 |
| Versehentlich angelegtes zweites MCC (leer, ignorieren/kündigen) | 810-492-2272 |
| Kampagne „Search“ | 23468824534 |
| Anzeigengruppe Pforzheim / Karlsruhe | 192140250216 / 199423026181 |
| Conversion „Angebot anfordern (Website-Formular)“ | 7919934190 |
| GA4-Messung / Property / Stream | G-NVRSB6NDXZ / 440156955 / 8128757699 |
| Google-Cloud-Projekt | l8-datenspeicherung-langzeit (BigQuery, Standort EU) |
| Wix-Website L8 Street | 1c4fe0cc-152c-4488-8ddc-3ab7fb0a1e4d |
| Wix-Sammlung „AnfrageHomepageLanding“ | getAQuote033 (Personen = kopieVonDuration, Mietdauer = feldFurKurzeAntwort) |
| Sheet 08.1 (Buchungen a.l8street.com, Tab `sites`) | 1Aq9doxAkEw435bRCpXafayRwdNeaP9LVMU1YwWG7z70 |

## Kampagne „Search“ (Stand 27.11.)
- Budget 60 €/Tag, Gebotsstrategie „Klicks maximieren“ (max. 12 € CPC). Letzte 30 Tage ca. 740 € Kosten.
- Anzeigengruppe **Pforzheim**: nur Pforzheim-Anzeige und -Keywords; 11 fremdsprachige Keywords pausiert.
- Anzeigengruppe **Karlsruhe**: Monteurwohnung/-zimmer/-unterkunft Karlsruhe, Monteurzimmer Ettlingen, Malsch (Wortgruppe), eigene Karlsruhe-Anzeige.
- Sitelinks: 4-Zimmer (kf6), 2-Zimmer (cs3), Angebot anfordern, Wohnungen in Pforzheim, Wohnungen in Karlsruhe (a.l8street.com).
- 8 Callouts (Rechnung mit MwSt, Ab 3 Personen, Eigene Küche & Bad, …).
- Standorte aus dem Unternehmensprofil verknüpft. „Top Monteurwohnung Karlsruhe“ ist unbestätigt (Google verlangt Videoanruf) – bewusst so gelassen.
- Zielseite der Anzeigen: www.l8street.com.

## Conversions in Google Ads
| Aktion | Quelle | Filter | Rolle |
|---|---|---|---|
| Angebot anfordern (Website-Formular) | BigQuery `kommunikation.google_ads_anfragen` | `status = OK` | primär – Gebote später darauf |
| google_ads_anfragen – Alle Datensätze | dieselbe Tabelle | keiner | Beobachtung (Zielvorhaben „Lead-Formular senden“ vor Umstellung auf „Conversions maximieren“ als *nicht Standard* setzen) |

Zuordnung: Transaktions-ID = `anfrage_id`, Zeit = `conversion_zeit`, E-Mail = `email_sha256`, Telefon = `telefon_sha256`, GCLID = `gclid`. E-Mail und Telefon sind bereits SHA-256-gehasht, die GCLID nicht (Klartext). Import täglich ca. 6–7 Uhr.

**Gute Anfrage (Status OK):** Kontakt vorhanden, ab 2 Personen (seit 29.11., vorher 3), ab 6 Tagen (unbefristet/„Option auf Verlängerung“ zählt). Eindeutig darunter = „Nicht qualifiziert“, unklar = „Manuell prüfen“. Alle Anfragen bleiben in BigQuery.

## Abläufe (GitHub Actions in diesem Repo)
| Ablauf | Wann | Was |
|---|---|---|
| `ads-anfragen.yml` → `ads/anfragen_sync.mjs` | alle 6 Std. | Wix-Formular + Buchungen und Formular a.l8street.com → BigQuery `kommunikation.google_ads_anfragen` (MERGE über `anfrage_id`) |
| `gads.yml` → `ads/gads_api.mjs bericht` | täglich 04:41 UTC | Kosten/Klicks/Conversions je Tag und Anzeigengruppe (30 Tage) → `google_ads.kosten_taeglich` |
| `gads.yml` → `ads/gads_api.mjs sitelinks` | nur von Hand | fehlende Stadt-Sitelinks anlegen |
| `gads.yml` → `ads/gads_extras.mjs` | bei Änderung der Datei oder von `ads/bilder/` (Branch: nur Prüfung, nach dem Merge echt), von Hand „bilder“ oder „extras“ (nur lesen) | echte Wohnungsfotos je Stadt an die Anzeigengruppen „<Stadt>“ (Search) und „Nähe <Stadt>“; Heilbronn seit 07.12. (8 Bilder), seit 07.12. abends auch Pforzheim, Karlsruhe, Gera (je 6) und Heidelberg (4) – Fotos der Wohnungsseiten, ohne Außenfoto; Inhaber 08.12.: nie Fotos mit Doppelbett. Maps-Einträge Heilbronn sind über die Standort-Sammlung am Konto mit allen Kampagnen verknüpft. |
| `gads.yml` → `ads/gads_stadt_anzeige.mjs` | bei Änderung der Datei (Branch: nur Prüfung, nach dem Merge echt) oder von Hand „stadt“ | je Stadt (Heilbronn seit 07.12.): Preis-Titel „Ab 14 € pro Person/Nacht“ an Stelle 1, „Monteurzimmer <Stadt>“ an 2, „Rechnung mit MwSt.“ raus; eigene Zusatzlinks, Preise und nur die Maps-Einträge der Stadt an den Anzeigengruppen. Preis-Asset „Search“: Min. 2 Personen. Seit 07.12. auch Pforzheim/Karlsruhe/Heidelberg/Gera: 4 eigene Zusatzlinks je Anzeigengruppe (Stadtseite, Angebot anfordern, WhatsApp, alle Standorte); 3 alte Konto-Zusatzlinks (Mannheim, Kaiserslautern, Wix-Pforzheim) vom Konto gelöst, Stadt-Links der Kampagne „Search“ (Pforzheim, Karlsruhe, kf6, cs3) gelöst – Google mischt alle Ebenen (Vorschau inkognito 07.12.); „Angebot anfordern“ bleibt. Seit 07.12. abends alle Städte wie Heilbronn (Inhaber: immer „Ab 14 €“): Preis-Titel an 1, „Monteurzimmer <Stadt>“ an 2, 14-€-Text, zusätzlich Adress-Links der Stadtseite (Pforzheim 3, Karlsruhe 2, Heidelberg 2 in Ketsch/Ladenburg, Gera 1); Preis-Block mit Adressen nur Pforzheim (Google verlangt 3). Maps-Gruppen seit 08.12. (Maps-Links des Inhabers): Heilbronn, Pforzheim (Kaiser-Friedrich-Str. 131, Birkenfeld); Besigheim nicht bei Heilbronn, sondern seit 08.12. als eigene Werbung „Ludwigsburg“ (Inhaber): Gruppe „Ludwigsburg“ in „Search“ + Kampagne „Nähe Ludwigsburg“ (25 km, gemeinsames Budget, seit 13.12. 30 €/Tag), Ziel a.l8street.com/ludwigsburg/, Text „im Raum Ludwigsburg (Besigheim)“, Adress-Links Besigheim/Vaihingen, Maps-Eintrag Besigheim, 6 Fotos aus Besigheim (nur Einzelbetten); übrige Städte ohne. 08.12.: Google hat die Zusatzlinks „Anfrage per WhatsApp“ (Ziel wa.me) abgelehnt („Abweichendes Ziel“) – von den Gruppen gelöst, Zusatzlinks führen nur noch auf a.l8street.com (Vorschau-Regel rot bei fremdem Ziel). Vor jedem Merge: Vorschau-Pflicht `ads-vorschau.yml` – seit 08.12. liest sie auch Googles Richtlinien-Status (rot, wenn Abgelehntes noch an Aktivem hängt). |
| `gads.yml` → `ads/gads_standorte.mjs` | bei Änderung der Datei (auf Arbeits-Branches nur Prüfung durch Google, nach dem Merge echt) oder von Hand „standorte“ | Anzeigengruppen Gera/Heidelberg/Heilbronn in „Search“, Kampagnen „Nähe <Stadt>“ (25 km, nur Personen im Gebiet, gemeinsames Budget 50 €/Tag seit 06.12., vorher 30 € und gemeinsame Gebotsstrategie „Nähe (gemeinsam) Klicks maximieren“, max. 12 €/Klick – Fix 03.12. „falsch konfiguriert“), Ziel-URL Pforzheim/Karlsruhe auf a.l8street.com/<stadt>/ (Inhaber 01.12.); **13.12. (Inhaber, Leerstand Heilbronn):** gemeinsamer Topf 30 €/Tag, „Nähe Heilbronn“ eigenes Budget 35 €/Tag, neue Kampagne „Search Heilbronn“ (eigenes Budget 30 €/Tag, Gruppe „Heilbronn“, Fotos/Titel wie in „Search“; Gebiet (Europa), Sprache, Hinweise, Preis-Block und Kampagnen-Zusatzlinks 1:1 aus „Search“ kopiert, ohne Hinweis „Rechnung mit MwSt.“) zusätzlich zu „Search“ (damals 60 €/Tag angenommen, tatsächlich 80 €). **13.12. (2. Auftrag Inhaber):** Heilbronn, Heidelberg, Gera, Ludwigsburg je eigene „Search <Stadt>“ als Kopie von „Search“ (14 Länder, 16 ausgeschlossene Suchbegriffe, max. 20 €/Klick wie „Search“, Preis-Block, „Angebot anfordern“; Gruppe mit Suchbegriffen und Anzeige 1:1, ohne „Rechnung mit MwSt.“); alte Gruppen in „Search“ pausiert; Budgets Heidelberg/Gera/Ludwigsburg je 10 €/Tag, „Search“ (nur noch Pforzheim + Karlsruhe) 80 → 40 €/Tag. Mannheim hat keine eigene Kampagne/Gruppe – dort nichts zu senken. |
| `gads.yml` → `ads/gads_ziel_www.mjs` | bei Änderung der Datei (Branch: nur Prüfung, nach dem Merge echt) oder von Hand „www“ | Inhaber 25.12.: Website zieht von a.l8street.com auf www.l8street.com. Alle Anzeigen bekommen dieselbe Seite unter www als Ziel; Zusatzlinks und Preise an Kampagne, Anzeigengruppe und Konto werden neu angelegt (gleiche Texte/Preise, gleicher Pfad samt #angebot) und die alten Verknüpfungen gelöst. Ersetzt `gads_ziel_a_seite.mjs` vom 07.12. (Richtung Wix → a.). |
| `gads.yml` → `ads/gads_naehe_ausschluesse.mjs` | bei Änderung der Datei (Branch: nur Prüfung, nach dem Merge echt) oder von Hand „naehe“ | Inhaber 14.12.: Ausschlüsse (Wortgruppe) für alle Kampagnen „Nähe <Stadt>“ – Hotel, Ferienwohnung, FeWo, Ferienhaus, Urlaub, Airbnb, Booking.com, Mietwohnung, Wohnung/Zimmer mieten, Einzelzimmer, 1 Person, vermieten, ohne gewerbe, definition, Brilon, Hückelhoven. Bewusst NICHT: „Pension“ und Konkurrenz-Namen (Inhaber: richtige Kunden, Test nicht einschränken). Protokoll zeigt nur Anzahl und Summe der gesperrten Suchbegriffe (Repo ist öffentlich). |
| `gads.yml` → `ads/gads_conversions_einmal.mjs` | bei Änderung der Datei (Branch: nur Prüfung, nach dem Merge echt) oder von Hand „conversions_einmal“ | Inhaber 14.12.: „google_ads_anfragen - Alle Datensätze …“ auf Beobachtung (nicht primär), damit eine Formular-Anfrage nur einmal zählt („Angebot anfordern“ bleibt primär). Zahlen vor dem 14.12. bleiben doppelt gezählt. |
| `besuch-zaehler.yml` → `ads/besuch_zaehler/` (Cloud Run Dienst `besuch-zaehler`) | bei Änderung (Branch: Tests + Vorabprüfung, nach dem Merge hochladen) | zählt jeden Seitenaufruf auf a.l8street.com und jede Anfrage (WhatsApp/Buchung) ohne Cookies und ohne Kennung → BigQuery `google_ads.website_besuche` (Seite, Stadt, Aktion, Anzeige ja/nein, Einstieg, Herkunft-Domain, Gerät). Route `/anfrage`: Formular „Angebot anfordern“ (Startseite + Stadtseiten, 4 Felder: Stadt, Zeitraum/unbefristet, Personen, Handy oder E-Mail) → `kommunikation.website_anfragen`; `anfragen_sync.mjs` übernimmt sie mit Klick-ID nach `google_ads_anfragen`. Dienst nicht erreichbar → WhatsApp öffnet sich mit allen Angaben. Route `/ki-anfrage` (Inhaber 09.12.): Anfrage von KI-Assistenten (keine Buchung, `anfrage_id` „ki:…“, höchstens 30 je Stunde), gleiche Tabelle; beschrieben in `/openapi.json`, freie Zeiten in `/api/wohnungen.json`. Jede neue Anfrage meldet sich per Mail an benachrichtigung@l8street.com (`anfrage_mail.mjs`). Zusätzlich zu GA4 (Inhaber 07.12.: GA4 erfasst nur ca. 1 von 5 Anzeigen-Besuchern, weil die meisten nicht zustimmen). |
| `build-pages.yml` | Zeitplan alle 15 Min. (läuft real ca. alle 30), bei Sheet-Änderung (`sheet_updated`) oder von Hand – nicht automatisch beim Merge | Website a.l8street.com neu bauen |

GitHub startet Zeitpläne manchmal nicht (28.11. ausgefallen) – dann unter Actions „Run workflow“.

**Secrets (Namen):** `G_ADS_KEY` (Developer-Token, Stufe Explorer), `GAPPSCRIPT_SA_CREDENTIALS_WRITE` (Dienstkonto `github-deployer`, in Google Ads als Nutzer „Standard“ und mit BigQuery-Rechten, Sheet 08.1 freigegeben), `WIX_KEY`, `CLAUDE_KEY` (Prüfer).
Google Ads API: Version v26, eigener Zugang – Adspirer wird nicht mehr gebraucht.

## Tracking auf den Websites
- **a.l8street.com:** Cookie-Banner; GA4 und Google-Klick-ID (gclid, 90 Tage) nur nach Zustimmung. `generate_lead` bei Buchung (`anfrage_art: buchung`) und beim Knopf „Unverbindlich per WhatsApp anfragen“ (`anfrage_art: whatsapp`, mit Personen und Tagen). WhatsApp-Nachricht enthält bei Anzeigenklick `Ref: G-…`.
- **Besuch-Zähler (seit 07.12.):** zusätzlich, ohne Cookies und ohne Zustimmung – zählt alle Besucher und Anfragen je Seite und ob sie über eine Anzeige kamen (keine Klick-ID, keine IP). Datenschutzerklärung ergänzt.
- **www.l8street.com (Wix):** Skript „Lead-Tracking Angebot anfordern (GA4)“ meldet `generate_lead` (Wix → Einstellungen → Benutzerdefinierter Code).
- GA4: `generate_lead` ist Schlüsselereignis; GA4 mit Google Ads und BigQuery (täglicher Export) verknüpft.
- Elfsight-Bewertungen laden immer (Entscheidung Inhaber 27.11.).

## Offen / nächste Schritte
1. Auswertung „Kosten je guter Anfrage“ (Tab „Ü_Google_Ads“), sobald einige Tage Daten da sind.
2. Wix-Anfragen über den GA4-Export Google Ads zuordnen (gclid per Zeitabgleich).
3. „Ü_Quellen“: Anfragen, Buchungen, Umsatz und Kosten je Portal (Portal-Kostenliste nur ca. 70 % aktuell, mit Gmail-Rechnungen abgleichen).
4. WhatsApp-Chats per Zeitstempel Google Ads zuordnen.
5. Bei genug Conversions: Gebotsstrategie „Conversions maximieren“; vorher Zielvorhaben „Lead-Formular senden“ auf nicht Standard.
6. Datenschutzerklärung: Google Analytics statt Adobe, Elfsight und unpkg ergänzen.
7. Später: Zielseite der Anzeigen auf a.l8street.com/<stadt>/, Sitelinks/Anzeigengruppen je weiterer Stadt, ggf. Microsoft Ads testen.

## 13.12. (3) Heidelberg-Text
- Inhaber 13.12. (Vorschau #57 KRITISCH): Wohnungen liegen in Ketsch/Ladenburg -> Anzeigentexte „im Raum Heidelberg (Ketsch, Ladenburg)“ statt „in Heidelberg“, wie Ludwigsburg (`gads_stadt_anzeige.mjs`).

## 14.12. Keyword-Prüfung (Lese-Lauf)
- 90 Tage: 2.675 € Kosten, 454 Klicks, 18 gezählte Conversions. „Nähe“-Kampagnen laufen erst seit 30.11./07.12. (rund 480 €) und hatten keinen Ausschluss -> `gads_naehe_ausschluesse.mjs`.
- Stadt-Keywords in „Search“ laufen gut (Qualitätsfaktor meist 5–7), nichts abgelehnt.
