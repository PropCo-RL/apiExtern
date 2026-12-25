// =================================================================
// EIGENE FOTOS (Inhaber 25.12.2026: Fotos weg von Wix, „Beide ja“)
// Die Wohnungsfotos stehen im Inventar (08.1 Tab 'M' Spalte L) als Adressen bei static.wixstatic.com.
// Von jedem liegt eine verkleinerte Kopie im Ordner fotos/ (Name = Wix-Kennung + .jpg, 1000 px, von fotos_kopieren.mjs geholt).
// Gibt es die Kopie, zeigt die Website sie; fehlt sie (neues Foto), bleibt der Wix-Link – nichts geht kaputt.
// Drive-Fotos (lh3.googleusercontent.com) bleiben unverändert. Spalte L wird nie geändert (Rückweg).
// =================================================================
const fs = require('fs');
const path = require('path');
const { HAUPTADRESSE } = require('./adresse');

const FOTOS_ORDNER = 'fotos';
const FOTOS_BREITE = 1000;
const WIX_FOTO = /^https?:\/\/static\.wixstatic\.com\/media\/([A-Za-z0-9_~-]+)\.(?:jpe?g|png|webp)(?:[/?#]|$)/i;

// Wix-Adresse -> Dateiname der eigenen Kopie; '' = kein Wix-Foto
function fotoDateiname(url) {
  const treffer = String(url || '').trim().match(WIX_FOTO);
  return treffer ? `${treffer[1]}.jpg` : '';
}

// Dateinamen, die im Ordner fotos/ liegen (fehlt der Ordner: leer)
function fotosVorhanden(ordner = path.join(__dirname, FOTOS_ORDNER)) {
  try {
    return new Set(fs.readdirSync(ordner));
  } catch (fehler) {
    return new Set();
  }
}

// Adresse für die Seite: eigene Kopie, wenn vorhanden, sonst unverändert
function fotoEigen(url, vorhanden) {
  const name = fotoDateiname(url);
  return name && vorhanden.has(name) ? `/${FOTOS_ORDNER}/${name}` : url;
}

// Adresse, unter der Wix die verkleinerte Fassung als JPEG liefert (nur für fotos_kopieren.mjs)
function fotoQuelle(url) {
  const name = fotoDateiname(url);
  if (!name) return '';
  const basis = String(url).trim().split(/[?#]/)[0].replace(/(\.(?:jpe?g|png|webp))\/.*$/i, '$1');
  return `${basis}/v1/fit/w_${FOTOS_BREITE},h_${FOTOS_BREITE},q_75/${name}`; // ohne enc_auto: sonst liefert Wix je nach Bild PNG statt JPEG
}

// Für Suchmaschinen (JSON-LD) muss die Adresse vollständig sein
function fotoAbsolut(url) {
  return String(url || '').startsWith('/') ? HAUPTADRESSE + url : url;
}

// Fotoliste einer Wohnung, wie sie aus dem Sheet kommt (Liste, JSON-Text oder mit Komma getrennt)
function fotosLiesListe(roh) {
  if (Array.isArray(roh)) return roh;
  try {
    const liste = JSON.parse(roh);
    return Array.isArray(liste) ? liste : [];
  } catch (fehler) {
    return String(roh || '').split(',');
  }
}

// Wohnungen -> Wix-Fotos ohne eigene Kopie, jedes einmal: [{ url, name }]
function fotosFehlende(wohnungen, vorhanden) {
  const offen = new Map();
  (wohnungen || []).forEach(w => fotosLiesListe(w && w.images).forEach(roh => {
    const url = String(roh || '').trim(), name = fotoDateiname(url);
    if (name && !vorhanden.has(name) && !offen.has(name)) offen.set(name, { url, name });
  }));
  return [...offen.values()];
}

// Nur vollständige JPEG-Dateien speichern: Anfangs- und Endmarke müssen da sein
// (Wix liefert bei Fehlern Text oder eine leere Antwort; bei abgebrochener Verbindung fehlt das Ende)
function fotoIstJpeg(daten) {
  if (!Buffer.isBuffer(daten) || daten.length <= 2000) return false;
  const anfang = daten[0] === 0xff && daten[1] === 0xd8 && daten[2] === 0xff;
  return anfang && daten[daten.length - 2] === 0xff && daten[daten.length - 1] === 0xd9;
}

module.exports = { FOTOS_ORDNER, fotoDateiname, fotosVorhanden, fotoEigen, fotoQuelle, fotoAbsolut, fotosFehlende, fotoIstJpeg };
