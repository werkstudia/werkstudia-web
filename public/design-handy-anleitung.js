/* ======================================================================
   Werkstudia · /handy – das Handy ist die Anleitung (01.11.2026)
   ----------------------------------------------------------------------
   Links stehen die Schritte (iPhone | Android | Am Computer), rechts
   zeigt ein gezeichnetes Handy genau den Schritt, der links leuchtet.
   Alles in unserer Designsprache gezeichnet, keine Kopie fremder
   Oberflächen. Nur am Ende („Fertig“) die echte App (Bildschirmfoto
   der Vorschau mit erfundenen Stellen) und eine Beispiel-Meldung.

   Bühne 390 × 844, per transform auf die Größe des Schirms gebracht.
   Der Finger fährt immer zur echten Lage des Knopfs (Lage wird
   gemessen, nicht geschätzt – Jans Regel vom 01.11.).
   Eigene Uhr: läuft nur sichtbar, hält bei „Pause“, bei verdecktem Tab
   und außerhalb des Bildschirms. „Bewegung reduzieren“: kein Ablauf,
   jeder Schritt zeigt sofort sein fertiges Bild; Schritte bleiben klickbar.
   Vorher: design-handy-film.js (liegt unverlinkt daneben).
   ====================================================================== */
(function () {
'use strict';
var schirm = document.querySelector('[data-hy-schirm]');
if (!schirm) return;
var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function svg(inhalt, cls) { return '<svg class="' + (cls || 'hy-sym') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inhalt + '</svg>'; }

/* ---------- Strichsymbole (eigene, schlicht) ---------- */
var S = {
  zurueck: '<path d="M15 5l-7 7 7 7"/>',
  vor: '<path d="M9 5l7 7-7 7"/>',
  teilen: '<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/>',
  buch: '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>',
  tabs: '<rect x="4" y="7" width="12" height="12" rx="2.5"/><path d="M8 4h9.5A2.5 2.5 0 0 1 20 6.5V16"/>',
  kopieren: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/>',
  brille: '<circle cx="7" cy="14" r="3.5"/><circle cx="17" cy="14" r="3.5"/><path d="M10.5 14h3M3.5 13l2-6M20.5 13l-2-6"/>',
  stern: '<path d="m12 3.5 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/>',
  plus: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
  lupe: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  schloss: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M8.5 11V8.5a3.5 3.5 0 0 1 7 0V11"/>',
  punkte: '<circle cx="12" cy="5.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="18.5" r="1.3" fill="currentColor"/>',
  zu: '<path d="M7 7l10 10M17 7 7 17"/>',
  welt: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z"/>',
  // Startbildschirm (allgemeine Zeichen, keine fremden App-Symbole)
  kal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  uhr: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  kamera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
  ort: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  notiz: '<rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>',
  note: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  wolke: '<path d="M7 18h10.5a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.3 9.5 4.3 4.3 0 0 0 7 18z"/>',
  bild: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17l5-5 4 4 2.5-2.5 3.5 3.5"/>',
  post: '<rect x="3.5" y="6" width="17" height="12.5" rx="2.5"/><path d="M4 7.5l8 6 8-6"/>',
  rechner: '<rect x="6" y="3.5" width="12" height="17" rx="2.5"/><path d="M9 7.5h6M9 12h.01M12 12h.01M15 12h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01"/>',
  zahnrad: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2 18 18M6 18l1.8-1.8M16.2 7.8 18 6"/>',
  hoerer: '<path d="M6.5 4h3l1.5 4-2 1.5a10 10 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 4.5 6a2 2 0 0 1 2-2z"/>',
  blase: '<path d="M4.5 11.5c0-4 3.4-7 7.5-7s7.5 3 7.5 7-3.4 7-7.5 7a8.300 8.300 0 0 1-3-.55L4.5 19.5l1.2-3.3a6.700 6.700 0 0 1-1.2-4.7z"/>',
  kompass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>'
};

/* ---------- Bühne ---------- */
var buehne = el('div', 'hy-buehne');
buehne.innerHTML = [
  // Statuszeile + Kamerainsel
  '<div class="hy-status"><span class="hy-uhr">9:41</span><span class="hy-insel"></span><span class="hy-zeichen">',
  '<svg viewBox="0 0 17 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.6" y="5.5" width="3" height="6.5" rx="1"/><rect x="9.2" y="3" width="3" height="9" rx="1"/><rect x="13.8" y=".4" width="3" height="11.6" rx="1"/></svg>',
  '<svg viewBox="0 0 28 13"><rect x=".6" y=".6" width="24" height="11.8" rx="3.8" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.1"/><rect x="2.3" y="2.3" width="17.5" height="8.4" rx="2.4"/><path opacity=".45" d="M26.3 4.6c1 .4 1.5 1 1.5 1.9s-.5 1.5-1.5 1.9z"/></svg>',
  '</span></div>',

  // 1) Seite im Browser (iPhone: Leiste unten) – mit Teilen-Blatt
  '<div class="hy-e hy-e-browser-i">',
    seiteHtml(false),
    '<div class="hy-leiste-i">',
      '<div class="hy-adresse">' + svg(S.schloss, 'hy-sym hy-sym-klein') + 'werkstudia.de</div>',
      '<div class="hy-knopfreihe">',
        '<span>' + svg(S.zurueck) + '</span><span class="hy-aus">' + svg(S.vor) + '</span>',
        '<span class="hy-teilen" data-hy-ziel="teilen">' + svg(S.teilen) + '</span>',
        '<span>' + svg(S.buch) + '</span><span>' + svg(S.tabs) + '</span>',
      '</div>',
    '</div>',
    '<div class="hy-schleier"></div>',
    '<div class="hy-blatt">',
      '<div class="hy-blatt-kopf"><img src="/icon-192.png" alt=""><div><b>Werkstudia aufs Handy</b><span>werkstudia.de</span></div><i>' + svg(S.zu) + '</i></div>',
      '<div class="hy-blatt-liste"><div class="hy-blatt-rolle">',
        zeile('Kopieren', S.kopieren), zeile('Zur Leseliste', S.brille), zeile('Lesezeichen hinzufügen', S.buch),
        zeile('Zu Favoriten', S.stern), zeile('Zum Home-Bildschirm', S.plus, 'data-hy-ziel="home-zeile"'), zeile('Auf der Seite suchen', S.lupe),
      '</div></div>',
    '</div>',
  '</div>',

  // 2) „Zum Home-Bildschirm“ – Bestätigen
  '<div class="hy-e hy-e-dialog-i">',
    '<div class="hy-dlg-leiste"><span>Abbrechen</span><b data-hy-ziel="hinzufuegen">Hinzufügen</b></div>',
    '<h3 class="hy-dlg-titel">Zum Home-Bildschirm</h3>',
    '<div class="hy-dlg-karte"><img src="/icon-192.png" alt=""><div><b>Werkstudia<i></i></b><span>werkstudia.de/handy</span></div></div>',
    '<p class="hy-dlg-text">Werkstudia bekommt ein eigenes Symbol auf deinem Startbildschirm und öffnet sich wie jede andere App.</p>',
  '</div>',

  // 3) Seite im Browser (Android: Leiste oben) – mit Installieren-Fenster
  '<div class="hy-e hy-e-browser-a">',
    '<div class="hy-leiste-a"><div class="hy-adresse">' + svg(S.schloss, 'hy-sym hy-sym-klein') + 'werkstudia.de/handy</div><span>' + svg(S.punkte) + '</span></div>',
    seiteHtml(true),
    '<div class="hy-schleier"></div>',
    '<div class="hy-installieren">',
      '<div class="hy-inst-kopf"><img src="/icon-192.png" alt=""><div><b>Werkstudia</b><span>werkstudia.de</span></div></div>',
      '<h3>App installieren?</h3>',
      '<div class="hy-inst-knoepfe"><span>Abbrechen</span><b data-hy-ziel="installieren">Installieren</b></div>',
    '</div>',
  '</div>',

  // 4) Kamera (vom Computer aus)
  '<div class="hy-e hy-e-kamera">',
    '<div class="hy-kam-tisch"><div class="hy-kam-schirm"><img src="/handy-qr.svg" alt=""></div></div>',
    '<div class="hy-kam-rahmen"><i></i><i></i><i></i><i></i></div>',
    '<div class="hy-kam-link" data-hy-ziel="link">' + svg(S.kompass) + '<div><b>werkstudia.de/handy</b><span>Im Browser öffnen</span></div></div>',
    '<div class="hy-kam-ausloeser"></div>',
  '</div>',

  // 5) Startbildschirm
  '<div class="hy-e hy-e-home">',
    homeHtml(),
  '</div>',

  // 6) Die App (echtes Bild) + Meldung
  '<div class="hy-e hy-e-app">',
    '<img class="hy-app-bild" src="/bilder/app-stellen.jpg" alt="">',
    '<img class="hy-app-leiste" src="/bilder/app-stellen.jpg" alt="">',
  '</div>',
  '<div class="hy-meldung">',
    '<img src="/icon-192.png" alt="">',
    '<div><p><b>Werkstudia</b><span>jetzt</span></p><strong>Neue Stelle passt zu dir</strong><em>Werkstudent Datenanalyse · Beispiel Logistik GmbH, Köln · 20 h</em></div>',
  '</div>',

  '<span class="hy-finger"></span>',
  '<span class="hy-strich"></span>'
].join('');

function seiteHtml(android) {
  return '<div class="hy-seite' + (android ? ' hy-seite-a' : '') + '">' +
    '<div class="hy-s-kopf"><img src="/logo.png" alt=""></div>' +
    '<span class="hy-s-pille"><i></i>App</span>' +
    '<p class="hy-s-h1">Werkstudia<span>aufs Handy.</span></p>' +
    '<p class="hy-s-text">Ohne App Store, ohne Download. Eigenes Symbol, Vollbild – wie jede andere App.</p>' +
    (android ? '<b class="hy-s-knopf" data-hy-ziel="jetzt">Jetzt installieren</b>' : '<span class="hy-s-linie"></span><span class="hy-s-linie hy-kurz"></span>') +
  '</div>';
}
function zeile(text, sym, attr) { return '<div class="hy-zeile" ' + (attr || '') + '><span>' + text + '</span>' + svg(sym) + '</div>'; }
function homeHtml() {
  var apps = [['kal', 'Kalender'], ['uhr', 'Uhr'], ['kamera', 'Kamera'], ['ort', 'Karten'],
              ['notiz', 'Notizen'], null, ['wolke', 'Wetter'], ['bild', 'Fotos'],
              ['post', 'Mail'], ['rechner', 'Rechner'], ['note', 'Musik'], ['zahnrad', 'System']];
  var h = '<div class="hy-home-raster">';
  apps.forEach(function (a) {
    if (!a) { h += '<div class="hy-app-zelle hy-ws-zelle" data-hy-ziel="symbol"><img class="hy-ws-symbol" src="/icon-192.png" alt=""><span>Werkstudia</span></div>'; return; }
    h += '<div class="hy-app-zelle"><i>' + svg(S[a[0]]) + '</i><span>' + a[1] + '</span></div>';
  });
  h += '</div><div class="hy-dock">';
  ['hoerer', 'blase', 'kompass', 'note'].forEach(function (n) { h += '<i>' + svg(S[n]) + '</i>'; });
  return h + '</div>';
}

schirm.appendChild(buehne);
schirm.classList.add('ist-bereit');
var finger = $('.hy-finger', buehne);
function ziel(n) { return $('[data-hy-ziel="' + n + '"]', buehne); }

/* ---------- Größe ---------- */
var massstab = 1;
function messen() {
  massstab = schirm.clientWidth / 390;
  buehne.style.transform = 'scale(' + massstab + ')';
}
messen();
if (window.ResizeObserver) new ResizeObserver(messen).observe(schirm); else addEventListener('resize', messen);

// Startpunkt der wachsenden App = Lage des Werkstudia-Symbols
function lage(e) {
  var b = buehne.getBoundingClientRect(), r = e.getBoundingClientRect();
  return { x: (r.left - b.left) / massstab, y: (r.top - b.top) / massstab, w: r.width / massstab, h: r.height / massstab };
}

/* ---------- Zustände ---------- */
var FLAGS = ['blatt-auf', 'blatt-rollt', 'zeile-an', 'teilen-an', 'dialog-i', 'inst-auf', 'jetzt-an', 'inst-an',
             'symbol-da', 'app-auf', 'meldung-da', 'kam-da', 'kam-fest', 'link-da', 'link-an', 'hinzu-an', 'hell'];
function ebene(namen, hell) {
  buehne.setAttribute('data-ebene', namen);
  buehne.classList.toggle('hell', !!hell);
}
function an(f) { buehne.classList.add(f); }
function fingerZu(n) {
  var e = ziel(n); if (!e) return;
  var l = lage(e);
  // Lage über „translate“, Drücken über „scale“ – getrennt, sonst zieht das
  // Drücken den Finger mit (Jan, 01.11.: Klick-Effekt verrutschte).
  finger.style.translate = (l.x + l.w / 2 - 23) + 'px ' + (l.y + l.h / 2 - 23) + 'px';
  finger.classList.add('da');
}
function tipp() { finger.classList.remove('tippt'); void finger.offsetWidth; finger.classList.add('tippt'); }
function fingerWeg() { finger.classList.remove('da', 'tippt'); }
function appStart() {
  var l = lage(ziel('symbol').querySelector('img'));
  buehne.style.setProperty('--app-von', 'inset(' + l.y + 'px ' + (390 - l.x - l.w) + 'px ' + (844 - l.y - l.h) + 'px ' + l.x + 'px round 16px)');
}

// Fertig-Szene gemeinsam für iPhone und Android
function fertig() {
  return {
    dauer: 7000,
    basis: function () { ebene('home'); appStart(); },
    ab: [[350, function () { an('symbol-da'); }],
         [1500, function () { fingerZu('symbol'); }],
         [2150, tipp],
         [2450, function () { fingerWeg(); an('app-auf'); ebene('home app', true); }],  // App ist hell (Liquid Glass, seit 01.11.)
         [3500, function () { an('meldung-da'); }]]
  };
}

var WEGE = {
  ios: [
    { dauer: 2600, basis: function () { ebene('browser-i', true); }, ab: [] },
    { dauer: 2800, basis: function () { ebene('browser-i', true); },
      ab: [[300, function () { fingerZu('teilen'); }], [1100, function () { tipp(); an('teilen-an'); }], [1500, function () { fingerWeg(); an('blatt-auf'); }]] },
    { dauer: 3200, basis: function () { ebene('browser-i', true); an('teilen-an'); an('blatt-auf'); },
      ab: [[500, function () { an('blatt-rollt'); }], [1400, function () { fingerZu('home-zeile'); }], [2100, function () { tipp(); an('zeile-an'); }]] },
    { dauer: 2800, basis: function () { ebene('browser-i dialog-i', true); an('teilen-an'); an('blatt-auf'); an('blatt-rollt'); },
      ab: [[700, function () { fingerZu('hinzufuegen'); }], [1450, function () { tipp(); an('hinzu-an'); }]] },
    fertig()
  ],
  android: [
    { dauer: 2400, basis: function () { ebene('browser-a', true); }, ab: [] },
    { dauer: 2600, basis: function () { ebene('browser-a', true); },
      ab: [[300, function () { fingerZu('jetzt'); }], [1050, function () { tipp(); an('jetzt-an'); }], [1450, function () { fingerWeg(); an('inst-auf'); }]] },
    { dauer: 2600, basis: function () { ebene('browser-a', true); an('inst-auf'); },
      ab: [[500, function () { fingerZu('installieren'); }], [1200, function () { tipp(); an('inst-an'); }], [1700, function () { fingerWeg(); buehne.classList.remove('inst-auf'); }]] },
    fertig()
  ],
  rechner: [
    { dauer: 2800, basis: function () { ebene('kamera'); },
      ab: [[150, function () { an('kam-da'); }], [1100, function () { an('kam-fest'); }]] },
    { dauer: 2800, basis: function () { ebene('kamera'); an('kam-da'); an('kam-fest'); },
      ab: [[200, function () { an('link-da'); }], [900, function () { fingerZu('link'); }], [1550, function () { tipp(); an('link-an'); }]] },
    { dauer: 2800, basis: function () { ebene('browser-i', true); }, ab: [] }
  ]
};

/* ---------- Ablauf mit eigener Uhr ---------- */
var weg = 'ios', schritt = 0, zeit = 0, naechste = 0, laeuft = false, sichtbar = true, angehalten = false, letzte = 0;
var wahl = $$('[data-hy-tab]');
var pause = $('[data-hy-pause]');

function setzeSchritt(n) {
  var liste = WEGE[weg];
  schritt = (n + liste.length) % liste.length;
  zeit = 0; naechste = 0;
  FLAGS.forEach(function (f) { buehne.classList.remove(f); });
  fingerWeg();
  // Ohne Übergänge springen, damit der Grundzustand sofort steht
  buehne.classList.add('sofort');
  liste[schritt].basis();
  if (RM) { liste[schritt].ab.forEach(function (a) { a[1](); }); fingerWeg(); naechste = 99; }
  void buehne.offsetWidth;
  buehne.classList.remove('sofort');
  // Schritte links
  $$('#hy-weg-' + weg + ' [data-hy-schritt]').forEach(function (b, i) {
    var aktiv = i === schritt;
    b.parentNode.classList.toggle('ist-aktiv', aktiv);
    b.parentNode.classList.toggle('ist-fertig', i < schritt);
    if (aktiv) { b.setAttribute('aria-current', 'step'); b.parentNode.style.setProperty('--dauer', liste[schritt].dauer + 'ms'); }
    else b.removeAttribute('aria-current');
    // Fortschrittsbalken neu starten
    if (aktiv) { b.parentNode.classList.remove('ist-aktiv'); void b.offsetWidth; b.parentNode.classList.add('ist-aktiv'); }
  });
}
function waehle(neu, fokus) {
  weg = neu;
  wahl.forEach(function (t) {
    var ja = t.getAttribute('data-hy-tab') === neu;
    t.setAttribute('aria-selected', ja ? 'true' : 'false');
    t.tabIndex = ja ? 0 : -1;
    if (ja && fokus) t.focus();
  });
  $$('.hy-weg').forEach(function (p) { p.hidden = p.getAttribute('data-weg') !== neu; });
  setzeSchritt(0);
}
function takt(jetzt) {
  if (!laeuft) return;
  var dt = Math.min(100, jetzt - (letzte || jetzt)); letzte = jetzt;
  zeit += dt;
  var s = WEGE[weg][schritt];
  while (naechste < s.ab.length && zeit >= s.ab[naechste][0]) { s.ab[naechste][1](); naechste++; }
  if (zeit >= s.dauer) setzeSchritt(schritt + 1);
  requestAnimationFrame(takt);
}
function pruefen() {
  var soll = !RM && sichtbar && !angehalten && !document.hidden;
  document.querySelector('.hy-raster').classList.toggle('ist-pause', !soll);
  if (soll && !laeuft) { laeuft = true; letzte = 0; requestAnimationFrame(takt); }
  if (!soll) laeuft = false;
}

/* ---------- Bedienung ---------- */
wahl.forEach(function (t, i) {
  t.addEventListener('click', function () { waehle(t.getAttribute('data-hy-tab')); });
  t.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    waehle(wahl[(i + d + wahl.length) % wahl.length].getAttribute('data-hy-tab'), true);
  });
});
$$('[data-hy-schritt]').forEach(function (b) {
  b.addEventListener('click', function () { setzeSchritt(+b.getAttribute('data-hy-schritt')); });
});
function pauseText() {
  pause.setAttribute('aria-label', angehalten ? 'Vorführung weiterlaufen lassen' : 'Vorführung anhalten');
  pause.classList.toggle('ist-an', angehalten);
}
if (pause && !RM) {
  pause.hidden = false; pauseText();
  pause.addEventListener('click', function () { angehalten = !angehalten; pauseText(); pruefen(); });
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(function (e) { sichtbar = e[0].isIntersecting; pruefen(); }, { threshold: .15 }).observe(schirm);
}
document.addEventListener('visibilitychange', pruefen);
// Links auf #qr (z. B. von anderen Seiten) öffnen den Computer-Weg
function hashPruefen() { if (location.hash === '#qr') waehle('rechner'); }
addEventListener('hashchange', hashPruefen);

/* ---------- Start: der Weg, der zum Gerät passt ---------- */
var ua = navigator.userAgent || '';
var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
var android = /Android/.test(ua);
var start = android ? 'android' : ios ? 'ios' : (window.matchMedia && matchMedia('(pointer: fine)').matches ? 'rechner' : 'ios');
if (location.hash === '#qr') start = 'rechner';
if (ios || android) {
  var t = $('[data-hy-tab="' + start + '"]'); if (t) t.insertAdjacentHTML('afterbegin', '<span class="hy-dein"><span class="hy-vh">Dein Gerät: </span></span>');
}
waehle(start);
pruefen();
})();
