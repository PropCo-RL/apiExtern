// =================================================================
// STARTSEITE: große Orte als Block mit freien Wohnungen, kleine Orte als Knopf darunter (Inhaber 30.11.)
// Reihenfolge = GROSSE_ORTE. Kleine Orte hängen am nächsten großen Ort; kleine Orte ohne großen Ort
// (oder neue Orte aus dem Sheet) stehen unter „Weitere Orte“ – so geht kein Ort verloren.
// Schlüssel wie stadtSchluessel() in generate.js (Umlaute als ae/oe/ue/ss, nur a-z0-9).
// =================================================================
const GROSSE_ORTE = [
  ['stuttgart', ['stuttgartsued', 'esslingen', 'goeppingen', 'leonberg']],
  ['sindelfingen', ['boeblingen', 'renningen', 'calw']],
  ['pforzheim', ['birkenfeld', 'niefernoeschelbronn', 'muehlacker', 'moensheim', 'heimsheim', 'badwildbad']],
  ['karlsruhe', ['ettlingen', 'bretten']],
  ['mannheim', ['ludwigshafenamrhein', 'ketsch', 'ladenburg', 'speyer', 'worms']],
  ['heidelberg', ['stleonrot']],
  ['heilbronn', ['neckarsulm', 'cleebronn']],
  ['ludwigsburg', ['vaihingenanderenz', 'besigheim', 'bietigheimbissingen']],
  ['reutlingen', ['tuebingen', 'metzingen']],
  ['kaiserslautern', []],
  ['aschaffenburg', ['hoesbach']],
  ['gera', ['jena']]
];

const BLOCK_STIL = 'border: 1px solid var(--pico-border-color); border-radius: 12px; padding: 1.2rem; margin-bottom: 1.2rem; background: var(--pico-card-background-color);';

// Orchestrator: alle Blöcke der Startseite
function startseiteOrteHtml(regionsMap, kachelnHtml) {
  const vergeben = new Set();
  let html = '';
  GROSSE_ORTE.forEach(([schluessel, kleine]) => {
    const ort = regionsMap[schluessel];
    if (!ort) return;
    const kleineDa = kleine.filter(k => regionsMap[k] && !vergeben.has(k));
    [schluessel, ...kleineDa].forEach(k => vergeben.add(k));
    html += startseiteOrtBlockHtml(schluessel, ort.name, kachelnHtml(ort), startseiteKnoepfeHtml(kleineDa, regionsMap));
  });
  const rest = Object.keys(regionsMap).filter(k => !vergeben.has(k))
    .sort((a, b) => regionsMap[a].name.localeCompare(regionsMap[b].name, 'de'));
  return html + startseiteWeitereHtml(rest, regionsMap);
}

function startseiteKnoepfeHtml(schluessel, regionsMap) {
  return schluessel.map(k => `<a href="/${k}/" class="sub-region-btn">📍 ${regionsMap[k].name}</a>`).join('\n');
}

function startseiteOrtBlockHtml(schluessel, name, kachelnHtml, knoepfeHtml) {
  const naehe = knoepfeHtml
    ? `<div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; margin-top: 0.8rem;">
          <span style="font-size:0.8rem; color:var(--pico-muted-color); font-weight:600;">In der Nähe:</span>
          ${knoepfeHtml}
        </div>`
    : '';
  return `
      <div class="cluster-card" style="${BLOCK_STIL}">
        <a href="/${schluessel}/" class="cluster-main-link">📍 ${name}</a>
        ${kachelnHtml}
        <a href="/${schluessel}/" role="button" class="outline" style="padding: 0.35rem 0.9rem; font-size: 0.85rem; width: auto; margin: 0.8rem 0 0;">Alle Wohnungen in ${name} anzeigen →</a>
        ${naehe}
      </div>
    `;
}

function startseiteWeitereHtml(schluessel, regionsMap) {
  if (schluessel.length === 0) return '';
  return `
      <div class="cluster-card" style="${BLOCK_STIL}">
        <span class="cluster-main-link">📍 Weitere Orte</span>
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.8rem;">
          ${startseiteKnoepfeHtml(schluessel, regionsMap)}
        </div>
      </div>
    `;
}

module.exports = { startseiteOrteHtml };
