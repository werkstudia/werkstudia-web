/* ======================================================================
   Werkstudia · Hinweis-Karten (02.11.2026, Jans Wunsch)
   ----------------------------------------------------------------------
   Kein Pop-up über der Seite, sondern eine kleine Karte: am Handy fährt
   sie unten herein, am Computer sitzt sie unten rechts. Sie kommt nur,
   wenn der Besucher gerade etwas getan hat, das zum Inhalt passt.

   Sieben Anlässe:
     1. Ratgeber-Rechner benutzt  -> Stellen für genau diese Stunden
     2. Rechner zeigt über 20 Std. -> kurzer Hinweis + passender Ratgeber
     3. Stadt-/Berufsseite gelesen -> Warteliste für diese Stadt/diesen Beruf
     4. Termine (einmal je Termin)  -> siehe TERMINE unten
     5. Von Instagram/TikTok        -> Begrüßung + Weg zur Warteliste
     6. (entfällt seit 10.11.2026: Wiederkehrer – kein Besuchs-Merker mehr)
     7. Merkliste voll (App)        -> Pro-Karte statt Dialog

   Regeln (damit es nicht nervt):
     - höchstens EINE Karte pro Besuch (Ausnahme 7: das ist eine Antwort
       auf einen Klick, keine Werbung)
     - weggeklickt = nie wieder dieser Anlass
     - nie direkt beim Öffnen, nie auf Warteliste, Anmeldung, Kauf, Recht
     - nicht für Leute, die schon auf der Warteliste stehen (außer 2, 4c, 7)
     - weicht, sobald das Abschluss-Band oder ein Wartelisten-Formular
       ins Bild kommt (nichts doppelt)
     - „Bewegung reduzieren“: Karte steht sofort, ohne Fahrt
   Zum Testen kann eine Vorschau window.WS_HINWEIS_JETZT (Zeitstempel)
   vorgeben.
   ====================================================================== */
(function () {
'use strict';
if (window.WSHinweise) return;

var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var $ = function (s, c) { return (c || document).querySelector(s); };
var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };

function jetzt() { return typeof window.WS_HINWEIS_JETZT === 'number' ? window.WS_HINWEIS_JETZT : Date.now(); }
function lies(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function merk(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
function sLies(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
function sMerk(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) {} }
function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

var EN = (document.documentElement.lang || '').indexOf('en') === 0;
var PFAD = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
var GELADEN = Date.now();

//  Hier nie eine Karte (außer der Merkliste-Antwort in der App).
var AUS = /^\/(warteliste|login|registrieren|passwort-neu|bestaetigen|onboarding|abmelden|agb|datenschutz|impressum|widerruf|widerrufen|withdrawal|kuendigen|kontakt|privacy|terms|legal-notice|404|offline|kaufen|willkommen-pro|partner|jarvis|handy|rueckmeldung)$/;

//  Termine, ab denen der Start-Text gilt (wie design.js / design-warteliste.js).
var WL_REIN = Date.UTC(2027, 0, 24, 23, 0, 0);   // 25.01.2027, 00:00 deutsche Zeit
var START   = Date.UTC(2027, 0, 31, 23, 0, 0);   // 01.02.2027, 00:00 deutsche Zeit
function gestartet() { return jetzt() >= START || document.documentElement.getAttribute('data-anmeldung') === 'offen'; }
//  Einlass-Woche 25.-31.01. (Fund 862): Wer sich dann einträgt und bestätigt, darf sofort
//  ein Konto anlegen (anmeldung_erlaubt). Vorher gilt der Satz mit dem 25. Januar.
function imEinlass() { return jetzt() >= WL_REIN || document.documentElement.getAttribute('data-startphase') === 'einlass'; }
function wlDrin(vorher) { return imEinlass() ? 'Trag dich ein und bestätige deine Adresse, dann bist du sofort drin.' : vorher; }

/*  Punkt 4: Termine. Jeder erscheint höchstens einmal, nur in seinem Zeitraum.
    „an: false“ = noch nicht freigeschaltet. GRENZEN_2027 erst auf true setzen,
    wenn die Ratgeber wirklich mit den Werten 2027 rechnen (Fund 86) – sonst
    stimmt der Satz nicht.  */
var GRENZEN_2027 = false;
var TERMINE = [
  { id: 'termin-instagram', von: Date.UTC(2026, 11, 13, 23), bis: Date.UTC(2027, 0, 10, 23), an: true,
    marke: 'Instagram', titel: 'Werkstudia jede Woche auf Instagram',
    text: 'Kurze Tipps zu Stunden, Geld und Bewerbung – in einer Minute erklärt. Folg @werkstudia.de, dann kommt es zu dir.',
    knopf: 'Zu Instagram', ziel: 'https://www.instagram.com/werkstudia.de/', extern: true },
  { id: 'termin-grenzen-2027', von: Date.UTC(2026, 11, 31, 23), bis: Date.UTC(2027, 1, 28, 23), an: GRENZEN_2027,
    marke: 'Seit 1. Januar 2027', titel: 'Neue Grenzen für 2027',
    text: 'Mindestlohn, Minijob-Grenze und Grundfreibetrag sind gestiegen. Unsere Ratgeber rechnen schon mit den neuen Werten.',
    knopf: 'Was du jetzt verdienen darfst', ziel: '/werkstudent-verdienst' },
  { id: 'termin-warteliste-drin', von: WL_REIN, bis: START, an: true, nichtWarteliste: true,
    marke: 'Noch wenige Tage', titel: 'Die Warteliste ist drin',
    text: 'Seit dem 25. Januar sind alle von der Warteliste bei Werkstudia. Am 1. Februar startet es für alle – wer sich jetzt einträgt und die Adresse bestätigt, kann sofort rein.',
    knopf: 'Zur Warteliste', ziel: '/warteliste' },
  { id: 'termin-gestartet', von: START, bis: Date.UTC(2027, 1, 28, 23), an: true,
    marke: 'Seit 1. Februar 2027', titel: 'Werkstudia ist gestartet',
    text: 'Leg dir einen kostenlosen Zugang an und sieh Werkstudentenstellen, die zu deinem Studium und deiner Woche passen.',
    knopf: 'Zugang anlegen', ziel: '/login?zugang=neu' }
];

/* ---------- Zustand ---------- */

function angemeldet() { var c = document.body.classList; return c.contains('ws-app') || c.contains('ws-angemeldet') || !!$('.ws-bar'); }
function aufWarteliste() { return lies('ws-auf-warteliste') === '1'; }
function weg(anlass) { return !!lies('ws-hw-weg-' + anlass); }
function sitzungBelegt() { return !!sLies('ws-hw-sitzung'); }

//  Wer sich einträgt, steht ab dann auf der Warteliste – auf jeder Seite.
function wartelisteBeobachten() {
  if (!window.MutationObserver) return;
  $$('.ws-waitlist-form').forEach(function (f) {
    new MutationObserver(function () {
      if (f.classList.contains('is-done')) { merk('ws-auf-warteliste', '1'); schliessen(false); }
    }).observe(f, { attributes: true, attributeFilter: ['class'] });
  });
}

/* ---------- Die Karte ---------- */

var offen = null;

function wochenBild(tage, ferien) {
  //  Sieben Spalten wie im Wochenplan, ein Block je Stunde (höchstens 8 je Tag).
  var namen = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  return '<div class="d-hw-woche" aria-hidden="true">' + namen.map(function (n, i) {
    var h = Math.max(0, Math.min(8, tage[i] || 0)), b = '';
    for (var j = 0; j < 8; j++) b += '<i' + (j >= 8 - h ? ' class="ist-an"' : '') + '></i>';
    return '<span><em>' + b + '</em><b>' + n + '</b></span>';
  }).join('') + '</div>';
}
function stundenVerteilen(h) {
  //  Für den Verdienst-Regler: Stunden gleichmäßig auf Mo–Fr legen.
  var t = [0, 0, 0, 0, 0, 0, 0];
  for (var i = 0; i < Math.min(h, 40); i++) t[i % 5]++;
  return t;
}

function zeigen(o) {
  if (offen) return false;
  if (!o.antwort) {
    if (sitzungBelegt() || weg(o.anlass)) return false;
    sMerk('ws-hw-sitzung', o.anlass);
  }
  var k = document.createElement('aside');
  k.className = 'd-hw' + (o.art ? ' d-hw-' + o.art : '') + (RM ? ' d-hw-ruhig' : '');
  k.setAttribute('aria-labelledby', 'd-hw-titel');
  k.setAttribute('data-anlass', o.anlass);
  var ziel = o.ziel ? ' href="' + esc(o.ziel) + '"' + (o.extern ? ' target="_blank" rel="noopener"' : '') : '';
  k.innerHTML =
    '<button type="button" class="d-hw-zu" data-hw-zu aria-label="Hinweis schließen">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
    '<p class="d-hw-marke"><i aria-hidden="true"></i>' + esc(o.marke) + '</p>' +
    '<h2 id="d-hw-titel" class="d-hw-titel">' + esc(o.titel) + '</h2>' +
    (o.bild || '') +
    '<p class="d-hw-text">' + esc(o.text) + '</p>' +
    '<div class="d-hw-aktion">' +
      (o.knopf ? '<a class="ws-btn ws-btn-primary" data-hw-los' + ziel + '>' + esc(o.knopf) + '</a>' : '') +
      '<button type="button" class="d-hw-spaeter" data-hw-zu>' + esc(o.spaeter || 'Später') + '</button>' +
    '</div>';
  document.body.appendChild(k);
  offen = { el: k, o: o };
  $$('[data-hw-zu]', k).forEach(function (b) { b.addEventListener('click', function () { schliessen(true); }); });
  var los = $('[data-hw-los]', k);
  if (los) los.addEventListener('click', function () { if (!o.antwort) merk('ws-hw-weg-' + o.anlass, String(jetzt())); });
  //  Einmal-Anlässe gelten schon mit dem Zeigen als erledigt.
  if (o.einmal) merk('ws-hw-weg-' + o.anlass, String(jetzt()));
  requestAnimationFrame(function () { requestAnimationFrame(function () { k.classList.add('ist-da'); }); });
  return true;
}

function schliessen(vomNutzer) {
  if (!offen) return;
  var k = offen.el, o = offen.o;
  offen = null;
  if (vomNutzer && !o.antwort) merk('ws-hw-weg-' + o.anlass, String(jetzt()));
  k.classList.remove('ist-da');
  setTimeout(function () { if (k.parentNode) k.parentNode.removeChild(k); }, RM ? 0 : 320);
}

document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && offen) schliessen(true); });

/*  Nichts doppelt: Kommt das Abschluss-Band oder ein Wartelisten-Formular
    ins Bild, geht die Karte (ohne als „weggeklickt“ zu gelten).  */
function konkurrenzSichtbar() {
  var h = window.innerHeight;
  return $$('.d-ab, .ws-waitlist-form, .ws-waitlist').some(function (el) {
    var r = el.getBoundingClientRect();
    return r.height > 0 && r.top < h * 0.92 && r.bottom > 0;
  });
}
var wacheAn = false;
function wache() {
  if (wacheAn) return; wacheAn = true;
  window.addEventListener('scroll', function () {
    if (offen && !offen.o.antwort && konkurrenzSichtbar()) schliessen(false);
  }, { passive: true });
}

function bereit(minMs) { return Date.now() - GELADEN >= minMs && !konkurrenzSichtbar(); }

function wartelisteLink(extra) {
  var von = window.WERKSTUDIA_HERKUNFT && window.WERKSTUDIA_HERKUNFT();
  var teile = [];
  if (von) teile.push('von=' + encodeURIComponent(von));
  if (extra) teile.push(extra);
  return '/warteliste' + (teile.length ? '?' + teile.join('&') : '');
}

/* ---------- 1 + 2: Ratgeber-Rechner ---------- */

function werkzeuge() {
  var zaehler = 0, t = null, letzte = null;
  document.addEventListener('ws:werkzeug', function (e) {
    zaehler++; letzte = e.detail || {};
    clearTimeout(t);
    //  Erst wenn der Besucher kurz innehält – nie mitten im Schieben.
    t = setTimeout(function () { if (zaehler >= 2) werkzeugKarte(letzte); }, 1600);
  });
}
function werkzeugKarte(d) {
  if (offen || konkurrenzSichtbar()) return;
  var h = Math.max(0, Math.round(d.stunden || 0));
  if (!h) return;
  //  2: über 20 Stunden im Semester
  if (d.werkzeug === 'verdienst' && h > 20) {
    zeigen({ anlass: 'grenze', marke: '20-Stunden-Regel', titel: 'Etwa ' + h + ' Stunden pro Woche – geht das?',
      text: 'Im Semester gilt für Werkstudenten die 20-Stunden-Grenze. Wann mehr geht – abends, am Wochenende, in den Ferien – steht im Ratgeber zu den Arbeitsstunden.',
      knopf: 'Zum Ratgeber Arbeitsstunden', ziel: '/werkstudent-stunden', art: 'info' });
    return;
  }
  if (d.werkzeug === 'woche' && !d.ferien && h > 20) {
    zeigen({ anlass: 'grenze', marke: '20-Stunden-Regel', titel: h + ' Stunden im Semester',
      text: 'Wird es regelmäßig mehr als 20, kann das Werkstudentenprivileg wegfallen – und damit die niedrigen Beiträge zur Sozialversicherung. Was dann gilt, steht im Ratgeber.',
      knopf: 'Zum Werkstudentenprivileg', ziel: '/werkstudentenprivileg', art: 'info',
      bild: wochenBild(d.tage || stundenVerteilen(h)) });
    return;
  }
  //  1: Stellen für genau diese Woche
  if (aufWarteliste() && !gestartet()) return;
  var tage = d.tage || stundenVerteilen(h);
  if (gestartet()) {
    zeigen({ anlass: 'werkzeug', marke: 'Passend zu deiner Woche', titel: 'Stellen für ' + h + ' Stunden pro Woche',
      text: 'Werkstudia sucht dir Werkstudentenstellen, die zu deinem Studium und genau diesen Stunden passen. Kostenlos.',
      knopf: 'Zugang anlegen', ziel: '/login?zugang=neu', bild: wochenBild(tage) });
  } else {
    zeigen({ anlass: 'werkzeug', marke: 'Passend zu deiner Woche', titel: 'Stellen für ' + h + ' Stunden pro Woche',
      text: 'Ab dem 1. Februar zeigt dir Werkstudia Werkstudentenstellen, die zu deinem Studium und genau diesen Stunden passen. ' + wlDrin('Auf der Warteliste bist du schon am 25. Januar drin.'),
      knopf: 'Auf die Warteliste', ziel: wartelisteLink('stunden=' + h), bild: wochenBild(tage) });
  }
}

/* ---------- 3: Stadt- und Berufsseiten ---------- */

function ortSeite() {
  var m = PFAD.match(/^\/(stadt|beruf)\/([a-z0-9-]+)$/);
  if (!m || m[2] === 'index') return;
  var art = m[1], h1 = $('h1 span') || $('h1');
  var name = h1 ? h1.textContent.trim() : '';
  if (!name || name.length > 50) return;
  function pruefen() {
    if (offen || sitzungBelegt() || weg('ort')) return aus();
    var tiefe = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
    if (tiefe < 0.55 || !bereit(8000)) return;
    aus();
    var nach = gestartet();
    if (art === 'stadt') {
      zeigen({ anlass: 'ort', marke: name, titel: 'Werkstudentenstellen in ' + name + ', passend zu deiner Woche',
        text: nach
          ? 'Werkstudia filtert die Stellen in ' + name + ' nach deinem Studium und deinen Stunden. Kostenlos.'
          : 'Ab dem 1. Februar filtert Werkstudia die Stellen in ' + name + ' nach deinem Studium und deinen Stunden. Auf der Warteliste bist du eine Woche früher drin.',
        knopf: nach ? 'Zugang anlegen' : 'Auf die Warteliste',
        ziel: nach ? '/login?zugang=neu' : wartelisteLink('stadt=' + encodeURIComponent(name)) });
    } else {
      zeigen({ anlass: 'ort', marke: 'Werkstudent ' + name, titel: 'Stellen in ' + name + ', die in deinen Stundenplan passen',
        text: nach
          ? 'Werkstudia zeigt dir Werkstudentenstellen in ' + name + ', passend zu deinem Studium und deinen Stunden. Kostenlos.'
          : 'Ab dem 1. Februar zeigt dir Werkstudia Werkstudentenstellen in ' + name + ', passend zu deinem Studium und deinen Stunden. ' + wlDrin('Auf der Warteliste bist du am 25. Januar drin.'),
        knopf: nach ? 'Zugang anlegen' : 'Auf die Warteliste',
        ziel: nach ? '/login?zugang=neu' : wartelisteLink('beruf=' + encodeURIComponent(name)) });
    }
  }
  function aus() { window.removeEventListener('scroll', pruefen); }
  if (aufWarteliste() && !gestartet()) return;
  window.addEventListener('scroll', pruefen, { passive: true });
}

/* ---------- 4, 5: beim Besuch (mit Wartezeit) ---------- */

function vonPlattform() {
  try {
    var v = (new URLSearchParams(location.search).get('von') || '').toLowerCase();
    return v === 'instagram' || v === 'tiktok' ? v : null;
  } catch (e) { return null; }
}

function besuchKarte() {
  /*  Anlass 6 (Wiederkehrer, „Schön, dass du wieder da bist“) gibt es seit
      10.11.2026 nicht mehr (Jans Entscheidung, Fund 403): Dafür musste der
      Zeitpunkt des letzten Besuchs im Browser liegen. Das wird nicht mehr
      gespeichert; ein alter Wert wird hier weggeräumt.  */
  try { window.localStorage.removeItem('ws-hw-besuch'); } catch (e) {}
  try { window.sessionStorage.removeItem('ws-hw-da'); } catch (e) {}

  var kandidat = null, von = vonPlattform();
  //  5: von Instagram / TikTok
  if (von && !weg('von') && !aufWarteliste()) {
    var name = von === 'tiktok' ? 'TikTok' : 'Instagram';
    kandidat = { anlass: 'von', einmal: true, marke: 'Hallo von ' + name, titel: 'Schön, dass du von ' + name + ' rüberkommst',
      text: gestartet()
        ? 'Hier ist das, worüber wir dort sprechen: Werkstudentenjobs, die in deinen Stundenplan passen. Leg dir einen kostenlosen Zugang an.'
        : 'Hier ist das, worüber wir dort sprechen: Werkstudentenjobs, die in deinen Stundenplan passen. ' + wlDrin('Über die Warteliste bist du am 25. Januar drin.'),
      knopf: gestartet() ? 'Zugang anlegen' : 'Auf die Warteliste',
      ziel: gestartet() ? '/login?zugang=neu' : '/warteliste?von=' + von, warte: 4000 };
  }
  //  4: Termine
  if (!kandidat) {
    var t = jetzt();
    TERMINE.some(function (m) {
      if (!m.an || t < m.von || t >= m.bis || weg(m.id)) return false;
      if (m.nichtWarteliste && aufWarteliste()) return false;
      kandidat = { anlass: m.id, einmal: true, marke: m.marke, titel: m.titel, text: m.text, knopf: m.knopf, ziel: m.ziel, extern: m.extern };
      return true;
    });
  }
  if (!kandidat) return;
  var warte = kandidat.warte || 10000, gescrollt = false;
  window.addEventListener('scroll', function () { gescrollt = true; }, { passive: true, once: true });
  (function versuch() {
    if (offen || sitzungBelegt()) return;
    //  Nicht beim Öffnen: Wartezeit abwarten und erst, wenn sich der Besucher bewegt hat.
    if (!gescrollt || !bereit(warte)) { setTimeout(versuch, 1000); return; }
    zeigen(kandidat);
  })();
}
function zahlBild(n) {
  return '<p class="d-hw-zahl" aria-hidden="true"><b>' + n + '</b><span>' + (n === 1 ? 'Tag' : 'Tage') + '<br>bis 25. Januar</span></p>';
}

/* ---------- /warteliste: mitgebrachtes aufnehmen (kein Pop-up, eine Zeile) ---------- */

function wartelisteGruss() {
  if (PFAD !== '/warteliste') return;
  var form = $('.ws-waitlist-form'); if (!form) return;
  var q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
  var sauber = function (v) { v = (v || '').trim(); return /^[\p{L}\p{N} .,&()\/-]{1,50}$/u.test(v) ? v : ''; };
  var std = parseInt(q.get('stunden'), 10), stadt = sauber(q.get('stadt')), beruf = sauber(q.get('beruf')), von = vonPlattform();
  var satz = '';
  if (std >= 1 && std <= 40) satz = 'Für deine Woche mit etwa ' + std + ' Stunden: Trag dich ein, ab dem 1. Februar siehst du Stellen, die dazu passen.';
  else if (stadt) satz = 'Werkstudentenstellen in ' + stadt + ': ' + (imEinlass() ? 'Trag dich ein und bestätige, dann bist du sofort drin.' : 'Trag dich ein, am 25. Januar bist du drin.');
  else if (beruf) satz = 'Werkstudent ' + beruf + ': ' + (imEinlass() ? 'Trag dich ein und bestätige, dann bist du sofort drin.' : 'Trag dich ein, am 25. Januar bist du drin.');
  /* 06.12.2026: Gruß nur für ?von= entfällt, die drei Gründe über dem Formular ersetzen ihn. Zurück: Kommentarzeichen entfernen. */
  // else if (von) satz = 'Hallo von ' + (von === 'tiktok' ? 'TikTok' : 'Instagram') + '! ' + (imEinlass() ? 'Trag dich hier ein und bestätige, dann bist du sofort dabei.' : 'Trag dich hier ein, dann bist du am 25. Januar dabei.');
  if (!satz) return;
  var p = document.createElement('p'); p.className = 'd-hw-gruss';
  p.innerHTML = '<i aria-hidden="true"></i>'; p.appendChild(document.createTextNode(satz));
  form.parentNode.insertBefore(p, form);
}

/* ---------- 7: Merkliste voll (angemeldeter Bereich) ---------- */

function merklisteVoll() {
  if (offen) schliessen(false);
  var bloecke = '<div class="d-hw-merk" aria-hidden="true">' +
    '<span class="ist-voll"></span><span class="ist-voll"></span><span class="ist-voll"></span>' +
    '<span class="ist-pro"></span><span class="ist-pro"></span><span class="ist-pro"></span><b>Pro</b></div>';
  zeigen({ anlass: 'merkliste', antwort: true, art: 'pro', marke: 'Werkstudia Pro', titel: 'Deine drei Merk-Plätze sind belegt',
    text: 'Mit Pro merkst du dir so viele Stellen, wie du willst – dazu sofort Bescheid bei neuen Stellen, Erinnerungen ans Nachfassen und der Lebenslauf-Abgleich. Oder nimm eine gemerkte Stelle heraus.',
    knopf: 'Ansehen, was Pro kann', ziel: '/pro', spaeter: 'Später', bild: bloecke });
  return true;
}

window.WSHinweise = { merklisteVoll: merklisteVoll };

/* ---------- Start ---------- */

function los() {
  wartelisteBeobachten();
  wartelisteGruss();
  if (EN || AUS.test(PFAD)) return;
  //  Angemeldete bekommen keine Werbe-Karten (die App weiß selbst Bescheid).
  //  konto.js baut die Leiste erst nach dem Laden – kurz warten.
  setTimeout(function () {
    if (angemeldet()) return;
    wache();
    werkzeuge();
    ortSeite();
    besuchKarte();
  }, 600);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
})();
