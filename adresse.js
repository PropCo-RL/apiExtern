// =================================================================
// ADRESSE DER WEBSITE (Umzug von Wix, Inhaber 25.12.): eine Stelle für die Hauptadresse.
// HAUPTADRESSE steht in jeder Seite als kanonische Adresse, in Sitemap, robots.txt, llms.txt und der KI-Schnittstelle.
// Umgeschaltet auf www.l8street.com (Inhaber 25.12.). Rückweg: diese Zeile, CNAME, bing.yml und live-pruefung.yml wieder auf a.l8street.com.
// Der Besuch-Zähler (header_footer.html) und die Dienste (besuch_zaehler.mjs, Portal_Dienst_Starten.mjs) nehmen schon beide Adressen an: a. und www.
// =================================================================
const HAUPTADRESSE = 'https://www.l8street.com';
// Bestätigung der Inhaberschaft für Google Search Console und Bing Webmaster Tools (öffentliche Werte aus dem Kopf der Wix-Startseite, 25.12.)
const ADRESSE_BESTAETIGUNG_HTML = '<meta name="google-site-verification" content="-nkxwGMD2-gmpB5-7RucdXXnU1YOwa2oINgfa898Kgo">\n  <meta name="msvalidate.01" content="5E8BCC3B964986D11A0329B07BDABB45">';

module.exports = { HAUPTADRESSE, ADRESSE_BESTAETIGUNG_HTML };
