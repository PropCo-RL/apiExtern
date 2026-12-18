// =================================================================
// STARTSEITE: große Orte als Block mit freien Wohnungen, kleine Orte als Knopf darunter (Inhaber 30.11.)
// Reihenfolge = GROSSE_ORTE. Kleine Orte hängen am nächsten großen Ort; kleine Orte ohne großen Ort
// (oder neue Orte aus dem Sheet) stehen unter „Weitere Orte“ – so geht kein Ort verloren.
// Nachbarstädte (Inhaber 17.12.): mehrere Schlüssel = ein Block mit einer Überschrift und einer Wischreihe, jede Wohnung einmal.
// Schlüssel wie stadtSchluessel() in generate.js (Umlaute als ae/oe/ue/ss, nur a-z0-9).
// =================================================================
const GROSSE_ORTE = [
  [['stuttgart', 'sindelfingen'], ['stuttgartsued', 'esslingen', 'goeppingen', 'leonberg', 'boeblingen', 'renningen', 'calw']],
  ['pforzheim', ['birkenfeld', 'niefernoeschelbronn', 'muehlacker', 'moensheim', 'heimsheim', 'badwildbad']],
  ['karlsruhe', ['ettlingen', 'bretten']],
  [['mannheim', 'heidelberg', 'ludwigshafenamrhein'], ['ketsch', 'ladenburg', 'speyer', 'worms', 'stleonrot']],
  ['heilbronn', ['neckarsulm', 'cleebronn']],
  ['ludwigsburg', ['vaihingenanderenz', 'besigheim', 'bietigheimbissingen']],
  ['reutlingen', ['tuebingen', 'metzingen']]
];
// Inhaber 17.12.: ohne Vorschau auf der Startseite – nur Knopf unter „Weitere Orte“ (samt Nachbarorten), im Footer bleiben sie
const FUSS_WEITERE = ['kaiserslautern', 'aschaffenburg', 'gera'];

// Orchestrator: alle Blöcke der Startseite
function startseiteOrteHtml(regionsMap, kachelnHtml) {
  const vergeben = new Set();
  let html = '';
  GROSSE_ORTE.forEach(([haupt, kleine]) => {
    const da = [].concat(haupt).filter(k => regionsMap[k]);
    if (da.length === 0) return;
    const kleineDa = kleine.filter(k => regionsMap[k] && !vergeben.has(k));
    [...da, ...kleineDa].forEach(k => vergeben.add(k));
    html += startseiteOrtBlockHtml(da, regionsMap, kachelnHtml(startseiteRegion(da, regionsMap)), startseiteKnoepfeHtml(kleineDa, regionsMap));
  });
  const rest = Object.keys(regionsMap).filter(k => !vergeben.has(k))
    .sort((a, b) => regionsMap[a].name.localeCompare(regionsMap[b].name, 'de'));
  return html + startseiteWeitereHtml(rest, regionsMap);
}

// Ein Ort: wie er ist. Mehrere Orte: Wohnungen reihum (jeder Ort kommt vor), jede Wohnung nur einmal, bis zu 8 in der Wischreihe.
function startseiteRegion(schluessel, regionsMap) {
  if (schluessel.length === 1) return regionsMap[schluessel[0]];
  const listen = schluessel.map(k => regionsMap[k].list), list = [];
  const laenge = Math.max(...listen.map(l => l.length));
  for (let i = 0; i < laenge; i++) {
    listen.forEach(l => { if (l[i] && !list.some(item => item.apt === l[i].apt)) list.push(l[i]); });
  }
  return { name: regionsMap[schluessel[0]].name, list, max: 8 };
}

// Kurzer Name für Überschrift und Footer („Ludwigshafen am Rhein“ -> „Ludwigshafen“)
function startseiteKurzName(name) {
  return String(name).replace(/ am Rhein$/, '');
}

function startseiteKnoepfeHtml(schluessel, regionsMap) {
  return schluessel.map(k => `<a href="/${k}/" class="sub-region-btn">${regionsMap[k].name}</a>`).join('\n');
}

function startseiteOrtBlockHtml(schluessel, regionsMap, kachelnHtml, knoepfeHtml) {
  const naehe = knoepfeHtml ? `<div class="l8-ort-naehe"><span>In der Nähe:</span>${knoepfeHtml}</div>` : '';
  const namen = schluessel.map(k => `<a href="/${k}/" class="cluster-main-link">${startseiteKurzName(regionsMap[k].name)}</a>`).join('<span class="l8-ort-trenner" aria-hidden="true">·</span>');
  const alle = schluessel.length === 1 ? `<a href="/${schluessel[0]}/" class="l8-ort-alle">Alle Wohnungen in ${regionsMap[schluessel[0]].name} anzeigen →</a>` : '';
  return `
      <div class="cluster-card">
        <div class="l8-ort-kopf">
          <span class="l8-ort-namen">${namen}</span>
          ${alle}
        </div>
        ${kachelnHtml}
        ${naehe}
      </div>
    `;
}

// Footer (Inhaber 18.12.): große Orte als Spalte, alle übrigen Orte aus Spalte W nur als kleiner Text, Jahr in der Leiste.
// stadtSeiten: Map Schlüssel -> Name (jede gebaute Stadtseite)
function startseiteFussHtml(fussHtml, stadtSeiten, jahr) {
  const gross = GROSSE_ORTE.flatMap(([haupt]) => [].concat(haupt)).concat(FUSS_WEITERE).filter(k => stadtSeiten.has(k));
  const klein = [...stadtSeiten.keys()].filter(k => !gross.includes(k));
  return fussHtml.replace('<!-- L8_ORTE -->', startseiteFussLinksHtml(gross, stadtSeiten, ''))
    .replace('<!-- L8_ORTE_KLEIN -->', startseiteFussLinksHtml(klein, stadtSeiten, ' '))
    .replace('<!-- L8_JAHR -->', String(jahr));
}

// Links alphabetisch (Inhaber 17.12.), Kurzname ohne „am Rhein“
function startseiteFussLinksHtml(schluessel, stadtSeiten, trenner) {
  return schluessel.map(k => [k, startseiteKurzName(stadtSeiten.get(k))])
    .sort((a, b) => a[1].localeCompare(b[1], 'de'))
    .map(([k, name]) => `<a href="/${k}/">${name}</a>`).join(trenner);
}

function startseiteWeitereHtml(schluessel, regionsMap) {
  if (schluessel.length === 0) return '';
  return `
      <div class="cluster-card">
        <span class="cluster-main-link">Weitere Orte</span>
        <div class="l8-ort-naehe">
          ${startseiteKnoepfeHtml(schluessel, regionsMap)}
        </div>
      </div>
    `;
}

module.exports = { startseiteOrteHtml, startseiteFussHtml };
