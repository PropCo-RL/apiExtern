// =================================================================
// FOTOS KOPIEREN (Inhaber 25.12.2026: Fotos weg von Wix)
// Holt von jedem Wix-Foto der Wohnungen, das noch keine Kopie in fotos/ hat, die verkleinerte Fassung (1000 px, JPEG).
// Aufruf: node fotos_kopieren.mjs [datei-mit-adressen.txt]  – ohne Datei: Fotoliste aus dem Inventar (getAllApartments).
// Läuft vor jedem Bau (build-pages.yml): neue Fotos sind so beim nächsten Bau als eigene Kopie dabei.
// Scheitert ein Foto, bleibt auf der Seite der Wix-Link (fotos_eigen.js) – der Bau läuft weiter.
// =================================================================
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { FOTOS_ORDNER, fotosVorhanden, fotoQuelle, fotosFehlende, fotoIstJpeg } = require('./fotos_eigen.js');
const KONFIG = { API_URL: 'https://script.google.com/macros/s/AKfycbyMD7mGXRmW9IQFIK9gRLUBRWwprCudXEhfWEDDGk9iyvNe0yyK6w5gIuhLXZOFue8Z3w/exec',
  GLEICHZEITIG: 8, ZEIT_JE_FOTO_MS: 30000, HOECHSTENS: Number(process.env.FOTOS_HOECHSTENS || 2000) };

// 1. Orchestrator
async function fotos_kopieren_starte() {
  const ordner = path.join(path.dirname(new URL(import.meta.url).pathname), FOTOS_ORDNER);
  fs.mkdirSync(ordner, { recursive: true });
  const offen = fotosFehlende(await fotos_kopieren_lies_wohnungen(process.argv[2]), fotosVorhanden(ordner)).slice(0, KONFIG.HOECHSTENS);
  const zahl = { OK: 0, FEHLER: 0 };
  for (let i = 0; i < offen.length; i += KONFIG.GLEICHZEITIG) {
    const block = await Promise.all(offen.slice(i, i + KONFIG.GLEICHZEITIG).map(foto => fotos_kopieren_hole(foto, ordner)));
    block.forEach(status => { zahl[status]++; });
  }
  console.log(`Fotos kopieren: ${offen.length} ohne Kopie, ${zahl.OK} geholt, ${zahl.FEHLER} FEHLER (bleiben beim Wix-Link, nächster Lauf versucht es erneut).`);
}

// 2. Fotoliste: aus einer Textdatei (eine Adresse je Zeile) oder aus dem Inventar
async function fotos_kopieren_lies_wohnungen(datei) {
  if (datei) return [{ images: fs.readFileSync(datei, 'utf8').split('\n') }];
  try {
    const antwort = await fetch(`${KONFIG.API_URL}?action=getAllApartments`);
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

fotos_kopieren_starte();
