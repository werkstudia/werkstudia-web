/* ======================================================================
   Werkstudia · Stellen für Besucher (Design „Wochenplan“)
   - Kopf: Anzeigen kommen rein, nur Werkstudentenjobs bleiben
     (erfundene Beispiele, als solche gekennzeichnet)
   - Beispielkarten: Passungsbalken wachsen, Zahl rollt auf den Wert
   Braucht design.js (window.WSD). Die Liste selbst baut stellen.js.
   ====================================================================== */
(function () {
'use strict';
var D = window.WSD; if (!D) return;
var $ = D.$, $$ = D.$$, RM = D.RM;

/* ---------- Szene im Kopf ---------- */
var ZEILEN = [
  { t: 'Vertriebsmitarbeiter (m/w/d)', u: 'Vollzeit · 40 h pro Woche', raus: 'Vollzeit' },
  { t: 'Werkstudent Softwareentwicklung', u: '15 h pro Woche · Hybrid', drin: '15 h' },
  { t: 'Praktikum Marketing', u: '6 Monate · Vollzeit', raus: 'Praktikum' },
  { t: 'Werkstudent Controlling', u: '12 h pro Woche · vor Ort', drin: '12 h' },
  { t: 'Abschlussarbeit Data Science', u: 'Bachelor oder Master', raus: 'Abschlussarbeit' },
  { t: 'Werkstudent Personal', u: '18 h pro Woche · Remote', drin: '18 h' }
];

var hero = $('.ws-body-stellen .ws-hero-compact .ws-hero-content');
if (hero && !$('.d-sieb')) {
  var links = document.createElement('div');
  while (hero.firstChild) links.appendChild(hero.firstChild);
  hero.classList.add('d-st-kopf');
  hero.appendChild(links);

  var box = document.createElement('div');
  box.className = 'd-sieb';
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Beispiel: Von sechs Anzeigen bleiben die drei Werkstudentenjobs, Vollzeit, Praktikum und Abschlussarbeit fallen raus.');
  box.innerHTML =
    '<div class="d-sieb-kopf" aria-hidden="true"><b>Anzeigen, wie sie reinkommen</b><span class="d-sieb-marke">Beispiel</span></div>' +
    '<ul class="d-sieb-liste" aria-hidden="true">' + ZEILEN.map(function (z) {
      return '<li class="d-sieb-zeile"><span class="d-sieb-text"><b><s>' + z.t + '</s></b><span>' + z.u + '</span></span>' +
        '<span class="d-sieb-urteil">' + (z.raus ? z.raus : z.drin + ' · passt') + '</span></li>';
    }).join('') + '</ul>' +
    '<div class="d-sieb-fuss" aria-hidden="true"><span>Rein: <b id="d-sieb-rein">0</b></span><span>Bei Werkstudia: <b id="d-sieb-drin">0</b></span></div>';
  hero.appendChild(box);

  var zeilen = $$('.d-sieb-zeile', box), reinEl = $('#d-sieb-rein'), drinEl = $('#d-sieb-drin');

  function endstand() {
    zeilen.forEach(function (li, i) {
      li.classList.add(ZEILEN[i].raus ? 'ist-raus' : 'ist-drin');
    });
    reinEl.textContent = ZEILEN.length;
    drinEl.textContent = ZEILEN.filter(function (z) { return !z.raus; }).length;
  }

  if (RM) endstand();
  else {
    var laeuft = false, sicht = false;
    var hoehe = function (li) { return li.getBoundingClientRect().height; };

    async function runde() {
      laeuft = true;
      var rein = 0, drin = 0;
      reinEl.textContent = '0'; drinEl.textContent = '0';
      zeilen.forEach(function (li) {
        li.className = 'd-sieb-zeile'; li.getAnimations().forEach(function (x) { x.cancel(); }); li.style.opacity = '0';
      });
      //  Reinkommen, eine nach der anderen
      for (var i = 0; i < zeilen.length; i++) {
        var li = zeilen[i];
        li.style.opacity = '';
        D.anim(li, [{ transform: 'translateY(-18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: D.SPRING, fill: 'backwards' });
        rein++; reinEl.textContent = rein;
        await D.wait(170);
      }
      await D.wait(650);
      //  Urteil: raus oder drin
      for (var j = 0; j < zeilen.length; j++) {
        var z = ZEILEN[j], el = zeilen[j];
        if (z.raus) {
          el.classList.add('ist-raus');
          D.anim(el, [{ transform: 'none' }, { transform: 'translateX(10px)' }, { transform: 'translateX(4px)' }], { duration: 520, easing: D.SPRING, fill: 'forwards' });
          await D.wait(560);
        } else {
          el.classList.add('ist-drin');
          D.anim(el, [{ transform: 'scale(.98)' }, { transform: 'scale(1.015)' }, { transform: 'none' }], { duration: 520, easing: D.SPRING });
          drin++; drinEl.textContent = drin;
          await D.wait(520);
        }
      }
      await D.wait(3200);
      if (sicht) { D.anim(box, [{ opacity: 1 }, { opacity: .35 }, { opacity: 1 }], { duration: 700 }); await D.wait(350); runde(); }
      else { laeuft = false; }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        sicht = es[0].isIntersecting;
        if (sicht && !laeuft) runde();
      }, { threshold: .35 }).observe(box);
    } else endstand();
  }
}

/* ---------- Beispielkarten: Balken wachsen, Zahl rollt ---------- */
function kartenBeleben() {
  $$('.ws-job-beispiel:not([data-d-belebt])').forEach(function (k, i) {
    k.setAttribute('data-d-belebt', '1');
    if (RM) return;
    var zahl = $('.ws-passung-zahl', k), ziel = parseInt(zahl && zahl.textContent, 10);
    k.classList.add('d-wartet');
    D.sichtbar(k, function () {
      setTimeout(function () {
        k.classList.remove('d-wartet');
        if (zahl && ziel) D.tween(1100, D.E.o3 || null, function (k) { zahl.textContent = Math.round(k * ziel) + ' %'; });
      }, 120 + i * 140);
    });
    D.anim(k, [{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: i * 90, easing: D.GLIDE, fill: 'backwards' });
  });
}

/* ---------- Einzelne Stelle ohne Zugang: verschlossene Karte im Kopf ---------- */
var inhalt = $('#ws-inhalt');
function schloss() {
  if (!inhalt || !$('.ws-vorschau', inhalt) || $('.d-zu')) return;
  var kopf = $('.ws-hero-compact .ws-hero-content'); if (!kopf) return;
  var links = document.createElement('div');
  while (kopf.firstChild) links.appendChild(kopf.firstChild);
  kopf.classList.add('d-st-kopf'); kopf.appendChild(links);
  var k = document.createElement('div');
  k.className = 'd-zu'; k.setAttribute('aria-hidden', 'true');
  k.innerHTML =
    '<div class="d-zu-karte">' +
      '<span class="d-zu-strich w70"></span><span class="d-zu-strich w45"></span>' +
      '<div class="d-zu-tags"><i></i><i></i><i></i></div>' +
      '<div class="d-zu-passung"><span class="d-zu-strich w30"></span><span class="d-zu-balken"><i></i></span></div>' +
      '<span class="d-zu-strich w90"></span><span class="d-zu-strich w80"></span><span class="d-zu-strich w60"></span>' +
    '</div>' +
    '<div class="d-zu-schild"><span class="d-zu-buegel"></span><b>Nach der Anmeldung sichtbar</b><small>Mit Passung, Stunden und Begründung</small></div>';
  kopf.appendChild(k);
  D.anim(k, [{ transform: 'translateY(24px) rotate(1.5deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, easing: D.SPRING, fill: 'backwards' });
  var schild = $('.d-zu-schild', k);
  D.anim(schild, [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: 640, delay: 450, easing: D.SPRING, fill: 'backwards' });
}
if (inhalt && window.MutationObserver) new MutationObserver(schloss).observe(inhalt, { childList: true });
schloss();

var liste = $('#ws-liste') || $('#ws-inhalt');
if (liste && window.MutationObserver) new MutationObserver(kartenBeleben).observe(liste, { childList: true, subtree: true });
kartenBeleben();
})();
