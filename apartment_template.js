const { HAUPTADRESSE } = require('./adresse');
const { KALENDER_CSS, KALENDER_HTML, kalenderSkript } = require('./belegung_kalender');
const { ALTERNATIVEN_CSS, ALTERNATIVEN_PLATZ } = require('./wohnung_alternativen');
const { SUMME_CSS, SUMME_HTML, PRUEFEN_HTML, summeSkript } = require('./buchung_summe');
const { wohnungFaktenHtml, wohnungAusstattungHtml, wohnungLeisteHtml, WOHNUNG_CSS } = require('./wohnung_ansicht');

// Eigener Titel je Wohnung (Search Console 03.12.: gleiche Titel im selben Ort = „Duplikat“): Straße nur, wenn die Adresse
// öffentlich ist (anonyme Wohnungen zeigen nur den Ort), dazu Zimmer und Betten
function wohnungSeitenTitel(title, adresse, bedrooms, beds) {
  const strasse = adresse.includes(',') ? adresse.replace(/,?\s*\d{5}\b.*$/, '').replace(/,\s*(\d)/g, ' $1').trim() : '';
  const daten = [bedrooms && `${bedrooms} Zimmer`, beds && `${beds} ${Number(beds) === 1 ? 'Bett' : 'Betten'}`].filter(Boolean).join(', ');
  return `${title}${strasse ? ` – ${strasse}` : ''}${daten ? ` (${daten})` : ''}`;
}

function renderApartmentHtml({
  title,
  fullAddress,
  bedrooms,
  beds,
  bathrooms,
  price,
  preisBekannt,
  proPerson,
  description,
  aptCode,
  galleryItemsHtml,
  images,
  SHARED_CSS,
  HEADER_HTML,
  FOOTER_HTML,
  API_URL,
  FAVICON_HTML,
  BEWERTUNG_KLEIN_HTML,
  belegt,
  pfad,
  freiText,
  anfragePfad
}) {
  const cleanAddressText = fullAddress ? fullAddress.split('<br>')[0].replace(/<[^>]*>/g, '').trim() : title;
  const seitenTitel = wohnungSeitenTitel(title, cleanAddressText, bedrooms, beds);

  return `<!DOCTYPE html>
<html lang="de" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${seitenTitel} | L8 Street</title>
  ${pfad ? `<link rel="canonical" href="${HAUPTADRESSE}/${pfad}/">` : ''}
  ${FAVICON_HTML || ''}
  <meta name="description" content="${title} in ${cleanAddressText}. Voll ausgestattete Monteurwohnung mit eigenen Zimmern, Küche, Bad, WLAN & Waschmaschine. Jetzt direkt online buchen.">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@2/css/pico.slate.min.css">
  <style>${SHARED_CSS}${KALENDER_CSS}${WOHNUNG_CSS}${SUMME_CSS}${ALTERNATIVEN_CSS}</style>
</head>
<body>

  ${HEADER_HTML}

  <main class="container">

    <article>
      <div class="l8-galerie">
        <div id="detail-gallery-grid" class="gallery-grid">${galleryItemsHtml}</div>
        <span id="l8-galerie-zahl" class="l8-galerie-zahl"${Math.min(images.length, 5) > 1 ? '' : ' hidden'}>1 / ${Math.min(images.length, 5)}</span>
      </div>

      <h2 style="margin-bottom: 0.2rem; margin-top: 1rem;">${title}</h2>
      <p style="color: var(--pico-muted-color); font-size: 0.95rem; margin-bottom: 1.5rem;">${fullAddress}</p>
      ${BEWERTUNG_KLEIN_HTML || ''}
      ${wohnungFaktenHtml({ beds, bedrooms, bathrooms })}

      <div class="detail-grid-container">
        <div>
          <p style="margin-bottom: 0.7rem;"><strong>Ausstattung:</strong></p>
          ${wohnungAusstattungHtml()}
          <p style="color: var(--pico-muted-color); font-size: 0.95rem;">${description}</p>
        </div>

        <div>
          <article id="l8-preis" style="background: var(--pico-card-background-color); border: 1px solid var(--pico-border-color); padding: 1.2rem; border-radius: 12px;">
            ${proPerson
              ? `<h3 style="margin-bottom: 0.2rem; color: var(--pico-primary);">ab ${proPerson} € pro Person/Nacht</h3>
            <p style="font-size: 0.9rem; color: var(--pico-muted-color); margin-bottom: 0.4rem;">bei ${beds} Personen</p>
            <p style="font-weight: 600; margin-bottom: 1rem;">Ganze Wohnung ab ${price} € pro Nacht<br><small style="font-weight: 400; color: var(--pico-muted-color);">Preis für die ganze Wohnung, egal wie viele Personen</small></p>`
              : `<h3 style="margin-bottom: 0.2rem; color: var(--pico-primary);">ab ${price} € pro Nacht</h3>
            <p style="font-size: 0.8rem; color: var(--pico-muted-color); margin-bottom: 1rem;">Preis für die ganze Wohnung, egal wie viele Personen</p>`}
            ${freiText ? `<p style="font-weight: 600; margin-bottom: 0.3rem;">📅 ${freiText}</p>` : ''}
            ${anfragePfad ? `<p style="font-size: 0.9rem; margin-bottom: 0;"><a href="${anfragePfad}">Unverbindlich anfragen</a> <small style="color: var(--pico-muted-color);">(ohne Buchung)</small></p>` : ''}
            <hr style="margin: 1rem 0;">
            <strong>Kontakt</strong><br>
            <small>E-Mail: support@L8Street.com</small><br>
            <small>Telefon: <a href="https://wa.me/4917684801295" style="text-decoration:none;">+49 176 8480 1295</a></small>
          </article>
        </div>
      </div>
${ALTERNATIVEN_PLATZ}
      <hr style="margin: 2rem 0;">

      <h3>Apartment buchen</h3>
      
      <div class="step-indicator">
        <div class="step-item active" id="step-tab-1"><div class="step-number">1</div><span>Reisedaten</span></div>
        <div class="step-item" id="step-tab-2"><div class="step-number">2</div><span>Kontaktdaten</span></div>
        <div class="step-item" id="step-tab-3"><div class="step-number">3</div><span>Rechnung</span></div>
      </div>

      <form id="booking-form" onsubmit="handleBookingSubmit(event)">
        <input type="hidden" id="form-apt-title" value="${title}">
        <input type="hidden" id="form-apt-code" value="${aptCode}">

        <div id="step-1">
          <div class="grid">
            <div><label for="form-start-anzeige">Anreise</label><input type="text" id="form-start-anzeige" class="l8-datum" placeholder="Im Kalender wählen" readonly><input type="hidden" id="form-start"></div>
            <div><label for="form-end-anzeige">Abreise</label><input type="text" id="form-end-anzeige" class="l8-datum" placeholder="Im Kalender wählen" readonly><input type="hidden" id="form-end"></div>
          </div>${KALENDER_HTML}${SUMME_HTML}
          <div class="grid">
            <div><label for="form-guests">Anzahl der Personen</label><input type="number" id="form-guests" placeholder="z. B. 4" min="1" inputmode="numeric" required></div>
            <div>
              <label for="form-billing-cycle">Abrechnungszyklus</label>
              <select id="form-billing-cycle" required>
                <option value="14-taegig" selected>14-tägige Abrechnung</option>
                <option value="woechentlich">Wöchentliche Abrechnung</option>
                <option value="monatlich">Monatliche Abrechnung</option>
                <option value="gesamt">Gesamtzahlung bei Anreise</option>
              </select>
            </div>
          </div>
          <div class="step-buttons"><button type="button" class="secondary outline" onclick="l8AnfrageWhatsapp()" style="width: auto;">Unverbindlich per WhatsApp anfragen</button><button type="button" onclick="if (l8PruefeReisedaten()) goToStep(2)" style="width: auto;">Sofort buchen →</button></div>
        </div>

        <div id="step-2" class="hidden">
          <label for="form-company">Firma / Unternehmensname</label>
          <input type="text" id="form-company" autocomplete="organization" placeholder="z. B. Muster Bau GmbH" required>
          <div class="grid">
            <div><label for="form-vatid">Umsatzsteuer-ID (USt-ID)</label><input type="text" id="form-vatid" placeholder="DE123456789"></div>
            <div><label for="form-ref">Referenznummer <small>(optional)</small></label><input type="text" id="form-ref" placeholder="z. B. Projekt 2026-B"></div>
          </div>
          <div class="grid">
            <div><label for="form-email">E-Mail-Adresse (für Rechnungen)</label><input type="email" id="form-email" autocomplete="email" placeholder="name@firma.de" required></div>
            <div><label for="form-phone">Telefon / WhatsApp</label><input type="tel" id="form-phone" autocomplete="tel" placeholder="+49 170 1234567" required></div>
          </div>
          <div class="step-buttons"><button type="button" class="secondary outline" onclick="goToStep(1)" style="width: auto;">← Zurück</button><button type="button" onclick="goToStep(3)" style="width: auto;">Weiter zu Rechnungsanschrift →</button></div>
        </div>

        <div id="step-3" class="hidden">
          <fieldset style="margin-bottom: 1rem;">
            <legend><strong>Rechnungsanschrift</strong></legend>
            <div class="grid"><div style="grid-column: span 2;"><label for="form-street">Straße & Hausnummer</label><input type="text" id="form-street" autocomplete="address-line1" placeholder="Musterstraße 12" required></div></div>
            <div class="grid">
              <div><label for="form-zip">PLZ</label><input type="text" id="form-zip" autocomplete="postal-code" inputmode="numeric" placeholder="75175" required></div>
              <div><label for="form-city">Ort</label><input type="text" id="form-city" autocomplete="address-level2" placeholder="Pforzheim" required></div>
            </div>
            <label for="form-country">Land</label><input type="text" id="form-country" autocomplete="country-name" value="Deutschland" required>
          </fieldset>${PRUEFEN_HTML}
          <blockquote style="margin: 1.5rem 0; font-size: 0.85rem;"><strong>Wichtiger Hinweis zu Stornierungen:</strong> Kostenfreie Stornierung per E-Mail bis 14 Tage vor Anreise (bei Aufenthalten unter 7 Nächten bis 7 Tage). Bei späterer Stornierung oder Nichtanreise (No-Show) fallen 100% Stornogebühren an.</blockquote>
          <fieldset>
            <label for="form-agb"><input type="checkbox" id="form-agb" required> Ich akzeptiere die <a href="/agb/" target="_blank">AGB</a> sowie die <a href="/datenschutz/" target="_blank">Datenschutzerklärung</a>.</label>
          </fieldset>
          <div class="step-buttons"><button type="button" class="secondary outline" onclick="goToStep(2)" style="width: auto;">← Zurück</button><button type="submit" style="width: auto;">Jetzt verbindlich buchen</button></div>
        </div>
      </form>
      <p id="form-msg" style="text-align: center; font-weight: bold; margin-top: 1rem;"></p>
    </article>
  </main>

  ${FOOTER_HTML}
  ${wohnungLeisteHtml({ proPerson, price, freiText })}

  <div id="lightboxModal" class="lightbox-modal">
    <span class="lightbox-close" onclick="closeLightbox()">&times;</span>
    <img id="lightboxImg" src="" alt="Großansicht">
    <div class="lightbox-controls"><button class="lightbox-btn" onclick="changeLightboxImg(-1)">← Vorheriges</button><button class="lightbox-btn" onclick="changeLightboxImg(1)">Nächstes →</button></div>
  </div>

  <script>
    const API_URL = "${API_URL}";
    const currentGalleryImages = ${JSON.stringify(images)};
    let currentImageIndex = 0; 
    let currentStep = 1;

    // Reisedaten vollständig und frei? Keine Vorbelegung (sonst falsche Lead-Daten); Auswahl nur im Kalender
    function l8PruefeReisedaten() {
      const start = document.getElementById('form-start').value, ende = document.getElementById('form-end').value;
      const anzeige = document.getElementById(start ? 'form-end-anzeige' : 'form-start-anzeige');
      const meldung = !start ? 'Bitte Anreise im Kalender wählen.' : !ende ? 'Bitte Abreise im Kalender wählen.'
        : !l8BereichFrei(start, ende, L8_BELEGT) ? 'Der Zeitraum ist leider belegt. Bitte andere Tage wählen.' : '';
      if (meldung) {
        anzeige.setAttribute('aria-invalid', 'true');
        document.getElementById('form-msg').innerText = meldung;
        document.getElementById('l8-kal').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return false;
      }
      ['form-start-anzeige', 'form-end-anzeige'].forEach(id => document.getElementById(id).removeAttribute('aria-invalid'));
      document.getElementById('form-msg').innerText = '';
      const personen = document.getElementById('form-guests');
      if (!personen.checkValidity()) { personen.reportValidity(); return false; }
      return true;
    }

    function goToStep(stepNum) {
      document.getElementById('step-1').classList.add('hidden');
      document.getElementById('step-2').classList.add('hidden');
      document.getElementById('step-3').classList.add('hidden');
      document.getElementById('step-' + stepNum).classList.remove('hidden');
      for (let i = 1; i <= 3; i++) {
        const tab = document.getElementById('step-tab-' + i);
        tab.classList.remove('active', 'completed');
        if (i < stepNum) tab.classList.add('completed');
        if (i === stepNum) tab.classList.add('active');
      }
      currentStep = stepNum;
      if (typeof l8ZeigeSumme === 'function') l8ZeigeSumme(); // Frist und Summe beim Schrittwechsel neu rechnen
    }

    function openLightbox(index) { 
      currentImageIndex = index; 
      if (currentGalleryImages.length > 0) { 
        document.getElementById('lightboxImg').src = currentGalleryImages[currentImageIndex]; 
        document.getElementById('lightboxModal').style.display = 'flex'; 
      } 
    }

    function closeLightbox() { 
      document.getElementById('lightboxModal').style.display = 'none'; 
    }

    function changeLightboxImg(step) {
      if (currentGalleryImages.length === 0) return;
      currentImageIndex += step;
      if (currentImageIndex < 0) currentImageIndex = currentGalleryImages.length - 1;
      if (currentImageIndex >= currentGalleryImages.length) currentImageIndex = 0;
      document.getElementById('lightboxImg').src = currentGalleryImages[currentImageIndex];
    }

    // Unverbindliche Anfrage: öffnet WhatsApp mit Wohnung, Zeitraum, Personen (+ Google-Klick-ID) und meldet generate_lead
    function l8AnfrageWhatsapp() {
      const start = document.getElementById('form-start').value;
      const ende = document.getElementById('form-end').value;
      const personen = document.getElementById('form-guests').value;
      if (!l8PruefeReisedaten()) return;
      const datum = (d) => d.split('-').reverse().join('.');
      const tage = Math.round((new Date(ende) - new Date(start)) / 86400000);
      const gclid = (typeof l8HoleGclid === 'function') ? l8HoleGclid() : '';
      const text = 'Hallo, ich interessiere mich für ' + document.getElementById('form-apt-title').value
        + ' (' + document.getElementById('form-apt-code').value + ')\\n'
        + 'Zeitraum: ' + datum(start) + ' – ' + datum(ende) + '\\nPersonen: ' + personen
        + (gclid ? '\\nRef: G-' + gclid.slice(0, 12) : '');
      const url = 'https://wa.me/4917684801295?text=' + encodeURIComponent(text);
      // Fenster sofort öffnen (sonst blockt das Handy), WhatsApp erst laden, wenn die Meldung an GA4 raus ist
      const fenster = window.open('', '_blank');
      const oeffne = () => { if (fenster) fenster.location.href = url; else window.location.href = url; };
      if (typeof l8MeldeAnfrage === 'function') l8MeldeAnfrage({ anfrage_art: 'whatsapp', personen: Number(personen), tage: tage }, oeffne);
      else oeffne();
    }

    async function handleBookingSubmit(e) {
      e.preventDefault();
      if (!l8PruefeReisedaten()) { goToStep(1); return; } // belegter Zeitraum wird nie gesendet
      const msgEl = document.getElementById('form-msg'); 
      msgEl.innerText = "Sichere Verbindung aufbauen & Buchung verarbeiten..."; 
      msgEl.style.color = "var(--pico-primary)";

      let clientIp = "IP_konnte_nicht_ermittelt_werden";
      try {
        const ipRes = await fetch('https://api.ipify.org?format=json');
        const ipData = await ipRes.json();
        clientIp = ipData.ip;
      } catch (err) {
        console.warn("IP-Abruf fehlgeschlagen", err);
      }

      const timestampUTC = new Date().toISOString();
      const bookingId = 'BK-SITE-' + Math.floor(100000 + Math.random() * 900000);
      const agbChecked = document.getElementById('form-agb').checked;

      const payload = {
        bookingId: bookingId,
        timestamp: timestampUTC,
        clientIp: clientIp,
        agbAccepted: agbChecked ? "AGB_AND_STORNO_ACCEPTED_TRUE" : "FALSE",
        agbVersion: "AGB_VERSION_2026_01",
        actionBtn: "BUTTON_CLICK_VERBINDLICH_BUCHEN",
        source: "GoogleSite_FullEmbed",
        
        aptTitle: document.getElementById('form-apt-title').value,
        aptCode: document.getElementById('form-apt-code').value,
        startDate: document.getElementById('form-start').value,
        endDate: document.getElementById('form-end').value,
        company: document.getElementById('form-company').value,
        vatId: document.getElementById('form-vatid').value,
        street: document.getElementById('form-street').value,
        zip: document.getElementById('form-zip').value,
        city: document.getElementById('form-city').value,
        country: document.getElementById('form-country').value,
        email: document.getElementById('form-email').value,
        phone: document.getElementById('form-phone').value,
        guestsCount: document.getElementById('form-guests').value,
        gclid: (typeof l8HoleGclid === 'function') ? l8HoleGclid() : '',
        billingCycle: document.getElementById('form-billing-cycle').value,
        refNumber: document.getElementById('form-ref').value,
        pricePerNight: "${String(price).replace(/[^0-9.,]/g, '')}", // Nachtpreis ganze Wohnung wie angezeigt -> 01.1 'RE' Spalte Preis
        userAgent: navigator.userAgent
      };

      try {
        const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(payload) });
        const resData = await res.json();
        if (resData.success) { 
          msgEl.innerText = "Vielen Dank! Ihre Buchung ist eingegangen."; if (typeof l8MeldeAnfrage === 'function') l8MeldeAnfrage(); 
          msgEl.style.color = "var(--pico-ins-color)"; 
          document.getElementById('booking-form').reset(); l8Auswahl = { start: '', ende: '' }; l8UebernehmeAuswahl();
          goToStep(1); 
        } else { 
          msgEl.innerText = resData.message || "Fehler bei der Buchung."; 
          msgEl.style.color = "var(--pico-del-color)"; 
        }
      } catch (err) {
        msgEl.innerText = "Verbindungsfehler. Bitte später erneut versuchen.";
        msgEl.style.color = "var(--pico-del-color)";
      }
    }
  </script>
  ${kalenderSkript(belegt)}
  ${summeSkript(preisBekannt === false ? '' : price, beds)}
</body>
</html>`;
}

module.exports = { renderApartmentHtml };
