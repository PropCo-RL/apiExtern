// =================================================================
// UMZUG VON WIX, TEIL 2 (Inhaber 25.12.): Seiten, die es nur auf www.l8street.com (Wix) gab – Text unverändert übernommen (Stand Wix 25.12.2026).
// /faq (Hinweise für Gäste), /datenloeschen (Anleitung Datenlöschung, deutsch + englisch), /inventar (Inventarliste je Wohnung).
// Auf Wix waren alle drei nicht für Google freigegeben (noindex) – bleibt so. Dazu die Fehlerseite /404.html:
// Links mit Großbuchstaben (L8Street.com/a/BEL1 aus Angebotstexten) gehen auf die klein geschriebene Adresse – immer auf der eigenen Website
// (location.origin, doppelte Schrägstriche entfernt), Umlaute werden vor dem Kleinschreiben entschlüsselt (Copilot #102).
// Aufruf aus generate.js: UMZUG_SEITEN_WIX -> generateLegalPage, umzugFehlerseiteHtml -> /404.html.
// =================================================================
const fs = require('fs');

const UMZUG_SEITEN_WIX = [
  { ordner: 'faq', titel: 'Häufige Fragen', html: `
      <h1>FAQ</h1>
      <h2>Schlüssel</h2>
      <p>Die Schlüssel befinden sich in einer Box außerhalb des Gebäudes. In der Regel an einer Wand nahe dem Hauseingang (Variante 1) oder an einer Halterung nahe dem Hauseingang (Variante 2).</p>
      <h2>Parken und Adresse</h2>
      <p>Die Adresse Ihrer Wohnung finden Sie in der Rechnung, oder in der Buchungsbestätigung. Einen eigenen Parkplatz haben wir vom Eigentümer leider nicht erhalten. Es gibt sehr gute öffentliche Parkplätze in kurzer Distanz zum Apartment. Alle öffentlichen Parkplätze sind ab 19 Uhr kostenfrei. Zur Suche gibst du einfach den Standort der Wohnung sowie „Parkplatz“ in einem Karten- oder Navigationssystem wie zum Beispiel Google Maps ein. Bitte achte auf private Parkplätze und parke dort nicht.</p>
      <h2>WLAN und TV</h2>
      <p>Die WLAN-Zugangsdaten findest du auf der Rückseite des Routers in der Wohnung. Du kannst mit dem Smart TV verschiedene Apps wie Netflix und YouTube nutzen. Du kannst zudem per Livestream die Sendungen aller gängigen Kabel TV Kanäle verfolgen. Wichtiger Hinweis: einen normalen Kabel Anschluss haben wir nicht. Stattdessen erfolg der Zugang zu den Kabel Sendern über die Apps.</p>
      <h2>Anreise und Abreise</h2>
      <p>Anreise ab 16 Uhr bis 21 Uhr, Abreise bis 10 Uhr. Bitte die Schlüssel bei der Abreise in die gleiche Box zurücklegen, aus der Sie die Schlüssel bei der Anreise genommen haben (Code ist gleich).</p>
      <h2>Verhalten bei technischen Störungen und höherer Gewalt (zum Beispiel Ausfall von Strom, Heizung, Warmwasser, Internet oder Wasserschäden):</h2>
      <p>Bitte informiere uns unverzüglich schriftlich an <a href="mailto:support@L8Street.com">support@L8Street.com</a>. Bitte beachte, dass du außer bei Gefahr im Verzug (wie bei einer laufenden Wasserleitung) nicht selbst an den technischen Anlagen aktiv werden darfst.</p>
      <h2>Sind Bettwäsche und Handtücher inklusive?</h2>
      <p>Bitte prüfe hierzu deine Buchungsdetails.</p>
      <h2>Wie kann ich meine Buchung verlängern?</h2>
      <p>Sehr gerne können wir deine Buchung verlängern. Bitte sende mir hierfür eine email an <a href="mailto:support@L8Street.com">support@L8Street.com</a>.</p>
      <h2>Können Zusatzbetten bereitgestellt werden?</h2>
      <p>Auf Nachfrage können extra Einzelbetten bereitgestellt werden (außer bei kurzen Aufenthalten für weniger als 14 Tage). Bitte beachte, dass wir ausreichend Vorlaufzeit benötigen, um ein weiteres Bett zu liefern und aufzubauen.</p>
      <h2>Gibt es einen Reinigungsservice während dem Aufenthalt?</h2>
      <p>Zwischenreinigungen können nach Bedarf angefordert werden, eine Zwischenreinigung kostet je nach Reinigungsfirma und Umfang zwischen 40 und 80 Euro.</p>
      <h2>Kann ich später abreisen?</h2>
      <p>Die reguläre Abreisezeit ist 10 Uhr. Bitte kontaktiere mich unbedingt am Tag vorher bis 21 Uhr, falls du nach 10 Uhr abreisen möchtest. Ich kann nicht versprechen, dass es möglich ist, aber ich kann es für dich prüfen. Wenn du mich nicht rechtzeitig informierst kann es sein, dass die Reinigungsfirma einfach um 10 Uhr mit der Reinigung beginnt und zurückgelassene Gegenstände im Keller einlagert. Wir können keinerlei Haftung für zurückgelassene Gegenstände übernehmen. Eine Abreise nach 12 Uhr ist nur bei Buchung des Folgetages möglich. Bitte beachte, dass ein unbefugter Aufenthalt nach der Check-out Zeit mit einem weiteren Tag berechnet werden muss (siehe AGB).</p>
      <h2>Kann ich früher anreisen?</h2>
      <p>Bitte beachte, dass deine Vormieter ggf. erst um 12 Uhr abreisen. Wenn du in ein sauberes Apartment kommen möchten, benötigen wir hierfür mindestens 4 Stunden Reinigungszeit. Möglich ist daher nur, dass du dein Gepäck bereits ab 12 Uhr bei unserem Reinigungsteam im Apartment abstellst. Der Bezug des Apartments ist erst ab 16 Uhr möglich. Bitte beachte, dass kein Anspruch auf ein vorzeitiges Abstellen des Gepäcks besteht und dies nur auf Anfrage nach Möglichkeit gewährt werden kann. Wir können keinerlei Haftung für dein Gepäck übernehmen.</p>
      <h2>Kann ich zu jeder Uhrzeit ankommen?</h2>
      <p>Eine Anreise ist nur bis spätestens 21:00 Uhr möglich. Bitte kontaktiere uns rechtzeitig, falls du es nicht bis dahin schaffst.</p>` },
  { ordner: 'datenloeschen', titel: 'Anleitung zur Datenlöschung', html: `
      <h1>Anleitung zur Datenlöschung</h1>
      <p>Wenn Sie die Löschung Ihrer bei uns gespeicherten Daten gemäß unserer Datenschutzerklärung (z. B. Telefonnummer, Chatverlauf) wünschen, können Sie dies jederzeit formlos beantragen. Senden Sie uns hierzu eine WhatsApp-Nachricht mit dem Text „DATEN LÖSCHEN“ oder eine E-Mail an <a href="mailto:datenschutz@L8Street.com">datenschutz@L8Street.com</a>. Wir werden Ihre Daten daraufhin unverzüglich aus unseren aktiven Systemen entfernen, sofern keine gesetzlichen Aufbewahrungspflichten (z. B. aus Buchungsvorgängen) entgegenstehen. Die Löschung betrifft alle Daten, die durch Ihre WhatsApp-Kommunikation mit uns, dem Besuch unserer Website oder anderen Kommunikationsmitteln gemäß unserer Datenschutzerklärung erfasst wurden. Unsere Datenschutzerklärung finden Sie unter: <a href="/datenschutz/">https://www.L8Street.com/datenschutz</a>.</p>
      <h1>Instruction for Data Deletion</h1>
      <p>If you wish to have the data we store about you (e.g., phone number, chat history) deleted in accordance with our privacy policy, you may request this at any time without formality.</p>
      <p>To do so, please send us a WhatsApp message with the text “DATEN LÖSCHEN” or an email to <a href="mailto:datenschutz@L8Street.com">datenschutz@L8Street.com</a>.</p>
      <p>We will then promptly remove your data from our active systems, provided there are no statutory retention obligations (e.g., arising from booking transactions) preventing us from doing so.</p>
      <p>This deletion applies to all data collected through your WhatsApp communication with us, your visits to our website, or other means of communication as described in our privacy policy.</p>
      <p>You can find our privacy policy at: <a href="/datenschutz/">https://www.L8Street.com/datenschutz</a>.</p>` },
  { ordner: 'inventar', titel: 'Inventar', html: `
      <h1>Inventar</h1>
      <p>Betten mit Lattenrost (beds w. frame): 2 Stück pro Schlafzimmer</p>
      <p>Matratzen (mattress): 2 Stück pro Schlafzimmer</p>
      <p>Decken/Kissen (blanket/pillows): 2/2 Stück pro Schlafzimmer</p>
      <p>Bettwäsche (bedding): 2 Stück pro Schlafzimmer</p>
      <p>Handtücher (towels): 2 Stück pro Schlafzimmer</p>
      <p>Beistelltisch (side table): 2 Stück pro Schlafzimmer</p>
      <p>Nachttischlampen (night lamp): 2 Stück pro Schlafzimmer</p>
      <p>Schränke o.ä. (closets +): 2 Stück pro Schlafzimmer</p>
      <p>Rauchmelder (smoke d.): 1 Stück pro Schlafzimmer</p>
      <p>Deckenlampe (lamp ceiling): 1 Stück pro Schlafzimmer</p>
      <p>Zimmerschlüssel (r.key): 1 Stück pro Schlafzimmer</p>
      <p>Tisch (Table): 1 Stück</p>
      <p>Stühle/Bänke (chairs/benches): 1 Stück je Bett</p>
      <p>Teppiche (carpets): 1 Stück</p>
      <p>Dekoration (deco): 6 Stück</p>
      <p>Deckenlampen sonst. (lamps other): 1 Stück je Raum</p>
      <p>TV+Remote+Cable: 1 Stück</p>
      <p>Router mit SIM + Kabel: 1 Stück</p>
      <p>Schlüssel (keys): 1 Stück</p>
      <p>Einbauküche (kitchen): 1 Stück</p>
      <p>Kühlschrank (fridge): 1 Stück</p>
      <p>Herd (oven): 1 Stück</p>
      <p>Ceranfeld (cooking field): 1 Stück</p>
      <p>Mirowelle (microwave): 1 Stück</p>
      <p>Wasserkocher (kettle): 1 Stück</p>
      <p>Topf/Pfanne (pots,pans): 4/2 Stück</p>
      <p>Teller/Schale (plat/bowl): 12/6 Stück</p>
      <p>Tasse/Glas (cup/glass): 12/12 Stück</p>
      <p>Messer/ Bretter (knives/boards): 6/3 Stück</p>
      <p>Besteck (silverware): ca. 60 Stück</p>
      <p>Waschmaschine (wash): 1 Stück</p>
      <p>Staubsauger (vacuum): 1 Stück</p>
      <p>Wischer (mop): 1 Stück</p>
      <p>Wandspiegel (mirror): 1 Stück</p>` }
];

// teile: { FAVICON_HTML, SHARED_CSS, HEADER_HTML, FOOTER_HTML } wie bei den anderen Seiten
function umzugFehlerseiteHtml(teile) {
  return `<!DOCTYPE html>
<html lang="de" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script>try { var p = location.pathname, t = p.split('/').map(decodeURIComponent), k = t.map(function (s) { return encodeURIComponent(s.toLowerCase()); }).join('/').replace(/\\/{2,}/g, '/'); if (t.join('/').toLowerCase() !== t.join('/') || /\\/{2,}/.test(p)) location.replace(location.origin + k + location.search + location.hash); } catch (e) {}</script>
  <meta name="robots" content="noindex">
  <title>Seite nicht gefunden | L8 Street</title>
  ${teile.FAVICON_HTML}
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.slate.min.css">
  <style>${teile.SHARED_CSS}</style>
</head>
<body>
  ${teile.HEADER_HTML}
  <main class="container">
    <h1>Seite nicht gefunden</h1>
    <p>Diese Adresse gibt es nicht (mehr). Alle freien Monteurwohnungen finden Sie auf der <a href="/">Startseite</a>.</p>
  </main>
  ${teile.FOOTER_HTML}
</body>
</html>`;
}

// Fertige Seite wie auf Wix von Google ausnehmen (noindex) – steht dann auch nicht in der Sitemap
function umzugOhneGoogle(datei) {
  const html = fs.readFileSync(datei, 'utf8');
  fs.writeFileSync(datei, html.replace('</title>', '</title>\n  <meta name="robots" content="noindex">'));
}

module.exports = { UMZUG_SEITEN_WIX, umzugFehlerseiteHtml, umzugOhneGoogle };
