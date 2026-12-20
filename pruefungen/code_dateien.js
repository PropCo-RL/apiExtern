// =================================================================
// Geltungsbereich der festen Prüfungen in apiExtern (Inhaber 20.12., analog AppScripts_Write code_dateien.js)
// Code = .js/.mjs/.cjs im ganzen Repo außer node_modules; Tests = *.test.(m|c)js und pruefungen/web_alltag.mjs.
// Bereich bestimmt, welcher Test zu einer Datei gehört: ads/ · portal_dienst/ · pruefungen/ · website (Hauptordner).
// =================================================================
const CODE_ENDUNGEN = /\.(js|mjs|cjs)$/i;

function pruef_cd_ist_code(pfad) {
  const p = String(pfad || '');
  if (!p || p.includes('node_modules/') || p.startsWith('.github/')) return false;
  return CODE_ENDUNGEN.test(p) && !pruef_cd_ist_test(p);
}

function pruef_cd_ist_test(pfad) {
  const p = String(pfad || '');
  return /\.test\.(js|mjs|cjs)$/i.test(p) || p === 'pruefungen/web_alltag.mjs';
}

// Bereich einer Datei: erster Ordner (ads, portal_dienst, pruefungen) oder 'website' für den Hauptordner
function pruef_cd_bereich(pfad) {
  if (pfad === 'pruefungen/web_alltag.mjs') return 'website';
  const teile = String(pfad || '').split('/');
  if (teile.length === 1) return 'website';
  return teile[0];
}

// Website-Quellen als HTML im Hauptordner (header_footer.html, legal.html …): keine JS-Regeln, aber Testpflicht wie Website-Code (Copilot #87)
function pruef_cd_ist_website_html(pfad) {
  return /^[^/]+\.html$/i.test(String(pfad || ''));
}

module.exports = { pruef_cd_ist_website_html, pruef_cd_ist_code, pruef_cd_ist_test, pruef_cd_bereich };
