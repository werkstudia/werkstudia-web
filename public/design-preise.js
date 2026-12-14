/* ======================================================================
   Werkstudia · Bewegung der Preisseite (Design „Wochenplan“)
   - Punkte ohne Ordnung werden beim Scrollen zu einer Woche
   - Umschalter Monatlich/Einmalig mit flüssigem Anzeiger
     (vordere Kante auf einer schnelleren Feder als die hintere)
   - Preis rollt beim Umschalten Ziffer für Ziffer
   Welche Zahlweise gilt, entscheidet weiter preiswahl.js - hier wird
   nur gezeigt. Braucht design.js (window.WSD).
   ====================================================================== */
(function () {
'use strict';
var D = window.WSD; if (!D) return;
var $ = D.$, $$ = D.$$, clamp = D.clamp, E = D.E, RM = D.RM;

/* ---------- Umschalter ---------- */
$$('.d-wahl').forEach(function (tg) {
  var ind = document.createElement('span'); ind.className = 'd-wahl-ind'; ind.setAttribute('aria-hidden', 'true');
  tg.insertBefore(ind, tg.firstChild);
  var bs = $$('[data-zahlweise]', tg), L = { x: 0, v: 0 }, R = { x: 0, v: 0 }, tL = 0, tR = 0, raf = 0;
  function an() { return bs.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || bs[0]; }
  function ziel(b) { tL = b.offsetLeft; tR = b.offsetLeft + b.offsetWidth; }
  function feder(s, t, k, d) { var a = (t - s.x) * k - s.v * d; s.v += a; s.x += s.v; }
  function lauf() {
    var vor = tR > R.x ? 1 : -1;
    feder(L, tL, vor > 0 ? .06 : .14, vor > 0 ? .42 : .5);
    feder(R, tR, vor > 0 ? .14 : .06, vor > 0 ? .5 : .42);
    ind.style.left = L.x + 'px'; ind.style.width = Math.max(10, R.x - L.x) + 'px';
    if (Math.abs(L.x - tL) + Math.abs(R.x - tR) + Math.abs(L.v) + Math.abs(R.v) > .2) raf = requestAnimationFrame(lauf);
    else { ind.style.left = tL + 'px'; ind.style.width = (tR - tL) + 'px'; raf = 0; }
  }
  function sofort() { ziel(an()); L.x = tL; R.x = tR; L.v = R.v = 0; ind.style.left = tL + 'px'; ind.style.width = (tR - tL) + 'px'; }
  sofort();
  if (window.MutationObserver) new MutationObserver(function () {
    ziel(an());
    if (RM || !tg.offsetParent) sofort(); else if (!raf) lauf();
  }).observe(tg, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden'] });
  addEventListener('resize', sofort);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sofort);
});

/* ---------- Preis rollt ---------- */
document.addEventListener('ws-zahlweise', function () {
  if (RM) return;
  $$('[data-preis-wert]').forEach(function (b) {
    if (!b.offsetParent) return;
    var t = b.textContent; b.textContent = '';
    t.split('').forEach(function (ch, i) {
      var s = document.createElement('span'); s.className = 'd-ch'; s.textContent = ch; b.appendChild(s);
      D.anim(s, [{ transform: 'translateY(.6em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: i * 45, easing: D.SPRING, fill: 'backwards' });
    });
  });
});

/* ---------- „Relevanz statt Überforderung“: das Alte durchgestrichen ---------- */
$$('.d-statt li').forEach(function (li) {
  var st = $('strong', li); if (!st) return;
  var teile = st.textContent.split(' statt '); if (teile.length !== 2) return;
  var sr = document.createElement('span'); sr.className = 'ws-sr d-sr'; sr.textContent = st.textContent;
  var von = document.createElement('span'); von.className = 'd-statt-von'; von.setAttribute('aria-hidden', 'true'); von.textContent = teile[1];
  var neu = document.createElement('span'); neu.setAttribute('aria-hidden', 'true'); neu.textContent = teile[0];
  st.textContent = ''; st.appendChild(sr); st.appendChild(von); st.appendChild(neu);
});

/* ---------- Ohne Richtung → mit Richtung ---------- */
(function () {
  var cv = $('#d-chaos'); if (!cv || !cv.getContext) return;
  var ctx = cv.getContext('2d'), N = 100, pts = [], dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0;
  var links = $('#d-chaos-l'), rechts = $('#d-chaos-r');
  if (rechts) rechts.textContent = RM ? '' : 'Scroll';
  for (var i = 0; i < N; i++) pts.push({ x: D.rnd(i), y: D.rnd(i + 99), r: D.rnd(i + 7) * 6.28, col: i % 5, row: Math.floor(i / 5), heiss: [17, 23, 41, 52, 58, 76].indexOf(i) > -1 });
  function groesse() { var r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  groesse();
  var letzt = 0, tAmb = 0;
  function zeichnen(p) {
    letzt = p; ctx.clearRect(0, 0, W, H);
    var pad = 34, gw = (W - pad * 2) / 5, gh = (H - pad * 2 - 24) / 20, k = E.io3(p);
    pts.forEach(function (q) {
      var wob = RM ? 0 : Math.sin(tAmb * .0012 + q.r) * 10 * (1 - k);
      var cx = pad + q.x * (W - pad * 2) + wob, cy = pad + q.y * (H - pad * 2 - 24) + (RM ? 0 : Math.cos(tAmb * .001 + q.r) * 8 * (1 - k));
      var gx = pad + q.col * gw + 3, gy = pad + q.row * gh + 2;
      var x = cx + (gx - cx) * k, y = cy + (gy - cy) * k, w = 8 + (gw - 6 - 8) * k, h = 8 + (gh - 4 - 8) * k;
      ctx.fillStyle = q.heiss ? (k > .6 ? '#2EDDA4' : '#8693A5') : (k > .6 ? '#E6EAF0' : '#B4BFCC');
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.min(4, h / 2)); else ctx.rect(x, y, w, h);
      ctx.fill();
    });
    if (links) links.textContent = k > .6 ? 'Mit Richtung' : 'Ohne Richtung';
  }
  addEventListener('resize', function () { groesse(); zeichnen(letzt); });
  if (RM) { zeichnen(1); return; }
  D.scrub($('.d-held'), function (p, r) { zeichnen(clamp(-r.top / (r.height * .5), 0, 1)); });
  var sicht = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { sicht = es[0].isIntersecting; }).observe(cv);
  (function amb(t) { tAmb = t; if (sicht && letzt < .99) zeichnen(letzt); requestAnimationFrame(amb); })(0);
})();

/* ---------- Free · Pro-Abo · Pro-Pass (30.10.2026) ----------
   Die Preise selbst setzt preis-anzeige.js. Hier nur, was es
   zusätzlich braucht: je Weg die Zeile zum Gründerpreis, der
   Monatswert des Passes und beim Klick die passende Zahlweise
   für /pro. Ohne Antwort der Datenbank bleibt es bei den
   regulären Preisen im HTML, und die Zusatzzeilen bleiben leer. */
(function () {
  if (!document.querySelector('.d-t3')) return;
  function euro(cent) { return (cent / 100).toFixed(2).replace('.', ',') + ' €'; }
  var monate = 4;
  var pm = document.querySelector('[data-d-t3-promonat]');
  if (pm) pm.textContent = euro(Math.round(2499 / monate));
  if (window.WS_PREISE_LADEN) window.WS_PREISE_LADEN.then(function (d) {
    if (!d || !d.monat || !d.pass || !d.monat.jetzt_cent || !d.pass.jetzt_cent) return;
    monate = d.pass_monate || 4;
    if (pm) pm.textContent = euro(Math.round(d.pass.jetzt_cent / monate));
    // 31.10.2026: greifbar machen – nur mit Preis aus der Datenbank
    var kino = document.querySelector('[data-d-t3-kino]');
    if (kino && Math.round(d.pass.jetzt_cent / monate) <= 800) kino.hidden = false;
    if (d.gruenderpreis_aktiv !== true) return;
    var n = d.plaetze_gesamt || 50;
    // 02.11.2026: Gründerwoche - der Preis endet am gruender_bis.
    var bis = d.gruender_bis ? ', nur bis ' + d.gruender_bis : '';
    var texte = {
      monat: 'Gründerpreis für die ersten ' + n + ' Konten' + bis + ' – danach ' + euro(d.monat.standard_cent) + ' im Monat.',
      pass: 'Gründerpreis für die ersten ' + n + ' Konten' + bis + ' – danach ' + euro(d.pass.standard_cent) + ' für ' + monate + ' Monate.'
    };
    $$('[data-d-t3-danach]').forEach(function (el) {
      var t = texte[el.getAttribute('data-d-t3-danach')]; if (!t) return;
      el.textContent = t; el.hidden = false;
    });
    var g = document.querySelector('[data-d-t3-gemeinsam]');
    if (g) { g.textContent = 'Abo und Pass teilen sich dieselben ' + n + ' Gründerplätze.'; g.hidden = false; }
  });
  $$('[data-d-zahlweise]').forEach(function (a) {
    a.addEventListener('click', function () {
      try { localStorage.setItem('ws-zahlweise', a.getAttribute('data-d-zahlweise')); } catch (e) {}
    });
  });
})();
})();
