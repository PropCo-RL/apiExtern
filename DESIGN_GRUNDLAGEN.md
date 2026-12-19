# Design-Grundlagen – Website a.l8street.com (Inhaber 19.12.)

Basis der Pflicht-Prüfung `screenshot-pruefung` (`screenshots.yml`, `pruefungen/55_screenshots.mjs`) bei jedem PR mit Website-Änderung und der Live-Prüfung nach dem Merge.
Rangfolge bei Widerspruch: **1. Entscheidungen des Inhabers (Teil C)** → 2. feste Repo-Regeln (`CLAUDE.md`, z. B. nur Pico v2) → 3. Teil A → 4. Teil B.

## Teil A – gemessen, PR rot (`pruefungen/57_design_messung.mjs`)

| Nr. | Regel | Grenzwert | Quelle |
|---|---|---|---|
| A1 | Barrierefreiheit: keine Verstöße mit Wirkung „serious“/„critical“ (u. a. Kontrast, Feldbeschriftungen, Bild-Alternativtexte, Klickflächen) | axe-core, WCAG 2.2 AA | [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) |
| A2 | Klickflächen mindestens 24 × 24 px oder genug Abstand (Teil von A1) | 24 px | [W3C 2.5.8 Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |
| A3 | Kontrast Text 4,5 : 1, große Schrift 3 : 1 (Teil von A1) | 4,5 : 1 | [W3C 1.4.3 Contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |
| A4 | Layout springt beim Laden nicht (Cumulative Layout Shift) | ≤ 0,1 | [web.dev Core Web Vitals](https://web.dev/articles/defining-core-web-vitals-thresholds) |
| A5 | Handy: kein horizontales Scrollen | 0 px | Google Mobile-Friendly |
| A6 (Hinweis) | Hauptinhalt sichtbar (Largest Contentful Paint) – lokal nur grob, echt erst live | ≤ 2,5 s | [web.dev Core Web Vitals](https://web.dev/articles/defining-core-web-vitals-thresholds) |

Warum Ladezeit zählt: Laut Google werden 53 % der Handy-Besuche abgebrochen, wenn eine Seite länger als 3 s lädt ([Google 2016](https://blog.google/products/admanager/the-need-for-mobile-speed/)).
Altfunde, die schon vor dieser Prüfung bestanden: `pruefungen/design_bestand.json` (nur Hinweis; nur kürzen, nie erweitern).

## Teil B – von der KI auf den Screenshots bewertet
<!-- teil-b -->
Pflicht (klarer Verstoß = KRITISCH):
- B1 Buchen/Anfragen: Am Handy ist ohne Scrollen sichtbar, worum es geht (Monteurwohnung + Ort) und wie man anfragt (Knopf oder Formular). Preis und Anfrage-Weg sind auf jeder Wohnungs- und Stadtseite erreichbar.
- B2 Formular kurz (Baymard): so wenige Pflichtfelder wie möglich; Fehlermeldung direkt am Feld; keine Felder, die nicht gebraucht werden. Ab 10–15 Feldern brechen Nutzer deutlich häufiger ab.
- B3 Vertrauen (Stanford Web Credibility): echte Fotos der Wohnungen, Bewertungen, Kontakt (Telefon/WhatsApp) und Impressum sichtbar; keine Platzhalter, Tippfehler oder leeren Bereiche auf der Live-Seite.
- B4 Lesbarkeit: Fließtext am Handy mindestens 16 px, Zeilen höchstens ca. 75 Zeichen, genug Zeilenabstand; keine Textwüsten ganz oben.
Empfehlung (nur Design-Hinweis):
- B5 Hick: wenige Wahlmöglichkeiten auf einmal, eine klare Hauptaktion je Bildschirm.
- B6 Fitts: wichtige Knöpfe groß und in Daumennähe (Handy unten), am Handy ideal 44–48 px hoch.
- B7 Jakob: so bedienen wie bekannte Buchungsseiten (Logo links oben = Startseite, Fuß mit Kontakt/Rechtlichem).
- B8 Nielsen-Heuristiken: Rückmeldung nach jeder Aktion (gesendet/Fehler), einheitliche Begriffe und Knöpfe, Fehler vermeiden statt erklären, schlicht statt überladen.
- B9 Erster Eindruck: Nutzer urteilen in ca. 50 ms über das Aussehen (Lindgaard 2006) – ruhiges Bild, klare Hierarchie (eine Überschrift, dann Inhalt), einheitliche Abstände und Farben aus Pico v2.
- B10 Gestalt/Nähe: Zusammengehöriges nah beieinander und gleich gestaltet (Preis bei Wohnung, Knopf beim Formular).
<!-- ende-teil-b -->

Quellen Teil B: [Baymard – Formularfelder](https://baymard.com/blog/checkout-flow-average-form-fields), [Baymard – Inline-Validierung](https://baymard.com/research-articles/inline-form-validation), [Stanford Web Credibility Guidelines](https://credibility.stanford.edu/guidelines), [Nielsen – 10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), [Laws of UX (Hick, Fitts, Jakob, Miller)](https://lawsofux.com/), [Lindgaard u. a. 2006, Behaviour & IT 25](https://doi.org/10.1080/01449290500330448).

## Teil C – Entscheidungen des Inhabers (Maßstab mit Vorrang)
- Jeder Screenshot der Prüfung landet im Drive-Ordner „Website_Design_Screenshots“ (neben dem Sheet 08.1) und als Zeile im Sheet „08.1_API GitHub Site - Extern“, Tab `Website_Design`.
- Der Inhaber trägt in Spalte **Entscheidung** „gut“ oder „schlecht“ ein, in **Begründung** optional einen Satz.
- Jede Prüfung gibt der KI die letzten 3 „gut“- und 3 „schlecht“-Bilder mit Begründung als Vergleich mit (`pruefungen/58_design_ablage.mjs`). Wiederholt eine Änderung eine als „schlecht“ markierte Schwäche → KRITISCH.
