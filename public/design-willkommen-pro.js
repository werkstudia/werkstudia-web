/* ============================================================
   Willkommen bei Pro – Ablauf und Klang (02.11.2026)
   ------------------------------------------------------------
   Jedes Bild wird aus der Zeit berechnet: seek(t). Live treibt
   die Uhr des Klangs (oder die Bildschirm-Uhr) seek an; für
   Aufnahmen ruft das Aufnahme-Werkzeug seek(t) Bild für Bild.

   Ablauf (Sekunden):
     0,15  sieben Tagesspalten wachsen, Tage Mo–So
     0,75  graue Blöcke fallen in die Woche (Free-Woche)
     2,00  grüner Lichtstreifen: Spalte für Spalte wird grün,
           darunter je ein Pro-Wort
     3,95  die Woche holt kurz Luft und fliegt in die Pro-Karte
     4,95  Schlag: Karte steht, Ring, Funken (Blöcke), Schein
     5,15  Glanz über die Karte, Name tippt sich ein
     5,75  Kicker, Überschrift, Text, Knopf
    15,00  von selbst weiter in die Übersicht

   Klang: wird im Browser gerechnet (keine Datei). Dieselbe
   Funktion baut ihn live und für die Aufnahme (OfflineAudioContext).

   Vorschau ohne Kauf: /willkommen-pro?vorschau=1&name=Lena
   (keine Weiterleitung, kein Laden des Namens aus der Datenbank).
   ============================================================ */
(function () {
'use strict';

var Q = new URLSearchParams(location.search);
var VORSCHAU = Q.get('vorschau') === '1';
var AUFNAHME = !!window.__render;
var RUHIG = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var PASS = Q.get('pass') === '1';
var ERSTE = (Q.get('erste') || '').replace(/[^0-9.]/g, '').slice(0, 10);

var ENDE = 7.2;          // ab hier ruht das Bild
var WEITER = 15;         // dann weiter in die Übersicht
window.DAUER = 9.6;      // Länge der Aufnahme

/* ---------- Helfer ---------- */
function $(id) { return document.getElementById(id); }
function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
function prog(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
function lerp(a, b, p) { return a + (b - a) * p; }
function eOut(p) { return 1 - Math.pow(1 - p, 3); }
function eIn(p) { return p * p * p; }
function eInOut(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
function eBack(p) { var c = 1.7, d = c + 1; return 1 + d * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
function zufall(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function mischen(a, b, p) { return a.map(function (v, i) { return v + (b[i] - v) * p; }); }
function rgba(c) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + c[3].toFixed(3) + ')'; }

/* ---------- Die Woche ----------
   Je Spalte: Uni unten, Job oben (Anteile der Spaltenhöhe).
   Die Summe ist die Höhe des Balkens auf der Karte.  */
var TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
var WOCHE = [[.30, .25], [.25, .55], [.35, .25], [.20, .75], [.30, .38], [0, .32], [0, .22]];
var WORTE = ['Sofort', 'Erinnert', 'Abgeglichen', 'Eingeordnet', 'Verglichen', 'Eingetragen', 'Gefiltert'];
var GRAU_UNI = [255, 255, 255, .10], GRAU_JOB = [255, 255, 255, .26];
var GRUEN = [46, 221, 164, 1], GRUEN_HELL = [46, 221, 164, .42];

var SCAN_A = 2.0, SCAN_B = 3.9;
function trefferZeit(i) { // wann der Streifen die Mitte von Spalte i erreicht
  var f = (i + .5) / 7;
  return SCAN_A + (SCAN_B - SCAN_A) * (f + .08) / 1.16;
}
function landeZeit(i, k) { return .95 + i * .13 + k * .11; }

/* ---------- Bauen ---------- */
var gw = $('wp-gw'), tage = $('wp-tage'), scan = $('wp-scan'), wort = $('wp-wort'), funken = $('wp-funken');
var karte = $('wp-karte'), kw = $('wp-kw'), ring = $('wp-ring'), glanz = $('wp-glanz');
var raster = document.querySelector('.wp-raster'), schein = document.querySelector('.wp-schein'), blitz = document.querySelector('.wp-blitz');
var nameEl = $('wp-name'), zeile = $('wp-zeile');
var textTeile = Array.prototype.slice.call(document.querySelectorAll('.wp-text > *'));
var h1Worte = [];

var linien = [], segmente = [], wortEls = [], funkenEls = [];
var boden = document.createElement('i'); boden.className = 'wp-gw-boden'; gw.appendChild(boden);
for (var i = 0; i <= 7; i++) { var l = document.createElement('i'); l.className = 'wp-gw-linie'; gw.appendChild(l); linien.push(l); }
WOCHE.forEach(function (sp, i) {
  sp.forEach(function (h, k) {
    if (!h) return;
    var s = document.createElement('i'); s.className = 'wp-seg'; gw.appendChild(s);
    segmente.push({ el: s, i: i, k: k, h: h, unter: k === 1 ? sp[0] : 0, job: k === 1 });
  });
  var t = document.createElement('span'); t.textContent = TAGE[i]; tage.appendChild(t);
});
Array.prototype.forEach.call(kw.children, function (b, i) { b.style.height = ((WOCHE[i][0] + WOCHE[i][1]) * 100) + '%'; });
WORTE.forEach(function (w) { var s = document.createElement('span'); s.textContent = w; wort.appendChild(s); wortEls.push(s); });
(function () {
  var r = zufall(11);
  for (var n = 0; n < 18; n++) {
    var f = document.createElement('i'); funken.appendChild(f);
    var gr = 6 + r() * 10;
    funkenEls.push({ el: f, w: (r() * Math.PI * 2), d: 140 + r() * 260, gr: gr, hoch: gr * (1 + r() * 1.6),
      dreh: (r() - .5) * 120, gruen: r() > .3, verz: r() * .12 });
    f.style.width = gr + 'px'; f.style.height = (gr * (1 + r() * 1.6)) + 'px';
    f.style.background = r() > .3 ? 'var(--job)' : 'rgba(255,255,255,.75)';
  }
})();
Array.prototype.forEach.call(document.querySelectorAll('[data-worte]'), function (z) {
  var worte = z.textContent.trim().split(/\s+/);
  z.textContent = '';
  worte.forEach(function (w, n) {
    var s = document.createElement('span'); s.className = 'w'; s.textContent = w; z.appendChild(s);
    if (n < worte.length - 1) z.appendChild(document.createTextNode(' '));
    h1Worte.push(s);
  });
});

/* ---------- Texte je nach Kauf ---------- */
var heute = new Date();
function datum(d) { return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
$('wp-art').textContent = PASS ? 'Pro-Pass' : 'Abo';
$('wp-seit').textContent = 'seit ' + datum(heute);
/* Seit 02.11.2026 (Bezahl-Funktion Version 14): Pro gilt immer sofort.
   ?pass=1 – Pro-Pass gekauft. ?erste=TT.MM.JJJJ – Abo aus der Gründerwoche:
   Pro gilt sofort, die erste Abbuchung ist erst an diesem Tag.  */
if (PASS) {
  $('wp-kicker').textContent = 'Dein Pro-Pass läuft';
  $('wp-unter').textContent = 'Danke, dass du das hier möglich machst. Dein Pass gilt ab sofort und endet danach von selbst – kein Abo, keine Kündigung, keine weitere Abbuchung.';
} else if (ERSTE) {
  $('wp-kicker').textContent = 'Dein Abo ist abgeschlossen';
  $('wp-unter').textContent = 'Danke, dass du das hier möglich machst. Pro gilt ab sofort. Die erste Abbuchung ist am ' + ERSTE + ', danach monatlich.';
}

/* Name auf der Karte: Vorname aus dem Lebenslauf. Ohne Namen ruhig „Pro-Mitglied“. */
var NAME = 'Pro-Mitglied';
if (VORSCHAU || AUFNAHME) { if (Q.get('name')) NAME = Q.get('name').slice(0, 24); }
else { nameLaden(); }
function nameLaden() {
  var cfg = window.WERKSTUDIA_CONFIG || {};
  if (!cfg.supabaseUrl || !cfg.supabaseKey) return;
  var s = document.createElement('script');
  s.src = '/vendor/supabase-js-2.117.3.js';
  s.onload = function () {
    try {
      var c = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } });
      c.from('lebenslauf').select('vorname').maybeSingle().then(function (r) {
        var v = r && r.data && String(r.data.vorname || '').trim().split(/\s+/)[0];
        if (v) { NAME = v.slice(0, 24); if (zuletzt >= 0) seek(zuletzt); }
      });
    } catch (e) {}
  };
  document.head.appendChild(s);
}

/* ---------- Maße ---------- */
var M = {};
function messen() {
  var vw = innerWidth, vh = innerHeight;
  var alt = karte.style.transform; karte.style.transform = 'none';
  var r = kw.getBoundingClientRect();
  karte.style.transform = alt;
  var kr = document.querySelector('.wp-karte-platz').getBoundingClientRect();
  var schmal = vw < 600;
  var w = Math.min(vw - 56, 660);
  var h = Math.min(w * (schmal ? .78 : .42), vh * (vh < 520 ? .3 : .34));
  var x = (vw - w) / 2, y = vh * (schmal ? .40 : .43) - h / 2;
  var gap = Math.min(w * (6 / Math.max(r.width, 1)), w * .05);
  M = { vw: vw, vh: vh, w: w, h: h, x: x, y: y, gap: gap, spalte: (w - gap * 6) / 7, ziel: r, karte: kr };
  gw.style.width = w + 'px'; gw.style.height = h + 'px';
  tage.style.left = x + 'px'; tage.style.width = w + 'px'; tage.style.top = (y + h + 14) + 'px';
  tage.style.columnGap = gap + 'px';
  scan.style.top = (y - 18) + 'px'; scan.style.height = (h + 36) + 'px';
  wort.style.top = Math.min(y + h + 48, vh - wort.offsetHeight - 10) + 'px';
  linien.forEach(function (l, n) { l.style.left = (n === 0 ? 0 : n === 7 ? w - 1 : n * (M.spalte + gap) - gap / 2) + 'px'; });
}

/* ---------- Ein Bild ---------- */
var zuletzt = -1;
function seek(t) {
  zuletzt = t;
  var vw = M.vw, w = M.w, h = M.h;

  // Hintergrund-Raster
  raster.style.opacity = (prog(t, 0, 1.2) * .9).toFixed(3);

  // Spaltenlinien und Boden
  var aus = 1 - prog(t, 3.95, 4.35);
  boden.style.transform = 'scaleX(' + eOut(prog(t, .1, .85)).toFixed(4) + ')';
  boden.style.opacity = aus;
  linien.forEach(function (l, n) {
    var p = eOut(prog(t, .15 + n * .085, .6 + n * .085));
    l.style.transform = 'scaleY(' + p.toFixed(4) + ')';
    l.style.opacity = (p * aus).toFixed(3);
  });
  Array.prototype.forEach.call(tage.children, function (s, n) {
    var p = prog(t, .45 + n * .07, .8 + n * .07);
    var hit = prog(t, trefferZeit(n) - .02, trefferZeit(n) + .25);
    s.style.opacity = (p * aus).toFixed(3);
    s.style.color = hit > 0 ? rgba(mischen([143, 160, 182, 1], [46, 221, 164, 1], hit)) : '';
    s.style.transform = 'translateY(' + ((1 - eOut(p)) * 8).toFixed(2) + 'px)';
  });

  // Verdichten: kurz Luft holen, dann in die Karte
  var luft = prog(t, 3.95, 4.15);
  var c = eInOut(prog(t, 4.12, 4.95));
  var z = M.ziel;
  var sx = lerp(1, z.width / w, c), sy = lerp(1, z.height / h, c);
  var bx = lerp(M.x, z.left, c), by = lerp(M.y, z.top, c);
  var atem = 1 + Math.sin(Math.PI * luft) * .035 * (1 - c);
  bx -= (w * sx) * (atem - 1) / 2; by -= (h * sy) * (atem - 1) / 2;
  gw.style.transform = 'translate(' + bx.toFixed(2) + 'px,' + by.toFixed(2) + 'px) scale(' + (sx * atem).toFixed(5) + ',' + (sy * atem).toFixed(5) + ')';
  var gwWeg = prog(t, 4.9, 5.0);
  gw.style.opacity = (1 - gwWeg).toFixed(3);
  kw.style.opacity = gwWeg.toFixed(3);

  // Blöcke
  segmente.forEach(function (s) {
    var L = landeZeit(s.i, s.k);
    var p = prog(t, L - .42, L);
    var fall = (1 - eBack(p)) * -h * .55;
    var H = trefferZeit(s.i);
    var an = prog(t, H - .03, H + .22);
    var farbe = s.job ? mischen(GRAU_JOB, GRUEN, an) : mischen(GRAU_UNI, GRUEN_HELL, an);
    farbe = mischen(farbe, GRUEN, c);
    var spalt = M.gap * .5 * (1 - c);
    var hoehe = s.h * h - (s.unter ? spalt : 0);
    var unten = s.unter * h + (s.unter ? spalt : 0);
    var el = s.el;
    el.style.left = (s.i * (M.spalte + M.gap)).toFixed(2) + 'px';
    el.style.width = M.spalte.toFixed(2) + 'px';
    el.style.height = Math.max(0, hoehe).toFixed(2) + 'px';
    el.style.top = (h - unten - hoehe).toFixed(2) + 'px';
    el.style.opacity = p > 0 ? Math.min(1, p * 3).toFixed(3) : 0;
    el.style.transform = 'translateY(' + fall.toFixed(2) + 'px)';
    el.style.background = rgba(farbe);
    var glut = an > 0 ? Math.max(0, 1 - prog(t, H, H + .7)) : 0;
    el.style.boxShadow = glut > 0 ? '0 0 ' + (30 * glut).toFixed(1) + 'px ' + (4 * glut).toFixed(1) + 'px rgba(46,221,164,' + (.7 * glut).toFixed(3) + ')' : 'none';
    el.style.borderRadius = lerp(8, 8 * w / M.ziel.width * .5, c).toFixed(2) + 'px';
  });

  // Lichtstreifen
  var sp = prog(t, SCAN_A, SCAN_B);
  scan.style.left = (M.x + lerp(-.08, 1.08, sp) * w).toFixed(2) + 'px';
  scan.style.opacity = (sp > 0 && sp < 1) ? Math.min(1, sp * 8, (1 - sp) * 8).toFixed(3) : 0;

  // Pro-Wörter unter der Woche
  wortEls.forEach(function (el, n) {
    var a = trefferZeit(n) - .06, b = n < 6 ? trefferZeit(n + 1) - .06 : SCAN_B + .3;
    var rein = eOut(prog(t, a + .06, a + .2)), raus = eIn(prog(t, b, b + .16));
    var y = (1 - rein) * 115 - raus * 115;
    el.style.transform = 'translateY(' + y.toFixed(1) + '%)';
    el.style.opacity = (Math.min(1, rein * 1.4) * (1 - prog(t, b, b + .07))).toFixed(3);
  });

  // Karte richtet sich auf
  var kp = prog(t, 4.2, 4.97);
  var ke = eBack(kp);
  var schweb = t > ENDE ? Math.sin((t - ENDE) * 1.1) : 0;
  karte.style.opacity = Math.min(1, kp * 2.2).toFixed(3);
  karte.style.transform = 'rotateX(' + ((1 - ke) * 62 + (kipp.x)).toFixed(2) + 'deg) rotateY(' + kipp.y.toFixed(2) + 'deg) ' +
    'translateY(' + ((1 - ke) * 60 + schweb * -4).toFixed(2) + 'px) scale(' + lerp(.86, 1, ke).toFixed(4) + ')';

  // Schlag: Ring, Blitz, Schein, Funken
  var s1 = prog(t, 4.95, 5.85);
  ring.style.opacity = s1 > 0 ? ((1 - s1) * .9).toFixed(3) : 0;
  ring.style.transform = 'scale(' + (1 + eOut(s1) * .22).toFixed(4) + ',' + (1 + eOut(s1) * .36).toFixed(4) + ')';
  var bl = prog(t, 4.93, 5.0) * (1 - prog(t, 5.0, 5.7));
  blitz.style.opacity = bl.toFixed(3);
  schein.style.opacity = (prog(t, 4.95, 5.6) * (1 - prog(t, 5.6, 7.2) * .45) + (t > ENDE ? Math.sin((t - ENDE) * .8) * .05 : 0)).toFixed(3);
  var mx = M.karte.left + M.karte.width / 2, my = M.karte.top + M.karte.height / 2;
  funkenEls.forEach(function (f) {
    var p = prog(t, 4.95 + f.verz, 6.0 + f.verz);
    if (p <= 0 || p >= 1) { f.el.style.opacity = 0; return; }
    var e = eOut(p), d = f.d * Math.min(1, vw / 900 + .35);
    var x = mx + Math.cos(f.w) * d * e - f.gr / 2, y = my + Math.sin(f.w) * d * e * .8 + p * p * 60 - f.hoch / 2;
    f.el.style.opacity = ((1 - p) * .95).toFixed(3);
    f.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (f.dreh * e).toFixed(1) + 'deg) scale(' + (1 - p * .5).toFixed(3) + ')';
  });

  // Glanz über die Karte
  var g = prog(t, 5.15, 5.95);
  glanz.style.opacity = (g > 0 && g < 1) ? 1 : 0;
  glanz.style.transform = 'translateX(' + lerp(-120, 300, eInOut(g)).toFixed(1) + '%) skewX(-16deg)';

  // Name tippt sich ein, Zeile darunter
  var np = prog(t, 5.25, 5.25 + Math.min(.7, NAME.length * .07));
  var n = Math.round(np * NAME.length);
  var cursor = t > 5.2 && t < 6.4 && (np < 1 || Math.floor(t * 3) % 2 === 0);
  if (nameEl.getAttribute('data-n') !== n + '|' + cursor + '|' + NAME) {
    nameEl.textContent = NAME.slice(0, n);
    if (cursor) { var cu = document.createElement('span'); cu.className = 'wp-cursor'; nameEl.appendChild(cu); }
    nameEl.setAttribute('data-n', n + '|' + cursor + '|' + NAME);
  }
  zeile.style.opacity = eOut(prog(t, 5.6, 6.0)).toFixed(3);

  // Text darunter
  var zeiten = [5.75, 0, 6.45, 6.7, 6.9];
  textTeile.forEach(function (el, k) {
    if (k === 1) return;
    var p = eOut(prog(t, zeiten[k], zeiten[k] + .5));
    el.style.opacity = p.toFixed(3);
    el.style.transform = 'translateY(' + ((1 - p) * 14).toFixed(2) + 'px)';
    el.style.pointerEvents = p > .6 ? '' : 'none';  // unsichtbarer Knopf darf nicht weiterleiten
  });
  h1Worte.forEach(function (el, k) {
    var a = 5.9 + k * .07 + (k >= 3 ? .12 : 0);
    var p = prog(t, a, a + .55);
    el.style.opacity = Math.min(1, p * 2).toFixed(3);
    el.style.transform = 'translateY(' + ((1 - eBack(p)) * 26).toFixed(2) + 'px)';
  });
  $('wp-fuell').style.transform = 'scaleX(' + prog(t, 6.9, WEITER).toFixed(4) + ')';
}
window.seek = seek;

/* ---------- Maus: die Karte kippt eine Spur mit ---------- */
var kipp = { x: 0, y: 0 }, kippZiel = { x: 0, y: 0 };
if (!AUFNAHME && !RUHIG && window.matchMedia && matchMedia('(pointer: fine)').matches) {
  addEventListener('pointermove', function (e) {
    kippZiel.y = (e.clientX / innerWidth - .5) * 10;
    kippZiel.x = -(e.clientY / innerHeight - .5) * 8;
  });
}

/* ============================================================
   Klang
   ------------------------------------------------------------
   Wochenplan in Tönen: tiefer Grund, Ticken der Spalten, weiche
   Tropfen der Blöcke, sieben Glockentöne (D-Dur-Pentatonik,
   wandern mit dem Streifen von links nach rechts), Sog, Schlag
   mit aufblühendem Akkord, ein feines Funkeln beim Glanz.
   ============================================================ */
function klang(ctx, ziel, t0, mitTipp) {
  var r = zufall(7);
  var SR = ctx.sampleRate;
  function rauschen(sek) {
    var b = ctx.createBuffer(1, Math.floor(SR * sek), SR), d = b.getChannelData(0);
    for (var n = 0; n < d.length; n++) d[n] = r() * 2 - 1;
    return b;
  }
  var RAUSCH = rauschen(2.5);

  var gesamt = ctx.createGain(); gesamt.gain.value = 1.3;
  var komp = ctx.createDynamicsCompressor();
  komp.threshold.value = -14; komp.ratio.value = 3; komp.attack.value = .004; komp.release.value = .25;
  gesamt.connect(komp); komp.connect(ziel);

  // Hall aus gerechnetem Nachklang
  var hall = ctx.createConvolver();
  var lang = Math.floor(SR * 3.2), ib = ctx.createBuffer(2, lang, SR);
  for (var ch = 0; ch < 2; ch++) {
    var d = ib.getChannelData(ch);
    for (var n = 0; n < lang; n++) d[n] = (r() * 2 - 1) * Math.pow(1 - n / lang, 3.2);
  }
  hall.buffer = ib;
  var hallPegel = ctx.createGain(); hallPegel.gain.value = .32;
  hall.connect(hallPegel); hallPegel.connect(gesamt);

  function kette(start, pan, zumHall) {
    var g = ctx.createGain(); g.gain.value = 0;
    var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.value = pan || 0; g.connect(p); p.connect(gesamt); if (zumHall) { var s = ctx.createGain(); s.gain.value = zumHall; p.connect(s); s.connect(hall); } }
    else { g.connect(gesamt); }
    return g;
  }
  function ton(f, start, dauer, o) {
    o = o || {};
    var T = t0 + start;
    var osz = ctx.createOscillator(); osz.type = o.typ || 'sine';
    osz.frequency.setValueAtTime(f, T);
    if (o.nach) osz.frequency.exponentialRampToValueAtTime(o.nach, T + (o.gleit || dauer));
    if (o.verstimmt) osz.detune.value = o.verstimmt;
    var g = kette(start, o.pan, o.hall);
    var spitze = o.pegel || .1, an = o.an || .005;
    g.gain.setValueAtTime(0, T);
    g.gain.linearRampToValueAtTime(spitze, T + an);
    if (o.halt) { g.gain.setTargetAtTime(0, T + an, o.halt); g.gain.setValueAtTime(spitze * Math.exp(-(dauer - an - .02) / o.halt), T + dauer - .02); g.gain.linearRampToValueAtTime(0, T + dauer); }
    else g.gain.exponentialRampToValueAtTime(.0001, T + dauer);
    var vorher = osz;
    if (o.filter) {
      var fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = o.q || .7;
      fl.frequency.setValueAtTime(o.filter[0], T);
      if (o.filter[1]) fl.frequency.exponentialRampToValueAtTime(o.filter[1], T + (o.filter[2] || dauer));
      if (o.filter[3]) fl.frequency.exponentialRampToValueAtTime(o.filter[3], T + dauer);
      osz.connect(fl); vorher = fl;
    }
    vorher.connect(g);
    osz.start(T); osz.stop(T + dauer + .05);
    return g;
  }
  function geraeusch(start, dauer, o) {
    var T = t0 + start;
    var q = ctx.createBufferSource(); q.buffer = RAUSCH; q.loop = true;
    var f = ctx.createBiquadFilter(); f.type = o.typ || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.von, T);
    if (o.bis) f.frequency.exponentialRampToValueAtTime(o.bis, T + dauer);
    var g = kette(start, o.pan, o.hall);
    q.connect(f); f.connect(g);
    return { g: g, q: q, T: T };
  }

  // 0 · Einrasten beim Tipp auf „Pro freischalten“ (kurz vor Sekunde 0)
  if (mitTipp && t0 >= .3) {
    var E = -.28;
    ton(1320, E, .18, { nach: 1760, gleit: .05, pegel: .07, hall: .5 });
    ton(659.25, E + .02, .5, { pegel: .06, hall: .7 });
    ton(110, E, .25, { nach: 55, gleit: .15, pegel: .35, an: .003 });
    var kl = geraeusch(E, .04, { von: 3800, q: 6, hall: .2 });
    kl.g.gain.setValueAtTime(0, kl.T); kl.g.gain.linearRampToValueAtTime(.4, kl.T + .002); kl.g.gain.exponentialRampToValueAtTime(.001, kl.T + .04);
    kl.q.start(kl.T); kl.q.stop(kl.T + .06);
  }

  // 1 · Grund: tiefe Fläche D, wird bis zum Sog dichter
  [[73.42, 0, -6], [110, 0, 6], [146.83, .4, 0]].forEach(function (x) {
    var T = t0 + x[1];
    var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = x[0]; o.detune.value = x[2];
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(180, T); f.frequency.exponentialRampToValueAtTime(420, t0 + 3.9);
    f.frequency.exponentialRampToValueAtTime(1600, t0 + 4.9);
    var g = kette(x[1], 0, .4);
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(.05, T + 1.6);
    g.gain.setValueAtTime(.05, t0 + 3.9); g.gain.linearRampToValueAtTime(.075, t0 + 4.9);
    g.gain.linearRampToValueAtTime(0, t0 + 5.0);
    o.connect(f); f.connect(g); o.start(T); o.stop(t0 + 5.1);
  });

  // 2 · Ticken der Spalten
  for (var i = 0; i <= 7; i++) {
    var st = .15 + i * .085;
    var k = geraeusch(st, .05, { von: 2600 + i * 180, q: 9, pan: -.7 + i * .2, hall: .3 });
    k.g.gain.setValueAtTime(0, k.T); k.g.gain.linearRampToValueAtTime(.5, k.T + .002); k.g.gain.exponentialRampToValueAtTime(.001, k.T + .05);
    k.q.start(k.T, r()); k.q.stop(k.T + .07);
  }

  // 3 · Tropfen der Blöcke
  var tief = [146.83, 164.81, 185, 220, 246.94, 293.66, 329.63];
  WOCHE.forEach(function (sp, i) {
    sp.forEach(function (h, k) {
      if (!h) return;
      var L = landeZeit(i, k);
      ton(tief[i] * (k ? 1.5 : 1) * 2, L - .01, .22, { nach: tief[i] * (k ? 1.5 : 1), gleit: .06, pegel: .11, pan: -.6 + i * .2, hall: .2 });
    });
  });

  // 4 · Glocken beim Freischalten
  var glocke = [587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.51];
  for (var j = 0; j < 7; j++) {
    var H = trefferZeit(j), pan = -.75 + j * .25;
    ton(glocke[j], H, 1.6, { pegel: .085, pan: pan, hall: .9 });
    ton(glocke[j] * 2.005, H, .6, { pegel: .03, pan: pan, hall: .9 });
    ton(glocke[j] * 3.01, H, .25, { pegel: .012, pan: pan, hall: .6 });
    ton(glocke[j] / 2, H, .9, { typ: 'triangle', pegel: .04, pan: pan, hall: .4 });
  }
  var lauf = geraeusch(SCAN_A, SCAN_B - SCAN_A, { von: 1800, bis: 7000, q: 6, pan: 0, hall: .5 });
  lauf.g.gain.setValueAtTime(0, lauf.T); lauf.g.gain.linearRampToValueAtTime(.05, lauf.T + .3);
  lauf.g.gain.linearRampToValueAtTime(0, lauf.T + SCAN_B - SCAN_A);
  lauf.q.start(lauf.T); lauf.q.stop(lauf.T + SCAN_B - SCAN_A + .1);

  // 5 · Sog in die Karte
  var sog = geraeusch(3.95, 1.0, { von: 260, bis: 6500, q: 1.4, hall: .3 });
  sog.g.gain.setValueAtTime(0, sog.T); sog.g.gain.linearRampToValueAtTime(.06, sog.T + .25);
  sog.g.gain.exponentialRampToValueAtTime(.32, sog.T + .97); sog.g.gain.linearRampToValueAtTime(0, sog.T + 1.0);
  sog.q.start(sog.T); sog.q.stop(sog.T + 1.05);
  ton(220, 4.05, .92, { nach: 880, gleit: .9, typ: 'triangle', pegel: .04, an: .6 });

  // 6 · Schlag und Akkord
  var S = 4.95;
  ton(150, S, .7, { nach: 38, gleit: .4, pegel: .95, an: .003 });
  var th = geraeusch(S, .18, { typ: 'lowpass', von: 1400, bis: 200, q: .7 });
  th.g.gain.setValueAtTime(.6, th.T); th.g.gain.exponentialRampToValueAtTime(.001, th.T + .18);
  th.q.start(th.T); th.q.stop(th.T + .2);
  [146.83, 220, 293.66, 369.99, 440, 554.37, 659.25].forEach(function (f, n) {
    ton(f, S, 4.6, { typ: n < 3 ? 'sawtooth' : 'triangle', pegel: n < 3 ? .06 : .07, an: .02, halt: 1.0,
      filter: [500, 4200, .25, 1100], q: 1, pan: (n % 2 ? .35 : -.35) * (n / 6), hall: .8, verstimmt: n % 2 ? 5 : -5 });
  });
  [1174.66, 1479.98, 1760, 2349.32].forEach(function (f, n) {
    ton(f, S + .05 + n * .04, 4.4, { pegel: .035, an: .3, halt: 1.4, pan: n % 2 ? .6 : -.6, hall: 1.2 });
  });

  // 7 · Funkeln beim Glanz (links nach rechts)
  [1760, 2217.46, 2637.02, 3520].forEach(function (f, n) {
    ton(f, 5.2 + n * .08, .5, { pegel: .028, pan: -.6 + n * .4, hall: 1 });
  });
  // 8 · leiser Abschluss, wenn der Text steht
  ton(587.33, 6.0, 2.4, { pegel: .05, hall: 1 });
  ton(880, 6.12, 2.4, { pegel: .04, hall: 1 });
  ton(1174.66, 6.24, 2.4, { pegel: .03, hall: 1 });

  return gesamt;
}
window.WPKlang = klang;

/* ---------- Ton an/aus ---------- */
var tonKnopf = $('wp-ton');
var tonAus = false;
try { tonAus = localStorage.getItem('ws-ton') === 'aus'; } catch (e) {}
var actx = null, pegel = null, t0 = 0;
function knopfZeigen() {
  tonKnopf.classList.toggle('ist-aus', tonAus);
  tonKnopf.setAttribute('aria-label', tonAus ? 'Ton einschalten' : 'Ton ausschalten');
  tonKnopf.title = tonAus ? 'Ton an' : 'Ton aus';
}
knopfZeigen();
tonKnopf.addEventListener('click', function (e) {
  e.stopPropagation();
  tonAus = !tonAus;
  try { localStorage.setItem('ws-ton', tonAus ? 'aus' : 'an'); } catch (er) {}
  if (pegel && actx) pegel.gain.setTargetAtTime(tonAus ? 0 : 1, actx.currentTime, .05);
  knopfZeigen();
});

/* ---------- Start: erst „Pro freischalten“ (03.11.2026) ----------
   Wer von Stripe kommt, hat auf dieser Seite noch nichts getan – ohne
   Tippen gibt kein Browser Ton frei. Deshalb ein bewusster erster
   Moment: „Dein Pro ist bereit.“ + Knopf „Pro freischalten“. Der Tipp
   startet Sequenz und Klang. Ohne Tipp nach 8 s von selbst, ohne Ton.
   iPhone: Ton wird im click-Ereignis (Loslassen) freigeschaltet;
   audioSession „playback“ + stummer Ton, damit er auch bei
   Stummschalter spielt.  */
var TOR_VOR = .32;              // vom Tipp bis zur Sekunde 0 der Sequenz
var tor = $('wp-tor'), torKnopf = $('wp-tor-knopf');
var torTeile = tor ? Array.prototype.slice.call(tor.querySelectorAll('[data-tor]')) : [];
var torRinge = tor ? Array.prototype.slice.call(tor.querySelectorAll('.wp-tor-ring')) : [];
if (tonAus && tor) { var th = tor.querySelector('.wp-tor-ton'); if (th) th.textContent = 'Ton ist aus'; }

function torBild(g, aus, druck) {
  if (!tor) return;
  var zeiten = [.1, .28, .46, .8];
  torTeile.forEach(function (el, k) {
    var p = prog(g, zeiten[k], zeiten[k] + .55);
    var e = k === 2 ? eBack(p) : eOut(p);
    el.style.opacity = Math.min(1, p * 1.6).toFixed(3);
    el.style.transform = k === 2
      ? 'scale(' + (lerp(.86, 1, e) * (1 - druck * .07) * (1 + aus * .08)).toFixed(4) + ')'
      : 'translateY(' + ((1 - e) * 12 - aus * 10).toFixed(2) + 'px)';
  });
  var atem = .5 + .5 * Math.sin(g * 2.6);
  torKnopf.style.boxShadow = '0 0 0 1px rgba(46,221,164,.5),0 18px 50px -14px rgba(46,221,164,' + (.55 + atem * .35 + druck * .3).toFixed(3) + '),0 0 ' + (30 + atem * 26).toFixed(1) + 'px rgba(46,221,164,' + (.18 + atem * .14).toFixed(3) + ')';
  torRinge.forEach(function (r, k) {
    var ph = g - 1 - k * .8;
    if (ph < 0 || aus > 0) { r.style.opacity = 0; return; }
    ph = (ph % 1.6) / 1.6;
    r.style.opacity = ((1 - ph) * .7).toFixed(3);
    r.style.transform = 'scale(' + (1 + eOut(ph) * .55).toFixed(4) + ',' + (1 + eOut(ph) * .75).toFixed(4) + ')';
  });
  tor.style.opacity = (1 - eIn(aus)).toFixed(3);
  tor.style.visibility = aus >= 1 ? 'hidden' : '';
}

var uhrStart = 0, laeuft = false, mitKlang = false;
var torStart = performance.now(), torWeg = 0, torDruck = 0;
function jetzt() {
  if (mitKlang && actx && actx.state === 'running') return actx.currentTime - t0;
  return (performance.now() - uhrStart) / 1000;
}
function bild() {
  kipp.x += (kippZiel.x - kipp.x) * .08; kipp.y += (kippZiel.y - kipp.y) * .08;
  var jetztMs = performance.now();
  if (tor && tor.style.visibility !== 'hidden') {
    var aus = torWeg ? clamp((jetztMs - torWeg) / 420, 0, 1) : 0;
    var dr = torDruck ? Math.max(0, 1 - (jetztMs - torDruck) / 260) : 0;
    torBild((jetztMs - torStart) / 1000, aus, dr);
  }
  if (laeuft) {
    var t = jetzt();
    seek(t);
    if (!VORSCHAU && t >= WEITER) { location.replace('/app'); return; }
  }
  requestAnimationFrame(bild);
}
function starten(klingt) {
  if (laeuft) return; laeuft = true;
  torWeg = performance.now();
  if (klingt && actx) {
    pegel = actx.createGain(); pegel.gain.value = tonAus ? 0 : 1; pegel.connect(actx.destination);
    t0 = actx.currentTime + TOR_VOR;
    klang(actx, pegel, t0, true);
    mitKlang = true;
  }
  uhrStart = performance.now() + TOR_VOR * 1000;
}
function stummerTon() {
  //  Ein winziger stummer Ton über ein Audio-Element stellt iPhones
  //  ohne audioSession auf „Wiedergabe“ (spielt dann trotz Stummschalter).
  try {
    var n = 800, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), i;
    var w = function (o, t) { for (i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    var a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
    a.setAttribute('playsinline', ''); a.volume = 0.01;
    var z = a.play(); if (z && z.catch) z.catch(function () {});
  } catch (e) {}
}
function freischalten(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  if (laeuft) return;
  torDruck = performance.now();
  clearTimeout(vonSelbst);
  var AC = window.AudioContext || window.webkitAudioContext;
  if (AC && !tonAus) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (er) {}
    stummerTon();
    try { actx = new AC(); if (actx.resume) actx.resume().catch(function () {}); } catch (er) { actx = null; }
  }
  starten(!!actx);
}
var vonSelbst = 0;

function los() {
  messen();
  addEventListener('resize', function () { messen(); if (zuletzt >= 0) seek(zuletzt); });
  if (AUFNAHME) {
    document.body.classList.add('wp-aufnahme');
    if (TOR_AUFNAHME) { torBild(0, 0, 0); seek(0); }
    else { if (tor) tor.style.visibility = 'hidden'; seek(0); }
    return;
  }
  if (RUHIG) {
    //  Bewegung reduzieren: kein Tor, gleich das Endbild.
    if (tor) tor.style.visibility = 'hidden';
    seek(ENDE); if (!VORSCHAU) setTimeout(function () { location.replace('/app'); }, WEITER * 1000); return;
  }
  seek(0);
  torStart = performance.now();
  torKnopf.addEventListener('click', freischalten);
  tor.addEventListener('click', freischalten);   // daneben tippen zählt auch
  //  Kein Vorauswählen des Knopfs (zeigt sonst den Tastatur-Rahmen) –
  //  Enter und Leertaste schalten direkt frei.
  addEventListener('keydown', function (e) {
    if (!laeuft && (e.key === 'Enter' || e.key === ' ') && !tonKnopf.contains(e.target)) freischalten(e);
  });
  vonSelbst = setTimeout(function () { starten(false); }, 8000);
  requestAnimationFrame(bild);
}

/* Aufnahme mit Tor (?tor=1): erst 2,4 s das Tor mit Tipp, dann die Sequenz. */
var TOR_AUFNAHME = AUFNAHME && Q.get('tor') === '1';
var TOR_REC = 2.4;
if (TOR_AUFNAHME) {
  window.DAUER = 9.6 + TOR_REC;
  window.seek = function (t) {
    var tip = TOR_REC - TOR_VOR;
    torBild(t, clamp((t - tip) / .42, 0, 1), t > tip ? Math.max(0, 1 - (t - tip) / .26) : 0);
    seek(t - TOR_REC);
  };
  window.WPAufnahmeT0 = TOR_REC;
}

$('wp-weiter').addEventListener('click', function (e) { if (VORSCHAU) e.preventDefault(); });

if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { requestAnimationFrame(los); });
else addEventListener('load', los);

})();
