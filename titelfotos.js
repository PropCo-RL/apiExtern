// =================================================================
// TITELFOTOS (Inhaber 18.12.): Die Karte zeigt sonst einfach das erste Foto der Wohnung aus dem Sheet.
// Bei diesen Wohnungen war das erste Foto unschön (schwarzer Rand, Grundriss, Außenansicht, Nahaufnahme).
// Von Hand geprüft am 18.12.: je Wohnung die Kennung eines hellen Innenfotos (Schlafzimmer, sonst Küche).
// Fehlt das Foto später in der Liste, bleibt das erste Foto – nichts geht kaputt.
// =================================================================
const TITELFOTOS = {
  bsf1r: '1kkyx8ecsDj_zEQ2hmXQjVnA1vCDZJ7zm', // war: Bildschirmfoto mit schwarzem Rand
  ls9: '1DiUHKU8Z6Kzd_aJ1T0sNUHfxi-0vZrr-', // war: schwarze Fläche oben
  hsf3: '12X4bHt9hxW5pYvLOl5Pc0FBsQUq_azn-', // war: Grundriss
  birkenfeld1: '18j1L3wA7qBvwkWaK3TKEZzBTz6vm9e-e', // war: Parkplatz
  birkenfeld3: '1qIxP91HLn4T4kr-3HReBGe_yVDzNHFnK', // war: Haus von außen
  ks15f1: '1jppr6YgnP8GBUthN5UlGBPNfXY-KRLKj', // war: Haus von außen
  ks17f1: '1gca5P7OGy-NzmCgIPOniM9H60ySBRipo', // war: Haus von außen
  ladenburg: '1maAn0vTx58oQXZy9rmdAuBmMhPSBvb0s', // war: Garten von außen
  niefern45f2: '1YfAFz3Vp_ddOuVzu9Iev5mixMKxBg1C2', // war: Hof mit Garage
  ka55f0: '1S40cIrZc0vlv7gRtpnJmyPLyF6wP6NEr', // war: Schrank in Nahaufnahme
};

// Pfad der Wohnung (z. B. „a/hsf3“) + Fotoliste -> Foto für die Karte
function titelfotoWaehle(pfad, fotos) {
  const liste = Array.isArray(fotos) ? fotos : [];
  const kuerzel = String(pfad || '').replace(/^\/+|\/+$/g, '').split('/').pop().toLowerCase();
  const kennung = TITELFOTOS[kuerzel];
  return (kennung && liste.find(foto => String(foto).includes(kennung))) || liste[0];
}

module.exports = { TITELFOTOS, titelfotoWaehle };
