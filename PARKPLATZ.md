# Parkplatz – Website a.l8street.com

Ideen, bewusst noch nicht umgesetzt (Inhaber 29.11.: erst nach 1–2 Wochen angehen). Nach jeder Umsetzung: Handy-Screenshots prüfen, ob alles sauber aussieht.

3. WhatsApp- und Anruf-Knopf auf dem Handy dauerhaft unten sichtbar.
4. Gesamtpreis schon in Schritt 1 des Buchungsformulars zeigen, sobald Daten und Personen eingegeben sind.
5. Standortliste auf der Startseite kürzen (Ortssuche oder Karte), Wohnungen weiter nach oben.
6. „Abrechnungszyklus“ aus Schritt 1 nach hinten verschieben.
7. Bestes Foto zuerst (z. B. Schlafzimmer statt Flur).
9. Erledigt 17.12. (Inhaber: Karte bleibt weg): Karten-Code und Google-Maps-Skript aus generate.js entfernt; die Dateien `home_s_karte_mitSpezialCss` und `home_s_bewertung_mitSpezialCss` (ohne Endung, ungenutzt) können gelöscht werden.
10. Hinweis: generate.js hat über 500 Zeilen (Richtwert 350) – bei nächster größerer Änderung aufteilen.

Erledigt 29.11.: doppelte Standort-Schreibweisen, Preis pro Person (Nachtpreis ÷ echte Bettenzahl).
Erledigt 29.11. (2): Kurzformen/Tippfehler der Standorte (Niefern, Teubingen, Vaihingen, St./St. Leon Rot, Stuttgart-Sued) zusammengeführt; Startseite mit „📍 Ort“ und bis zu 5 freien Wohnungen als Kacheln.
11. Google-Ads-Zielseiten (Stadtseiten): Anruf-/WhatsApp-Knopf dauerhaft sichtbar, kurzer Ortstext (Lage, Anfahrt, Firmen in der Nähe) und 3–4 FAQ (Mindestdauer, Rechnung, Parken) – erst nach Messung der Anfragen je Stadt.
12. Hinweis (Copilot #20): `seoFuegeEin` nutzt `String.replace` – ein `$&`/`$'` im Wohnungstitel würde das JSON-LD verfälschen; Ersetzungsfunktion verwenden.
13. Hinweis (Copilot #20): Sitemap-Pfade werden nicht URL-kodiert – Sonderzeichen wie `&` oder `#` im Ordnernamen ergäben ungültige Einträge.
15. Server-Schutz gegen Doppelbuchung fehlt: Apps-Script 08.1 `submitNewBooking` prüft 'cal' nicht (Projekt nicht in der Allow-List) – die Website sperrt belegte Tage, Daten bis zu 15 Min. alt.
14. Datenschutzerklärung (legal.html) nennt noch Adobe Analytics statt Google Analytics/Google Ads (Copilot #28) – Inhaber 30.11.: Datenschutz geklärt, Text ggf. selbst anpassen.

Erledigt 30.11.: Startseite nur große Orte als Block (Stuttgart, Sindelfingen, Pforzheim, Karlsruhe, Mannheim, Heidelberg, Heilbronn, Ludwigsburg, Reutlingen, Kaiserslautern, Aschaffenburg, Gera), kleine Orte als Knopf „In der Nähe“, Rest unter „Weitere Orte“ (`startseite_orte.js`).
- Echt-Prüfung (42) für ads/ fehlt noch: echte Anfragen aus BigQuery einfrieren und gegen den Code prüfen (Inhaber 02.12.: später).
- Mutationstest (44, auch AppScripts_Write): Code in `${…}` von Template-Texten wird mit ausgeblendet – Änderungen nur dort bleiben ungeprüft (Copilot/Claude #35).
- Test-Prüfer läuft mit dem Prüf-Skript aus dem PR-Stand (auch AppScripts_Write); ein PR könnte es ändern – Schutz bräuchte Skripte aus main (Copilot #35).
- Test-Prüfer: Entfernen von `testpruefer-ok` startet keinen neuen Lauf (bewusst keine Label-Auslöser, auch AppScripts_Write) – Re-run per Hand (Copilot #35).
- 07.12. Wix abschalten: erst wenn a.l8street.com ein Formular „Angebot anfordern“ hat – über das Wix-Formular kamen bisher die meisten Anfragen (163 seit 08/2026), a-Seite hat nur Buchung + WhatsApp.
- 07.12. Klick-ID geht verloren, wenn der Besucher erst auf der zweiten Seite den Cookies zustimmt (header_footer.html merkt sich die gclid nur von der aktuellen Adresse).
- 07.12. Besuch-Zähler: Endpunkt ist öffentlich (Schutz nur über Origin), Zahlen können durch gezielte Fremd-Aufrufe verfälscht werden – bei Auffälligkeiten Ratenbegrenzung ergänzen (Claude-Prüfer #41).
- 07.12. Formular a.l8street.com: Anfragen landen in BigQuery `kommunikation.website_anfragen` – für das Team sichtbar erst mit der neuen Quelle im 07.2-Tab „Anfragen“ (AppScripts_Write PR #734).
- 07.12. Formular /anfrage (Claude-Prüfer #42): gefälschte Anfragen mit erfundener gclid könnten als Ads-Conversion „OK“ zählen; `website_anfragen` hält Kontakt im Klartext ohne Ablaufzeit – bei Auffälligkeiten Ratenbegrenzung und Löschfrist ergänzen.
- 07.12. Formular: AGB-Haken wird nur im Browser geprüft, nicht mit an /anfrage gesendet/gespeichert (Claude-Prüfer #45).
- 07.12. Screenshot-Prüfung #44/#45: Startseite Handy – Überschrift bricht mitten im Wort um; Karten-Karussell rechts abgeschnitten; Desktop – Standort-Karten schmal/linksbündig, letzte Feature-Kachel allein; Bewertungszeile Stadtseite zentriert zwischen linksbündigem Text.
- 07.12. Ads „MISCONFIGURED“ (Nähe-Kampagnen) laut API nicht bestätigt: Status LEARNING_NEW, gemeinsame Strategie „Klicks maximieren“ korrekt – Google-Hinweis vermutlich veraltet; bei Wiederkehr `campaign.bidding_strategy_system_status` (Lauf „extras“) prüfen.

- Ads-Vorschau (PR #46): Der reine Lese-Job nutzt einen Google-Schlüssel, der auch schreiben darf – eigener Lese-Schlüssel wäre sauberer (Claude-Review #46).
- Formular (PR #47): Auf dem Handy steht der AGB-Haken sichtbar vor dem Knopf, in der Tab-Reihenfolge aber danach (Copilot-Review #47). Nur für Tastatur-Nutzer spürbar.
- Ads-Vorschau (Copilot-Review #46): simuliert nur den Stadt-Plan, nicht die Änderungen aus gads_standorte / gads_ziel_a_seite; Wohnungskürzel-Links (z. B. /a/kf6) werden keiner Stadt zugeordnet (alte Wix-Adressen sind ohnehin rot).
- Ads (Copilot-Review #46): Der alte Hand-Befehl `aktion=sitelinks` (gads_api.mjs) würde die gelösten Stadt-Links „Wohnungen in Pforzheim/Karlsruhe“ wieder an die Kampagne hängen – abschalten oder auf Gruppen-Links umstellen. Bis dahin nicht von Hand starten.
- Ads-Vorschau (Copilot-Review #46): Fremde Städte werden nur in Zusatzlinks und Ziel geprüft, nicht in allen Titeln/Texten; das Bild zeigt nur eine Titel-Kombination (Pinning ungenau).
- 08.12. Maps-Einträge (Links des Inhabers, Zuordnung über Place-ID): Pforzheim (Kaiser-Friedrich-Str. 131, Birkenfeld Bahnhofstr. 64) hängt an den Anzeigen. Besigheim Friedrichstr. 9 (Listing 3195210641965441869): läuft seit 08.12. als Werbung „Ludwigsburg“. Offen dazu: Stadtseite /ludwigsburg/ zeigt keine Wohnung in Ludwigsburg selbst (Besigheim, Vaihingen, Mühlacker, Niefern) – Anzeigentexte sagen deshalb „im Raum Ludwigsburg“, die Titel „Monteurzimmer/Monteurwohnung Ludwigsburg“ bleiben (Suchbegriff; bei Heidelberg/Ketsch steht noch „in Heidelberg“); 6 Städte teilen sich jetzt die 50 €/Tag; die Vorschau-Pflicht zeigt neue Städte erst nach dem Merge (Bild vorab nur von Hand gebaut). Ohne Anzeigen, nur notiert: Renningen Vor der Hart 1 (Listing 631718228110386577), Bad Wildbad Wilhelmstr. 83 (-2990044072983619248), Kaiserslautern Hellmut-Hartert-Str. 57 (-2666460743386207547), Göppingen Lange Str. 36 (-4862799891335789777, Inhaber: später). Karlsruhe, Heidelberg, Gera: kein Eintrag genannt.
- 07.12. Ads „Ab 14 €“ (Inhaber: immer 14 €): Karlsruhe selbst kostet laut Stadtseite ab 15,67 € (Elsa-Brändström-Str.) bzw. 19,75 € (Zähringerstr.) pro Person; 14,84 € nur im Umland (Niefern, Birkenfeld). Bei Beschwerden Titel für Karlsruhe anpassen.
- 07.12. Ads-Bilder: Außenfotos für Pforzheim, Karlsruhe, Gera, Heidelberg fehlen (nur Street-View-Bildschirmfotos vorhanden); Heidelberg-Fotos stammen aus Ketsch (schwache Qualität) – bessere Fotos vom Inhaber wären gut.
- 07.12. Ads Adress-Links: Wohnungen wechseln die Belegung – Links zeigen auf feste Wohnungsseiten (hz35, bel1, cs1, zs49, eb13, ketsch1, ladenburg, gera4); bei Wegfall einer Wohnung Link tauschen.
- 08.12. Ads: 2 alte abgelehnte Zusatzlinks liegen noch als Assets im Konto (329532802160 „Schreibe uns per WhatsApp“ – Telefonnummer im Text; 330753528926 „WhatsApp“ – wa.me): prüfen, ob sie noch irgendwo hängen, sonst entfernen. Abgelehnte Assets regelmäßig lesen (Lauf „extras“, Abschnitt „Abgelehnte Assets“).
- 08.12. Google-Mail „Richtlinienverstöße (1)“ 03:21: Lauf „extras“ zeigt 5 abgelehnte Assets, alle alte WhatsApp-Links, keins der neuen. 329532802160 hängt nur noch an der entfernten Kampagne „Monteurwohnungen in Heilbronn“ (23402938707) – wird nicht ausgeliefert, nichts zu lösen. Richtlinien-Status prüft seit 08.12. die Vorschau-Pflicht; sie läuft aber nur bei PRs – eine Ablehnung ohne PR meldet weiter nur Googles Mail (täglicher Lauf wäre möglich).
- Ads-Vorschau (Copilot-Review #49): Zusatzlinks werden nach Text zusammengefasst – ein gleichnamiger Link mit fremdem Ziel könnte verdeckt werden; `vorschau_ist_eigene_seite` lehnt `https://a.l8street.com?utm…` und `:443` ab. Kein aktueller Link betroffen.
- 08.12. Ads: WhatsApp-Kontakt als Zusatzlink ginge nur über eine eigene Seite auf a.l8street.com (z. B. /whatsapp/ mit Knopf) – nicht direkt zu wa.me.
- 08.12. Ads-Vorschau (Copilot-Review #52): Die Pflicht-Vorschau zeigt neue Städte erst nach dem Merge (Gruppen gibt es vorher nicht). Für Ludwigsburg Bilder von Hand gebaut und dem Inhaber geschickt; besser: Standorte-Plan in die Vorschau übernehmen.
- 09.12. Ads-Auswertung: Seit 27.11. 5 Anfragen über a.l8street.com in `kommunikation.google_ads_anfragen`, keine mit gclid. Manuell prüfen, ob die Klick-ID bei Zustimmung wirklich ankommt (oder ob nur keine Anzeigen-Besucher dabei waren).
- 09.12. KI-Assistenten Stufe 2 umgesetzt (`/api/wohnungen.json`, `/openapi.json`, `/ki-anfrage`, Mail an benachrichtigung@l8street.com). Offen: Datenschutzerklärung nennt den Weg „Anfrage über KI-Assistent“ noch nicht; `/ki-anfrage` ist öffentlich (Schutz: Einverständnis-Feld + 30 je Stunde je Dienst-Instanz) – bei Missbrauch strenger machen; Kundentest 09.12.: Assistent sieht auf der Wohnungsseite „Sofort buchen“ neben „keine Buchung“ in llms.txt (Hinweis ergänzt).
- 09.12. Wohnungsseite: fehlen Zimmer/Betten im Sheet, zeigt die Seite Ersatzwerte 4 Zimmer / 8 Betten (generate.js) – geraten; llms.txt lässt sie deshalb weg.
- 09.12. Benachrichtigungs-Mail (anfrage_mail.mjs): Dienstkonto hat keine Freigabe „gmail.send“ für support@l8street.com (Workflow-Schritt „Mail-Zugang prüfen“ meldet 401). Bis der Inhaber die Freigabe in der Google-Admin-Konsole (Domainweite Delegierung) ergänzt, wird keine Mail verschickt – Anfragen bleiben gespeichert.
- 09.12. Ads-Vorschau rot bei PR #55 (Inhaber: trotzdem mergen): Heidelberg-Anzeigen (Search + Nähe) sagen „in Heidelberg“, Zusatzlinks zeigen nur Ketsch und Ladenburg – auf „im Raum Heidelberg“ umstellen wie Ludwigsburg (gads_stadt_anzeige.mjs). Heilbronn: Kampagnen-Link „Angebot anfordern“ zeigt auf die Startseite statt /heilbronn/#angebot.
- 13.12. (PR #56, Copilot): Wird „Nähe Heilbronn“ neu angelegt (fehlt im Konto), landet sie erst im gemeinsamen Topf und bekommt ihr eigenes Budget erst im Folgelauf – live unkritisch, die Kampagne existiert.
- 13.12. (PR #56, Copilot): Die Ads-Vorschau zeigt neue Kampagnen wie „Search Heilbronn“ vor dem Merge nicht, weil sie nur Vorhandenes liest – Neuanlagen aus `gads_standorte.mjs` in der Vorschau simulieren.
- 13.12. (PR #57, Copilot): Hat eine Gruppe in „Search“ mehrere aktive Anzeigen, kopiert `standorte_ordne_search` nur die zuletzt gelesene – am 13.12. hat jede Stadtgruppe genau eine aktive Anzeige.
- 13.12. (PR #57, Copilot): Fehlt die alte Stadtgruppe in „Search“ ganz, legt der Plan sie dort neu an und pausiert sie erst im Folgelauf – ausgelagerte Städte (`KONFIG.searchStaedte`) von der Gruppen-Neuanlage in „Search“ ausnehmen.
- 14.12.: Search Console „Discovered – currently not indexed“ (58 Seiten) – nur beobachten, meist Crawl-Budget bei neuer Domain.
- 14.12.: Bilder können je Verwendung abgelehnt sein – Rest-Liste („hängt an nichts Aktivem“) liest bisher nur den allgemeinen Status.
- 14.12. (Keyword-Prüfung): „Monteurzimmer Ettlingen“ und „Monteurzimmer Malsch“ (Gruppe Karlsruhe) rund 81 € in 90 Tagen ohne Anfrage, Qualitätsfaktor 3 bzw. 1 – beobachten oder pausieren.
- 14.12. (Keyword-Prüfung, Rest nach PR #62): prüfen, ob „Conversation started“ und „WhatsApp Click“ dieselbe Anfrage doppelt zählen – vor der Bewertung der „Nähe“-Kampagnen (Mitte Januar).
- 17.12. Design: Block „Stuttgart“ auf der Startseite zeigt nur Wohnungen aus Renningen/Calw (Regionen im Sheet) – Inhaber: so lassen. Später im Sheet: „2.5 Zimmer“, uneinheitliche Straßennamen, Gera-PLZ vierstellig, bestes Foto zuerst (Bleichstraße beginnt mit schwarzem Balken).
- Erledigt 17.12. (2): Vorteile als Häkchen-Zeile mit eingebautem Symbol – das Skript `lucide@latest` (unpkg) wird nicht mehr geladen.
- 17.12. Design (Live-Prüfung #63): auf schmalen Handys bricht in der Wohnungskarte „pro Person/Nacht“ hinter dem Preis um; Bewertungszeile auf Stadt-/Wohnungsseite mittig statt linksbündig.
- Vertrauen: echte Firmen als Referenz nur mit deren Zustimmung (Kandidaten liegen in Lexware) – Inhaber 17.12. erst neutraler Satz.
- 20.12. Copilot #87 (offen, wie in AppScripts_Write): copilot-ok prüft nicht, wer das Label setzte; Themenvergleich deckt Code nach dem geprüften Commit nicht ab; 60_regeln kennt keine Regex-Literale (Klammern darin können try-Blöcke verschieben) und zählt ein äußeres try auch für spätere Callbacks.
- 20.12. Kundenportal: einmalige Link-Marken und Fehlversuche liegen nur im Speicher des Dienstes (reicht bei max-instances 1; bei mehr Instanzen in BigQuery/Firestore legen).
- 20.12. 07.2 Check-in (AppScripts_Write 7_Gmail_Senden.js): Code-Mail schließt „Storniert“ nicht aus – das Portal tut es; im Check-in-Ablauf prüfen.
- 20.12. Copilot #87: Hook prüft Tests im Arbeitsbaum, 60_regeln den Commit – bei nicht committeter Korrektur kann ein anderer Stand gepusht werden (sauberen Arbeitsbaum verlangen).
- 20.12. Claude-Prüfer #88: Merker gegen doppelte Threads-Zeilen gilt nur je Prozess – beim Deploy laufen alte und neue Revision kurz parallel (kleines Fenster; Merker in BigQuery wäre sicher).
- 20.12. Copilot #88 (geparkt): nach 5 Fehlversuchen hilft „Code erneut senden“ erst im nächsten Zeitfenster; Code gilt 15–30 statt genau 15 Min.; BigQuery-Folgeseiten/laufende Jobs bei Meldungen; Katalog-Abgleich nur lokal (CI hat keinen Lesezugriff auf AppScripts_Write).
- 20.12. Portal: Label-Status je Meldung aus dem Threads-Orchestrator lesen (über Meldungs-ID), sobald der Orchestrator ihn schreibt – bis dahin Status bei Eingang.
- 20.12. Claude-Prüfer (50_ki_claude.mjs): bei großem PR-Diff endet die Antwort leer an der Grenze von 16000 Ausgabe-Tokens (#88) – Streaming mit höherer Grenze oder Aufteilen nach Dateien.
- 20.12. Copilot #88: verspätete Antwort von /bestaetigen kann nach „Andere E-Mail-Adresse“ die neuere Anmeldung überschreiben (gleiches Gerät, beide Codes nötig) – Anmeldeversuche mit Generation kennzeichnen.
- 20.12. Claude-Prüfer #88: bezahlt, aber Wohnung nicht in 01.1 'd' (oder Code Import leer) -> „Zugangscode bereit“ ohne Code; Hinweis „Code folgt – bitte per WhatsApp melden“ ausgeben.
- 23.12. (PR #94, Claude-Prüfer): Die Prüfung der festen Leiste in `pruefungen/web_alltag.mjs` schneidet den Block zu großzügig aus (bis zur Lightbox) – genauer fassen.
- 23.12. (PR #94, Screenshot-Prüfer): Kachel ohne Betten/Zimmer im Sheet (Testfall Mühlacker) lässt am PC eine kleine Lücke zwischen Adresse und Preis.
- 23.12. (Recherche Buchungsbereich): Knopf „Jetzt verbindlich buchen“ – für Verbraucher verlangt § 312j BGB „zahlungspflichtig bestellen“ oder gleich klare Worte; bei gemischten Kunden vom Anwalt prüfen lassen (keine Rechtsberatung).
- 23.12. (Design-Pflicht): 21 Hinweise „Schrift unter 12 px“ (Kachel-Schilder, Kalender-Wochentage, Fuß „Auch in …“) – bei Gelegenheit auf 12 px anheben.
- 23.12. (PR #98, Screenshot-Prüfer): Feste Leiste am Handy – der Preis bricht unschön um („ab 11 € pro / Person/Nacht“).
- 23.12. (PR #98, Screenshot-Prüfer): Testseiten – Kachel Bertholdstraße 19 zeigt „Sofort verfügbar“, die Wohnungsseite „Frei ab 20.11.2026“; prüfen, ob nur Testdaten oder echter Widerspruch.
- 23.12. (PR #98, Claude-Prüfer): `web_alltag_pruefe_summe_ohne_preis` prüft nur den Quelltext – besser eine Testwohnung ohne Preis bauen und das Ergebnis prüfen.
- 23.12. (PR #100, Copilot): Buchungsformular hat keinen festen Browserfall – Gesamtpreis-Kästen und Zeile „Abrechnung“ bei 320/390 px je Abrechnungsart automatisch messen (bisher von Hand).
