/* ======================================================================
   Werkstudia · Bewegung auf „Für Unternehmen“
   Streuverluste als Bild: viele Punkte (alle, die ein Portal besuchen),
   wenige grüne (Studierende, die eine Werkstudentenstelle suchen).
   Beim Scrollen fallen die anderen weg, die grünen rücken zusammen.
   Braucht design.js (window.WSD).
   ====================================================================== */
(function () {
'use strict';
var D = window.WSD; if (!D) return;
var $ = D.$, $$ = D.$$, clamp = D.clamp, E = D.E, RM = D.RM;

/* Adresse kopieren (nur wo der Browser es kann) */
$$('[data-d-kopieren]').forEach(function (b) {
  if (!navigator.clipboard) return;
  b.hidden = false;
  b.addEventListener('click', function () {
    var alt = b.textContent;
    navigator.clipboard.writeText(b.getAttribute('data-d-kopieren')).then(function () {
      b.textContent = 'Kopiert'; setTimeout(function () { b.textContent = alt; }, 1600);
    }, function () {});
  });
});

var szene = $('#d-trichter'), cv = $('#d-trichter-cv'); if (!szene || !cv || !cv.getContext) return;
var ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0, N = 420, pts = [];
for (var i = 0; i < N; i++) pts.push({ x: D.rnd(i), y: D.rnd(i + 500), treffer: D.rnd(i + 77) < .075, r: D.rnd(i + 3) * 6.28, s: .6 + D.rnd(i + 9) * .8 });
var treffer = pts.filter(function (p) { return p.treffer; }); treffer.forEach(function (p, i) { p.gi = i; });
var gruende = $$('.d-gruende li', szene);
function groesse() { var r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
groesse();
var lp = 0, lt = 0, akt = -1;
function zeichnen(p, t) {
  lp = p; lt = t; ctx.clearRect(0, 0, W, H);
  var fall = E.io3(clamp((p - .25) / .4, 0, 1)), sammeln = E.io3(clamp((p - .62) / .3, 0, 1));
  var cols = Math.ceil(Math.sqrt(treffer.length * 1.6)), cw = Math.min(46, (W * .7) / cols), rows = Math.ceil(treffer.length / cols), ox = (W - cols * cw) / 2, oy = (H - rows * cw) / 2;
  pts.forEach(function (q) {
    var wob = RM ? 0 : Math.sin(t * .001 + q.r) * 6;
    var x = 20 + q.x * (W - 40) + wob, y = 10 + q.y * (H - 20) + (RM ? 0 : Math.cos(t * .0012 + q.r) * 6), sz = 5 * q.s;
    if (!q.treffer) { y += fall * fall * (H * 1.1) * (.6 + q.s * .4); ctx.globalAlpha = Math.max(0, 1 - fall * .9); ctx.fillStyle = '#56677D'; }
    else {
      var gx = ox + (q.gi % cols) * cw + cw * .15, gy = oy + Math.floor(q.gi / cols) * cw + cw * .15;
      x += (gx - x) * sammeln; y += (gy - y) * sammeln; sz = sz + (cw * .7 - sz) * sammeln; ctx.globalAlpha = 1; ctx.fillStyle = '#2EDDA4';
    }
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, sz, sz, Math.min(4, sz / 3)); else ctx.rect(x, y, sz, sz); ctx.fill();
  });
  ctx.globalAlpha = 1;
  var f = p < .36 ? 0 : p < .66 ? 1 : 2;
  if (f !== akt) { akt = f; gruende.forEach(function (li, i) { li.classList.toggle('ist-an', i === f); }); }
}
addEventListener('resize', function () { groesse(); zeichnen(lp, lt); });
if (RM) { zeichnen(1, 0); gruende.forEach(function (li) { li.classList.add('ist-an'); }); return; }
D.scrub(szene, function (p) { zeichnen(p, performance.now()); }, 'klebt');
var sicht = true;
if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { sicht = es[0].isIntersecting; }).observe(cv);
(function amb(t) { if (sicht) zeichnen(lp, t); requestAnimationFrame(amb); })(0);
})();

/* ---------- „So fangen wir an“: Linie zeichnet sich beim Scrollen (30.10.2026) ---------- */
(function () {
  var ol = document.querySelector('.d-firmen-seite .d-schritte3');
  if (!ol) return;
  ol.classList.add('d-pfad');
  var li = ol.querySelectorAll('li'), n = li.length;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  //  Ein Schritt leuchtet genau dann auf, wenn die Linie bei seinem Kreis ankommt.
  function schwelle(l) {
    var r = ol.getBoundingClientRect(), k = l.querySelector('.d-t').getBoundingClientRect();
    var senkrecht = getComputedStyle(ol).gridTemplateColumns.split(' ').length < 2;
    return senkrecht ? (k.top - r.top) / Math.max(1, r.height - 48) : (k.left - r.left - 17) / Math.max(1, r.width - 17);
  }
  function stellen(p) {
    ol.style.setProperty('--zug', p.toFixed(4));
    li.forEach(function (l) { l.classList.toggle('ist-erreicht', p >= Math.max(0.01, schwelle(l))); });
  }
  if (RM) { stellen(1); return; }
  var lauf = false;
  function rechnen() {
    lauf = false;
    var r = ol.getBoundingClientRect(), vh = window.innerHeight;
    var p = (vh * 0.85 - r.top) / (vh * 0.45);
    stellen(Math.max(0, Math.min(1, p)));
  }
  window.addEventListener('scroll', function () { if (!lauf) { lauf = true; requestAnimationFrame(rechnen); } }, { passive: true });
  window.addEventListener('resize', rechnen);
  rechnen();
})();

/* ---------- Warteliste für Unternehmen: „Gründungspartner werden“ (31.10.2026) ----------
   Seit 01.11.2026 geht der Eintrag über die Prüfstelle „unternehmen-eintragen“
   (Quelltext: intern/edge/unternehmen-eintragen/). Sie prüft auf dem Server, ob es
   die Firma gibt, und weist Beleidigungen und Ausgedachtes ab – erst dann landet
   etwas in „arbeitgeber_warteliste“ (intern/datenbank/arbeitgeber-warteliste.sql).
   Ist die Prüfstelle nicht erreichbar, bietet das Formular die Mail an
   kontakt@werkstudia.de an – nichts geht verloren. */
(function () {
  var form = document.getElementById('d-partner-form');
  if (!form) return;
  var cfg = window.WERKSTUDIA_CONFIG || {};
  var statusEl = form.querySelector('.d-pf-status');
  var knopf = form.querySelector('.d-pf-knopf');
  var ersatz = form.querySelector('.d-pf-ersatz');
  var ersatzLink = ersatz && ersatz.querySelector('a');
  var feld = function (n) { return form.elements[n]; };
  var PFLICHT = ['firma', 'webseite', 'ansprechperson', 'email', 'ort'];
  var pruefung = (window.WSCaptcha && typeof WSCaptcha.anhaengen === 'function')
    ? WSCaptcha.anhaengen(document.getElementById('d-partner-captcha'))
    : null;
  var MAILMUSTER = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  function herkunft() {
    try {
      var v = new URLSearchParams(location.search).get('von');
      return v ? v.replace(/[^\w.-]/g, '').slice(0, 60) || null : null;
    } catch (e) { return null; }
  }
  function wert(n) { var f = feld(n); return f ? f.value.trim() : ''; }
  function zeige(text, fehler) {
    statusEl.textContent = text;
    statusEl.classList.toggle('ist-fehler', !!fehler);
  }
  function angaben() {
    return {
      firma: wert('firma'),
      email: wert('email'),
      ort: wert('ort'),
      ansprechperson: wert('ansprechperson'),
      webseite: wert('webseite'),
      stellen_link: wert('stellen_link') || null,
      stunden: wert('stunden') || null,
      quelle: herkunft()
    };
  }
  function mailLink(d) {
    var zeilen = [
      'Hallo Werkstudia,', '',
      'wir möchten Gründungspartner werden.', '',
      'Unternehmen: ' + d.firma,
      'Stadt oder Region: ' + d.ort,
      'Webseite: ' + d.webseite,
      'Ansprechperson: ' + d.ansprechperson,
      'Link zur Stelle: ' + (d.stellen_link || '–'),
      'Stunden pro Woche: ' + (d.stunden || '–'),
      'Antwort bitte an: ' + d.email
    ];
    return 'mailto:kontakt@werkstudia.de?subject=' + encodeURIComponent('Gründungspartner bei Werkstudia') +
      '&body=' + encodeURIComponent(zeilen.join('\n'));
  }
  function pruefen() {
    var erstes = null;
    PFLICHT.forEach(function (n) {
      var f = feld(n), v = f.value.trim();
      var falsch = v.length < 2 || (n === 'email' && !MAILMUSTER.test(v));
      f.setAttribute('aria-invalid', falsch ? 'true' : 'false');
      if (falsch && !erstes) erstes = f;
    });
    if (erstes) {
      zeige(erstes.name === 'email' && erstes.value.trim()
        ? 'Bitte prüft die E-Mail-Adresse.'
        : 'Bitte füllt alle Felder ohne „optional“ aus: Unternehmen, Webseite, Ansprechperson, E-Mail-Adresse sowie Stadt oder Region.', true);
      erstes.focus();
      return false;
    }
    return true;
  }
  /*  Klick aus der Bestätigungsmail: ?bestaetigen=… → ein Knopf, erst der trägt ein.
      (Ein Knopf statt automatisch, weil Virenscanner in Firmen-Postfächern Links von selbst öffnen.) */
  var bestT = null;
  try { bestT = new URLSearchParams(location.search).get('bestaetigen'); } catch (e) { /* alt */ }
  if (bestT) {
    var box = document.createElement('div');
    box.className = 'd-pf-bestaetigen';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Eintrag bestätigen');
    box.innerHTML = '<p class="d-pf-best-titel">Fast fertig: Bitte bestätigt euren Eintrag als Gründungspartner.</p>' +
      '<button type="button" class="ws-btn ws-btn-primary">Eintrag bestätigen</button>' +
      '<p class="d-pf-status" role="status" aria-live="polite"></p>';
    form.parentNode.insertBefore(box, form);
    form.hidden = true;
    var bKnopf = box.querySelector('button'), bStatus = box.querySelector('.d-pf-status');
    var bZeige = function (t, fehler) { bStatus.textContent = t; bStatus.classList.toggle('ist-fehler', !!fehler); };
    setTimeout(function () { box.scrollIntoView({ block: 'center' }); }, 300);
    bKnopf.addEventListener('click', function () {
      bKnopf.disabled = true;
      bZeige('Wird bestätigt …');
      fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/functions/v1/unternehmen-eintragen', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aktion: 'bestaetigen', t: bestT })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if (res.ok) {
            bKnopf.hidden = true;
            box.querySelector('.d-pf-best-titel').textContent = 'Danke! ' + (j.firma || 'Euer Unternehmen') + ' ist jetzt als Gründungspartner eingetragen.';
            bZeige('Wir melden uns persönlich bei euch.');
            try { history.replaceState(null, '', location.pathname + '#partner'); } catch (e) { /* egal */ }
          } else if (j.fehler === 'abgelaufen') {
            bZeige('Dieser Link ist abgelaufen (er gilt 48 Stunden). Bitte tragt euch unten einfach noch einmal ein.', true);
            form.hidden = false;
          } else if (j.fehler === 'ungueltig') {
            bZeige('Dieser Link ist ungültig. Bitte nutzt den Knopf aus der Mail genau so, wie er ist – oder tragt euch unten neu ein.', true);
            form.hidden = false;
          } else {
            bKnopf.disabled = false;
            bZeige('Das hat gerade nicht geklappt. Bitte versucht es gleich noch einmal oder schreibt an kontakt@werkstudia.de.', true);
          }
        });
      }, function () {
        bKnopf.disabled = false;
        bZeige('Keine Verbindung. Bitte versucht es gleich noch einmal.', true);
      });
    });
  }

  PFLICHT.forEach(function (n) {
    feld(n).addEventListener('input', function () { this.removeAttribute('aria-invalid'); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (ersatz) ersatz.hidden = true;
    //  Spamschutz: Menschen sehen dieses Feld nicht. Füllt es jemand aus, tun wir so, als wäre alles gut.
    if (wert('website')) { form.classList.add('ist-fertig'); zeige('Fast geschafft: Bitte bestätigt den Eintrag über die Mail, die wir euch geschickt haben.'); return; }
    if (!pruefen()) return;
    var d = angaben();
    knopf.disabled = true;
    zeige('Wird gesendet …');

    function fehlschlag(text) {
      knopf.disabled = false;
      zeige(text || 'Das hat gerade nicht geklappt. Schickt uns eure Angaben einfach per Mail – die Mail ist schon vorbereitet.', true);
      if (ersatz && ersatzLink) { ersatzLink.href = mailLink(d); ersatz.hidden = false; }
    }
    function nochmal(text, feldname) {
      knopf.disabled = false;
      zeige(text, true);
      if (feldname && feld(feldname)) { feld(feldname).setAttribute('aria-invalid', 'true'); feld(feldname).focus(); }
    }
    if (!cfg.supabaseUrl || !window.fetch) { fehlschlag(); return; }

    var raetsel = window.WSCaptcha ? WSCaptcha.token(pruefung) : '';
    if (window.WSCaptcha && WSCaptcha.an() && !raetsel) {
      nochmal('Einen Moment noch – bitte zuerst die kurze Sicherheitsprüfung über dem Knopf abschließen.');
      return;
    }
    zeige('Wird gesendet … Wir prüfen kurz, ob es euer Unternehmen gibt.');
    d.raetsel = raetsel;
    d.website = wert('website');

    /*  Seit 06.11.2026: Der Bestaetigungslink fuer Unternehmen wird nur
        per Mail verschickt und nirgends zwischengespeichert. Ist das
        Mail-Kontingent fuer heute aufgebraucht, ginge er verloren -
        deshalb vorher fragen und ehrlich Bescheid geben (orange).
        Klappt die Abfrage nicht, geht es ganz normal weiter.  */
    statusEl.classList.remove('ist-warnung');
    fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/mail_kontingent_voll', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': cfg.supabaseKey || '' },
      body: '{}'
    }).then(function (r) { return r.ok ? r.json() : false; }, function () { return false; })
      .then(function (voll) {
        if (voll === true) {
          knopf.disabled = false;
          zeige('Leider sind unsere Mails für heute ausgelastet, deshalb können wir euch gerade keinen Bestätigungslink schicken. ' +
            'Bitte tragt euch morgen ab 7 Uhr noch einmal ein – oder schreibt uns direkt an kontakt@werkstudia.de.');
          statusEl.classList.add('ist-warnung');
          return;
        }
        eintragen();
      });

    function eintragen() {
    fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/functions/v1/unternehmen-eintragen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d)
    }).then(function (res) {
      if (window.WSCaptcha) WSCaptcha.zuruecksetzen(pruefung);   // Token gilt nur einmal
      return res.json().catch(function () { return {}; }).then(function (j) {
        if (res.ok) {
          form.classList.add('ist-fertig');
          zeige('Fast geschafft: Wir haben eine Mail an ' + d.email + ' geschickt. Bitte klickt dort auf „Eintrag bestätigen“ – erst dann ist ' +
            d.firma + ' eingetragen. Der Link gilt 48 Stunden. Keine Mail da? Schaut bitte auch im Spam-Ordner nach.');
          return;
        }
        var f = j && j.fehler;
        if (f === 'nicht_gefunden') {
          fehlschlag('Wir konnten „' + d.firma + '“ gerade nicht eindeutig finden. Prüft bitte die Schreibweise. ' +
            'Am schnellsten klappt es mit eurer Firmen-Mailadresse oder einem Link zu eurer Karriereseite – oder schickt uns die Angaben per Mail.');
        } else if (f === 'abgewiesen') {
          knopf.disabled = false;
          zeige('Diese Angaben können wir nicht annehmen. Bitte tragt den echten Namen eures Unternehmens ein.', true);
        } else if (f === 'email') {
          nochmal('Diese E-Mail-Adresse scheint es nicht zu geben. Bitte prüft sie.', 'email');
        } else if (f === 'freemail') {
          fehlschlag('Bitte nutzt eine E-Mail-Adresse eures Unternehmens (z. B. name@firma.de), keine private Adresse wie Gmail oder GMX. ' +
            'Ihr habt keine? Dann schickt uns die Angaben einfach per Mail.');
          feld('email').setAttribute('aria-invalid', 'true');
        } else if (f === 'domain') {
          nochmal('Die E-Mail-Adresse muss zur Webseite passen – bei firma.de also zum Beispiel name@firma.de.', 'email');
        } else if (f === 'webseite') {
          nochmal('Bitte gebt die Webseite eures Unternehmens an, zum Beispiel firma.de.', 'webseite');
        } else if (f === 'webseite_offline') {
          nochmal('Eure Webseite ist gerade nicht erreichbar. Bitte prüft die Adresse.', 'webseite');
        } else if (f === 'ansprechperson') {
          nochmal('Bitte nennt eine Ansprechperson.', 'ansprechperson');
        } else if (f === 'link') {
          nochmal('Der Link sieht nicht nach einer Webadresse aus. Bitte prüft ihn oder lasst das Feld leer.', 'stellen_link');
        } else if (f === 'pflicht') {
          nochmal('Bitte füllt Unternehmen sowie Stadt oder Region richtig aus.', 'ort');
        } else if (f === 'raetsel' || f === 'raetsel_fehlt') {
          nochmal('Die Sicherheitsprüfung ist abgelaufen. Bitte noch einmal bestätigen und erneut absenden.');
        } else {
          fehlschlag();
        }
      });
    }, function () {
      if (window.WSCaptcha) WSCaptcha.zuruecksetzen(pruefung);
      fehlschlag();
    });
    }
  });
})();

/* ---------- Laufband Gründungspartner (Idee 11, Jan 28.11.2026) ----------
   Erst ab 5 Firmen mit schriftlicher Logo-Freigabe (partner.json). Davor
   bleibt der Abschnitt verborgen – lieber kein Band als ein dünnes. */
(function () {
  var band = document.getElementById('d-partnerband');
  if (!band || !window.fetch) return;
  var MIN = 5;
  fetch('/bilder/partner/partner.json', { cache: 'no-cache' })
    .then(function (a) { return a.ok ? a.json() : []; })
    .then(function (liste) {
      liste = (Array.isArray(liste) ? liste : []).filter(function (p) {
        return p && p.freigabe === true && p.name && /^[a-z0-9._-]+\.(svg|png|webp)$/i.test(p.logo || '');
      });
      if (liste.length < MIN) return;
      var spur = band.querySelector('.d-partnerband-spur');
      function eintrag(p, doppel) {
        var li = document.createElement('li'); if (doppel) li.setAttribute('aria-hidden', 'true');
        var img = document.createElement('img'); img.src = '/bilder/partner/' + p.logo; img.alt = doppel ? '' : p.name; img.loading = 'lazy'; img.decoding = 'async';
        li.appendChild(img); return li;
      }
      //  Zweimal hintereinander, damit das Band nahtlos läuft. Die zweite
      //  Hälfte ist für Vorleseprogramme unsichtbar – jede Firma nur einmal.
      liste.forEach(function (p) { spur.appendChild(eintrag(p, false)); });
      liste.forEach(function (p) { spur.appendChild(eintrag(p, true)); });
      band.hidden = false;
    })
    .catch(function () {});
})();
