# Design-Standard a.l8street.com

Inhaber 23.12. Gilt für jede Änderung an der Website. Was hier steht, prüft der PR: messbare Regeln die feste Prüfung
`design-pflicht` (`pruefungen/57_design.mjs`, ohne KI), die Entscheidungen der Screenshot-Prüfer (`pruefungen/55_screenshots.mjs`).
Neue Entscheidung des Inhabers → hier eintragen, im selben PR.

## Entscheidungen des Inhabers

- Hintergrund hellgrau (`#f6f8fb`), Flächen und Felder weiß. Kein weißer Seitenhintergrund.
- Kopf: links „L8 Street“, rechts die WhatsApp-Nummer mit grünem Logo im weißen, runden Rahmen.
- Kachel (Start- und Stadtseite): großes Foto, kein Knopf, die ganze Kachel ist antippbar, Hinweis „Details ansehen ›“.
- Kachel-Titel bleibt „Monteurwohnung <Ort>“ (Suchmaschinen), darunter Adresse und zwei Felder „6 Betten / 3 Zimmer“.
- Wohnungsseite: Felder mit Zahlen (Einzelbetten, Schlafzimmer, Küche, Bäder), Ausstattung als kurze Häkchen-Liste, wenig Fließtext.
- Preis: zuerst „ab X € pro Person/Nacht“, darunter „Ganze Wohnung ab Y € pro Nacht“. Immer „pro Nacht“, nie „/ Nacht“, nie „Festpreis“.
- Buchungsformular: nach der Datumswahl steht der Gesamtpreis unter dem Kalender (Nächte × Preis + einmalige Endreinigung = ein Tagespreis, als „Gesamt netto, zzgl. MwSt.“), vor „Jetzt verbindlich buchen“ dieselbe Rechnung als „Bitte prüfen“. Der Preis pro Person steht dort nur klein in Klammern unter dem Gesamtpreis, nicht als Rechenzeile. „Kostenfrei stornierbar bis <Datum>“ nach AGB (14 Tage vor Anreise, bei Aufenthalt unter 7 Nächten 7 Tage), danach „Nicht kostenfrei stornierbar“.
- Keine Sackgasse: Ist eine Wohnung nicht durchgehend frei, steht zwischen Preis-Kasten und Buchungsformular „Wunschtermin hier belegt?“ mit bis zu zwei anderen Wohnungen im selben Ort (Foto, Betten/Zimmer, Preis, „Sofort frei“ / „Frei ab <Datum>“) und dem Link zur Stadtseite.
- Verfügbarkeit: „Frei ab <Datum>“, nie „von–bis“. Belegte Tage zeigt der Kalender.
- Handy, Wohnungsseite: feste Leiste unten mit Preis, „Frei ab“ und Knopf „Zeitraum wählen“ – nicht über Preis-Kasten, Formular, Tastatur oder Cookie-Hinweis.
- Nichts raten: ein Feld oder Preis erscheint nur mit Angabe aus dem Sheet.

## Farben, Schrift, Formen

- Stylesheet nur Pico v2 (slate). Eigene Farben: Text `#1e293b`, Linien `#e2e8f0`, Grün für „frei“ und Häkchen `#15803d` / `#16a34a`.
- Eine Akzentfarbe (Pico-Primär) für Knöpfe und Links. Keine Verläufe, keine zweite Akzentfarbe.
- Ecken: Fotos und Kacheln 16 px, Felder und Kästen 10–14 px. Keine Karte in der Karte.
- Symbole als einfache Linien-Zeichnung in der Textfarbe, keine Emojis als Symbol in neuen Bausteinen.

## Gemessen im PR (Job `design-pflicht`)

Gemessen wird der Probe-Bau mit Testdaten auf Start-, Stadt- und Wohnungsseite, am PC (1280), Handy (390) und schmal (320).
Der Cookie-Hinweis wird mitgemessen. Fremd-Bausteine (Bewertungs-Widget, Karte) werden nicht gemessen. Quelle der Grenzwerte: WCAG 2.2 Stufe AA.

| Regel | Verlangt | Stufe |
|---|---|---|
| `kontrast` | Text mindestens 4,5:1 zum Hintergrund, großer Text (ab 24 px oder fett ab 18,66 px) 3:1 | Fehler |
| `tippflaeche` | Antippbares mindestens 24 × 24 px oder mit so viel Abstand zum nächsten Ziel (Link im Fließtext ausgenommen) | Fehler |
| `querscrollen` | Nichts ragt am Handy (390 und 320) über den Bildschirm; gewollte Wisch-Reihen sind ausgenommen | Fehler |
| `bild_ohne_alt` | Jedes Bild hat eine Beschreibung (`alt`), Schmuckbilder `alt=""` | Fehler |
| `zoom_gesperrt` | Viewport vorhanden, Zoomen erlaubt | Fehler |
| `text_abgeschnitten` | Kein Text läuft aus seinem Kasten | Hinweis |
| `schrift_klein` | Schrift mindestens 12 px | Hinweis |

Fehler machen den PR rot, Hinweise nie. Bekannte Funde stehen in `pruefungen/design_bestand.json` und bleiben Hinweis, bis sie behoben sind;
rot macht nur Neues. Der Bestand wird nur kürzer.

## Nicht gemessen (prüfen Screenshot-Prüfer und Inhaber)

- Ob man in fünf Sekunden erkennt, was die Seite anbietet und was als Nächstes zu tun ist.
- Sichtbarer Tastatur-Fokus, sinnvolle Reihenfolge mit der Tabulator-Taste, Text über Fotos.
- Ob ein Text stimmt. Automatische Prüfungen finden nur einen Teil der Probleme – grün heißt nicht fehlerfrei.
