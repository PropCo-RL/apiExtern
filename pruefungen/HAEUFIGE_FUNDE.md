# Häufige Prüfer-Funde – Liste für die Selbstprüfung vor dem Push (Hook 34, apiExtern, Inhaber 20.12.)

Nur für die Selbstprüfung des eigenen Diffs; die KI-Prüfer lesen sie nicht.

1. fetch, JSON.parse und Google-APIs in try/catch; Fehler führen zu klarer Meldung statt Absturz oder leerer Seite.
2. Kundendaten nur für den angemeldeten Kunden: eindeutige Zuordnung (E-Mail exakt, keine Teiltreffer), keine fremden Buchungen.
3. Kundentexte nie ungeprüft in innerHTML (XSS) – textContent oder Escape.
4. Keine Tokens, Codes oder Kontaktdaten in Logs, URLs mit Weiterleitung oder Fehlermeldungen.
5. Kein Doppel: erneuter Klick oder Neuversuch erzeugt keine zweite Meldung, keine zweite Mail.
6. Kein Tracking (GA4, gclid) im Kundenbereich; Pico v2, Kopf/Fuß aus header_footer.html.
7. Status nur OK, RUECKFRAGE, FEHLER (oder „Manuell prüfen“); Funktion höchstens 30 Zeilen, Datei höchstens 330.
8. Spalten und Tabs nur aus spalten_index.json (AppScripts_Write); keine neuen Tabs/Spalten ohne Inhaber.
9. Tests aus echten Fällen (Quelle nennen), nicht ausgedacht; Sollwert aus der Regel.
10. Buchungsformular und /anfrage nicht verändern (echte Buchungen/Anfragen).
