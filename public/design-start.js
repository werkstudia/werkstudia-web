/* ======================================================================
   Werkstudia · Bewegung der Startseite (Design „Wochenplan“)
   ----------------------------------------------------------------------
   Braucht design.js (window.WSD). Ohne fremde Bibliotheken.
   Alles, was hier entsteht, ist Anschauung: Der Text der Seite steht im
   HTML und funktioniert auch ohne dieses Skript.
   Texte, die nur hier vorkommen, gibt es auf Deutsch und Englisch
   (die englische Startseite en.html nutzt dieselbe Datei).
   ====================================================================== */
(function () {
'use strict';
var D = window.WSD; if (!D) return;
var RM = D.RM, $ = D.$, $$ = D.$$, clamp = D.clamp, lerp = D.lerp, E = D.E, wait = D.wait, tween = D.tween, rnd = D.rnd;
var SPRING = D.SPRING, GLIDE = D.GLIDE, DROP = D.DROP;
E.bounce = function (x) { var n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; };
var EN = (document.documentElement.lang || '').indexOf('en') === 0;
var T = EN ? {
  woche: 'Example week', bsp: 'Example', sucht: 'Werkstudia is searching …', tage: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  von: 'of 20 hrs per week', frage: 'How much do you want to work?', grenze: '20 hrs',
  hinweis: 'Werkstudia asks how many hours a week you have – and shows jobs that fit.', nochmal: 'Play again',
  passt: function (n) { return n + ' hrs · fits around your studies'; }, job: 'Working student job', std: ' hrs',
  brett: 'Example week: lectures striped, the working student job in green in the free hours',
  anzeige: 'Job ad', vl: [['Statis\u00adtics II', 'Lecture hall 1'], ['Seminar', 'Mar\u00adketing'], ['Macro\u00adeco\u00adnomics', ''], ['Tuto\u00adrial', 'Statis\u00adtics'], ['Mar\u00adketing', 'Lecture'], ['Tuto\u00adrial', '']]   /* \u00ad: Trennstellen für schmale Zellen am Handy (P4) */,
  kand: [['Sales representative (m/f/d)', ['Full-time', '40 hrs/week'], 'Not a working student job', 0],
         ['Working student (m/f/d) Sales', ['30 hrs/week', 'On site'], 'More hours than you want', 0],
         ['Working student (m/f/d) Online marketing', ['16–18 hrs/week', 'Flexible hours'], 'Fits you', 1]],
  grau: ['Sorting out full-time ads', 'Guessing if the hours work', 'Losing track', 'Forgetting to follow up', 'Puzzling over rejections'],
  deinJob: 'Your working student job', jobKurz: 'Job', legende: 'One square stands for about 25 jobs',
  min: 'minutes', fertig: 'done'
} : {
  woche: 'Beispielwoche', bsp: 'Beispiel', sucht: 'Werkstudia sucht …', tage: ['Mo', 'Di', 'Mi', 'Do', 'Fr'],
  von: 'von 20 Std. pro Woche', frage: 'Wie viel willst du arbeiten?', grenze: '20 Std.',
  hinweis: 'Werkstudia fragt dich, wie viele Stunden du pro Woche hast – und zeigt Stellen, die dazu passen.', nochmal: 'Nochmal abspielen',
  passt: function (n) { return n + ' Std. · passt neben dein Studium'; }, job: 'Werkstudentenjob', std: ' Std.',
  brett: 'Beispielwoche: Vorlesungen gestreift, der Werkstudentenjob in Grün in den freien Stunden',
  anzeige: 'Anzeige', vl: [['Statistik II', 'Hörsaal 1'], ['Seminar', 'Marketing'], ['Makroökonomie', ''], ['Übung', 'Statistik'], ['Marketing', 'Vorlesung'], ['Tutorium', '']],
  kand: [['Vertriebsmitarbeiter (m/w/d)', ['Vollzeit', '40 Std./Woche'], 'Keine Werkstudentenstelle', 0],
         ['Werkstudent (m/w/d) Vertrieb', ['30 Std./Woche', 'Vor Ort'], 'Mehr Stunden, als du willst', 0],
         ['Werkstudent (m/w/d) Online-Marketing', ['16–18 Std./Woche', 'flexible Zeiten'], 'Passt zu dir', 1]],
  grau: ['Vollzeit-Anzeigen aussortieren', 'Raten, ob Stunden passen', 'Überblick verlieren', 'Nachfassen vergessen', 'Rätseln nach Absagen'],
  deinJob: 'Dein Werkstudentenjob', jobKurz: 'Job', legende: 'Ein Feld steht für rund 25 Stellen',
  min: 'Minuten', fertig: 'fertig'
};
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

/* =================================================================
   1  Überschrift: Wörter fallen hinein, „Du suchst.“ wird schmal
   ================================================================= */
(function () {
  var h = $('#d-h1'); if (!h || RM) return;
  var i = 0;
  $$('.d-z1, .d-z2', h).forEach(function (z) {
    var teile = z.textContent.trim().split(/\s+/); z.textContent = '';
    teile.forEach(function (w, k) {
      var s = el('span', 'd-wort'); s.textContent = w; z.appendChild(s);
      if (k < teile.length - 1) z.appendChild(document.createTextNode(' '));
      D.anim(s, [{ transform: 'translateY(-60px) rotate(' + (i % 2 ? 6 : -5) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 820, delay: 120 + i * 90, easing: SPRING, fill: 'backwards' });
      i++;
    });
  });
  var z1 = $('.d-z1', h);
  if (z1) D.anim(z1, [{ fontStretch: '100%' }, { fontStretch: '75%' }], { duration: 1400, delay: 300, easing: GLIDE, fill: 'backwards' });
})();

/* =================================================================
   2  Beispielwoche: Stunden pro Woche und die 20-Stunden-Grenze
      Vorlesungen sind nur Bild - verschieben lässt sich nichts.
   ================================================================= */
(function () {
  var wurzel = $('#d-plan'); if (!wurzel) return;
  var STD = 10;
  wurzel.innerHTML =
    '<div class="d-plan-kopf"><strong>' + T.woche + '</strong><span class="d-chip" id="d-chip"><i></i><span id="d-chip-t">' + T.bsp + '</span></span></div>' +
    '<div class="d-tage-kopf" aria-hidden="true">' + T.tage.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
    '<div class="d-brett" id="d-brett" role="img" aria-label="' + esc(T.brett) + '"><div class="d-zellen" aria-hidden="true"></div><span class="d-scan" aria-hidden="true"></span>' +
    '<div class="d-anz" aria-hidden="true"><span class="d-quelle">' + T.anzeige + '</span><b></b><div class="d-marken"></div><span class="d-stempel"></span></div></div>' +
    '<div class="d-messer"><div class="d-mval"><span id="d-mwert">0</span> <small>' + T.von + '</small></div>' +
    '<div class="d-balken" aria-hidden="true"><i></i><span class="d-grenze"><b>' + T.grenze + '</b></span></div>' +
    '<div class="d-regler"><label for="d-stunden">' + T.frage + '</label><input id="d-stunden" type="range" min="6" max="20" step="1" value="16"></div></div>' +
    '<div class="d-hinweis"><span>' + T.hinweis + '</span><button class="d-nochmal" type="button">' + T.nochmal + '</button></div>';
  var brett = $('#d-brett', wurzel), chip = $('#d-chip', wurzel), chipT = $('#d-chip-t', wurzel);
  var zellen = $('.d-zellen', brett); for (var c = 0; c < 50; c++) zellen.appendChild(document.createElement('i'));
  var VL = [[0, 0, 2], [0, 6, 2], [1, 2, 2], [2, 0, 2], [3, 4, 2], [4, 2, 2]].map(function (x, i) {
    var b = el('div', 'd-blk d-vl', '<b>' + T.vl[i][0] + '</b><small>' + T.vl[i][1] + '</small>'); brett.appendChild(b);
    return { d: x[0], s: x[1], l: x[2], el: b };
  });
  var jobEls = []; for (var j = 0; j < 8; j++) { var b = el('div', 'd-blk d-job'); b.style.opacity = 0; brett.appendChild(b); jobEls.push(b); }
  var ziel = 16, jobs = [];
  function geo() { var r = brett.getBoundingClientRect(); return { cw: r.width / 5, rh: r.height / STD }; }
  function setz(e, d, s, l, g) { g = g || geo(); e.style.left = (d * g.cw + 3) + 'px'; e.style.width = (g.cw - 6) + 'px'; e.style.top = (s * g.rh + 2) + 'px'; e.style.height = (l * g.rh - 4) + 'px'; }
  function frei() {
    var out = [];
    for (var d = 0; d < 5; d++) {
      var bel = []; for (var k = 0; k < STD; k++) bel.push(false);
      VL.forEach(function (L) { if (L.d === d) for (var k = L.s; k < L.s + L.l; k++) bel[k] = true; });
      var s = null;
      for (var k2 = 0; k2 <= STD; k2++) { if (k2 < STD && !bel[k2]) { if (s === null) s = k2; } else if (s !== null) { out.push({ d: d, s: s, l: k2 - s }); s = null; } }
    }
    return out;
  }
  function verteilen(n) {
    var iv = frei().filter(function (x) { return x.l >= 2; }).sort(function (a, b) { return b.l - a.l || a.d - b.d; });
    var rest = n, res = [];
    for (var i = 0; i < iv.length && rest > 0; i++) { var t = Math.min(iv[i].l, rest, 5); if (rest - t === 1 && t > 2) t -= 1; res.push({ d: iv[i].d, s: iv[i].s, l: t }); rest -= t; }
    return res.sort(function (a, b) { return a.d - b.d || a.s - b.s; });
  }
  var mwert = $('#d-mwert', wurzel), mbalken = $('.d-balken i', wurzel);
  function messer(n) { mwert.textContent = n; mbalken.style.width = (n / 25 * 100) + '%'; }
  function summe() { return jobs.reduce(function (a, x) { return a + x.l; }, 0); }
  function zeichnen(art) {
    var neu = verteilen(ziel), g = geo();
    jobEls.forEach(function (e, i) {
      var J = neu[i], war = e.dataset.an === '1';
      if (J) {
        e.innerHTML = i === 0 ? '<b>' + T.jobKurz + '</b><small>' + J.l + T.std + '</small>' : '<b>' + T.jobKurz + '</b>' + (J.l >= 3 ? '<small>' + J.l + T.std + '</small>' : '');
        if (!war || art === 'intro') {
          setz(e, J.d, J.s, J.l, g); e.style.opacity = 1; e.dataset.an = '1';
          D.anim(e, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 620, delay: (art === 'intro' ? i * 120 : 0), easing: SPRING, fill: 'backwards' });
          if (!RM) setTimeout(function () { e.classList.remove('rastet'); void e.offsetWidth; e.classList.add('rastet'); }, (art === 'intro' ? i * 120 : 0) + 500);
        } else {
          var von = { l: e.offsetLeft, t: e.offsetTop, h: e.offsetHeight };
          setz(e, J.d, J.s, J.l, g);
          D.anim(e, [{ transformOrigin: 'top left', transform: 'translate(' + (von.l - e.offsetLeft) + 'px,' + (von.t - e.offsetTop) + 'px) scaleY(' + (von.h / Math.max(1, e.offsetHeight)) + ')' }, { transformOrigin: 'top left', transform: 'none' }], { duration: 620, easing: SPRING });
        }
      } else if (war) {
        e.dataset.an = '0';
        if (RM) e.style.opacity = 0;
        else e.animate([{ transform: 'scaleY(1)', opacity: 1 }, { transform: 'scaleY(0)', opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).finished.then(function () { e.style.opacity = 0; e.getAnimations().forEach(function (a) { a.cancel(); }); });
      }
    });
    jobs = neu; messer(summe());
    chip.className = 'd-chip ist-ok'; chipT.textContent = T.passt(summe());
  }
  function anordnen() { var g = geo(); VL.forEach(function (L) { setz(L.el, L.d, L.s, L.l, g); }); jobEls.forEach(function (e, i) { if (jobs[i]) setz(e, jobs[i].d, jobs[i].s, jobs[i].l, g); }); }
  addEventListener('resize', function () { if (brett.offsetParent) anordnen(); });
  var regler = $('#d-stunden', wurzel), bereit = false, laeuft = false;
  regler.addEventListener('input', function () { ziel = +regler.value; if (bereit) zeichnen('zieh'); });
  var anz = $('.d-anz', brett), stempel = $('.d-stempel', brett);
  async function intro() {
    if (laeuft) return; laeuft = true; bereit = false;
    jobEls.forEach(function (e) { e.dataset.an = '0'; e.style.opacity = 0; if (e.getAnimations) e.getAnimations().forEach(function (a) { a.cancel(); }); });
    jobs = []; messer(0); chip.className = 'd-chip'; chipT.textContent = T.bsp; anordnen();
    if (RM) { zeichnen('intro'); bereit = true; laeuft = false; return; }
    $$('i', zellen).forEach(function (c, i) { var r = Math.floor(i / 5), col = i % 5; c.animate([{ opacity: 0 }, { opacity: .22 }, { opacity: 0 }], { duration: 700, delay: (r + col) * 45, easing: 'ease-out' }); });
    VL.forEach(function (L, i) { L.el.animate([{ transform: 'translateY(-180px) rotate(' + (i % 2 ? 9 : -8) + 'deg)', opacity: 0 }, { transform: 'translateY(6px) rotate(0)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 760, delay: 350 + i * 110, easing: DROP, fill: 'backwards' }); });
    setTimeout(function () { brett.animate([{ transform: 'none' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 180 }); }, 1300);
    await wait(1500);
    chip.className = 'd-chip ist-live'; chipT.textContent = T.sucht;
    for (var i = 0; i < T.kand.length; i++) {
      var K = T.kand[i];
      $('b', anz).textContent = K[0];
      $('.d-marken', anz).innerHTML = K[1].map(function (x) { return '<span>' + x + '</span>'; }).join('');
      stempel.textContent = K[2]; stempel.className = 'd-stempel ' + (K[3] ? 'ja' : 'nein');
      await anz.animate([{ transform: 'translate(40%,-50%) rotate(4deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(-1deg)', opacity: 1 }], { duration: 560, easing: SPRING, fill: 'forwards' }).finished;
      await wait(250);
      stempel.animate([{ transform: 'rotate(6deg) scale(2.2)', opacity: 0 }, { transform: 'rotate(6deg) scale(1)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.7,.5,1)', fill: 'forwards' });
      if (!K[3]) anz.animate([{ marginLeft: '0px' }, { marginLeft: '-8px' }, { marginLeft: '7px' }, { marginLeft: '-4px' }, { marginLeft: '0px' }], { duration: 360, delay: 260 });
      await wait(1050);
      if (!K[3]) {
        await anz.animate([{ transform: 'translate(-50%,-50%) rotate(-1deg)', opacity: 1 }, { transform: 'translate(30%,40%) rotate(22deg)', opacity: 0 }], { duration: 520, easing: DROP, fill: 'forwards' }).finished;
      } else {
        $('.d-scan', brett).animate([{ left: '0%', opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .9 }, { left: '100%', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.6,0,.4,1)' });
        anz.animate([{ transform: 'translate(-50%,-50%) rotate(-1deg)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }], { duration: 520, delay: 300, easing: DROP, fill: 'forwards' });
        await wait(650);
        zeichnen('intro');
        stempel.style.opacity = 0;
      }
    }
    await wait(600);
    bereit = true; laeuft = false;
    //  Der Regler zuckt einmal: Hier kannst du drehen.
    regler.animate([{ transform: 'none' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 700, delay: 300, easing: 'ease-in-out' });
  }
  $('.d-nochmal', wurzel).addEventListener('click', intro);
  var los = function () { anordnen(); intro(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(los); else los();
})();

/* =================================================================
   3  Bestand: Städte als Reihen aus Feldern (ein Feld ~ 25 Stellen)
      bestand.js schreibt die Liste später neu - dann neu zeichnen.
   ================================================================= */
(function () {
  var liste = $('[data-bestand-staedte]'); if (!liste) return;
  var gezeigt = false;
  function zahl(t) { var m = String(t).replace(/[.,]/g, '').match(/\d+/); return m ? +m[0] : 0; }
  function zeichne() {
    $$('li', liste).forEach(function (li) {
      var tag = li.classList.contains('ws-tag') ? li : $('.ws-tag', li);
      if (!tag || $('.d-ortfelder', tag)) return;
      var nr = tag.querySelector('span:last-of-type'); if (!nr) return;
      //  Name in einen eigenen Teil, damit das Raster passt
      var name = el('span', 'd-ortname');
      while (tag.firstChild && tag.firstChild !== nr) name.appendChild(tag.firstChild);
      tag.insertBefore(name, nr);
      var n = Math.max(1, Math.min(18, Math.round(zahl(nr.textContent) / 25)));
      var f = el('span', 'd-ortfelder'); f.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < n; i++) f.appendChild(document.createElement('i'));
      tag.insertBefore(f, nr);
    });
    if (gezeigt) zeigen();
  }
  function zeigen() {
    gezeigt = true;
    $$('li', liste).forEach(function (li, r) {
      $$('.d-ortfelder i', li).forEach(function (c, k) {
        if (c._da) return; c._da = 1;
        D.anim(c, [{ transform: 'translateY(-30px) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: r * 55 + k * 28, easing: SPRING, fill: 'backwards' });
      });
    });
    $$('[data-bestand-bereiche] .ws-tag').forEach(function (s, i) {
      if (s._da) return; s._da = 1;
      D.anim(s, [{ transform: 'translateY(-24px) rotate(' + (i % 2 ? 4 : -4) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, delay: 300 + i * 70, easing: SPRING, fill: 'backwards' });
    });
  }
  zeichne();
  var leg = el('p', 'd-legende', '<i></i>' + T.legende); leg.setAttribute('aria-hidden', 'true');
  liste.parentNode.insertBefore(leg, liste.nextSibling);
  if (window.MutationObserver) new MutationObserver(function () { zeichne(); }).observe(liste, { childList: true });
  if (window.MutationObserver) { var b = $('[data-bestand-bereiche]'); if (b) new MutationObserver(function () { if (gezeigt) zeigen(); }).observe(b, { childList: true }); }
  D.sichtbar(liste, zeigen);
})();

/* =================================================================
   4  Szene: Die Suche füllt die Woche, Werkstudia räumt auf
   ================================================================= */
(function () {
  var szene = $('#suchen'), tafel = $('#d-tafel'), strahl = $('#d-strahl'); if (!szene || !tafel) return;
  var gruende = $$('.d-gruende li', szene);
  $('.d-tage', szene).innerHTML = T.tage.map(function (t) { return '<span>' + t + '</span>'; }).join('');
  var PL = [[0, 0, 2], [1, 2, 2], [2, 0, 2], [3, 4, 2], [4, 2, 2]];
  var PLt = [T.vl[0][0], T.vl[2][0], T.vl[3][0], T.vl[4][0], T.vl[5][0]];
  var G = T.grau;
  var PG = [[0, 7, 3, G[0]], [1, 7, 3, ''], [2, 6, 4, G[2]], [3, 8, 2, ''], [4, 7, 3, G[4]], [0, 4, 3, ''], [1, 4, 3, G[1]], [2, 2, 4, ''], [3, 6, 2, G[3]], [4, 4, 3, ''],
    [0, 2, 2, ''], [1, 0, 2, ''], [3, 2, 2, ''], [4, 0, 2, ''], [3, 0, 2, ''], [0, -2, 2, ''], [2, -2, 2, ''], [4, -2, 2, ''], [1, -3, 3, ''], [3, -3, 3, ''], [0, -5, 3, ''], [2, -4, 2, ''], [4, -4, 2, '']];
  var PJ = [[1, 5, 4, T.deinJob], [3, 0, 4, T.jobKurz], [4, 5, 4, T.jobKurz]];
  var pEls = [], gEls = [], jEls = [], teile = [];
  PL.forEach(function (x, i) { var e = el('div', 'd-pb vl'); e.textContent = PLt[i]; e._d = x; tafel.appendChild(e); pEls.push(e); });
  PG.forEach(function (x, i) {
    var e = el('div', 'd-pb grau'); e.textContent = x[3]; e._d = x; tafel.appendChild(e); gEls.push(e);
    var ps = []; for (var k = 0; k < 7; k++) { var p = el('i', 'd-pt'); tafel.appendChild(p); ps.push({ el: p, a: rnd(i * 7 + k) * Math.PI * 2, r: 40 + rnd(i * 13 + k) * 90, rot: (rnd(i + k * 3) - .5) * 540 }); }
    teile.push(ps);
  });
  PJ.forEach(function (x) { var e = el('div', 'd-pb gruen'); e.textContent = x[3]; e._d = x; tafel.appendChild(e); jEls.push(e); });
  var reihe = gEls.map(function (e, i) { return i; }).sort(function (a, b) { return PG[b][1] - PG[a][1]; });
  var g = {};
  function lage() {
    var schmal = innerWidth < 900;
    var zeile = clamp(Math.round(innerHeight * (schmal ? .032 : .044)), 20, 40); tafel.style.setProperty('--pzeile', zeile + 'px');
    var r = tafel.getBoundingClientRect(); g = { cw: r.width / 5, rh: zeile, w: r.width };
    gEls.forEach(function (e) { e.hidden = schmal && e._d[1] <= -3; });
    pEls.concat(gEls, jEls).forEach(function (e) { var x = e._d; e.style.left = (x[0] * g.cw + 3) + 'px'; e.style.width = (g.cw - 6) + 'px'; e.style.top = (x[1] * g.rh + 2) + 'px'; e.style.height = (x[2] * g.rh - 4) + 'px'; });
    teile.forEach(function (ps, i) { var x = PG[i]; ps.forEach(function (p) { p.el.style.left = (x[0] * g.cw + g.cw / 2) + 'px'; p.el.style.top = ((x[1] + x[2] / 2) * g.rh) + 'px'; }); });
  }
  var akt = -1;
  function grund(n) { if (n === akt) return; akt = n; gruende.forEach(function (li, i) { li.classList.toggle('ist-an', i === n); }); }
  function schritt(p) {
    reihe.forEach(function (gi, k) {
      var e = gEls[gi], t0 = .04 + k * (.36 / reihe.length), t = clamp((p - t0) / .07, 0, 1);
      var fall = (1 - E.bounce(t)) * -(innerHeight * .9);
      var x = PG[gi], cx = x[0] * g.cw + g.cw / 2;
      var sx = (p - .5) / .28 * g.w, c = clamp((sx - cx) / (g.cw * .6), 0, 1);
      e.style.opacity = t > 0 ? (1 - c) : 0;
      e.style.transform = 'translateY(' + fall + 'px) scale(' + (1 - c * .6) + ') rotate(' + (c * (rnd(gi) - .5) * 30) + 'deg)';
      teile[gi].forEach(function (pt) {
        var k2 = clamp((sx - cx) / (g.cw * 1.4), 0, 1), an = c > 0 && k2 < 1;
        pt.el.style.opacity = an ? (1 - k2) : 0;
        pt.el.style.transform = 'translate(' + (Math.cos(pt.a) * pt.r * E.o3(k2)) + 'px,' + (Math.sin(pt.a) * pt.r * E.o3(k2) + k2 * k2 * 60) + 'px) rotate(' + pt.rot * k2 + 'deg)';
      });
    });
    var sw = clamp((p - .5) / .28, 0, 1); strahl.style.left = (sw * 100) + '%'; strahl.style.opacity = (p > .48 && p < .8) ? 1 : 0;
    jEls.forEach(function (e, i) { var t = clamp((p - .8 - i * .035) / .08, 0, 1); e.style.opacity = t > 0 ? 1 : 0; e.style.transform = 'scaleY(' + E.back(t) + ')'; });
    grund(p < .16 ? 0 : p < .32 ? 1 : 2);
  }
  lage(); addEventListener('resize', function () { lage(); D.tick(); });
  if (RM) { gEls.forEach(function (e) { e.style.opacity = 0; }); jEls.forEach(function (e) { e.style.opacity = 1; }); gruende.forEach(function (li) { li.classList.add('ist-an'); }); return; }
  D.scrub(szene, function (p) { schritt(p); }, 'klebt');
})();

/* =================================================================
   5  Durchstreichen: alt wird durchgestrichen, neu markiert
   ================================================================= */
//  Der Strich läuft durch jede Zeile des alten Satzes, nicht als ein
//  Strich über den ganzen Block (am Handy brach der Satz um, 30.10.2026).
$$('.d-alt').forEach(function (el) {
  if (el.querySelector('.d-strich')) return;
  var s = document.createElement('span'); s.className = 'd-strich';
  while (el.firstChild) s.appendChild(el.firstChild);
  el.appendChild(s);
});
$$('.d-tausch-liste li').forEach(function (li) { D.sichtbar(li, function () { li.classList.add('ist-an'); }); });
if (RM || !('IntersectionObserver' in window)) $$('.d-tausch-liste li').forEach(function (li) { li.classList.add('ist-an'); });

/* =================================================================
   6  Ablauf: Stoppuhr läuft mit dem Scrollen
   ================================================================= */
(function () {
  var uhr = $('#d-uhr'), ab = $('#d-ablauf'); if (!uhr || !ab) return;
  var striche = '';
  for (var t = 0; t < 24; t++) { var a = t / 24 * Math.PI * 2; striche += '<line x1="' + (100 + Math.cos(a) * 96).toFixed(1) + '" y1="' + (100 + Math.sin(a) * 96).toFixed(1) + '" x2="' + (100 + Math.cos(a) * (t % 6 ? 92 : 88)).toFixed(1) + '" y2="' + (100 + Math.sin(a) * (t % 6 ? 92 : 88)).toFixed(1) + '"/>'; }
  uhr.innerHTML = '<svg viewBox="0 0 200 200">' + striche + '<circle class="bg" cx="100" cy="100" r="82"/><circle class="fg" cx="100" cy="100" r="82" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg><div class="d-uhr-lesen"><div><b>0:00</b><small>' + T.min + '</small></div></div>';
  var ring = $('.fg', uhr), b = $('b', uhr), small = $('small', uhr), zeilen = $$('#d-zeilen li');
  function zeig(p) {
    ring.style.strokeDashoffset = String(1 - p);
    var s = Math.round(p * 120); b.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
    small.textContent = p >= 1 ? T.fertig : T.min;
    var a2 = p < .5 ? 0 : p < .98 ? 1 : 2; zeilen.forEach(function (li, i) { li.classList.toggle('ist-an', i <= a2); });
  }
  if (RM) { zeig(1); return; }
  D.scrub(ab, function (p, r) { zeig(clamp((innerHeight * .78 - r.top) / (r.height * .95), 0, 1)); });
})();

/* =================================================================
   7  Zitat: Wort für Wort dunkler beim Lesen
   ================================================================= */
(function () {
  var q = $('#d-zitat'); if (!q || RM) return;
  var worte = [];
  $$('p', q).forEach(function (p) {
    var w = p.textContent.trim().split(/\s+/); p.textContent = '';
    w.forEach(function (x, i) { var s = el('span', 'd-q'); s.textContent = x; p.appendChild(s); if (i < w.length - 1) p.appendChild(document.createTextNode(' ')); worte.push(s); });
  });
  D.scrub(q, function (p0, r) {
    var p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35), 0, 1), n = worte.length;
    worte.forEach(function (s, i) { s.style.opacity = (.34 + .66 * clamp(p * n * 1.15 - i, 0, 1)).toFixed(2); });  // 966: noch nicht gelesene Wörter lesbar (vorher .16)
  });
})();

/* =================================================================
   8  Lebender Nachbau der App am Computer
   ================================================================= */
(function () {
  var platz = $('#d-cast'); if (!platz) return;
  /*  Seit 01.11.2026 (Analyse Punkt 3): Am Handy war der verkleinerte
      Computer-Nachbau abgeschnitten und unlesbar. Dort läuft stattdessen
      der Handy-Film (film-suche, derselbe wie auf /studenten) - er zeigt
      die echte App im Handy-Format. Geladen wird er nur am Handy.
      Zurück: diesen Block und #d-film-handy in index.html löschen.  */
  if (window.matchMedia && matchMedia('(max-width:760px)').matches) {
    var handy = $('#d-film-handy'), pc = platz.closest('.d-film-pc');
    if (handy) {
      handy.style.display = 'block';
      handy.querySelector('iframe').src = '/film-suche';
      if (pc) pc.style.display = 'none';
      return;
    }
  }
  var CAST_HTML="<div class=\"sc-browser\" id=\"sc-browserWrap\" aria-hidden=\"true\"><div class=\"sc-bw-bar\"><span class=\"sc-bw-dots\"><i></i><i></i><i></i></span><span class=\"sc-bw-addr\"><svg width=\"11\" height=\"12\" viewBox=\"0 0 11 12\" aria-hidden=\"true\"><rect x=\"1\" y=\"5\" width=\"9\" height=\"6.5\" rx=\"1.5\" fill=\"#7b939b\"/><path d=\"M3 5V3.6a2.5 2.5 0 0 1 5 0V5\" fill=\"none\" stroke=\"#7b939b\" stroke-width=\"1.4\"/></svg><span>werkstudia.de/<b id=\"sc-addr\">stellen</b></span></span><span style=\"width:47px\"></span></div><div class=\"sc-bw-screen\" id=\"sc-bwScreen\"><div class=\"sc-scaler\"><div class=\"sc-cam\" id=\"sc-cam\"><div class=\"sc-app\" id=\"sc-app\"><header class=\"sc-wbar\"><nav><a id=\"sc-nUe\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z\"/></svg>Übersicht</a><a id=\"sc-nSt\" class=\"sc-on\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"m20 20-4.2-4.2\"/></svg>Stellen</a><a id=\"sc-nBew\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2.5\"/><path d=\"M3 9h18M8 13.5h8M8 16.5h5\"/></svg>Bewerbungen</a><a><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3h8l4 4v14H6z\"/><path d=\"M14 3v4h4M9 12h6M9 15.5h6M9 9h2\"/></svg>Unterlagen</a></nav><span class=\"sc-lg\"><img src=\"/logo.png\" alt=\"\"><span class=\"sc-pb\">Pro</span></span><nav class=\"r\"><a><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"8.5\" r=\"4\"/><path d=\"M4 20.5c1.4-3.8 4.4-5.5 8-5.5s6.6 1.7 8 5.5\"/></svg>Konto</a></nav></header><div class=\"sc-view\"><div class=\"sc-page\" id=\"sc-pgStellen\"><div class=\"sc-scroll\" id=\"sc-scStellen\"><div class=\"sc-ph\"><span class=\"sc-kick\">Stellen</span><h4>Werkstudentenstellen, <span>sortiert nach dir.</span></h4><p>Werkstudentenstellen – mit den Stunden pro Woche gleich sichtbar, damit du nicht erst die halbe Ausschreibung lesen musst.</p></div><div class=\"sc-pc\"><div class=\"sc-filters\"><span class=\"sc-fld sc-wide\">Suchbegriff</span><span class=\"sc-fld\">Heilbronn</span><span class=\"sc-fld sc-sel\">+ 25 km</span><span class=\"sc-fld sc-sel\" id=\"sc-selStd\">Stunden: alle</span><span class=\"sc-fld sc-sel\">Bereich: alle</span><span class=\"sc-fld sc-reset\">Filter zurücksetzen</span><div class=\"sc-dd\" id=\"sc-dd\"><span>Stunden: alle</span><span>ich habe 10 h</span><span id=\"sc-opt15\">ich habe 15 h</span><span>ich habe 20 h</span></div></div><div id=\"sc-list\"><article class=\"sc-ws-job\" id=\"sc-job1\"><div><p class=\"sc-neu-dir\">Neu für dich</p><h5 id=\"sc-job1t\">Werkstudent Softwareentwicklung</h5><p class=\"sc-firma\"><strong>Ein mittelständisches IT-Unternehmen</strong></p><ul class=\"sc-tags\"><li><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z\"/><circle cx=\"12\" cy=\"9.5\" r=\"2.5\"/></svg>Heilbronn</li><li><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7.5V12l3 2\"/></svg>15 h/Woche</li><li><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20.5V5.5l8-2.5v17.5M12 9h8v11.5M7.5 8.5h1M7.5 12h1M7.5 15.5h1M15.5 12.5h1M15.5 16h1M3 20.5h18\"/></svg>Hybrid</li><li>Softwareentwicklung</li></ul><div class=\"sc-ws-passung\" id=\"sc-job1p\"><div class=\"sc-kopf\"><span class=\"sc-zahl\">100 %</span><span class=\"sc-wort\">passt sehr gut</span></div><div class=\"sc-balken\"><span style=\"width:100%\"></span></div><p class=\"sc-gr\">Heilbronn · 15 h passen in deine Woche · Softwareentwicklung</p></div></div><div class=\"sc-side\"><span class=\"sc-merk\" id=\"sc-job1m\"><svg class=\"sc-stern\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linejoin=\"round\"><path d=\"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z\"/></svg></span><span class=\"sc-datum\">heute</span></div></article><article class=\"sc-ws-job\"><div><h5>Werkstudent Online-Marketing</h5><p class=\"sc-firma\"><strong>Eine Agentur aus der Region</strong></p><ul class=\"sc-tags\"><li><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z\"/><circle cx=\"12\" cy=\"9.5\" r=\"2.5\"/></svg>Stuttgart</li><li><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7.5V12l3 2\"/></svg>12 h/Woche</li><li><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20.5V5.5l8-2.5v17.5M12 9h8v11.5M7.5 8.5h1M7.5 12h1M7.5 15.5h1M15.5 12.5h1M15.5 16h1M3 20.5h18\"/></svg>Remote</li><li>Marketing</li></ul><div class=\"sc-ws-passung\"><div class=\"sc-kopf\"><span class=\"sc-zahl\">72 %</span><span class=\"sc-wort\">passt gut</span></div><div class=\"sc-balken\"><span style=\"width:72%\"></span></div><p class=\"sc-gr\">12 h passen in deine Woche · Marketing · Remote</p></div></div><div class=\"sc-side\"><span class=\"sc-merk\"><svg class=\"sc-stern\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linejoin=\"round\"><path d=\"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z\"/></svg></span><span class=\"sc-datum\">gestern</span></div></article><article class=\"sc-ws-job\"><div><h5>Werkstudent Controlling</h5><p class=\"sc-firma\"><strong>Ein Industrieunternehmen</strong></p><ul class=\"sc-tags\"><li><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z\"/><circle cx=\"12\" cy=\"9.5\" r=\"2.5\"/></svg>Heilbronn</li><li class=\"sc-unklar\"><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7.5V12l3 2\"/></svg>ohne Angabe · beim Bewerben erfragen</li><li><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20.5V5.5l8-2.5v17.5M12 9h8v11.5M7.5 8.5h1M7.5 12h1M7.5 15.5h1M15.5 12.5h1M15.5 16h1M3 20.5h18\"/></svg>Vor Ort</li><li>Finanzen und Controlling</li></ul></div><div class=\"sc-side\"><span class=\"sc-merk\"><svg class=\"sc-stern\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linejoin=\"round\"><path d=\"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z\"/></svg></span></div></article></div></div></div></div><div class=\"sc-page\" id=\"sc-pgStelle\" hidden><div class=\"sc-scroll\" id=\"sc-scStelle\"><div class=\"sc-ph\"><span class=\"sc-kick\">Werkstudentenstelle</span><h4>Werkstudent Softwareentwicklung</h4><p>Ein mittelständisches IT-Unternehmen · Heilbronn</p></div><div class=\"sc-pc sc-det\"><div><div class=\"sc-ws-passung\" style=\"margin-top:0\"><div class=\"sc-kopf\"><span class=\"sc-zahl\">100 %</span><span class=\"sc-wort\">passt sehr gut</span></div><div class=\"sc-balken\"><span style=\"width:100%\"></span></div><p class=\"sc-gr\">Heilbronn · 15 h passen in deine Woche · Softwareentwicklung</p></div><h6>Die Stelle</h6><p class=\"sc-txt\">Du arbeitest im Entwicklungsteam an internen Webanwendungen mit, schreibst Tests und übernimmst kleinere Aufgaben eigenständig. Die Arbeitszeit sprichst du mit dem Team rund um deine Vorlesungen ab.</p><h6>Gesucht wird</h6><ul class=\"sc-tags\"><li>JavaScript</li><li>SQL</li><li>Git</li><li>Teamfähigkeit</li></ul><div class=\"sc-weg\"><p class=\"sc-eb\">Dein Arbeitsweg</p><p>Die Stelle ist direkt in Heilbronn. Hybrid: Den Weg hast du nur an den Bürotagen.</p><div class=\"sc-weg-kn\"><span>Bus &amp; Bahn</span><span>Fahrrad</span><span>Auto</span></div></div></div><aside><div class=\"sc-fakten\"><div><span>Stunden pro Woche</span><b>15 h</b></div><div><span>Arbeitsmodell</span><b>Hybrid</b></div><div><span>Ort</span><b>Heilbronn</b></div><div><span>Bereich</span><b>Softwareentwicklung</b></div></div><div class=\"sc-sw\" id=\"sc-sw\"><strong>Stunden-Wächter</strong><p>Mit deinen 5 Stunden bei Café am Ring wären es 20 Stunden – das passt auch in die Vorlesungszeit.</p><span>Meine Jobs</span></div><div class=\"sc-problock\" id=\"sc-pb1\"><div class=\"sc-pk\"><span class=\"sc-pz\">Pro</span>Lohnt sich die Bewerbung?<span class=\"sc-pf\" id=\"sc-pb1f\">▾</span></div><div class=\"sc-pi\"><p class=\"sc-urteil\" id=\"sc-urteil\">Ja, das lohnt sich.</p><p class=\"sc-satz\">Die wichtigen Punkte passen. Hier lohnt sich ein sorgfältiges Anschreiben.</p><p class=\"sc-etitel\">Was für dich spricht</p><p class=\"sc-hinw\">15 h passen in deine Woche</p><p class=\"sc-hinw\">Dein Studium passt genau – nenn es gleich im ersten Satz.</p></div></div><div class=\"sc-problock\" id=\"sc-pb2\"><div class=\"sc-pk\"><span class=\"sc-pz\">Pro</span>Passt dein Lebenslauf?<span class=\"sc-pf\" id=\"sc-pb2f\">▾</span></div><div class=\"sc-pi\"><p class=\"sc-urteil\" id=\"sc-ll\">2 von 3 Anforderungen stehen in deinem Lebenslauf.</p><p class=\"sc-etitel\">Steht in deinem Lebenslauf</p><p class=\"sc-hinw\"><b>JavaScript</b> – bei Fähigkeiten</p><p class=\"sc-hinw\"><b>SQL</b> – bei Erfahrung: Werkstudent IT-Support</p><p class=\"sc-etitel\">Fehlt in deinem Lebenslauf</p><p class=\"sc-hinw sc-fehlt\"><b>Git</b> – kannst du es? Dann eintragen, bevor du dich bewirbst.</p></div></div><span class=\"sc-wsbtn sc-primary\" id=\"sc-bewerben\">Zur Bewerbung</span><span class=\"sc-wsbtn sc-quiet\"><svg class=\"sc-stern\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linejoin=\"round\"><path d=\"M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z\"/></svg>Gemerkt</span><span class=\"sc-wsbtn sc-quiet\"><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7 17L17 7M9 7h8v8\"/></svg>Stelle teilen</span><p class=\"sc-quelle\">Wenn du auf „Zur Bewerbung\" klickst, legen wir die Stelle in deine Liste. Ob du dich dort wirklich beworben hast, fragen wir dich danach – raten wollen wir das nicht.</p></aside></div></div></div><div class=\"sc-page\" id=\"sc-pgBew\" hidden><div class=\"sc-scroll\" id=\"sc-scBew\"><div class=\"sc-ph\"><span class=\"sc-kick\">Deine Bewerbungen</span><h4>Alles, woran du <span>gerade dran bist.</span></h4><p id=\"sc-lage\">1 Bewerbung läuft · bei 1 fehlt uns deine Antwort · 2 Einträge insgesamt</p></div><div class=\"sc-pc\"><div class=\"sc-chips\"><span class=\"sc-on\">Alle <em>2</em></span><span id=\"sc-chipFrage\">Offene Frage <em>1</em></span><span>Beworben <em id=\"sc-chipBewN\">1</em></span></div><div class=\"sc-tbl\"><table><thead><tr><th>Stelle</th><th>Bereich</th><th>Status</th><th>Seit</th><th style=\"text-align:right\">Nächster Schritt</th></tr></thead><tbody><tr id=\"sc-row1\"><td><span class=\"sc-tt\">Werkstudent Softwareentwicklung</span><span class=\"sc-tf\">Ein mittelständisches IT-Unternehmen · Heilbronn</span></td><td>Softwareentwicklung</td><td id=\"sc-row1s\"><span class=\"sc-ws-status sc-st-unklar\" id=\"sc-row1pill\">Offene Frage</span><div class=\"sc-offen-text\" id=\"sc-row1q\">Hast du dich beworben?</div></td><td>29.10.</td><td><div class=\"sc-akt\" id=\"sc-row1akt\"></div></td></tr><tr><td><span class=\"sc-tt\">Werkstudent Online-Marketing</span><span class=\"sc-tf\">Eine Agentur aus der Region · Stuttgart</span></td><td>Marketing</td><td><span class=\"sc-ws-status sc-st-beworben\">Beworben</span></td><td>24.10.</td><td><div class=\"sc-akt\"><span><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"5\" width=\"16\" height=\"15\" rx=\"2\"/><path d=\"M4 10h16M9 3v4M15 3v4\"/></svg></span><span><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20h4L19 9l-4-4L4 16z\"/><path d=\"M13.5 6.5l4 4\"/></svg></span><span>→ Nachgefasst</span><span>→ Gespräch</span><span class=\"sc-ende\">Absage</span><span>✕</span></div></td></tr></tbody></table></div></div></div></div></div><div class=\"sc-flash\" id=\"sc-flash\"></div><div class=\"sc-dlg-back\" id=\"sc-dlgBack\"></div><div class=\"sc-dlg\" id=\"sc-dlg\"><p class=\"sc-eb\">Kurze Rückfrage</p><h6>Hast du dich beworben?</h6><p class=\"sc-fs\">Werkstudent Softwareentwicklung</p><p>Wir haben dich zu diesem Arbeitgeber weitergeleitet – aber was du auf seiner Seite gemacht hast, sehen wir nicht. Sag es uns einmal, dann stimmt deine Übersicht.</p><div class=\"sc-kn\"><span class=\"sc-wsbtn sc-primary\" id=\"sc-ja\">Ja, abgeschickt</span><span class=\"sc-wsbtn sc-quiet\">Nein, doch nicht</span></div><p class=\"sc-sp\">Später entscheiden</p></div><div class=\"sc-dlg sc-prep\" id=\"sc-prep\"><p class=\"sc-eb\">Gespräch vorbereiten</p><h6>Do, 10:00 · Ein mittelständisches IT-Unternehmen</h6><div class=\"sc-reiter\"><span>Termin</span><span>Fragen</span><span class=\"sc-on\">Checkliste</span></div><ul class=\"sc-liste\"><li><i></i>Die Anzeige noch einmal lesen und markieren, was gesucht wird</li><li><i></i>Immatrikulationsbescheinigung bereitlegen</li><li><i></i>Stundenplan fürs Semester parat haben</li><li><i></i>Vor Ort: Weg prüfen und Puffer einplanen</li></ul><div class=\"sc-weg-zeile\"><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z\"/><circle cx=\"12\" cy=\"9.5\" r=\"2.5\"/></svg><span><b>Dein Arbeitsweg</b> · direkt in Heilbronn</span><span class=\"sc-route\">Route öffnen</span></div><span class=\"sc-wsbtn sc-primary\" id=\"sc-kalender\"><svg class=\"sc-ic\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4\" y=\"5\" width=\"16\" height=\"15\" rx=\"2\"/><path d=\"M4 10h16M9 3v4M15 3v4\"/></svg>Termin in den Kalender</span></div><div class=\"sc-skip\" id=\"sc-skip\"><div>7 Tage später<small>Noch keine Antwort vom Arbeitgeber</small></div></div></div><span class=\"sc-ripple\" id=\"sc-ripple\"></span><svg class=\"sc-cursor\" id=\"sc-cursor\" viewBox=\"0 0 26 26\"><path d=\"M4 2.5 21 12.2l-7.6 1.7 4.3 8.2-3.3 1.6-4.2-8.2L4.5 21z\" fill=\"#fff\" stroke=\"#06151d\" stroke-width=\"1.6\" stroke-linejoin=\"round\"/></svg></div></div></div>";
  platz.innerHTML = CAST_HTML;
/* =================================================================
   SCREENCAST: lebender Nachbau der App am Computer
   ================================================================= */
var FPS=30, F=function(n){return n*1000/FPS;};
var cam=$('#sc-cam'), cursor=$('#sc-cursor'), ripple=$('#sc-ripple'), app=$('#sc-app'), addr=$('#sc-addr');
var W=1280,H=760, camS=1, camX=0, camY=0, cur={x:900,y:600}, base=1, screenK=1;
function fit(){var bw=$('#sc-browserWrap');screenK=bw.clientWidth/W;bw.style.setProperty('--k',screenK.toFixed(4));base=screenK<.5?1.75:(screenK<.75?1.3:1);}
fit(); window.addEventListener('resize',function(){fit();follow(true);});
function applyCam(){cam.style.transform='translate('+camX+'px,'+camY+'px) scale('+camS+')';}
function setCursor(){cursor.style.transform='translate('+(cur.x-4)+'px,'+(cur.y-3)+'px)';}
function ptOf(el,ax,ay){var cr=cam.getBoundingClientRect(),er=el.getBoundingClientRect();var k=cr.width/W;return {x:(er.left-cr.left+er.width*(ax==null?.5:ax))/k, y:(er.top-cr.top+er.height*(ay==null?.5:ay))/k};}
function camFor(p,s){return {x:clamp(W/2-p.x*s,W-W*s,0), y:clamp(H/2-p.y*s,H-H*s,0)};}
var detail=false;
function follow(snap){ // auf kleinen Bildschirmen folgt die Kamera dem Zeiger
  if(detail) return;
  if(base<=1){ if(snap){camS=1;camX=0;camY=0;applyCam();} return; }
  var t=camFor(cur,base);
  if(snap){camS=base;camX=t.x;camY=t.y;} else {camS=lerp(camS,base,.2);camX=lerp(camX,t.x,.12);camY=lerp(camY,t.y,.12);}
  applyCam();
}
async function moveTo(el,frames,ax,ay){
  var to=ptOf(el,ax,ay), fr={x:cur.x,y:cur.y};
  var dx=to.x-fr.x, dy=to.y-fr.y, len=Math.hypot(dx,dy)||1;
  var bend=clamp(len*.2,20,110)*(dx>0?1:-1);
  var cx=(fr.x+to.x)/2 - dy/len*bend, cy=(fr.y+to.y)/2 + dx/len*bend;
  await tween(F(frames||24),E.io3,function(t){var a=1-t;cur.x=a*a*fr.x+2*a*t*cx+t*t*to.x;cur.y=a*a*fr.y+2*a*t*cy+t*t*to.y;setCursor();follow(false);});
  for(var i=0;i<10;i++){follow(false);await wait(16);}
}
async function click(){
  await wait(F(8));
  ripple.style.left=cur.x+'px';ripple.style.top=cur.y+'px';
  ripple.animate([{transform:'scale(.3)',opacity:.9},{transform:'scale(1.25)',opacity:0}],{duration:450,easing:'ease-out'});
  var tf=cursor.style.transform;
  cursor.animate([{transform:tf+' scale(1)'},{transform:tf+' scale(.8)'},{transform:tf+' scale(1)'}],{duration:220});
  await wait(170);
}
async function zoom(el,s,ms){ // auf ein Detail: 1.6-fach, zurück: Grundansicht
  var fx=camX,fy=camY,fs=camS,tx,ty;
  if(el){detail=true;s=Math.max(s||1.6,base*1.25);var p=ptOf(el);var t=camFor(p,s);tx=t.x;ty=t.y;}
  else {s=base;var t2=base>1?camFor(cur,base):{x:0,y:0};tx=t2.x;ty=t2.y;}
  await tween(ms||900,E.io3,function(k){camX=lerp(fx,tx,k);camY=lerp(fy,ty,k);camS=lerp(fs,s,k);applyCam();});
  if(!el) detail=false;
}
var flashEl=$('#sc-flash');
function flash(txt){flashEl.textContent=txt;flashEl.animate([{opacity:0,transform:'translate(-50%,16px)'},{opacity:1,transform:'translate(-50%,0)',offset:.1},{opacity:1,transform:'translate(-50%,0)',offset:.85},{opacity:0,transform:'translate(-50%,8px)'}],{duration:3000,easing:'ease-out',fill:'forwards'});}
async function goPage(from,to,path){
  to.hidden=false; addr.textContent=path;
  var a1=from.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-12px)'}],{duration:260,easing:'ease-in',fill:'forwards'});
  var a2=to.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:480,delay:180,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});
  await a2.finished; from.hidden=true; a1.cancel();
}
function setNav(id){['#sc-nUe','#sc-nSt','#sc-nBew'].forEach(function(s){$(s).classList.toggle('sc-on',s===id);});}
var stepsLi=$$('#d-cast-schritte li');
function stepOn(i,dur){stepsLi.forEach(function(li){var on=+li.dataset.s===i;li.classList.toggle('ist-an',on);if(on)li.style.setProperty('--dauer',(dur||6)+'s');});}
// 01.11.2026: Strichsymbole statt Emojis, wie in der App (design-app.js)
function I(d){return '<svg class="sc-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';}
var KAL=I('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'), STIFT=I('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'), GLOCKE=I('<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>');
function faelligEl(){var fa=document.createElement('div');fa.className='sc-faellig';fa.innerHTML=GLOCKE+'Nachfassen fällig';return fa;}
function aktFrage(){$('#sc-row1akt').innerHTML='<span id="sc-beantworten">Beantworten</span><span>'+KAL+'<i class="sc-pmini">Pro</i></span><span>'+STIFT+'</span><span>✕</span>';}
function resetApp(){
  app.getAnimations().forEach(function(x){x.cancel();}); $('#sc-skip').getAnimations().forEach(function(x){x.cancel();}); $('#sc-dd').getAnimations().forEach(function(x){x.cancel();});
  $('#sc-pgStellen').hidden=false;$('#sc-pgStelle').hidden=true;$('#sc-pgBew').hidden=true; addr.textContent='stellen'; setNav('#sc-nSt');
  $('#sc-selStd').textContent='Stunden: alle';
  $('#sc-job1m').classList.remove('sc-an');
  $('#sc-pb1').classList.remove('sc-offen');$('#sc-pb1f').textContent='▾';
  $('#sc-pb2').classList.remove('sc-offen');$('#sc-pb2f').textContent='▾';
  $('#sc-prep').getAnimations().forEach(function(a){a.cancel();}); $$('#sc-prep .sc-liste li').forEach(function(li){li.classList.remove('sc-an');});
  var pill=$('#sc-row1pill');pill.className='sc-ws-status sc-st-unklar';pill.textContent='Offene Frage';$('#sc-row1q').style.display='';
  aktFrage();
  $('#sc-lage').textContent='1 Bewerbung läuft · bei 1 fehlt uns deine Antwort · 2 Einträge insgesamt';
  $('#sc-chipFrage').style.display='';$('#sc-chipBewN').textContent='1';
  var f=$('#sc-row1s .sc-faellig'); if(f) f.remove();
  $('#sc-row1').classList.remove('sc-frisch');
  $('#sc-dlg').getAnimations().forEach(function(a){a.cancel();});$('#sc-dlgBack').getAnimations().forEach(function(a){a.cancel();});
  detail=false; cur={x:980,y:620}; setCursor(); follow(true);
}
var castOn=false, castRun=false;
async function guard(){while(!castOn)await wait(200);}
async function castLoop(){
  if(castRun)return; castRun=true;
  while(true){
    await guard(); resetApp(); await app.animate([{opacity:0},{opacity:1}],{duration:500}).finished;
    // 1 Stunden-Filter
    stepOn(0,4.4);
    var dd=$('#sc-dd'), sel=$('#sc-selStd');
    await moveTo(sel,26); await click();
    dd.style.left=(sel.offsetLeft)+'px';
    dd.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:220,easing:GLIDE,fill:'forwards'});
    await wait(300); await moveTo($('#sc-opt15'),20); $('#sc-opt15').classList.add('sc-hov'); await click();
    sel.textContent='ich habe 15 h'; $('#sc-opt15').classList.remove('sc-hov');
    dd.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});
    $('#sc-list').animate([{opacity:1},{opacity:.35},{opacity:1}],{duration:600});
    $$('#sc-list .sc-ws-job').forEach(function(j,i){j.animate([{transform:'translateY(10px)',opacity:.4},{transform:'none',opacity:1}],{duration:520,delay:200+i*90,easing:GLIDE,fill:'backwards'});});
    await wait(1400);
    await guard();
    // 2 Passung
    stepOn(1,3.6);
    await moveTo($('#sc-job1p'),24,.3,.4);
    await zoom($('#sc-job1p'),1.6,900); await wait(1500); await zoom(null,1,800);
    await guard();
    // 3 Merken
    stepOn(2,3.4);
    await moveTo($('#sc-job1m'),24); await click();
    $('#sc-job1m').classList.add('sc-an');
    $('#sc-job1m').animate([{transform:'scale(1)'},{transform:'scale(1.3)'},{transform:'scale(1)'}],{duration:420,easing:SPRING});
    flash('Gemerkt – du findest die Stelle in deinem Bereich wieder'); await wait(2400);
    await guard();
    // 4 Stelle öffnen: Stunden-Wächter (Free, 15.11.2026), dann Einschätzung
    stepOn(3,10.2);
    await moveTo($('#sc-job1t'),24,.25); await click();
    await goPage($('#sc-pgStellen'),$('#sc-pgStelle'),'stelle'); await wait(500);
    await moveTo($('#sc-sw'),24,.82,.86); await zoom($('#sc-sw'),1.6,900); await wait(1500); await zoom(null,1,800);
    await moveTo($('#sc-pb1 .sc-pk'),26,.5); await click();
    $('#sc-pb1').classList.add('sc-offen');$('#sc-pb1f').textContent='▴';
    $('#sc-pb1 .sc-pi').animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:420,easing:GLIDE});
    await wait(450); await zoom($('#sc-urteil'),1.6,900); await wait(1600); await zoom(null,1,800);
    // Version 2: danach der Lebenslauf-Abgleich
    await moveTo($('#sc-pb1 .sc-pk'),18,.5); await click();
    $('#sc-pb1').classList.remove('sc-offen');$('#sc-pb1f').textContent='▾';
    await wait(250); await moveTo($('#sc-pb2 .sc-pk'),18,.5); await click();
    $('#sc-pb2').classList.add('sc-offen');$('#sc-pb2f').textContent='▴';
    $('#sc-pb2 .sc-pi').animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:420,easing:GLIDE});
    await wait(450); await zoom($('#sc-pb2'),1.5,900); await wait(2000); await zoom(null,1,800);
    await guard();
    // 5 Zur Bewerbung, Rückfrage
    stepOn(4,12);
    await moveTo($('#sc-bewerben'),24); await click();
    flash('Gemerkt. Wir fragen dich gleich im Dashboard, ob du dich wirklich beworben hast.'); await wait(2600);
    await moveTo($('#sc-nBew'),28); await click(); setNav('#sc-nBew');
    await goPage($('#sc-pgStelle'),$('#sc-pgBew'),'bewerbungen'); await wait(300);
    await zoom($('#sc-row1s'),1.6,900); await wait(1300); await zoom(null,1,700);
    await moveTo($('#sc-beantworten'),24); await click();
    var back=$('#sc-dlgBack'), dlg=$('#sc-dlg');
    back.animate([{opacity:0},{opacity:1}],{duration:300,fill:'forwards'});
    dlg.animate([{opacity:0,transform:'translateY(26px) scale(.97)'},{opacity:1,transform:'none'}],{duration:480,easing:SPRING,fill:'forwards'});
    await wait(600); await zoom(dlg,1.4,800); await wait(1300); await zoom(null,1,700);
    await moveTo($('#sc-ja'),24); await click();
    dlg.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(16px) scale(.98)'}],{duration:300,fill:'forwards'});
    back.animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'});
    var pill=$('#sc-row1pill');pill.className='sc-ws-status sc-st-beworben';pill.textContent='Beworben';$('#sc-row1q').style.display='none';
    $('#sc-row1akt').innerHTML='<span>'+KAL+'</span><span>'+STIFT+'</span><span id="sc-nachgefasst">→ Nachgefasst</span><span>→ Gespräch</span><span class="sc-ende">Absage</span><span>✕</span>';
    $('#sc-lage').textContent='2 Bewerbungen laufen · 2 Einträge insgesamt';$('#sc-chipFrage').style.display='none';$('#sc-chipBewN').textContent='2';
    $('#sc-row1').classList.add('sc-frisch'); pill.animate([{transform:'scale(.7)'},{transform:'scale(1)'}],{duration:500,easing:SPRING});
    await wait(1500); $('#sc-row1').classList.remove('sc-frisch');
    await guard();
    // 6 Sieben Tage später: Nachfassen
    stepOn(5,9);
    var skip=$('#sc-skip');
    await skip.animate([{opacity:0},{opacity:1}],{duration:400,fill:'forwards'}).finished;
    skip.querySelector('div').animate([{transform:'translateY(14px)',opacity:0},{transform:'none',opacity:1}],{duration:500,easing:SPRING});
    await wait(1500);
    var fa=faelligEl();$('#sc-row1s').appendChild(fa);
    await skip.animate([{opacity:1},{opacity:0}],{duration:400,fill:'forwards'}).finished;
    fa.animate([{transform:'translateX(-8px)',opacity:0},{transform:'none',opacity:1}],{duration:500,easing:SPRING});
    await zoom(fa,1.6,900); await wait(1500); await zoom(null,1,700);
    await moveTo($('#sc-nachgefasst'),24); await click();
    pill.className='sc-ws-status sc-st-nachgefasst';pill.textContent='Nachgefasst';fa.remove();
    $('#sc-row1akt').innerHTML='<span>'+KAL+'</span><span>'+STIFT+'</span><span id="sc-zumGespraech">→ Gespräch</span><span>✕</span>';
    $('#sc-row1').classList.add('sc-frisch'); pill.animate([{transform:'scale(.7)'},{transform:'scale(1)'}],{duration:500,easing:SPRING});
    await wait(1600); $('#sc-row1').classList.remove('sc-frisch');
    await guard();
    // 7 Einladung: Gespräch vorbereiten (Version 2, 01.11.2026)
    stepOn(6,11);
    await moveTo($('#sc-zumGespraech'),24); await click();
    pill.className='sc-ws-status sc-st-gespraech';pill.textContent='Im Gespräch';
    $('#sc-row1akt').innerHTML='<span class="sc-vorb" id="sc-vorb">Gespräch vorbereiten</span><span>→ Zusage</span><span class="sc-ende">Absage</span><span>✕</span>';
    $('#sc-row1').classList.add('sc-frisch'); pill.animate([{transform:'scale(.7)'},{transform:'scale(1)'}],{duration:500,easing:SPRING});
    flash('Jetzt: Im Gespräch'); await wait(1400); $('#sc-row1').classList.remove('sc-frisch');
    await moveTo($('#sc-vorb'),24); await click();
    var prep=$('#sc-prep'), back2=$('#sc-dlgBack');
    back2.animate([{opacity:0},{opacity:1}],{duration:300,fill:'forwards'});
    prep.animate([{opacity:0,transform:'translateY(26px) scale(.97)'},{opacity:1,transform:'none'}],{duration:480,easing:SPRING,fill:'forwards'});
    await wait(700);
    var punkte=$$('#sc-prep .sc-liste li');
    for(var pi=0;pi<3;pi++){await moveTo(punkte[pi].querySelector('i'),16); await click(); punkte[pi].classList.add('sc-an'); await wait(250);}
    await zoom($('#sc-prep .sc-weg-zeile'),1.5,800); await wait(1500); await zoom(null,1,700);
    await moveTo($('#sc-kalender'),22); await click(); flash('Kalenderdatei geladen – öffnen, um den Termin einzutragen'); await wait(2400);
    prep.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(16px) scale(.98)'}],{duration:300,fill:'forwards'});
    back2.animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'});
    await wait(900);
    await app.animate([{opacity:1},{opacity:0}],{duration:500,fill:'forwards'}).finished;
  }
}
function castStatic(){ // ruhiges Standbild für reduzierte Bewegung
  resetApp(); $('#sc-pgStellen').hidden=true; $('#sc-pgBew').hidden=false; setNav('#sc-nBew'); addr.textContent='bewerbungen';
  var pill=$('#sc-row1pill');pill.className='sc-ws-status sc-st-beworben';pill.textContent='Beworben';$('#sc-row1q').style.display='none';
  var fa=faelligEl();$('#sc-row1s').appendChild(fa);
  $('#sc-row1akt').innerHTML='<span>'+KAL+'</span><span>'+STIFT+'</span><span>→ Nachgefasst</span><span>→ Gespräch</span><span class="sc-ende">Absage</span><span>✕</span>';
  cursor.style.display='none'; stepsLi.forEach(function(li){li.classList.add('ist-an');});
  // Standbild ohne Kamera-Zoom: sonst war die Liste links angeschnitten (P2, 28.11.2026)
  detail=true; camS=1; camX=0; camY=0; applyCam();
}

  if ('IntersectionObserver' in window && !RM) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { castOn = e.isIntersecting; if (castOn) castLoop(); }); }, { threshold: .35 }).observe($('#sc-browserWrap'));
  } else castStatic();
})();

})();

/* ---------- Vorführung: Zusehen oder selbst ausprobieren (01.11.2026) ----------
   Schaltet zwischen der automatischen Vorführung und film-demo.html um.
   Der Rahmen wird erst beim ersten Klick geladen. */
(function () {
  var pc = document.querySelector('.d-film-pc'), platz = document.getElementById('d-demo');
  if (!pc || !platz) return;
  var knoepfe = pc.querySelectorAll('.d-demo-schalter button'), rahmen = null;
  function setze(art) {
    var selbst = art === 'selbst';
    knoepfe.forEach(function (k) { k.setAttribute('aria-pressed', String(k.getAttribute('data-demo') === art)); });
    pc.classList.toggle('ist-selbst', selbst);
    platz.hidden = !selbst;
    if (selbst && !rahmen) {
      rahmen = document.createElement('iframe');
      rahmen.src = '/film-demo';
      rahmen.title = document.documentElement.lang === 'en' ? 'Click-through demo: Werkstudia with sample data (in German)' : 'Vorführung zum Selbstklicken: Werkstudia mit Beispieldaten';
      platz.appendChild(rahmen);
    } else if (selbst && rahmen && rahmen.contentWindow) {
      rahmen.contentWindow.postMessage({ demo: 'neu' }, location.origin);
    }
  }
  knoepfe.forEach(function (k) { k.addEventListener('click', function () { setze(k.getAttribute('data-demo')); }); });
})();

/* ===== Film-Einstieg (28.11.2026, Jans Wahl A + D) =====
   Alle Links mit data-film-oeffnen öffnen /film als Vollbild-Ebene über der
   Startseite (ohne Skript: normaler Link auf /film). Der Film lädt erst beim
   Klick, Ton erst dann. Die Ebene wächst aus dem angeklickten Element heraus
   (Jan, 28.11.: „kurze Animation statt hartem Wechsel“) und zeigt bis zum
   Laden einen Kreis. Schließen: Kreuz, Esc, Klick daneben, Zurück-Pfeil im
   Film, Zurück-Geste. Abgestimmt mit dem Chat „Website-Film“:
   /film?eingebettet=1&sofort=1, Nachrichten {typ:'film-zu'} / {typ:'film-pause'}.
   Dazu die stumme Vorschau im Abschnitt #film (kleines Video, Ersatz: Standbilder). */
(function () {
  var links = document.querySelectorAll('[data-film-oeffnen]');
  if (!links.length) return;
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WEICH = 'cubic-bezier(.2,.8,.2,1)';
  var ebene = null, rahmen = null, zu = null, vorher = null, quelle = null, offen = false, ausHistorie = false, gesperrt = [];

  function bauen() {
    ebene = document.createElement('div');
    ebene.className = 'd-film-ebene';
    ebene.hidden = true;
    ebene.setAttribute('role', 'dialog');
    ebene.setAttribute('aria-modal', 'true');
    ebene.setAttribute('aria-label', 'Werkstudia – der Film');
    ebene.innerHTML = '<button type="button" class="d-film-zu" aria-label="Film schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="d-film-rahmen"></div>';
    rahmen = ebene.querySelector('.d-film-rahmen');
    zu = ebene.querySelector('.d-film-zu');
    zu.addEventListener('click', function () { schliessen(); });
    ebene.addEventListener('click', function (e) { if (e.target === ebene) schliessen(); });
    document.body.appendChild(ebene);
  }

  function taste(e) { if (offen && e.key === 'Escape') { e.preventDefault(); schliessen(); } }
  document.addEventListener('keydown', taste);
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data === 'film-zu' || e.data.typ === 'film-zu') schliessen();
  });
  window.addEventListener('popstate', function () { if (offen) { ausHistorie = true; schliessen(); } });

  //  Im Film (gleiche Herkunft): Esc und Zurück-Pfeil schließen die Ebene.
  function filmVerbinden(f) {
    try {
      var d = f.contentDocument;
      if (!d) return;
      d.addEventListener('keydown', taste);
      d.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('#f-zurueck, .f-zurueck');
        if (a) { e.preventDefault(); e.stopImmediatePropagation(); schliessen(); }
      }, true);
    } catch (err) {}
  }

  //  Weg vom angeklickten Element zur fertigen Ebene (als Verschiebung + Größe)
  function weg(von) {
    if (!von || RM || !rahmen.animate) return null;
    var a = von.getBoundingClientRect(), z = rahmen.getBoundingClientRect();
    if (!a.width || !z.width) return null;
    //  kleine Knöpfe: aus ihrer Mitte, als kleines 16:9-Fenster
    var w = Math.max(a.width, 160), h = Math.max(a.height, w * 9 / 16);
    var x = a.left + a.width / 2 - w / 2, y = a.top + a.height / 2 - h / 2;
    return 'translate(' + (x - z.left) + 'px,' + (y - z.top) + 'px) scale(' + (w / z.width) + ',' + (h / z.height) + ')';
  }

  function oeffnen(von) {
    if (offen) return;
    if (!ebene) bauen();
    offen = true;
    vorher = document.activeElement;
    quelle = von;
    rahmen.classList.remove('ist-bereit');
    var f = document.createElement('iframe');
    f.src = '/film?eingebettet=1&sofort=1';
    f.title = 'Werkstudia – der Film';
    f.setAttribute('allow', 'autoplay; fullscreen');
    f.addEventListener('load', function () {
      filmVerbinden(f);
      //  kurz warten, bis der Film sein erstes Bild gemalt hat
      setTimeout(function () { rahmen.classList.add('ist-bereit'); }, 120);
      try { f.focus(); } catch (e) {}
    });
    rahmen.appendChild(f);
    gesperrt = [];
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el !== ebene && !el.hasAttribute('inert') && el.tagName !== 'SCRIPT') { el.setAttribute('inert', ''); gesperrt.push(el); }
    });
    ebene.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    var t = weg(von);
    if (t) rahmen.animate([{ transform: t, borderRadius: '24px' }, { transform: 'none', borderRadius: getComputedStyle(rahmen).borderRadius }], { duration: 480, easing: WEICH });
    requestAnimationFrame(function () { ebene.classList.add('ist-offen'); });
    zu.focus();
    try { history.pushState({ filmEbene: 1 }, ''); } catch (e) {}
    vorschau.halt();
  }

  function schliessen() {
    if (!offen) return;
    offen = false;
    var f = rahmen.querySelector('iframe');
    try { if (f && f.contentWindow) f.contentWindow.postMessage({ typ: 'film-pause' }, location.origin); } catch (e) {}
    function fertig() {
      rahmen.innerHTML = '';
      rahmen.classList.remove('ist-bereit');
      ebene.hidden = true;
      vorschau.weiter();
    }
    gesperrt.forEach(function (el) { el.removeAttribute('inert'); });
    gesperrt = [];
    document.documentElement.style.overflow = '';
    ebene.classList.remove('ist-offen');
    var t = weg(quelle);
    if (t) {
      var an = rahmen.animate([{ transform: 'none', opacity: 1 }, { transform: t, opacity: 0 }], { duration: 300, easing: WEICH });
      an.onfinish = fertig;
    } else fertig();
    if (!ausHistorie && history.state && history.state.filmEbene) { try { history.back(); } catch (e) {} }
    ausHistorie = false;
    if (vorher && vorher.focus) vorher.focus({ preventScroll: true });
  }

  Array.prototype.forEach.call(links, function (a) {
    a.setAttribute('aria-haspopup', 'dialog');
    a.addEventListener('click', function (e) {
      //  Strg/Cmd/Mittelklick: /film normal in neuem Tab
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      //  aus dem Vorschaufenster heraus wachsen, wenn es zu sehen ist
      var fenster = a.closest('.d-film-band') && document.querySelector('.d-film-fenster');
      var r = fenster && fenster.getBoundingClientRect();
      oeffnen(r && r.bottom > 0 && r.top < innerHeight ? fenster : a);
    });
  });

  /* ---- stumme Vorschau: lädt erst beim Heranscrollen, läuft nur sichtbar ----
     Video (muted, playsinline). Verweigert der Browser das Abspielen (z. B.
     Stromsparmodus am iPhone), laufen die vier Standbilder im Wechsel.
     Bei „Bewegung reduzieren“ startet nichts von selbst; der Knopf unten
     rechts spielt die Vorschau trotzdem ab. */
  var box = document.querySelector('.d-film-fenster');
  var video = box && box.querySelector('.d-film-video');
  var ersatz = box ? box.querySelectorAll('.d-film-ersatz') : [];
  var knopf = box && box.querySelector('.d-film-pause');
  var balken = box && box.querySelector('.d-film-balken i');
  var sichtbar = false, geladen = false, angehalten = RM, modus = 'video', uhr = 0, n = 0, bildUhr = 0;

  function laden() {
    if (geladen || !box) return; geladen = true;
    //  Handy (bis 600 px): eigene Hochformat-Aufnahme des Films (14.12.2026, Jan: „fürs Handy anpassen“)
    if (window.matchMedia && window.matchMedia('(max-width:600px)').matches) {
      box.classList.add('ist-hoch');
      if (video) { video.poster = '/bilder/film-einstieg/vorschau-start-hoch.webp'; Array.prototype.forEach.call(video.querySelectorAll('source[data-src]'), function (q) { q.dataset.src = q.dataset.src.replace(/vorschau\.(mp4|webm)$/, 'vorschau-hoch.$1'); }); }
      Array.prototype.forEach.call(ersatz, function (im) { if (im.dataset.src) im.dataset.src = im.dataset.src.replace(/(szene-\d)\.webp$/, '$1-hoch.webp'); });
    }
    if (video) { Array.prototype.forEach.call(video.querySelectorAll('source[data-src]'), function (q) { q.src = q.dataset.src; q.removeAttribute('data-src'); }); video.load(); }
  }
  function ersatzLaden() {
    Array.prototype.forEach.call(ersatz, function (im) { if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute('data-src'); } });
  }
  function zeigeKnopf() {
    if (!knopf) return;
    knopf.hidden = false;
    knopf.classList.toggle('ist-pause', angehalten);
    knopf.setAttribute('aria-label', /^en/i.test(document.documentElement.lang || '') ? (angehalten ? 'Play preview' : 'Pause preview') : (angehalten ? 'Vorschau abspielen' : 'Vorschau anhalten'));
  }
  function balkenLauf() {
    cancelAnimationFrame(bildUhr);
    if (!balken || modus !== 'video') return;
    (function schritt() {
      if (video.duration) balken.style.transform = 'scaleX(' + (video.currentTime / video.duration) + ')';
      if (!video.paused) bildUhr = requestAnimationFrame(schritt);
    })();
  }
  function aufErsatz() {
    modus = 'bilder';
    box.classList.add('ist-ersatz');
    ersatzLaden();
    if (ersatz[0]) ersatz[0].classList.add('ist-an');
    if (balken) balken.style.transform = 'scaleX(0)';
    starten();
  }
  function bildWeiter() {
    var alt = ersatz[n]; n = (n + 1) % ersatz.length; var neu = ersatz[n];
    if (!neu.complete || !neu.naturalWidth) { n = (n + ersatz.length - 1) % ersatz.length; return; }
    alt.classList.remove('ist-an'); neu.classList.add('ist-an');
  }
  function starten() {
    clearInterval(uhr); uhr = 0;
    if (!box || angehalten || !sichtbar || offen || document.hidden) return halt(true);
    laden();
    if (modus === 'video' && video) {
      var p = video.play();
      if (p && p.then) p.then(balkenLauf, function (err) {
        //  AbortError = nur unterbrochen (z. B. weggescrollt) - dann nicht auf Standbilder wechseln
        if (modus === 'video' && !(err && err.name === 'AbortError')) aufErsatz();
      });
      else balkenLauf();
    } else if (ersatz.length > 1) uhr = setInterval(bildWeiter, 2600);
  }
  function halt() {
    clearInterval(uhr); uhr = 0;
    if (video && !video.paused) video.pause();
    cancelAnimationFrame(bildUhr);
  }
  var vorschau = { halt: halt, weiter: starten };
  if (!box) return;
  if (video) {
    var quellen = video.querySelectorAll('source');
    //  Fehler zählen erst, wenn die Quellen wirklich gesetzt sind (leere <source> melden beim Laden der Seite auch einen Fehler)
    if (quellen.length) quellen[quellen.length - 1].addEventListener('error', function () { if (modus === 'video' && geladen && this.getAttribute('src')) aufErsatz(); });
    video.addEventListener('play', balkenLauf);
  }
  if (knopf) {
    knopf.addEventListener('click', function () {
      angehalten = !angehalten;
      if (angehalten) halt(); else { sichtbar = true; starten(); }
      zeigeKnopf();
    });
  }
  zeigeKnopf();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) laden(); }, { rootMargin: '400px 0px' }).observe(box);
    new IntersectionObserver(function (es) { sichtbar = es[0].isIntersecting; starten(); }, { threshold: 0.25 }).observe(box);
  } else { sichtbar = true; starten(); }
  document.addEventListener('visibilitychange', function () { starten(); });
})();

/* ======================================================================
   Ideen aus dem werkpair-Vergleich (Jan, 28.11.2026)
   1  Warteliste-Leiste am Handy
   2  „Was suchst du – und wo?“ mit echter, abgerundeter Zahl
   6  Lange Funktionsliste am Handy aufklappbar
   Alles nur Zusatz: Ohne Skript steht die Seite wie vorher da.
   ====================================================================== */

(function () {
'use strict';
var D = window.WSD; if (!D) return;
var $ = D.$, $$ = D.$$, RM = D.RM;
var EN = (document.documentElement.lang || '').indexOf('en') === 0;

/* ---------- 1 Warteliste-Leiste am Handy ---------- */
(function () {
  var leiste = document.getElementById('d-leiste');
  var held = $('.d-held');
  if (!leiste || !held || !('IntersectionObserver' in window)) return;
  var heldSicht = true, wlSicht = false;
  var wl = document.getElementById('warteliste');
  leiste.hidden = false;
  function lage() { leiste.classList.toggle('ist-da', !heldSicht && !wlSicht); }
  new IntersectionObserver(function (es) { heldSicht = es[0].isIntersecting; lage(); }, { rootMargin: '-140px 0px 0px 0px' }).observe(held);
  if (wl) new IntersectionObserver(function (es) { wlSicht = es[0].isIntersecting; lage(); }, { rootMargin: '0px 0px 0px 0px' }).observe(wl);
  lage();
})();

/* ---------- 2 Suche mit echter Zahl – „Kino“-Fassung (14.12.2026) ----------
   Vorbild Jans Referenzvideo (14.12.): dunkle Bühne mit Seidenlicht, Befehlszeile,
   die sich selbst tippt, Taste mit Licht, „prüft …“-Schimmer, Fokus-Zug,
   Zahl zählt hoch, Bestätigung fährt ein. Zahlen bleiben die echten aus
   bestand.js (abgerundet). Spielt von selbst, sobald sichtbar; reagiert auf
   Tippen. Bei „Bewegung reduzieren“ steht sofort alles fertig da.
   Rückweg: Fassung vor diesem Block im Commit davor (intern/cloud-protokoll.md). */
(function () {
  var box = document.getElementById('d-suche');
  if (!box) return;
  var studium = document.getElementById('d-suche-studium');
  var feldStadt = $('[data-suche="stadt"]', box), feldBereich = $('[data-suche="bereich"]', box);
  var zahlEl = $('[data-suche-zahl]', box), textEl = $('[data-suche-text]', box), zweitEl = $('[data-suche-zweit]', box);
  var bloecke = $('[data-suche-bloecke]', box), los = $('[data-suche-los]', box);
  var erg = $('.d-suche-ergebnis', box), kopf = $('.d-suche-kopf', box);
  var stadt = null, bereich = null, gebaut = false, gesehen = false, laufNr = 0;
  var T = EN ? {
    jobs: 'Student jobs', ganz: 'all of Germany', pruef: 'Checking today’s listings',
    fertig: 'Checked', zweig: 'Number from today’s listings, rounded down',
    taste: 'Search', toastA: ' is set', toastB: 'City and degree carry over to the waitlist.'
  } : {
    jobs: 'Werkstudentenjobs', ganz: 'ganz Deutschland', pruef: 'Prüft den Bestand von heute',
    fertig: 'Geprüft', zweig: 'Zahl aus dem Bestand von heute, abgerundet',
    taste: 'Suchen', toastA: ' ist gesetzt', toastB: 'Stadt und Studium gehen mit auf die Warteliste.'
  };

  function grob(n) {
    if (window.WS_GROB) return window.WS_GROB(n);
    n = Number(n) || 0; if (n < 20) return String(n);
    var st = n >= 10000 ? 500 : n >= 1000 ? 100 : n >= 200 ? 50 : 10;
    return String(Math.floor(n / st) * st).replace(/\B(?=(\d{3})+(?!\d))/g, EN ? ',' : '.') + '+';
  }
  function mk(tag, at) { var el = document.createElement(tag); for (var k in at) el.setAttribute(k, at[k]); return el; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /*  Ortsnamen aus der Datenbank kommen teils ohne Umlaut („Muenchen“, Fund 986).  */
  var UML = { Muenchen: 'München', Koeln: 'Köln', Nuernberg: 'Nürnberg', Duesseldorf: 'Düsseldorf', Moenchengladbach: 'Mönchengladbach', Muenster: 'Münster', Goettingen: 'Göttingen', Wuerzburg: 'Würzburg', Saarbruecken: 'Saarbrücken', Luebeck: 'Lübeck', Osnabrueck: 'Osnabrück' };
  function ort(n) { n = String(n || '').trim(); return EN && n === 'Muenchen' ? 'Munich' : (UML[n] || n); }

  function ausSeite() {
    function lesen(sel) {
      return $$(sel).map(function (li) {
        var sp = li.querySelector('span'); if (!sp) return null;
        var n = +sp.textContent.replace(/\D/g, ''); var name = li.textContent.replace(sp.textContent, '').trim();
        return name && n ? { name: name, anzahl: n } : null;
      }).filter(Boolean);
    }
    return { staedte: lesen('[data-bestand-staedte] li'), bereiche: lesen('[data-bestand-bereiche] li') };
  }

  /* --- Bühne bauen: Seide, Befehlszeile, Taste, Status, Bestätigung --- */
  var seide, zeile, tipp, taste, status, toast, kino = false;
  function buehne() {
    kino = true;
    box.classList.add('d-kino');
    seide = mk('canvas', { class: 'd-kino-seide', 'aria-hidden': 'true' });
    box.insertBefore(seide, box.firstChild);
    box.insertBefore(mk('div', { class: 'd-kino-licht', 'aria-hidden': 'true' }), seide.nextSibling);

    /* Befehlszeile: oben die Suche als Satz, unten Studium-Feld + Taste */
    zeile = mk('div', { class: 'd-kino-zeile' });
    var oben = mk('p', { class: 'd-kino-satz', 'aria-hidden': 'true' });
    tipp = mk('span', { class: 'd-kino-tipp' });
    oben.appendChild(tipp); oben.appendChild(mk('i', { class: 'd-kino-cursor' }));
    var unten = mk('div', { class: 'd-kino-unten' });
    var lab = $('.d-suche-studium', box);
    unten.appendChild(lab);
    taste = mk('button', { type: 'button', class: 'd-kino-taste' });
    taste.innerHTML = '<span>' + T.taste + '</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 4v6.5a2 2 0 0 1-2 2H5m3.5-3.5L5 12.5 8.5 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    unten.appendChild(taste);
    zeile.appendChild(oben); zeile.appendChild(unten);
    kopf.appendChild(zeile);

    status = mk('div', { class: 'd-kino-status', 'aria-hidden': 'true' });
    status.innerHTML = '<p class="d-kino-pruef"><i></i><span>' + T.pruef + '</span></p>' +
      '<p class="d-kino-fertig"><svg viewBox="0 0 16 16"><path d="M3.5 8.4l2.9 2.8 6-6.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<b>' + T.fertig + '</b> · <span data-kino-was></span></p>' +
      '<p class="d-kino-zweig"><i></i>' + T.zweig + '</p>';
    erg.insertBefore(status, erg.firstChild);

    toast = mk('div', { class: 'd-kino-toast', 'aria-hidden': 'true' });
    toast.innerHTML = '<svg viewBox="0 0 16 16"><path d="M3.5 8.4l2.9 2.8 6-6.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><p><b data-kino-toast></b><span>' + T.toastB + '</span></p>';
    box.appendChild(toast);

    taste.addEventListener('click', function () { lauf(true); });
    studium.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); taste.classList.add('ist-gedrueckt'); setTimeout(function () { taste.classList.remove('ist-gedrueckt'); }, 160); lauf(true); } });
    neigen(); seideLos();
  }

  /* --- leichte Neigung mit der Maus (Kamera), nur mit feinem Zeiger --- */
  function neigen() {
    if (RM || !window.matchMedia('(pointer:fine)').matches) return;
    var ziel = { x: 0, y: 0 }, ist = { x: 0, y: 0 }, an = false;
    function schritt() {
      ist.x += (ziel.x - ist.x) * .08; ist.y += (ziel.y - ist.y) * .08;
      box.style.setProperty('--kx', ist.x.toFixed(3)); box.style.setProperty('--ky', ist.y.toFixed(3));
      if (Math.abs(ziel.x - ist.x) + Math.abs(ziel.y - ist.y) > .002) requestAnimationFrame(schritt); else an = false;
    }
    function los() { if (!an) { an = true; requestAnimationFrame(schritt); } }
    box.addEventListener('pointermove', function (e) {
      var r = box.getBoundingClientRect();
      ziel.x = (e.clientX - r.left) / r.width - .5; ziel.y = (e.clientY - r.top) / r.height - .5; los();
    });
    box.addEventListener('pointerleave', function () { ziel.x = 0; ziel.y = 0; los(); });
  }

  /* --- Seidenlicht: viele feine Linien, die sich wie Stoff wellen --- */
  function seideLos() {
    var c = seide.getContext('2d'); if (!c) return;
    var w = 0, h = 0, dpr = Math.min(2, window.devicePixelRatio || 1), sicht = false, t0 = performance.now(), raf = 0;
    function mass() {
      var r = box.getBoundingClientRect(); w = r.width; h = r.height;
      seide.width = Math.round(w * dpr); seide.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function malen(t) {
      c.clearRect(0, 0, w, h);
      var N = w < 700 ? 26 : 42, sx = 48, s = t / 1000;
      for (var i = 0; i < N; i++) {
        var k = i / N, gruen = i % 9 === 4;
        var g = c.createLinearGradient(0, 0, w, 0);
        var a = (gruen ? .26 : .08 + .36 * Math.pow(Math.sin(k * Math.PI), 3));
        var farbe = gruen ? '46,221,164' : '226,233,242';
        g.addColorStop(0, 'rgba(' + farbe + ',0)');
        g.addColorStop(.35, 'rgba(' + farbe + ',' + a + ')');
        g.addColorStop(.7, 'rgba(' + farbe + ',' + (a * .6) + ')');
        g.addColorStop(1, 'rgba(' + farbe + ',0)');
        c.strokeStyle = g; c.lineWidth = gruen ? 1.2 : .9;
        c.beginPath();
        for (var x = -20; x <= w + 20; x += sx / 3) {
          var u = x / w;
          var y = h * (.62 + .16 * k) - h * .38 * Math.pow(u, 1.6)
            + Math.sin(u * 3.1 + s * .45 + k * 2.2) * h * .07
            + Math.sin(u * 7.3 - s * .3 + k * 5.1) * h * .018 * (1 - k);
          if (x === -20) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
    }
    function bild(t) { raf = 0; malen(t - t0); if (sicht && !RM && !document.hidden) raf = requestAnimationFrame(bild); }
    function weiter() { if (!raf && sicht) raf = requestAnimationFrame(bild); }
    mass(); malen(4000);
    new ResizeObserver(function () { mass(); malen(performance.now() - t0); }).observe(box);
    new IntersectionObserver(function (es) { sicht = es[0].isIntersecting; if (!RM) weiter(); }).observe(box);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !RM) weiter(); });
  }

  function chips(feld, liste, art) {
    feld.innerHTML = liste.map(function (x, i) {
      return '<button type="button" class="d-suche-chip" aria-pressed="false" data-i="' + i + '">' + esc(x.name) + ' <span>' + grob(x.anzahl) + '</span></button>';
    }).join('');
    feld.addEventListener('click', function (e) {
      var b = e.target.closest('.d-suche-chip'); if (!b) return;
      var an = b.getAttribute('aria-pressed') !== 'true';
      $$('.d-suche-chip', feld).forEach(function (x) { x.setAttribute('aria-pressed', String(an && x === b)); });
      var wert = an ? liste[+b.dataset.i] : null;
      if (art === 'stadt') stadt = wert; else bereich = wert;
      if (!stadt && !bereich) return;
      lauf(true);
    });
  }

  function satz() {
    return T.jobs + ' · ' + (stadt ? stadt.name : T.ganz) + (bereich ? ' · ' + bereich.name : '');
  }

  /*  Endstand setzen (ohne Bewegung). Wird am Ende jedes Laufs und bei
      „Bewegung reduzieren“ direkt benutzt.  */
  function zeigen() {
    var haupt = stadt || bereich;
    if (!haupt) return;
    zahlEl.textContent = grob(haupt.anzahl);
    textEl.textContent = EN ? (stadt ? 'in and around ' + stadt.name + ', right now' : 'in ' + bereich.name + ', across Germany') : (stadt ? 'in ' + stadt.name + ' und Umgebung, gerade jetzt' : 'im Bereich ' + bereich.name + ', in ganz Deutschland');
    if (stadt && bereich) { zweitEl.hidden = false; zweitEl.textContent = (EN ? bereich.name + ' nationwide: ' : 'Im Bereich ' + bereich.name + ' bundesweit: ') + grob(bereich.anzahl); }
    else zweitEl.hidden = true;
    var n = Math.max(1, Math.round(haupt.anzahl / 25));
    bloecke.innerHTML = new Array(n + 1).join('<i></i>');
    if (!RM) $$('i', bloecke).forEach(function (b, k) { b.style.animationDelay = (k * 22) + 'ms'; });
    if (kino) { tipp.textContent = satz(); $('[data-kino-was]', status).textContent = (stadt ? stadt.name : T.ganz) + (bereich ? ' · ' + bereich.name : ''); }
    adresse();
  }

  /*  Ein Durchlauf wie im Video: Satz tippt sich, Taste leuchtet,
      „prüft …“ schimmert, Ergebnis wird scharf, Zahl zählt hoch.  */
  function lauf(vomNutzer) {
    var haupt = stadt || bereich; if (!haupt) return;
    if (!kino || RM) { zeigen(); if (kino && vomNutzer) bestaetigen(); return; }
    var nr = ++laufNr;
    box.classList.remove('ist-fertig'); box.classList.add('ist-pruefen');
    taste.classList.add('ist-an');
    var ziel = satz(), alt = tipp.textContent, gleich = 0;
    while (gleich < alt.length && alt[gleich] === ziel[gleich]) gleich++;
    var i = alt.length;
    (function weg() {
      if (nr !== laufNr) return;
      if (i > gleich) { tipp.textContent = alt.slice(0, --i); setTimeout(weg, 12); }
      else hin(gleich);
    })();
    function hin(j) {
      if (nr !== laufNr) return;
      if (j <= ziel.length) { tipp.textContent = ziel.slice(0, j); setTimeout(function () { hin(j + 1); }, 22 + Math.random() * 26); }
      else setTimeout(pruefen, 260);
    }
    function pruefen() {
      if (nr !== laufNr) return;
      taste.classList.remove('ist-an'); taste.classList.add('ist-gedrueckt');
      setTimeout(function () { taste.classList.remove('ist-gedrueckt'); }, 180);
      box.classList.add('ist-scharf-weg');
      setTimeout(function () {
        if (nr !== laufNr) return;
        zeigen();
        var endText = zahlEl.textContent, plus = /\+$/.test(endText), endZahl = +endText.replace(/\D/g, '');
        box.classList.remove('ist-pruefen', 'ist-scharf-weg'); box.classList.add('ist-fertig');
        var t0 = performance.now(), dauer = 900;
        (function zaehl(t) {
          if (nr !== laufNr) return;
          var p = Math.min(1, (t - t0) / dauer), e = 1 - Math.pow(1 - p, 4);
          zahlEl.textContent = p < 1 ? String(Math.round(endZahl * e)).replace(/\B(?=(\d{3})+(?!\d))/g, EN ? ',' : '.') : endText;
          if (p < 1) requestAnimationFrame(zaehl);
          else if (plus) zahlEl.classList.add('ist-plus');
        })(t0);
        zahlEl.classList.remove('ist-plus');
        if (vomNutzer) setTimeout(function () { if (nr === laufNr) bestaetigen(); }, 650);
      }, 760);
    }
  }

  var toastUhr = 0;
  function bestaetigen() {
    if (!toast || !stadt) return;
    $('[data-kino-toast]', toast).textContent = stadt.name + T.toastA;
    toast.classList.remove('ist-da'); void toast.offsetWidth; toast.classList.add('ist-da');
    clearTimeout(toastUhr); toastUhr = setTimeout(function () { toast.classList.remove('ist-da'); }, 3600);
  }

  function adresse() {
    if (!los) return;
    var q = [];
    if (studium.value.trim()) q.push('studium=' + encodeURIComponent(studium.value.trim().slice(0, 120)));
    if (stadt) q.push('stadt=' + encodeURIComponent(stadt.name));
    q.push('von_suche=1');
    los.href = (EN ? '/waitlist?' : '/warteliste?') + q.join('&');
  }
  studium.addEventListener('input', adresse);

  function bauen(d) {
    if (gebaut) return;
    var st = (d.staedte || []).map(function (o) { return { name: ort(o.ort || o.name), anzahl: +o.anzahl }; }).filter(function (o) { return o.name && o.anzahl; }).slice(0, 8);
    var be = (d.bereiche || []).map(function (o) { return { name: o.name, anzahl: +o.anzahl }; }).filter(function (o) { return o.name && o.anzahl; }).slice(0, 6);
    if (!st.length) return;
    gebaut = true;
    buehne();
    chips(feldStadt, st, 'stadt'); chips(feldBereich, be, 'bereich');
    stadt = st[0];
    feldStadt.querySelector('.d-suche-chip').setAttribute('aria-pressed', 'true');
    box.hidden = false;
    if (RM) { box.classList.add('ist-gesehen', 'ist-fertig'); zeigen(); return; }
    zeigen(); tipp.textContent = '';
    /*  Auftritt, sobald der Kasten zu gut einem Drittel im Bild ist.  */
    new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting || gesehen) return;
      gesehen = true; io.disconnect();
      box.classList.add('ist-gesehen');
      setTimeout(function () { lauf(false); }, 900);
    }, { threshold: .35 }).observe(box);
  }
  if (window.WS_BESTAND) bauen(window.WS_BESTAND);
  document.addEventListener('ws-bestand', function (e) { bauen(e.detail || {}); });
  setTimeout(function () { if (!gebaut) bauen(ausSeite()); }, 2500);
})();

/* ---------- 6 Funktionsliste am Handy aufklappbar ---------- */
(function () {
  $$('[data-d-aufklappen]').forEach(function (box) {
    var ul = box.querySelector('ul'); if (!ul) return;
    var sichtbar = +box.getAttribute('data-d-aufklappen') || 4;
    var alle = ul.children.length; if (alle <= sichtbar) return;
    box.style.setProperty('--d-sichtbar', sichtbar);
    $$('li', ul).forEach(function (li, i) { if (i >= sichtbar) li.classList.add('d-auf-rest'); });
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ws-btn ws-btn-quiet d-auf-knopf'; b.setAttribute('aria-expanded', 'false');
    var zu = EN ? 'Show all ' + alle : 'Alle ' + alle + ' zeigen', auf = EN ? 'Show fewer' : 'Weniger zeigen';
    b.textContent = zu;
    ul.insertAdjacentElement('afterend', b);
    box.classList.add('ist-zu');
    b.addEventListener('click', function () {
      var offen = box.classList.toggle('ist-zu') === false;
      b.setAttribute('aria-expanded', String(offen)); b.textContent = offen ? auf : zu;
      if (!offen) { var r = box.getBoundingClientRect(); if (r.top < 0) box.scrollIntoView({ block: 'start', behavior: RM ? 'auto' : 'smooth' }); }
    });
  });
})();
})();

/* =================================================================
   Scroll-Film (05.12.2026, „GTA 6“-Upgrade): Scrollen steuert die Szene.
   ================================================================= */
(function () {
  var spur = document.getElementById('d-sf-spur'), woche = document.getElementById('d-sf-woche');
  if (!spur || !woche) return;
  var RMs = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var TAGE = en ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] : ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
  var UNI = [[0, 0, 1.4, 'Statistik II'], [2, 0, 1.4, 'Übung'], [1, 1.4, 1.4, 'Makroökonomie'], [3, 2.8, 1.4, 'Marketing'], [4, 1.4, 1.4, 'Tutorium'], [0, 4.2, 1.4, 'Seminar']];
  if (en) UNI = [[0, 0, 1.4, 'Statistics II'], [2, 0, 1.4, 'Tutorial'], [1, 1.4, 1.4, 'Macroeconomics'], [3, 2.8, 1.4, 'Marketing'], [4, 1.4, 1.4, 'Tutorial'], [0, 4.2, 1.4, 'Seminar']];
  var JOBS = [[0, 1.6, 1.3, 'Job · 3 Std.'], [1, 3, 2.4, 'Job · 5 Std.'], [2, 1.6, 2.4, 'Job · 5 Std.'], [4, 3, 1.9, 'Job · 3 Std.']];
  if (en) JOBS = JOBS.map(function (x) { return [x[0], x[1], x[2], x[3].replace('Std.', 'hrs')]; });
  var SAETZE = ['Das ist deine Woche.', 'Erst die Uni.', 'Werkstudia liest die Anzeige.', '16 Stunden passen hinein.', 'Unter der 20-Stunden-Grenze. Passt.'];
  if (en) SAETZE = ['This is your week.', 'Lectures first.', 'Werkstudia reads the job ad.', '16 hours fit in.', 'Under the 20-hour limit. Fits.'];
  woche.innerHTML = TAGE.map(function (t) { return '<div class="d-sf-sp"><b>' + t + '</b></div>'; }).join('');
  var sp = [].slice.call(woche.children);
  function setz(liste, kl) {
    return liste.map(function (x) {
      var e = document.createElement('div'); e.className = 'd-sf-blk ' + kl; e.textContent = x[3];
      e.style.top = 'calc(22px + ' + (x[1] * 14) + '%)'; e.style.height = (x[2] * 14) + '%';
      sp[x[0]].appendChild(e); return e;
    });
  }
  var U = setz(UNI, 'd-sf-uni'), J = setz(JOBS, 'd-sf-job');
  var anz = document.getElementById('d-sf-anzeige'), satz = document.getElementById('d-sf-satz'), bal = document.querySelector('#d-sf-balken span');
  if (RMs || !('requestAnimationFrame' in window)) { anz.style.opacity = 0; return; }
  document.querySelector('.d-sf').classList.add('d-sf-an');
  function k(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function e3(x) { return 1 - Math.pow(1 - x, 3); }
  var letzt = -1;
  function bild() {
    var r = spur.getBoundingClientRect(), H = spur.offsetHeight - innerHeight;
    var p = k(-r.top / Math.max(1, H));
    var t = e3(k(p / 0.25));
    /* Handy (06.12.2026, Jan: „passt nicht vom Format“): flacher kippen, weniger weit fliegen, damit alles im Bild bleibt */
    var m = innerWidth < 761;
    woche.style.transform = m ? 'rotateX(' + (t * 22) + 'deg) rotateZ(' + (-t * 5) + 'deg) scale(' + (1 - t * .04) + ')'
                              : 'rotateX(' + (t * 38) + 'deg) rotateZ(' + (-t * 14) + 'deg) translateY(' + (-t * 20) + 'px)';
    U.forEach(function (e, i) { var q = e3(k((p - 0.18 - i * 0.03) / 0.15)); e.style.transform = 'translateZ(' + ((1 - q) * (m ? 110 : 220)) + 'px)'; e.style.opacity = q; });
    var a = k((p - 0.42) / 0.12);
    anz.style.transform = 'translateY(' + ((1 - e3(a)) * (m ? 18 : 40)) + 'px) rotate(' + (m ? 0 : 4 - 4 * a) + 'deg)';
    anz.style.opacity = p > 0.75 ? 1 - k((p - 0.75) / 0.1) : a;
    J.forEach(function (e, i) { var q = e3(k((p - 0.55 - i * 0.04) / 0.14)); e.style.transform = 'translateZ(' + ((1 - q) * (m ? 140 : 300)) + 'px) translateY(' + ((1 - q) * (m ? -30 : -60)) + 'px)'; e.style.opacity = q; });
    bal.style.width = (e3(k((p - 0.6) / 0.25)) * 80) + '%';
    var n = p < .15 ? 0 : p < .38 ? 1 : p < .55 ? 2 : p < .8 ? 3 : 4;
    if (n !== letzt) { letzt = n; satz.style.opacity = 0; setTimeout(function () { satz.textContent = SAETZE[n]; satz.style.opacity = 1; }, 140); }
  }
  var raf = 0, sicht = false;
  function los() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; bild(); }); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { sicht = es[0].isIntersecting; if (sicht) los(); }, { rootMargin: '200px 0px' }).observe(spur); else sicht = true;
  addEventListener('scroll', function () { if (sicht) los(); }, { passive: true });
  addEventListener('resize', los);
  bild();
})();

/* ===== Film-Stelle im Kino-Look (14.12.2026) =====
   Dunkle Bühne wie der Film /film Fassung 12: Seidenlicht (läuft nur sichtbar), Lichtblitz und
   Unschärfe beim ersten Sichtbarwerden, Fenster kippt aus der Tiefe, am Computer leichte Mausneigung. */
(function () {
  var band = document.querySelector('.d-film-band'); if (!band) return;
  var buehne = band.querySelector('.d-film-raster'), fenster = band.querySelector('.d-film-fenster'), text = band.querySelector('.d-film-text');
  if (!buehne || !fenster) return;
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var en = document.documentElement.lang === 'en';
  band.classList.add('d-kino-film');
  var mitte = fenster.querySelector('.d-film-mitte .d-film-play'); if (mitte) mitte.setAttribute('data-wort', en ? 'Watch' : 'Ansehen');
  var seide = document.createElement('canvas'); seide.className = 'd-kino-seide'; seide.setAttribute('aria-hidden', 'true');
  var licht = document.createElement('div'); licht.className = 'd-kino-licht'; licht.setAttribute('aria-hidden', 'true');
  //  Seide und Licht liegen im ganzen Abschnitt (Hintergrund der Seite), nicht in einer Karte – Jan 14.12.
  band.insertBefore(licht, band.firstChild); band.insertBefore(seide, band.firstChild);
  var knopf = text && text.querySelector('.d-film-ton');
  if (knopf) {
    var info = document.createElement('p'); info.className = 'd-film-info';
    info.innerHTML = '<i aria-hidden="true"></i>' + (en ? 'One minute · with sound · German with subtitles' : 'Eine Minute · mit Ton und Untertiteln');
    knopf.parentNode.insertBefore(info, knopf.nextSibling);
  }
  if (!('IntersectionObserver' in window) || RM) band.classList.add('ist-gesehen');
  else new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { band.classList.add('ist-gesehen'); io.disconnect(); } }, { threshold: 0.3 }).observe(buehne);

  var c = seide.getContext && seide.getContext('2d'); if (!c) return;
  var w = 0, h = 0, dpr = Math.min(2, window.devicePixelRatio || 1), sicht = false, t0 = performance.now(), raf = 0, zuletzt = 0;
  function mass() { var r = band.getBoundingClientRect(); w = r.width; h = r.height; seide.width = Math.round(w * dpr); seide.height = Math.round(h * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function malen(t) {
    c.clearRect(0, 0, w, h);
    var N = w < 700 ? 24 : 40, s = t / 1000;
    for (var i = 0; i < N; i++) {
      var k = i / N, a = .07 + .32 * Math.pow(Math.sin(k * Math.PI), 3), g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(226,233,242,0)'); g.addColorStop(.35, 'rgba(226,233,242,' + a + ')');
      g.addColorStop(.7, 'rgba(226,233,242,' + (a * .6) + ')'); g.addColorStop(1, 'rgba(226,233,242,0)');
      c.strokeStyle = g; c.lineWidth = .9; c.beginPath();
      for (var x = -20; x <= w + 20; x += 16) {
        var u = x / w;
        var y = h * (.66 + .16 * k) - h * .34 * Math.pow(u, 1.6) + Math.sin(u * 3.1 + s * .45 + k * 2.2) * h * .06 + Math.sin(u * 7.3 - s * .3 + k * 5.1) * h * .016 * (1 - k);
        if (x === -20) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
    }
  }
  function bild(t) { raf = 0; if (t - zuletzt > 45) { zuletzt = t; malen(t - t0); } if (sicht && !RM && !document.hidden) raf = requestAnimationFrame(bild); }
  function weiter() { if (!raf && sicht && !RM) raf = requestAnimationFrame(bild); }
  mass(); malen(4000);
  if ('ResizeObserver' in window) new ResizeObserver(function () { mass(); malen(performance.now() - t0); }).observe(band);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { sicht = es[0].isIntersecting; weiter(); }).observe(band);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) weiter(); });
  //  Mausneigung nur am Computer
  if (!RM && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    buehne.addEventListener('pointermove', function (e) {
      var r = buehne.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      fenster.style.setProperty('--ky', (-5 + x * 6).toFixed(2) + 'deg'); fenster.style.setProperty('--kx', (3 - y * 5).toFixed(2) + 'deg');
    });
    buehne.addEventListener('pointerleave', function () { fenster.style.removeProperty('--ky'); fenster.style.removeProperty('--kx'); });
  }
})();
