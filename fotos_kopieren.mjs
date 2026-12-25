// =================================================================
// FOTOS KOPIEREN (Inhaber 25.12.2026: Fotos weg von Wix)
// Holt von jedem Wix-Foto der Wohnungen, das noch keine Kopie in fotos/ hat, die verkleinerte Fassung (1000 px, JPEG).
// Aufruf: node fotos_kopieren.mjs [datei-mit-adressen.txt]  – ohne Datei: Fotoliste aus dem Inventar (getAllApartments).
// Läuft vor jedem Bau (build-pages.yml: höchstens 80 Fotos und 150 s, Inventar 30 s – bleibt unter den 4 Min. des Schritts):
// neue Fotos sind beim nächsten Bau als eigene Kopie dabei.
// Scheitert ein Foto, bleibt auf der Seite der Wix-Link (fotos_eigen.js) – der Bau läuft weiter.
// Merk-Ordner (FOTOS_MERKEN, im Bau per Cache aufgehoben): Kopien, die noch nicht im Repo liegen, bleiben so zwischen den
// Bauten erhalten und werden nicht bei jedem Bau neu geholt.
// =================================================================
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { FOTOS_ORDNER, fotosVorhanden, fotoQuelle, fotosFehlende, fotoIstJpeg } = require('./fotos_eigen.js');
const KONFIG = { API_URL: 'https://script.google.com/macros/s/AKfycbyMD7mGXRmW9IQFIK9gRLUBRWwprCudXEhfWEDDGk9iyvNe0yyK6w5gIuhLXZOFue8Z3w/exec',
  GLEICHZEITIG: 8, ZEIT_JE_FOTO_MS: 20000, HOECHSTENS: Number(process.env.FOTOS_HOECHSTENS || 2000), MERKEN: process.env.FOTOS_MERKEN || '',
  ZEIT_INVENTAR_MS: 30000, ZEIT_GESAMT_MS: Number(process.env.FOTOS_ZEIT_S || 3600) * 1000 };

// 1. Orchestrator
async function fotos_kopieren_starte() {
  const ordner = path.join(path.dirname(new URL(import.meta.url).pathname), FOTOS_ORDNER);
  fs.mkdirSync(ordner, { recursive: true });
  fotos_kopieren_merk_ordner(KONFIG.MERKEN, ordner);
  const ende = Date.now() + KONFIG.ZEIT_GESAMT_MS;
  const offen = fotosFehlende(await fotos_kopieren_lies_wohnungen(process.argv[2]), fotosVorhanden(ordner));
  const zahl = { OK: 0, FEHLER: 0 };
  // Grenze zählt geholte Fotos, nicht Versuche: dauerhaft kaputte Links (gelöschtes Bild) versperren neuen Fotos nicht den Platz
  for (let i = 0, breite = 0; i < offen.length && zahl.OK < KONFIG.HOECHSTENS && Date.now() < ende; i += breite) {
    breite = Math.min(KONFIG.GLEICHZEITIG, KONFIG.HOECHSTENS - zahl.OK); // nie mehr holen, als die Grenze noch erlaubt
    const block = await Promise.all(offen.slice(i, i + breite).map(foto => fotos_kopieren_hole(foto, ordner)));
    block.forEach(status => { zahl[status]++; });
  }
  if (zahl.OK) fotos_kopieren_merk_ordner(ordner, KONFIG.MERKEN, offen.map(foto => foto.name));
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `neu=${zahl.OK}\n`);
  console.log(`Fotos kopieren: ${offen.length} ohne Kopie, ${zahl.OK} geholt, ${zahl.FEHLER} FEHLER (bleiben beim Wix-Link, nächster Lauf versucht es erneut).`);
}

// 2. Fotoliste: aus einer Textdatei (eine Adresse je Zeile) oder aus dem Inventar
async function fotos_kopieren_lies_wohnungen(datei) {
  if (datei) return [{ images: fs.readFileSync(datei, 'utf8').split('\n') }];
  try {
    const antwort = await fetch(`${KONFIG.API_URL}?action=getAllApartments`, { signal: AbortSignal.timeout(KONFIG.ZEIT_INVENTAR_MS) });
    const wohnungen = await antwort.json();
    return Array.isArray(wohnungen) ? wohnungen : [];
  } catch (fehler) {
    console.log(`Fotos kopieren: Inventar nicht lesbar (FEHLER, nichts kopiert): ${fehler.message}`);
    return [];
  }
}

// 3. Ein Foto holen und speichern; nur echte JPEG-Dateien, erst unter anderem Namen (kein halbes Foto)
async function fotos_kopieren_hole(foto, ordner) {
  try {
    const antwort = await fetch(fotoQuelle(foto.url), { signal: AbortSignal.timeout(KONFIG.ZEIT_JE_FOTO_MS) });
    const daten = Buffer.from(await antwort.arrayBuffer());
    if (!antwort.ok || !fotoIstJpeg(daten)) throw new Error(`Antwort ${antwort.status}, ${daten.length} Bytes`);
    const ziel = path.join(ordner, foto.name);
    fs.writeFileSync(`${ziel}.teil`, daten);
    fs.renameSync(`${ziel}.teil`, ziel);
    return 'OK';
  } catch (fehler) {
    console.log(`Fotos kopieren: ${foto.name} FEHLER – ${fehler.message}`);
    return 'FEHLER';
  }
}

// 4. Merk-Ordner: fehlende Dateien von „von“ nach „nach“ kopieren (ohne Namen: alle .jpg); ohne Merk-Ordner passiert nichts
function fotos_kopieren_merk_ordner(von, nach, namen) {
  if (!von || !nach) return;
  try {
    fs.mkdirSync(nach, { recursive: true });
    const liste = (namen || (fs.existsSync(von) ? fs.readdirSync(von) : [])).filter(name => name.endsWith('.jpg'));
    liste.filter(name => fs.existsSync(path.join(von, name)) && !fs.existsSync(path.join(nach, name)))
      .forEach(name => fs.copyFileSync(path.join(von, name), path.join(nach, name)));
  } catch (fehler) {
    console.log(`Fotos kopieren: Merk-Ordner nicht nutzbar (FEHLER, Fotos werden neu geholt): ${fehler.message}`);
  }
}

fotos_kopieren_starte();
