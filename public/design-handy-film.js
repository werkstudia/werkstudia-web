/* ======================================================================
   Werkstudia · Der Film im Handy auf /handy (30.10.2026, 2. Fassung)
   ----------------------------------------------------------------------
   Zeigt die echte App: alle Bildschirme sind Aufnahmen der App selbst
   (Vorschau mit erfundenem Konto und erfundenen Stellen, keine echten
   Daten), Ordner /bilder/film. Neu aufgenommen am 01.11.2026 mit
   intern/werkzeuge/film/3-app-fotos.js und 4-bilder-zuschneiden.py.
   Eine Einstellung, 29 Sekunden, 58 Takte zu je 0,5 s, in Schleife.
   In der Stelle haelt die Zeit 4 Takte an (Takt 29,4): Dort scrollt die
   Anzeige zu Arbeitsweg, Lohn im Vergleich und Lebenslauf-Abgleich.
   Angaben unten in Film-Takten (ohne die 4 Takte Halt):
     Takt  0–8   Startbildschirm, Symbol springt auf, Tipp, die App wächst heraus (Übersicht)
     Takt  8–13  Übersicht scrollt, Tipp auf „Stellen“
     Takt 13–29  Stellen: Stern tippen („Gemerkt – …“), Tipp auf die Stelle, Stelle scrollt
                 (Arbeitsweg → Lohn im Vergleich → Lebenslauf-Abgleich)
     Takt 29–40  Schwarze Flut → Sperrbildschirm, Meldung kommt, langes Drücken
     Takt 40–50  Flut → Bewerbungen: Beworben → Nachgefasst → Im Gespräch, dann „Gespräch vorbereiten“
     Takt 50–54  Die Meldung flutet und zieht sich ins Symbol zurück. Letztes Bild = erstes Bild.
   zeichnen(t) ist eine reine Rechnung aus der Zeit: keine CSS-Übergänge,
   keine Zufallszahlen. Läuft nur sichtbar; bei „Bewegung reduzieren“ ein Standbild.
   ====================================================================== */
(function () {
'use strict';
var platz = document.querySelector('[data-d-film]');
if (!platz) return;
var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var BILD = '/bilder/film/';

/* ---------- Werkzeuge ---------- */
var TAKT = 0.5, HALT = 4, DAUER = (54 + HALT) * TAKT;
function klemm(x, a, b) { return x < a ? a : x > b ? b : x; }
function lin(a, b, p) { return a + (b - a) * p; }
function ein(b, b0, b1) { return klemm((b - b0) / (b1 - b0), 0, 1); }
function weich(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
function raus(p) { return 1 - Math.pow(1 - p, 3); }
function rein(p) { return p * p * p; }
function feder(b, b0, w, z) {
  var t = (b - b0) * TAKT; if (t <= 0) return 0;
  w = w || 16; z = z || .55;
  var wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t));
}
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
function bild(src, cls) { var i = el('img', cls); i.src = BILD + src; i.alt = ''; i.decoding = 'async'; return i; }
function setz(e, css) { for (var k in css) e.style[k] = css[k]; }
function rechteck(e, x, y, w, h, r) { setz(e, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', borderRadius: (r || 0) + 'px' }); }

/* ---------- Bühne: 390 × 844, oben 47 für die Statuszeile ---------- */
var OBEN = 47;
var buehne = el('div', 'df-buehne'); platz.appendChild(buehne);

// Startbildschirm
var home = el('div', 'df-ebene df-home'); buehne.appendChild(home);
var kacheln = [];
for (var i = 0; i < 16; i++) {
  var c = i % 4, r = Math.floor(i / 4);
  if (c === 1 && r === 1) continue;
  var k = el('span', 'df-kachel'); rechteck(k, 31 + c * 90, 130 + r * 104, 62, 62, 16); home.appendChild(k); kacheln.push(k);
}
var dock = el('div', 'df-dock df-glas'); rechteck(dock, 14, 734, 362, 88, 34); home.appendChild(dock);
for (i = 0; i < 4; i++) { var dk = el('span', 'df-kachel'); rechteck(dk, 15 + i * 88, 13, 62, 62, 16); dock.appendChild(dk); }
var ICON = { x: 121, y: 234, w: 62 };
var symbol = el('img', 'df-symbol'); symbol.src = '/icon-192.png'; symbol.alt = ''; home.appendChild(symbol);

// Die App (wächst aus dem Symbol – Maske, keine Überblendung)
var wachs = el('div', 'df-wachs'); buehne.appendChild(wachs);
var app = el('div', 'df-app'); wachs.appendChild(app);
var fenster = el('div', 'df-fenster'); app.appendChild(fenster);          // Bereich unter der Statuszeile
function seite(src) { var s = el('div', 'df-blatt'); var b = bild(src, 'df-blatt-bild'); s.appendChild(b); fenster.appendChild(s); return { s: s, b: b }; }
var sUeb = seite('uebersicht.jpg'), sSt = seite('stellen.jpg'), sDet = seite('stelle.jpg');
var sBew = seite('bewerbungen-0.jpg');
var bewBilder = [sBew.b, bild('bewerbungen-1.jpg', 'df-blatt-bild'), bild('bewerbungen-2.jpg', 'df-blatt-bild'), bild('bewerbungen-3.jpg', 'df-blatt-bild')];
for (i = 1; i < 4; i++) sBew.s.appendChild(bewBilder[i]);
var stern = bild('stern-an.jpg', 'df-stern-an'); sSt.s.appendChild(stern);
var leiste = bild('leiste.jpg', 'df-leiste-bild'); app.appendChild(leiste);
var statuszone = el('div', 'df-statuszone'); app.appendChild(statuszone);
var reiter = { app: bild('reiter-app.jpg', 'df-reiter'), stellen: bild('reiter-stellen.jpg', 'df-reiter'), bewerbungen: bild('reiter-bewerbungen.jpg', 'df-reiter') };
for (var n in reiter) app.appendChild(reiter[n]);

// Sperrbildschirm (eigenständig gezeichnet, keine Kopie eines bestimmten Geräts)
var sperre = el('div', 'df-ebene df-sperre',
  '<p class="df-datum">Freitag, 5. Februar</p><p class="df-uhr">9:41</p>' +
  '<span class="df-rund df-rund-l df-glas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8l-1 5H9z"/><path d="M9 8v11a3 3 0 0 0 6 0V8"/><path d="M12 12v2"/></svg></span>' +
  '<span class="df-rund df-rund-r df-glas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></span>');
buehne.appendChild(sperre);
var stapel = [el('div', 'df-stapel df-glas'), el('div', 'df-stapel df-glas')];
stapel.forEach(function (x) { sperre.appendChild(x); });
var meldung = el('div', 'df-meldung df-glas',
  '<img src="/icon-192.png" alt=""><div><strong>Werkstudia <span>· jetzt</span></strong><em>3 neue Stellen in Köln für dich</em></div>' +
  '<ul><li>Werkstudent Datenanalyse · 20 h</li><li>Werkstudent Business Intelligence · 20 h</li><li>Werkstudent UX Research · 20 h</li></ul>');
buehne.appendChild(meldung);

// Die schwarze Form: Flut und die Meldungen der App (WSJobs.flash)
var form = el('div', 'df-form');
var formText = el('div', 'df-form-text');
var TEXTE = ['Gemerkt – du findest die Stelle in deinem Bereich wieder', 'Jetzt: Beworben', 'Jetzt: Nachgefasst', 'Jetzt: Im Gespräch'];
var textEl = TEXTE.map(function (s) { var x = el('span', '', s); formText.appendChild(x); return x; });
form.appendChild(formText); buehne.appendChild(form);

var zeiger = el('div', 'df-zeiger'); buehne.appendChild(zeiger);

/* ---------- Zeiger-Weg [Takt, x, y] und Klicks ---------- */
var WEG = [[0, 300, 600], [2.5, 290, 560], [4.4, 152, 266], [6, 152, 266], [8.5, 250, 560], [11.4, 250, 560], [12.6, 121, 802],
  [13.6, 121, 802], [16, 250, 520], [18.4, 331, 258], [19.6, 331, 258], [21.6, 290, 430], [23, 190, 176], [24.2, 190, 176],
  [26.5, 260, 560], [29.4, 220, 600], [30.2, 220, 600], [33, 300, 760], [34.6, 200, 640], [37, 200, 640], [40.2, 230, 600],
  [41.6, 178, 454], [42.8, 178, 454], [43.6, 186, 454], [44.8, 186, 454], [45.6, 177, 454], [46.8, 177, 454], [48.4, 250, 650],
  [50, 210, 600], [53, 300, 600], [54, 300, 600]];
function zeigerOrt(b) {
  for (var i = 1; i < WEG.length; i++) if (b <= WEG[i][0]) {
    var a = WEG[i - 1], c = WEG[i], p = weich(ein(b, a[0], c[0]));
    return [lin(a[1], c[1], p), lin(a[2], c[2], p)];
  }
  return [WEG[0][1], WEG[0][2]];
}
var KLICKS = [5, 13, 19, 23.6, 29.8, 42.4, 44.4, 46.4];
function druck(b) {
  var s = 1;
  KLICKS.forEach(function (k) { var d = b - k; if (d > -0.3 && d < 0.5) s = Math.min(s, 1 - .25 * Math.sin(klemm((d + .3) / .8, 0, 1) * Math.PI)); });
  return s;
}

/* ---------- Ein Bild ---------- */
var MY = 584;
function blatt(s, x, scroll) { s.s.style.transform = 'translate(' + x + 'px,' + (-scroll) + 'px)'; }
function zeichnen(t) {
  var r = (t % DAUER) / TAKT;                       // Takt mit Halt
  var b = r < 29.4 ? r : r < 29.4 + HALT ? 29.4 : r - HALT;   // Film-Takt
  var phase = b < 30.5 ? 'app' : b < 41.2 ? 'sperre' : b < 50.6 ? 'bew' : 'home';
  home.style.visibility = (b < 8.2 || phase === 'home') ? 'visible' : 'hidden';

  // Symbol
  var sGross = feder(b, 1, 18, .45);
  if (b > 50.6) sGross = 0;
  setz(symbol, { left: ICON.x + 'px', top: ICON.y + 'px', width: ICON.w + 'px', height: ICON.w + 'px', transform: 'scale(' + sGross + ')' });
  kacheln.forEach(function (k, i) { k.style.transform = 'scale(' + (b < 8 ? klemm(feder(b, .1 + i * .04, 20, .6), 0, 1.2) : 1) + ')'; });

  // App wächst aus dem Symbol
  var w = weich(ein(b, 5.4, 7.6));
  wachs.style.visibility = ((b >= 5.4 && phase === 'app') || phase === 'bew') ? 'visible' : 'hidden';
  if (phase === 'bew') w = 1;
  var wx = lin(ICON.x, 0, w), wy = lin(ICON.y, 0, w), ww = lin(ICON.w, 390, w), wh = lin(ICON.w, 844, w);
  rechteck(wachs, wx, wy, ww, wh, lin(16, 0, w));
  setz(app, { left: -wx + 'px', top: -wy + 'px' });

  // Welche Seite liegt wo (Schieben statt Schneiden)
  var zuStellen = weich(ein(b, 13.2, 14.3)), zuDetail = weich(ein(b, 23.8, 24.9));
  var sUebScroll = lin(0, 300, weich(ein(b, 9, 11.4)));
  // Stellen: Aufnahme ab Seitenanfang; Stern der ersten Karte bei 939 px, Titel bei 652 px
  var stScroll = lin(0, 749, weich(ein(b, 15, 18.2))) - lin(0, 215, weich(ein(b, 21.4, 22.8)));
  // Stelle (mit Halt): Arbeitsweg ab 2203 px, Lohn ab 2678 px, Lebenslauf-Abgleich ab 3304 px
  var detScroll = lin(0, 2150, weich(ein(r, 25.6, 28.2))) + lin(0, 448, weich(ein(r, 29.6, 30.6))) + lin(0, 626, weich(ein(r, 31.4, 32.4)));
  var bewPhase = phase === 'bew';
  blatt(sUeb, bewPhase ? -999 : -390 * zuStellen, sUebScroll);
  blatt(sSt, bewPhase ? -999 : 390 * (1 - zuStellen) - 390 * zuDetail, stScroll);
  blatt(sDet, bewPhase ? -999 : 390 * (1 - zuDetail), detScroll);
  blatt(sBew, bewPhase ? 0 : 999, 0);
  stern.style.visibility = b >= 19.1 ? 'inherit' : 'hidden';
  stern.style.transform = 'scale(' + (b >= 19.1 ? 1 + .3 * Math.sin(klemm((b - 19.1) / .7, 0, 1) * Math.PI) : 1) + ')';
  var bewIdx = b < 42.6 ? 0 : b < 44.6 ? 1 : b < 46.6 ? 2 : 3;
  bewBilder.forEach(function (im, i) { im.style.visibility = i === bewIdx ? 'inherit' : 'hidden'; });
  var welcher = bewPhase ? 'bewerbungen' : b < 13 ? 'app' : 'stellen';
  for (var n in reiter) reiter[n].style.visibility = n === welcher ? 'inherit' : 'hidden';

  // Sperrbildschirm
  var z = zeigerOrt(b);
  sperre.style.visibility = phase === 'sperre' ? 'visible' : 'hidden';
  var md = feder(b, 32.8, 13, .55), lang = weich(ein(b, 36.4, 37.6));
  var mh = lin(84, 196, lang), my = lin(900, 584, md) - (mh - 84);
  MY = my;
  rechteck(meldung, 16, my, 358, mh, 26);
  meldung.style.visibility = phase === 'sperre' && b < 40.5 ? 'visible' : 'hidden';
  stapel.forEach(function (x, i) {
    var sp = feder(b, 33.2 + i * .25, 14, .6);
    rechteck(x, 16 + (i + 1) * 14, lin(900, 658 + (i + 1) * 9, sp), 358 - (i + 1) * 28, 24, 14);
  });

  // Die schwarze Form
  var fx, fy, fw, fh, fr, sichtbar = true, tIdx = -1;
  function meldungsForm(b0, b1, idx, breite, hoehe) {   // Meldung der App springt auf und bleibt
    var p = feder(b, b0, 15, .6);
    fw = breite * klemm(p, 0, 1.2); fh = hoehe * klemm(p, 0, 1.2); fx = 195 - fw / 2; fy = 712 - fh; fr = 16;
    tIdx = idx;
  }
  if (b >= 19.2 && b < 22.4) {                    // „Gemerkt – …“
    meldungsForm(19.2, 22, 0, 342, 74);
    var weg_ = rein(ein(b, 21.6, 22.4)); fw *= (1 - weg_); fh *= (1 - weg_); fx = 195 - fw / 2; fy = 712 - fh;
  } else if (b >= 29.8 && b < 31.2) {             // Flut aus dem Tipp heraus und zurück
    var auf = raus(ein(b, 29.8, 30.5)), zu = weich(ein(b, 30.6, 31.2));
    var rr = lin(0, 980, auf) * (1 - zu);
    fx = z[0] - rr; fy = z[1] - rr; fw = fh = rr * 2; fr = rr;
  } else if (b >= 40 && b < 41.6) {               // Meldung wird schwarz, flutet, gibt die Bewerbungen frei
    var g = raus(ein(b, 40, 40.5)), f = weich(ein(b, 40.5, 40.9)), zz = weich(ein(b, 41, 41.6));
    var cx = 195, cy = MY + 98;
    var w0 = 358 * g, h0 = 196 * g;
    fw = lin(w0, 1000, f); fh = lin(h0, 1500, f); fw *= (1 - zz); fh *= (1 - zz);
    fx = cx - fw / 2; fy = cy - fh / 2; fr = lin(26, 0, f) + 40 * zz;
  } else if (b >= 42.6 && b < 50) {               // „Jetzt: …“ – eine Form, die ihre Breite ändert
    var idx = b < 44.6 ? 1 : b < 46.6 ? 2 : 3;
    var breiten = [0, 180, 206, 214];
    var bw = breiten[1];
    for (var s = 2; s <= 3; s++) bw = lin(bw, breiten[s], feder(b, 40.6 + s * 2, 16, .5));
    var p0 = feder(b, 42.6, 15, .6);
    fw = bw * klemm(p0, 0, 1.15); fh = 52 * klemm(p0, 0, 1.15); fx = 195 - fw / 2; fy = 712 - fh; fr = 16;
    tIdx = idx;
  } else if (b >= 50 && b <= 54) {                // Flut und zurück ins Symbol
    var f1 = weich(ein(b, 50, 50.6)), f2 = weich(ein(b, 51, 52.8));
    var ax = lin(195 - 107, -300, f1), ay = lin(660, -300, f1), aw = lin(214, 990, f1), ah = lin(52, 1444, f1), ar = lin(16, 0, f1);
    fx = lin(ax, ICON.x, f2); fy = lin(ay, ICON.y, f2); fw = lin(aw, ICON.w, f2); fh = lin(ah, ICON.w, f2); fr = lin(ar, 16, f2);
    if (b > 52.8) { var s2 = 1 - raus(ein(b, 52.8, 53.9)); fx = ICON.x + ICON.w / 2 * (1 - s2); fy = ICON.y + ICON.w / 2 * (1 - s2); fw = fh = ICON.w * s2; }
  } else sichtbar = false;
  form.style.visibility = sichtbar ? 'visible' : 'hidden';
  if (sichtbar) rechteck(form, fx, fy, fw, fh, fr);
  // Text: steigt aus einer Maskenkante, der alte geht nach oben weg
  textEl.forEach(function (e, i) {
    var an = i === tIdx, b0 = i === 0 ? 19.4 : 40.8 + i * 2;
    var hoch = an ? (1 - raus(ein(b, b0, b0 + .6))) * 120 : 120;
    if (i === 3 && b >= 49.3) hoch = -120 * rein(ein(b, 49.3, 49.9));
    e.style.transform = 'translate(-50%,' + hoch + '%)';
    e.style.visibility = an ? 'inherit' : 'hidden';
  });

  // Zeiger
  var lp = b >= 34.8 && b < 36.6 ? weich(ein(b, 34.8, 36.2)) : 0;
  setz(zeiger, { transform: 'translate(' + z[0] + 'px,' + z[1] + 'px) scale(' + druck(b) * (1 - .15 * lp) + ')' });
  zeiger.style.setProperty('--ring', lp);
  zeiger.classList.toggle('ist-hell', phase === 'sperre' || phase === 'home' || b < 6);
}

/* ---------- Skalieren, Bilder abwarten, Abspielen ---------- */
function groesse() {
  var w = platz.clientWidth || 280, h = platz.clientHeight || w * 2.17;
  var f = Math.max(w / 390, h / 844);
  buehne.style.transform = 'translate(' + (w - 390 * f) / 2 + 'px,0) scale(' + f + ')';
}
groesse();
addEventListener('resize', groesse);
addEventListener('load', groesse);
if (window.ResizeObserver) new ResizeObserver(groesse).observe(platz);

var zeit = 0, sicht = true, start = null, lauf = 0, bereit = false;
var alt = zeichnen; zeichnen = function (t) { zeit = t; alt(t); };
function bildLauf(jetzt) {
  if (start === null) start = jetzt - zeit * 1000;
  zeichnen((jetzt - start) / 1000);
  lauf = sicht && !document.hidden ? requestAnimationFrame(bildLauf) : 0;
}
function weiter() { if (bereit && !RM && !lauf && sicht && !document.hidden) { start = null; lauf = requestAnimationFrame(bildLauf); } }
window.WSFilm = { zeigen: function (takt) { sicht = false; if (lauf) cancelAnimationFrame(lauf); lauf = 0; zeichnen(takt * TAKT); } };

//  Erst wenn alle Bilder da sind, ersetzt der Film das Standbild darunter.
var alle = Array.prototype.slice.call(buehne.querySelectorAll('img'));
Promise.all(alle.map(function (im) {
  return im.complete ? Promise.resolve() : new Promise(function (ok) { im.onload = im.onerror = ok; });
})).then(function () {
  bereit = true;
  platz.classList.add('ist-bereit');
  groesse();
  if (RM) { zeichnen(17 * TAKT); return; }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { sicht = es[0].isIntersecting; weiter(); }).observe(platz);
  document.addEventListener('visibilitychange', weiter);
  zeichnen(0); weiter();
});
})();
