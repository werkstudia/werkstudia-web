/* ======================================================================
   Werkstudia · Stadt- und Berufsseiten (30.10.2026), Design „Wochenplan“
   - „Worin gerade gesucht wird“ / „Wo es diese Stellen gibt“ als Balken
   - „Was gerade dazukommt“ als Zu- und Abfluss pro Woche
   Alle Zahlen werden aus dem Seitentext gelesen – nichts wird erfunden.
   Klappt das Lesen nicht, bleibt die Seite einfach, wie sie ist.
   Zurück: design-einbauen.py --raus, oder die beiden Dateien leeren.
   ====================================================================== */
(function () {
'use strict';
var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function sichtbar(el, fn) {
  if (RM || !('IntersectionObserver' in window)) { fn(); return; }
  var io = new IntersectionObserver(function (e) {
    if (e[0].isIntersecting) { io.disconnect(); fn(); }
  }, { rootMargin: '0px 0px -12% 0px' });
  io.observe(el);
}

/* ---------- Balken ---------- */
function balken(ul) {
  if (ul.classList.contains('d-at-balken')) return;
  var li = Array.prototype.slice.call(ul.children), werte = li.map(function (l) {
    var s = l.querySelector('span'); return s ? parseInt(s.textContent.replace(/\D/g, ''), 10) : NaN;
  });
  if (!li.length || werte.some(isNaN)) return;
  var max = Math.max.apply(null, werte) || 1;
  ul.classList.add('d-at-balken');
  li.forEach(function (l, i) {
    l.style.setProperty('--anteil', (werte[i] / max).toFixed(3));
    l.style.setProperty('--nr', i);
  });
  sichtbar(ul, function () { ul.classList.add('ist-da'); });
}

/* ---------- Zu- und Abfluss ---------- */
function fluss(karte) {
  var p = karte.querySelector('p');
  if (!p || karte.querySelector('.d-at-fluss')) return;
  var t = p.textContent.replace(/\s+/g, ' ');
  var neu = t.match(/letzten sieben Tagen .*?(\d+) Werkstudentenstellen?/),
      rein = t.match(/rund (\d+) pro Woche/),
      raus = t.match(/ungefähr (\d+) verschwinden/);
  if (!neu || !rein || !raus) return;
  neu = +neu[1]; rein = +rein[1]; raus = +raus[1];
  var max = Math.max(rein, raus, neu, 1);
  var box = document.createElement('div');
  box.className = 'd-at-fluss';
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Pro Woche kommen rund ' + rein + ' Stellen dazu, ungefähr ' + raus + ' verschwinden wieder. In den letzten sieben Tagen ' + neu + ' neu.');
  //  Ab vielen Stellen steht ein Kästchen für mehrere – sonst wird es unlesbar.
  var je = max > 24 ? Math.ceil(max / 20) : 1;
  function reihe(kl, zahl, text) {
    var n = Math.round(zahl / je), kaest = '';
    if (zahl > 0 && n < 1) n = 1;
    for (var i = 0; i < n; i++) kaest += '<i style="--nr:' + i + '"></i>';
    return '<div class="d-at-reihe ' + kl + '"><b>' + (kl === 'raus' ? '−' : '+') + zahl + '</b>' +
      '<div class="d-at-kaest">' + kaest + '</div><span>' + text + '</span></div>';
  }
  box.innerHTML =
    '<p class="d-at-kopf">Im Schnitt pro Woche <small>(letzte vier Wochen' + (je > 1 ? ', ein Kästchen ≈ ' + je + ' Stellen' : '') + ')</small></p>' +
    reihe('rein', rein, 'kommen dazu') + reihe('raus', raus, 'verschwinden wieder') +
    '<p class="d-at-fuss"><span class="d-at-punkt"></span><b>' + neu + '</b> ' + (neu === 1 ? 'Stelle ist' : 'Stellen sind') + ' in den letzten sieben Tagen dazugekommen und noch offen.</p>';
  p.parentNode.insertBefore(box, p.nextSibling);
  sichtbar(box, function () { box.classList.add('ist-da'); });
}

function alles() {
  document.querySelectorAll('.ws-beruf-zahlen ul.ws-beruf-orte, #ws-beruf-zahlen ul.ws-beruf-orte').forEach(balken);
  var n = document.getElementById('neu');
  if (n && n.classList.contains('legal-card')) fluss(n);
}
alles();
var z = document.querySelector('#ws-beruf-zahlen, .ws-beruf-zahlen');
if (z && 'MutationObserver' in window) new MutationObserver(alles).observe(z, { childList: true, subtree: true });
})();
