const SHARED_CSS = `
    :root { 
      --pico-border-radius: 12px; 
      --pico-font-size: 95%; 
    }

    body { 
      margin: 0 !important;
      padding-left: 0 !important;
      padding-right: 0 !important;
      overflow-x: hidden !important;
      overflow-y: auto !important;
      -webkit-overflow-scrolling: touch;
    }

    /* STARTSEITE OBEN: eine Überschrift, Bewertung direkt darunter */
    .l8-held { text-align: center; margin: 1rem 0 1.25rem; }
    .l8-oben-foto { display: none; }
    .l8-oben-geteilt .l8-held { background-image: linear-gradient(rgba(15, 23, 42, 0.25), rgba(15, 23, 42, 0.5)), var(--l8-foto); background-size: cover; background-position: center 62%;
      margin: 0 calc(50% - 50vw) 1rem; padding: 2.6rem 12px 1.2rem; }
    .l8-oben-geteilt .l8-held .l8-titel { color: #fff; text-shadow: 0 2px 12px rgba(0, 0, 0, 0.45); }
    .l8-oben-geteilt .l8-held .l8-bewertung-fest { background: #fff; border-radius: 999px; padding: 0.2rem 0.8rem; }
    .l8-oben-geteilt #angebot { margin: 0 0 1.25rem; }
    @media (min-width: 1024px) {
      .l8-oben-geteilt { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 2rem; align-items: stretch; margin: 1rem 0 1.5rem; }
      .l8-oben-geteilt .l8-oben-links { display: flex; flex-direction: column; justify-content: center; }
      .l8-oben-geteilt .l8-held { background: none; margin: 0 0 1rem; padding: 0; text-align: left; }
      .l8-oben-geteilt .l8-held .l8-titel { color: inherit; text-shadow: none; }
      .l8-oben-geteilt .l8-held .l8-bewertung-fest { background: none; padding: 0; }
      .l8-oben-geteilt #angebot { margin: 0; }
      .l8-oben-geteilt .l8-oben-foto { display: block; width: 100%; height: 100%; min-height: 420px; object-fit: cover; object-position: center 60%; border-radius: 16px; }
      .l8-oben-geteilt .l8-f-ort, .l8-oben-geteilt #angebot .l8-f-knopf, .l8-oben-geteilt #angebot .l8-f-agb, .l8-oben-geteilt .l8-f-hinweis { grid-column: span 12; }
      .l8-oben-geteilt .l8-f-von, .l8-oben-geteilt .l8-f-bis { grid-column: span 6; } .l8-oben-geteilt .l8-f-pers { grid-column: span 4; } .l8-oben-geteilt .l8-f-kontakt { grid-column: span 8; }
    }
    .l8-bewertung-fest { display: inline-flex; margin: 0.3rem 0 1rem; }
    .l8-bewertung-fest img { display: block; width: 250px; max-width: 100%; height: auto; }
    .l8-held .l8-bewertung-fest { margin: 0; }
    .l8-titel { font-size: clamp(1.55rem, 6.2vw, 2.2rem); font-weight: 700; margin-bottom: 0.4rem; text-wrap: balance; }
    a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; }
    @media (max-width: 767px) { .l8-held { margin-top: 0; } header.container { padding-top: 0.5rem !important; padding-bottom: 0.5rem !important; } }

    main.container {
      max-width: 1200px !important;
      box-sizing: border-box !important;
      padding-left: 15px !important;
      padding-right: 15px !important;
      margin: 0 auto !important;
      padding-top: 1.5rem !important;
      padding-bottom: 0.5rem !important;
    }

    /* GRUNDTON (Inhaber 17.12.): heller Hintergrund, weiße Karten – alles über Pico-Variablen */
    :root:not([data-theme=dark]), [data-theme=light] {
      --pico-background-color: #f6f8fb;
      --pico-card-background-color: #ffffff;
      --pico-card-box-shadow: 0 1px 2px rgba(30, 41, 59, 0.05), 0 4px 16px rgba(30, 41, 59, 0.05);
    }
    h1, h2, h3, h4 { letter-spacing: -0.015em; }

    /* KOPF: Nummer als WhatsApp-Knopf */
    .l8-kopf-wa { display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.45rem 0.9rem; border: 1px solid var(--pico-border-color);
      border-radius: 999px; background: var(--pico-card-background-color); font-weight: 600; font-size: 0.95rem; text-decoration: none; white-space: nowrap; }
    .l8-kopf-wa svg { width: 1.15rem; height: 1.15rem; fill: #16a34a; flex-shrink: 0; }
    .l8-kopf-wa:hover { border-color: var(--pico-primary); }

    /* COOKIE-HINWEIS: klein, beide Knöpfe gleich gut lesbar */
    #cookie-banner { position: fixed; bottom: 0; left: 0; right: 0; z-index: 9999; background: #1e293b; color: #fff; padding: 0.6rem 0; font-size: 0.8rem; line-height: 1.35; }
    #cookie-banner .container { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; align-items: center; justify-content: space-between; }
    #cookie-banner a { color: #cbd5e1; }
    /* Inhaber 18.12. (wie Limehome): Akzeptieren zuerst, beide Knöpfe gleich groß und gleich gestaltet */
    .l8-cookie-knoepfe { display: flex; flex-direction: column; gap: 0.5rem; width: 100%; }
    #cookie-banner button { margin: 0; padding: 0.7rem 1rem; font-size: 0.95rem; font-weight: 600; width: 100%; border: 1px solid #fff; background: #fff; color: #1e293b; }
    @media (min-width: 768px) { .l8-cookie-knoepfe { flex-direction: row; width: auto; } #cookie-banner button { width: 100%; min-width: 11rem; } }

    /* VORTEILE: 5 kurze Fakten als schmale Zeile mit Häkchen */
    .l8-vorteile { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.45rem 1.4rem; list-style: none; padding: 0; margin: 1rem 0 2rem; font-size: 0.92rem; font-weight: 500; }
    .l8-vorteile li { display: inline-flex; align-items: center; gap: 0.4rem; list-style: none; margin: 0; white-space: nowrap; }
    .l8-vorteile svg { width: 1.05rem; height: 1.05rem; color: #16a34a; flex-shrink: 0; }

    .section-padding { padding: 1.5rem 0; }

    /* WOHNUNGSKARTEN */
    .catalog-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.25rem; margin-top: 1.5rem; }
    .catalog-grid.l8-gekuerzt .apt-card:nth-child(n+13) { display: none; }
    .l8-mehr { display: block; margin: 1.25rem auto 0; width: auto; }

    .apt-card { position: relative; padding: 0; overflow: hidden; margin: 0; display: flex; flex-direction: column;
      border: 1px solid var(--pico-border-color); border-radius: var(--pico-border-radius); background: var(--pico-card-background-color);
      box-shadow: var(--pico-card-box-shadow); transition: transform 0.15s ease, box-shadow 0.15s ease; }
    .apt-card:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(30, 41, 59, 0.12); }
    .apt-card img { width: 100%; aspect-ratio: 3 / 2; height: auto; max-height: 210px; object-fit: cover; background-color: #e2e8f0; }
    .apt-card-content { padding: 0.9rem 1rem 1rem; display: flex; flex-direction: column; flex-grow: 1; }
    .apt-card h4 { font-size: 1.05rem; line-height: 1.25; margin-bottom: 0.2rem; }
    .apt-card .badge { position: absolute; top: 0.6rem; left: 0.6rem; margin: 0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18); }
    .l8-karte-adresse { font-size: 0.8rem; color: var(--pico-muted-color); margin-bottom: 0.4rem; }
    .l8-karte-daten { font-size: 0.85rem; margin: 0 0 0.6rem; }
    .l8-karte-preis { font-size: 1.2rem; font-weight: 700; margin: auto 0 0; line-height: 1.2; }
    .l8-karte-preis small { font-size: 0.75rem; font-weight: 500; color: var(--pico-muted-color); }
    .l8-karte-preis-klein { font-size: 0.8rem; color: var(--pico-muted-color); margin: 0.1rem 0 0; }
    .apt-card [role=button] { margin-top: 0.8rem; padding: 0.5rem; font-size: 0.9rem; text-align: center; }

    /* STARTSEITE: je Standort höchstens 4 freie Wohnungen – Handy waagerecht wischbar, Desktop eine Zeile */
    .cluster-card { margin-bottom: 2.25rem; }
    .l8-ort-kopf { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.2rem 1rem; margin-bottom: 0.7rem; }
    .l8-ort-alle { font-size: 0.9rem; font-weight: 600; text-decoration: none; }
    .l8-ort-naehe { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; margin-top: 0.8rem; }
    .l8-ort-naehe > span { font-size: 0.8rem; color: var(--pico-muted-color); font-weight: 600; }
    .kachel-reihe { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(240px, 78%); gap: 1rem; overflow-x: auto;
      scroll-snap-type: x mandatory; padding: 0.25rem 0.25rem 0.75rem; margin: 0 -0.25rem; }
    .kachel-reihe .apt-card { scroll-snap-align: start; }
    @media (min-width: 768px) { .kachel-reihe { grid-auto-flow: row; grid-template-columns: repeat(2, 1fr); overflow-x: visible; } }
    @media (min-width: 992px) { .kachel-reihe { grid-template-columns: repeat(4, 1fr); } }

    @media (min-width: 768px) { .kachel-reihe .apt-card:nth-child(n+5) { display: none; } }
    .clusters-container .cluster-card:last-child { margin-bottom: 0.5rem; }
    .l8-ort-namen { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.45rem; }
    .l8-ort-trenner { color: var(--pico-muted-color); font-weight: 700; }

    /* FOOTER (Inhaber 18.12.): wie Limehome – grauer Grund über die ganze Breite, Spalten, unten Leiste mit © und Rechtlichem */
    .l8-fuss { max-width: 1200px; padding-left: 15px !important; padding-right: 15px !important; margin-top: 2.5rem; padding-top: 2.2rem !important; padding-bottom: 1.2rem !important; font-size: 0.9rem; background: #f5f5f4; box-shadow: 0 0 0 100vmax #f5f5f4; clip-path: inset(0 -100vmax -100vmax); color: #1f2937; }
    .l8-fuss a { color: inherit; text-decoration: none; }
    .l8-fuss a:hover { text-decoration: underline; }
    .l8-fuss strong { font-size: 1rem; margin-bottom: 0.35rem; }
    .l8-fuss-spalten { display: grid; grid-template-columns: 1.2fr 2fr 1fr 1fr; gap: 1.5rem; }
    .l8-fuss-spalten > div { display: flex; flex-direction: column; gap: 0.45rem; align-items: flex-start; }
    .l8-fuss-marke strong { font-size: 1.6rem; line-height: 1.2; }
    .l8-fuss-orte { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr)); gap: 0.45rem 1rem; width: 100%; }
    .l8-fuss-klein { margin: 1.5rem 0 0; font-size: 0.75rem; line-height: 1.7; color: var(--pico-muted-color); }
    .l8-fuss-klein a { margin-right: 0.35rem; }
    .l8-fuss-leiste { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.5rem 1rem; margin-top: 1.2rem; padding-top: 1rem; border-top: 1px solid #e2e2e0; font-size: 0.8rem; }
    .l8-fuss-spalten a { white-space: nowrap; }
    .l8-fuss-leiste a { white-space: nowrap; }
    @media (max-width: 1023px) { .l8-fuss-spalten { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 575px) { .l8-fuss-spalten { grid-template-columns: 1fr; } }
    .legal-content .l8-info-lead { font-size: 1.2rem; line-height: 1.55; color: var(--pico-h3-color, #0f172a); margin-bottom: 1.2rem; }
    .l8-info-held { text-align: center; padding: 3.5rem 1rem 3rem; margin: 0 0 2rem; border-radius: 12px; background-size: cover; background-position: center; }
    .legal-content .l8-info-held h1 { border-bottom: none; font-size: 2.6rem; margin-bottom: 0.8rem; }
    .l8-info-held .l8-info-lead { max-width: 640px; margin: 0 auto !important; }
    .l8-info-zahlen { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; text-align: center; margin: 0 0 1.5rem; }
    .l8-info-zahl strong { display: block; font-size: 2rem; line-height: 1.1; }
    .l8-info-zahl span { font-size: 0.9rem; color: var(--pico-muted-color); }
    .l8-info-kacheln { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin: 1.5rem 0; }
    .l8-info-kachel { border: 1px solid #d5d9e0; border-radius: 12px; padding: 1.2rem; }
    .l8-info-kachel h3 { margin-bottom: 0.5rem; }
    .l8-info-kachel p { margin: 0; }
    @media (max-width: 575px) { .l8-info-kacheln { grid-template-columns: 1fr; } .legal-content .l8-info-held h1 { font-size: 2rem; } }
    .l8-info-kontakt { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1.8rem; }

    .cluster-main-link { font-size: 1.3rem; font-weight: 700; text-decoration: none; color: var(--pico-h3-color, #0f172a); }
    .cluster-main-link:hover { color: var(--pico-primary); }

    .sub-region-btn { font-size: 0.88rem; padding: 0.5rem 0.9rem; border-radius: 999px; border: 1px solid var(--pico-border-color);
      text-decoration: none; color: var(--pico-color); background: var(--pico-card-background-color); display: inline-block; transition: border-color 0.2s ease; }
    .sub-region-btn:hover { border-color: var(--pico-primary); color: var(--pico-primary); }

    /* BADGES */
    .badge { display: inline-block; padding: 0.25rem 0.65rem; font-size: 0.75rem; font-weight: 700; border-radius: 20px; margin-bottom: 0.5rem; }
    .badge-success { background-color: #dcfce7 !important; color: #15803d !important; }
    .badge-warning { background-color: #fef3c7 !important; color: #b45309 !important; }
    .badge-danger  { background-color: #fee2e2 !important; color: #991b1b !important; }

    .trust-badges { display: flex; flex-wrap: wrap; gap: 0.4rem 1rem; margin-top: 0.8rem; font-size: 0.9rem; color: var(--pico-muted-color); }
    .trust-item { display: flex; align-items: center; gap: 0.4rem; }

    .hidden { display: none !important; }

    /* AIRBNB-STYLE GALERIE GRID (DESKTOP) */
    .gallery-grid { 
      display: grid; 
      grid-template-columns: 2fr 1fr 1fr; 
      grid-template-rows: 170px 170px; 
      gap: 8px; 
      border-radius: 16px; 
      overflow: hidden; 
      margin-bottom: 1.5rem; 
    }

    .gallery-grid-item { 
      width: 100%; 
      height: 100%; 
      object-fit: cover; 
      cursor: pointer; 
      transition: opacity 0.2s ease; 
    }

    .gallery-grid-item:hover { opacity: 0.88; }
    .gallery-grid-item:first-child { grid-row: span 2; }

    /* GALERIE MOBILE SLIDER */
    @media (max-width: 768px) {
      .gallery-grid { 
        display: flex; 
        overflow-x: auto; 
        scroll-snap-type: x mandatory; 
        grid-template-columns: none; 
        grid-template-rows: none; 
        height: 250px; 
        border-radius: 12px; 
      }
      .gallery-grid-item { 
        flex: 0 0 85%; 
        scroll-snap-align: start; 
      }
      .gallery-grid-item:first-child { grid-row: auto; }
    }

    /* MULTI-STEP CHECKOUT STYLES */
    .step-indicator { 
      display: flex; 
      justify-content: space-between; 
      margin-bottom: 1.5rem; 
      position: relative; 
    }
    .step-indicator::before { 
      content: ''; 
      position: absolute; 
      top: 15px; 
      left: 0; 
      right: 0; 
      height: 2px; 
      background: var(--pico-border-color); 
      z-index: 1; 
    }
    .step-item { 
      position: relative; 
      z-index: 2; 
      background: var(--pico-card-background-color); 
      padding: 0 10px; 
      display: flex; 
      flex-direction: column; 
      align-items: center; 
      font-size: 0.8rem; 
      font-weight: 600; 
      color: var(--pico-muted-color); 
    }
    .step-number { 
      width: 32px; 
      height: 32px; 
      border-radius: 50%; 
      background: var(--pico-border-color); 
      color: var(--pico-color); 
      display: flex; 
      align-items: center; 
      justify-content: center; 
      margin-bottom: 4px; 
      font-weight: bold; 
    }
    .step-item.active .step-number { background: var(--pico-primary); color: #fff; }
    .step-item.active { color: var(--pico-color); }
    .step-item.completed .step-number { background: #15803d; color: #fff; }
    .step-buttons { display: flex; justify-content: space-between; margin-top: 1.5rem; gap: 10px; }
    @media (max-width: 575px) { .step-buttons { flex-direction: column-reverse; } .step-buttons button { width: 100% !important; margin: 0; } }

    /* LIGHTBOX */
    .lightbox-modal { 
      display: none; position: fixed; z-index: 9999; left: 0; top: 0; 
      width: 100%; height: 100%; background-color: rgba(0, 0, 0, 0.9); 
      justify-content: center; align-items: center; flex-direction: column; 
    }
    .lightbox-modal img { max-width: 90%; max-height: 80vh; border-radius: 8px; object-fit: contain; }
    .lightbox-controls { margin-top: 15px; display: flex; gap: 20px; }
    .lightbox-btn { background: #fff; color: #000; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-weight: bold; }
    .lightbox-close { position: absolute; top: 20px; right: 30px; color: #fff; font-size: 35px; font-weight: bold; cursor: pointer; }

    .detail-grid-container { display: grid; grid-template-columns: 2fr 1fr; gap: 2rem; margin-top: 1.5rem; }
    @media (max-width: 768px) { .detail-grid-container { grid-template-columns: 1fr; } }
`;

module.exports = { SHARED_CSS };
