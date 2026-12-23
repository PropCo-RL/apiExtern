// =================================================================
// DESIGN-MESSUNG IM BROWSER (Inhaber 23.12., gehört zu 57_design.mjs – dort Regeln, Bestand und Bericht)
// Wird von Playwright in die fertige Seite geladen und liefert Rohdaten: window.l8DesignMesse(geraet, nur).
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

  // ab = Mindestlänge: 1 für die Textmessung (auch Kalendertag „7“), 2 für „steht mitten im Fließtext“
  function hatText(el, ab) {
    return [...el.childNodes].some(k => k.nodeType === 3 && k.textContent.trim().length >= ab);
  }

  // Formularfeld mit sichtbarem Wert oder Platzhalter (hat keinen Textknoten)
  function feldText(el) {
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || /^(checkbox|radio|hidden|range|file|color)$/.test(el.type)) return '';
    return el.value ? 'wert' : (el.placeholder ? 'platzhalter' : '');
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

  function texte(wurzel) {
    return [wurzel, ...wurzel.querySelectorAll('*')].filter(el => (hatText(el, 1) || feldText(el)) && sichtbar(el) && !el.closest('script, style, noscript')).map(el => {
      const s = getComputedStyle(el), platz = feldText(el) === 'platzhalter';
      const knapp = !feldText(el) && /hidden|clip/.test(s.overflowX) && s.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2;
      const vorn = farbe((platz ? getComputedStyle(el, '::placeholder') : s).color);
      const name = platz ? `${kennung(el)} (Platzhalter „${el.placeholder.slice(0, 20)}“)` : kennung(el);
      return { kennung: name, vorn, hinten: hintergrund(el), groesse: parseFloat(s.fontSize), fett: Number(s.fontWeight) >= 700, knapp, fuss: !!el.closest('footer') };
    });
  }

  // Fläche, die wirklich antippbar ist: liegt ein ::after über der ganzen Kachel (Titel-Link), zählt die Kachel
  function tippRechteck(el) {
    const nach = getComputedStyle(el, '::after');
    const voll = ['top', 'right', 'bottom', 'left'].every(seite => nach[seite] === '0px'); // nur inset:0 spannt die Fläche auf, ein Pfeil-Symbol nicht
    const gestreckt = nach.content !== 'none' && nach.position === 'absolute' && voll && el.offsetParent;
    return (gestreckt ? el.offsetParent : el).getBoundingClientRect();
  }

  function klein(r) {
    return r.width < 24 || r.height < 24;
  }

  // Abstand vom Punkt zum Rechteck (0 = Punkt liegt darin)
  function abstand(x, y, r) {
    return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
  }

  // WCAG 2.5.8: unter 24 × 24 px ist erlaubt, wenn der 24-px-Kreis um die Mitte kein anderes Ziel berührt
  // und auch nicht den Kreis eines ebenfalls zu kleinen Nachbarn
  function zuEng(r, alle) {
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    return alle.some(a => {
      if (a === r) return false;
      if (abstand(x, y, a) < 12) return true;
      return klein(a) && Math.hypot(x - (a.left + a.width / 2), y - (a.top + a.height / 2)) < 24;
    });
  }

  // Link mitten im Fließtext ist ausgenommen (WCAG 2.5.8), alles andere braucht 24 × 24 px oder genug Abstand
  function tippflaechen(wurzel) {
    const ziele = [...wurzel.querySelectorAll(INTERAKTIV)].filter(sichtbar).filter(el => {
      const imText = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && hatText(el.parentElement, 2);
      return !imText;
    }).map(el => ({ el, r: tippRechteck(el) }));
    const alle = ziele.map(z => z.r);
    return ziele.filter(z => klein(z.r) && zuEng(z.r, alle))
      .map(z => ({ kennung: kennung(z.el), breite: Math.round(z.r.width), hoehe: Math.round(z.r.height), fuss: !!z.el.closest('footer') }));
  }

  function zuBreit(wurzel) {
    const breite = document.documentElement.clientWidth;
    return [wurzel, ...wurzel.querySelectorAll('*')].filter(el => sichtbar(el) && el.getBoundingClientRect().right > breite + 1 && !imSeitwaertsRoller(el))
      .map(kennung).slice(0, 5);
  }

  // nur = Auswahl eines Bausteins (z. B. '#cookie-banner'): dann wird nur er gemessen; fehlt er oder ist er zu, kommt null
  window.l8DesignMesse = (geraet, nur) => {
    const wurzel = nur ? document.querySelector(nur) : document.body;
    if (!wurzel || (nur && !sichtbar(wurzel))) return null;
    const viewport = (document.querySelector('meta[name=viewport]') || { content: '' }).content;
    return {
      geraet, viewport, texte: texte(wurzel), tippflaechen: tippflaechen(wurzel), zuBreit: zuBreit(wurzel),
      ohneAlt: [...wurzel.querySelectorAll('img:not([alt])')].filter(sichtbar).map(kennung)
    };
  };
})();
