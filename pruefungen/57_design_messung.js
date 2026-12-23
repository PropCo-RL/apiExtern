// =================================================================
// DESIGN-MESSUNG IM BROWSER (Inhaber 23.12., gehört zu 57_design.mjs – dort Regeln, Bestand und Bericht)
// Wird von Playwright in die fertige Seite geladen und liefert Rohdaten: window.l8DesignMesse(geraet).
// Nur messen, nichts bewerten: Kontrast rechnet 57_design.mjs (dort getestet). DESIGN.md nennt die Regeln.
// tests-ok: läuft nur im Browser; der goldene Fall in 57_design.test.mjs lädt diese Datei in eine schlechte und eine gute Seite
// =================================================================
(() => {
  const INTERAKTIV = 'a[href], button, [role=button], input:not([type=hidden]), select, textarea, summary';

  function sichtbar(el) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05;
  }

  function farbe(text) {
    const t = String(text).match(/[\d.]+/g) || [];
    return [Number(t[0]), Number(t[1]), Number(t[2]), t.length > 3 ? Number(t[3]) : 1];
  }

  // Erste deckende Fläche hinter dem Element; null = nicht messbar (Bild, Verlauf oder halb durchsichtig)
  function hintergrund(el) {
    for (let k = el; k && k.nodeType === 1; k = k.parentElement) {
      const s = getComputedStyle(k), f = farbe(s.backgroundColor);
      if (s.backgroundImage !== 'none') return null;
      if (f[3] >= 0.95) return f.slice(0, 3);
      if (f[3] > 0.05) return null;
    }
    return [255, 255, 255];
  }

  function hatText(el) {
    return [...el.childNodes].some(k => k.nodeType === 3 && k.textContent.trim().length > 1);
  }

  // Stabil über Bauten hinweg: Tag, id, bis zu zwei Klassen und der Textanfang
  function kennung(el) {
    const klassen = [...el.classList].slice(0, 2).map(k => `.${k}`).join('');
    const text = (el.textContent || el.getAttribute('aria-label') || el.getAttribute('name') || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${klassen}${text ? ` „${text}“` : ''}`;
  }

  function imSeitwaertsRoller(el) {
    for (let k = el.parentElement; k; k = k.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(k).overflowX)) return true;
    }
    return false;
  }

  function texte() {
    return [...document.body.querySelectorAll('*')].filter(el => hatText(el) && sichtbar(el) && !el.closest('script, style, noscript')).map(el => {
      const s = getComputedStyle(el);
      const knapp = /hidden|clip/.test(s.overflowX) && s.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2;
      return { kennung: kennung(el), vorn: farbe(s.color), hinten: hintergrund(el), groesse: parseFloat(s.fontSize), fett: Number(s.fontWeight) >= 700, knapp, fuss: !!el.closest('footer') };
    });
  }

  // Fläche, die wirklich antippbar ist: liegt ein ::after über der ganzen Kachel (Titel-Link), zählt die Kachel
  function tippRechteck(el) {
    const nach = getComputedStyle(el, '::after');
    const gestreckt = nach.content !== 'none' && nach.position === 'absolute' && el.offsetParent;
    return (gestreckt ? el.offsetParent : el).getBoundingClientRect();
  }

  // WCAG 2.5.8: unter 24 × 24 px ist erlaubt, wenn im 24-px-Feld um die Mitte kein anderes Ziel liegt
  function zuEng(r, alle) {
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    return alle.some(a => a !== r && a.left < x + 12 && a.right > x - 12 && a.top < y + 12 && a.bottom > y - 12);
  }

  // Link mitten im Fließtext ist ausgenommen (WCAG 2.5.8), alles andere braucht 24 × 24 px oder genug Abstand
  function tippflaechen() {
    const ziele = [...document.querySelectorAll(INTERAKTIV)].filter(sichtbar).filter(el => {
      const imText = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && hatText(el.parentElement);
      return !imText;
    }).map(el => ({ el, r: tippRechteck(el) }));
    const alle = ziele.map(z => z.r);
    return ziele.filter(z => (z.r.width < 24 || z.r.height < 24) && zuEng(z.r, alle))
      .map(z => ({ kennung: kennung(z.el), breite: Math.round(z.r.width), hoehe: Math.round(z.r.height), fuss: !!z.el.closest('footer') }));
  }

  function zuBreit() {
    const breite = document.documentElement.clientWidth;
    return [...document.body.querySelectorAll('*')].filter(el => sichtbar(el) && el.getBoundingClientRect().right > breite + 1 && !imSeitwaertsRoller(el))
      .map(kennung).slice(0, 5);
  }

  window.l8DesignMesse = (geraet) => {
    const viewport = (document.querySelector('meta[name=viewport]') || { content: '' }).content;
    return {
      geraet, viewport, texte: texte(), tippflaechen: tippflaechen(), zuBreit: zuBreit(),
      ohneAlt: [...document.querySelectorAll('img:not([alt])')].filter(sichtbar).map(kennung)
    };
  };
})();
