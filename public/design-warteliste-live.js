/* Werkstudia · /warteliste – Ticket (06.12.2026 abends)
   Ticket füllt sich mit Studium/Stadt (+ echte Stellenzahl aus rpc/oeffentliche_zahlen),
   dreht sich beim Antippen um, wackelt einmal als Hinweis, neigt sich am Computer zur Maus.
   Keine Scroll-Animationen. Zurück: Datei von 727b682 holen. */
(function () {
  'use strict';
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tk = document.querySelector('.tk'), form = document.getElementById('d-wl-formular');
  if (!tk) return;
  var F = {}; ['studium', 'stadt', 'stellen', 'stempel'].forEach(function (k) { F[k] = tk.querySelector('[data-tk="' + k + '"]'); });
  var ZAHL = { gesamt: 6000, orte: {} }, beruehrt = false;
  var EN = (document.documentElement.lang || '').indexOf('en') === 0;

  function grob(n) {
    n = Number(n) || 0; var s = n >= 1000 ? 100 : n >= 200 ? 50 : 10;
    return n < 20 ? String(n) : (Math.floor(n / s) * s).toLocaleString(EN ? 'en-GB' : 'de-DE') + '+';
  }
  function setz(el, txt, leer) {
    if (!el) return;
    el.classList.toggle('leer', !!leer);
    if (el.textContent === txt) return;
    el.textContent = txt; el.classList.remove('neu'); void el.offsetWidth; el.classList.add('neu');
  }
  function fuellen() {
    if (!form) return;
    var s = (form.querySelector('input[name="studiengang"]') || {}).value || '';
    var o = (form.querySelector('input[name="stadt"]') || {}).value || '';
    s = s.trim(); o = o.trim();
    setz(F.studium, s || (EN ? 'your degree' : 'dein Studium'), !s);
    setz(F.stadt, o || 'deine Stadt', !o);
    var n = o && ZAHL.orte[o.toLowerCase()];
    setz(F.stellen, n ? grob(n) + ' in ' + o : (/^remote$/i.test(o) ? 'remote' : grob(ZAHL.gesamt)));
  }
  if (form) {
    form.addEventListener('input', fuellen);
    form.addEventListener('click', function () { setTimeout(fuellen, 0); });
  }
  /* Nach dem Eintragen: Ticket gilt */
  document.addEventListener('ws-warteliste-code', function () {
    tk.classList.add('fertig');
    setz(F.stempel, EN ? 'Signed up ✓ You get in on 25 January' : 'Eingetragen ✓ Du bist am 25. Januar drin');
  });

  /* Umdrehen */
  function drehen() { beruehrt = true; tk.classList.remove('wackeln'); tk.classList.toggle('hinten'); }
  tk.addEventListener('click', drehen);
  tk.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drehen(); } });
  if (!RM) setTimeout(function () { if (!beruehrt) { tk.classList.add('wackeln'); setTimeout(function () { tk.classList.remove('wackeln'); }, 1200); } }, 2200);

  /* Neigen zur Maus (nur mit Maus) */
  if (!RM && window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    tk.addEventListener('pointermove', function (e) {
      var r = tk.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      tk.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg'); tk.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
    });
    tk.addEventListener('pointerleave', function () { tk.style.setProperty('--ry', '0deg'); tk.style.setProperty('--rx', '0deg'); });
  }

  var cfg = window.WERKSTUDIA_CONFIG || {};
  if (cfg.supabaseUrl && cfg.supabaseKey) {
    fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/oeffentliche_zahlen', {
      method: 'POST', body: '{}',
      headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseKey, Authorization: 'Bearer ' + cfg.supabaseKey }
    }).then(function (a) { return a.ok ? a.json() : null; }).then(function (d) {
      if (!d) return;
      if (d.stellen) ZAHL.gesamt = d.stellen;
      (d.staedte || []).forEach(function (o) { ZAHL.orte[String(o.ort).toLowerCase()] = o.anzahl; });
      fuellen();
    }).catch(function () {});
  }
  fuellen();
})();

/* Lerngruppen-Szene (06.12.2026): läuft von selbst, „+ Freund einladen“ übernimmt. */
(function () {
  'use strict';
  var E = document.querySelector('.d-lg'); if (!E) return;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PA = E.querySelectorAll('.d-lg-linien path'), FR = E.querySelectorAll('.d-lg-f');
  var ring = E.querySelector('.d-lg-ring'), zahl = E.querySelector('[data-lg-zahl]');
  var link = E.querySelector('.d-lg-link'), knopf = E.querySelector('.d-lg-tipp');
  var n = 0, tim = [], selbst = true;
  function stand(k) {
    n = k;
    for (var i = 0; i < 3; i++) { FR[i].classList.toggle('da', i < k); PA[i].classList.toggle('an', i < k); }
    ring.style.strokeDashoffset = 283 - 283 * k / 3;
    var en = (document.documentElement.lang || '').indexOf('en') === 0;
    zahl.textContent = k + (en ? ' of 3' : ' von 3');
    E.classList.toggle('fertig', k === 3);
    knopf.textContent = k === 3 ? (en ? 'Again' : 'Nochmal') : (en ? '+ Invite a friend' : '+ Freund einladen');
  }
  function t(ms, f) { tim.push(setTimeout(f, ms)); }
  function film() {
    tim.forEach(clearTimeout); tim = [];
    stand(0); link.classList.remove('da');
    if (!selbst || RM) return;
    t(500, function () { link.classList.add('da'); });
    t(1700, function () { link.classList.remove('da'); stand(1); });
    t(2700, function () { stand(2); });
    t(3700, function () { stand(3); });
    t(8200, film);
  }
  knopf.addEventListener('click', function () {
    if (selbst) { selbst = false; tim.forEach(clearTimeout); tim = []; link.classList.remove('da'); stand(n === 3 ? 0 : n); }
    stand(n === 3 ? 0 : n + 1);
  });
  stand(0);
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); film(); } }, { threshold: .4 });
    io.observe(E);
  } else film();
})();
