/* ======================================================================
   Werkstudia · Seite „Warteliste“
   - Countdown bis zum Einlass der Warteliste (25.01.2027, 0 Uhr in
     Deutschland). Tickt jede Sekunde, zeigt nie etwas Negatives.
   - Überschrift steigt Zeile für Zeile auf, Ziffern rollen beim Wechsel
   - „Link kopieren“
   Die Warteliste selbst läuft über script.js – wie auf der Startseite.
   ====================================================================== */
(function () {
'use strict';
var D = window.WSD || {};
var RM = !!D.RM;
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function anim(el, kf, o) { if (RM || !el || !el.animate) return; el.animate(kf, o); }
var SPRING = D.SPRING || 'cubic-bezier(.34,1.56,.64,1)';

/* ---------- Countdown ---------- */
//  0 Uhr in Deutschland ist im Januar 23 Uhr UTC am Vortag.
var EINLASS = Date.UTC(2027, 0, 24, 23, 0, 0);
//  Fund 862 (28.11.2026): Ab dem Einlass zählt die Uhr bis zum Start für alle.
var START = Date.UTC(2027, 0, 31, 23, 0, 0);
//  ?startphase=einlass|offen (wie start.js) zum Prüfen vor dem Termin
var PROBE = (/[?&]startphase=(vorher|einlass|offen)(?:&|$)/.exec(location.search) || [])[1];
function jetzt() {
  if (PROBE === 'einlass') return EINLASS + 3 * 86400000 + 5000;
  if (PROBE === 'offen') return START + 1000;
  if (PROBE === 'vorher') return Math.min(Date.now(), EINLASS - 86400000 * 30);
  return Date.now();
}
var EN = (document.documentElement.lang || '').indexOf('en') === 0;  // /waitlist (englisch, 04.11.2026)
var uhr = $('#d-wl-uhr'), text = $('#d-wl-uhr-text');
if (uhr) {
  var teile = { tage: $('[data-teil="tage"]', uhr), std: $('[data-teil="std"]', uhr), min: $('[data-teil="min"]', uhr), sek: $('[data-teil="sek"]', uhr) };
  var vorher = {};
  function zwei(n) { return n < 10 ? '0' + n : String(n); }
  function setzen(name, wert) {
    var el = teile[name]; if (!el || vorher[name] === wert) return;
    var erst = vorher[name] === undefined;
    vorher[name] = wert;
    //  Seit 05.12.2026 (Vorschau Teil 3, Jans OK): jede Ziffer klappt um wie eine Bahnhofsuhr.
    //  Zurück: diesen Aufruf durch die zwei alten Zeilen ersetzen (Git 466b8c1).
    klappen(el, wert, erst);
  }
  function kachel(z) {
    var k = document.createElement('span'); k.className = 'd-fl';
    k.innerHTML = '<span class="d-fl-h d-fl-o"><i>' + z + '</i></span><span class="d-fl-h d-fl-u"><i>' + z + '</i></span>' +
      '<span class="d-fl-h d-fl-o d-fl-klapp"><i>' + z + '</i></span><span class="d-fl-h d-fl-u d-fl-fall"><i>' + z + '</i></span>';
    k._z = z; return k;
  }
  function klappen(el, wert, erst) {
    if (!el.classList.contains('d-flip') || el.children.length !== wert.length) {
      el.classList.add('d-flip'); el.textContent = '';
      wert.split('').forEach(function (z) { el.appendChild(kachel(z)); });
      return;
    }
    wert.split('').forEach(function (z, i) {
      var k = el.children[i]; if (k._z === z) return;
      var alt = k._z; k._z = z;
      var h = k.querySelectorAll('i');
      if (erst || RM) { h[0].textContent = h[1].textContent = h[2].textContent = h[3].textContent = z; return; }
      h[0].textContent = z; h[1].textContent = alt; h[2].textContent = alt; h[3].textContent = z;
      k.classList.remove('d-fl-los'); void k.offsetWidth; k.classList.add('d-fl-los');
      clearTimeout(k._t); k._t = setTimeout(function () { h[1].textContent = z; h[2].textContent = z; k.classList.remove('d-fl-los'); }, 560);
    });
  }
  function schlag() {
    var imEinlass = jetzt() >= EINLASS;
    var rest = Math.max(0, Math.floor(((imEinlass ? START : EINLASS) - jetzt()) / 1000));
    var t = Math.floor(rest / 86400), h = Math.floor(rest % 86400 / 3600), m = Math.floor(rest % 3600 / 60), s = rest % 60;
    setzen('tage', String(t)); setzen('std', zwei(h)); setzen('min', zwei(m)); setzen('sek', zwei(s));
    if (rest === 0) {
      uhr.classList.add('ist-vorbei');
      if (text) text.textContent = EN ? 'The waiting list has been in since 25 January. Werkstudia opens for everyone on 1 February 2027.' : 'Die Warteliste ist seit dem 25. Januar drin. Werkstudia startet für alle am 1. Februar 2027.';
      return false;
    }
    if (imEinlass) {
      //  25.-31.01.: Wer sich jetzt einträgt und bestätigt, darf sofort ein Konto anlegen
      //  (anmeldung_erlaubt prüft nur „bestätigt auf der Warteliste“).
      if (text) text.textContent = EN
        ? 'The waiting list is in. Join and confirm your address, then you can create your account right away. Joining and the founder price: ' + t + (t === 1 ? ' day' : ' days') + ' left – until 31 January.'
        : 'Die Warteliste ist drin: eintragen, Adresse bestätigen, gleich Zugang anlegen. Eintragen und Gründerpreis nur noch ' + t + (t === 1 ? ' Tag' : ' Tage') + ' – bis 31. Januar.';
      return true;
    }
    if (text) text.textContent = EN ? t + (t === 1 ? ' day' : ' days') + ' until the waiting list gets in on 25 January 2027.' : 'Noch ' + t + (t === 1 ? ' Tag' : ' Tage') + ' bis zum Einlass für die Warteliste am 25. Januar 2027.';
    return true;
  }
  if (schlag()) {
    //  Auf die volle Sekunde ausrichten, damit nichts springt
    setTimeout(function los() { if (schlag()) setTimeout(los, 1000 - (Date.now() % 1000)); }, 1000 - (Date.now() % 1000));
  }
}

/* ---------- Auftritt ---------- */
var titel = $('.d-wl-innen:not([hidden]) .d-wl-titel');
if (titel && !RM) {
  //  Zeile für Zeile: der fette Teil, dann der schmale
  var zeilen = $$('.d-wl-fett, .d-wl-duenn', titel);
  zeilen.forEach(function (z, i) {
    anim(z, [{ transform: 'translateY(.5em) rotate(' + (i ? 1.5 : -1.5) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 900, delay: 80 + i * 160, easing: SPRING, fill: 'backwards' });
  });
  $$('.d-wl-satz, .d-wl-uhr > div, .d-wl-form, .d-wl-gruende li').forEach(function (el, i) {
    anim(el, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 700, delay: 380 + i * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
  });
}

/* ---------- Link kopieren ---------- */
$$('[data-d-kopieren]').forEach(function (k) {
  k.addEventListener('click', function () {
    var wert = k.getAttribute('data-d-kopieren');
    function fertig() { k.textContent = 'Kopiert'; k.classList.add('ist-kopiert'); setTimeout(function () { k.textContent = 'Link kopieren'; k.classList.remove('ist-kopiert'); }, 2200); }
    function markieren() { var l = $('.d-wl-link'); if (!l || !window.getSelection) return; var r = document.createRange(); r.selectNodeContents(l); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    try { navigator.clipboard.writeText(wert).then(fertig, markieren); } catch (e) { markieren(); }
  });
});
})();

/* ---------- Erklärer zum Durchklicken (30.10.2026) ----------
   Nur Umschalten: welche Szene aktiv ist. Bewegt wird mit CSS.
   Läuft von selbst weiter, solange niemand eingreift und der Erklärer
   zu sehen ist (nicht bei „Bewegung reduzieren“). */
(function () {
  var erk = document.querySelector('.d-erk'); if (!erk) return;
  var szenen = [].slice.call(erk.querySelectorAll('.d-erk-szene'));
  var punkte = erk.querySelector('.d-erk-punkte');
  var zurueck = erk.querySelector('[data-erk="zurueck"]'), weiterK = erk.querySelector('[data-erk="weiter"]');
  var RMx = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var jetzt = 0, selbst = !RMx, uhr = 0, sicht = false;
  var DAUER = [3600, 4600, 4000, 5200, 6000];
  szenen.forEach(function (s, i) {
    var p = document.createElement('button');
    p.type = 'button'; p.setAttribute('role', 'tab'); p.setAttribute('aria-label', ((document.documentElement.lang || '').indexOf('en') === 0 ? 'Scene ' : 'Szene ') + (i + 1));
    p.addEventListener('click', function () { anhalten(); zeige(i); });
    punkte.appendChild(p);
  });
  var punktEl = [].slice.call(punkte.children);
  function zeige(i, rueck) {
    if (i === jetzt && szenen[i].classList.contains('ist-aktiv')) return;
    var alt = szenen[jetzt];
    erk.classList.toggle('ist-rueck', rueck === undefined ? i < jetzt : rueck);
    szenen.forEach(function (s) { s.classList.remove('ist-weg'); });
    alt.classList.remove('ist-aktiv'); alt.classList.add('ist-weg');
    setTimeout(function () { alt.classList.remove('ist-weg'); if (!alt.classList.contains('ist-aktiv')) alt.hidden = true; }, 620);
    var neu = szenen[i]; neu.hidden = false;
    void neu.offsetWidth;                         // Keyframes neu starten
    neu.classList.add('ist-aktiv');
    jetzt = i; stand(); planen();
  }
  function stand() {
    punktEl.forEach(function (p, i) { p.setAttribute('aria-selected', i === jetzt ? 'true' : 'false'); });
    zurueck.disabled = jetzt === 0; weiterK.disabled = jetzt === szenen.length - 1;
  }
  function planen() {
    clearTimeout(uhr);
    if (!selbst || !sicht) return;
    uhr = setTimeout(function () { zeige(jetzt === szenen.length - 1 ? 0 : jetzt + 1, false); }, DAUER[jetzt]);
  }
  function anhalten() { selbst = false; clearTimeout(uhr); }
  zurueck.addEventListener('click', function () { anhalten(); if (jetzt > 0) zeige(jetzt - 1); });
  weiterK.addEventListener('click', function () { anhalten(); if (jetzt < szenen.length - 1) zeige(jetzt + 1); });
  erk.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' && jetzt < szenen.length - 1) { anhalten(); zeige(jetzt + 1); }
    if (e.key === 'ArrowLeft' && jetzt > 0) { anhalten(); zeige(jetzt - 1); }
  });
  var x0 = null;
  erk.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  erk.addEventListener('touchend', function (e) {
    if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(d) < 45) return; anhalten();
    if (d < 0 && jetzt < szenen.length - 1) zeige(jetzt + 1);
    if (d > 0 && jetzt > 0) zeige(jetzt - 1);
  }, { passive: true });
  //  Letzter Knopf: zum Formular und gleich ins E-Mail-Feld
  var knopf = erk.querySelector('.d-erk-knopf');
  if (knopf) knopf.addEventListener('click', function (e) {
    var f = document.getElementById('d-wl-formular'); if (!f) return;
    e.preventDefault(); anhalten();
    f.scrollIntoView({ behavior: RMx ? 'auto' : 'smooth', block: 'start' });
    var feld = f.querySelector('input[type="email"]'); if (feld) setTimeout(function () { feld.focus({ preventScroll: true }); }, RMx ? 0 : 500);
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { sicht = es[0].isIntersecting; planen(); }, { threshold: .5 }).observe(erk);
  else { sicht = true; }
  window.WSErk = { zeige: function (i) { anhalten(); zeige(i, false); } };
  stand(); planen();

})();

(function () {
'use strict';
var D = window.WSD || {};
var RM = !!D.RM || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function anim(el, kf, o) { if (RM || !el || !el.animate) return; el.animate(kf, o); }

/* ---------- 3 Fragen nacheinander (Idee 4, Jan 28.11.2026) ----------
   Studium → Stadt → Mail. Ohne Skript stehen alle drei untereinander.
   Abgeschickt wird weiter von script.js – hier wird nur geblättert.
   Kommt man von der Suche der Startseite (?studium=…&stadt=…), sind die
   Felder vorausgefüllt und es geht gleich mit der Mail los.  */
(function () {
  var form = $('#d-wl-formular');
  var schritte = form ? $$('.d-wl-schritt', form) : [];
  if (schritte.length !== 3) return;
  var fort = $('.d-wl-fort', form), zeile = $('.d-wl-weiter-zeile', form);
  var weiter = $('.d-wl-weiter-knopf', form), zurueck = $('.d-wl-zurueck', form);
  var absenden = $('button[type="submit"]', form);
  var akt = 1;
  form.classList.add('ist-schritte');
  fort.hidden = false; zeile.hidden = false;
  $$('.d-wl-chips', form).forEach(function (c) { c.hidden = false; });

  function zeigen(n, fokus) {
    akt = n;
    schritte.forEach(function (f, i) { f.hidden = (i + 1) !== n; });
    $$('i', fort).forEach(function (b, i) { b.classList.toggle('an', i < n); });
    absenden.hidden = n !== 3;
    weiter.hidden = n === 3;
    zurueck.hidden = n === 1;
    zeile.classList.toggle('nur-zurueck', n === 3);
    chipsMarkieren();
    if (fokus) {
      var feld = schritte[n - 1].querySelector('input:not([type=checkbox]):not([tabindex="-1"])');
      if (feld) feld.focus({ preventScroll: true });
      anim(schritte[n - 1], [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  }
  function chipsMarkieren() {
    $$('.d-wl-chips', form).forEach(function (c) {
      var feld = form.querySelector('input[name="' + c.getAttribute('data-wl-feld') + '"]');
      $$('button', c).forEach(function (b) { b.setAttribute('aria-pressed', String(!!feld && feld.value.trim() === b.textContent.trim())); });
    });
  }
  weiter.addEventListener('click', function () { if (akt < 3) zeigen(akt + 1, true); });
  zurueck.addEventListener('click', function () { if (akt > 1) zeigen(akt - 1, true); });
  //  Eingabetaste in Frage 1 und 2 blättert weiter statt abzuschicken.
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && akt < 3 && e.target.tagName === 'INPUT') { e.preventDefault(); zeigen(akt + 1, true); }
  });
  form.addEventListener('click', function (e) {
    var b = e.target.closest('.d-wl-chips button'); if (!b) return;
    var feld = form.querySelector('input[name="' + b.parentNode.getAttribute('data-wl-feld') + '"]');
    if (!feld) return;
    feld.value = b.textContent.trim();
    chipsMarkieren();
    setTimeout(function () { if (akt < 3) zeigen(akt + 1, true); }, RM ? 0 : 260);
  });
  form.addEventListener('input', chipsMarkieren);

  //  Vorausfüllen aus der Adresse (Suche auf der Startseite).
  var q = {};
  location.search.slice(1).split('&').forEach(function (t) {
    var p = t.split('=');
    if (p[0]) { try { q[p[0]] = decodeURIComponent((p[1] || '').split('+').join(' ')); } catch (e) {} }
  });
  var st = form.querySelector('input[name="studiengang"]'), ort = form.querySelector('input[name="stadt"]');
  if (q.studium && st) st.value = q.studium.slice(0, 120);
  if (q.stadt && ort) ort.value = q.stadt.slice(0, 80);
  zeigen(q.von_suche && (q.stadt || q.studium) ? 3 : 1, false);
})();
})();

/* ---------- „Bring deine Lerngruppe mit“ (Idee 5, Jan 28.11.2026) ----------
   Nach dem Eintrag schickt warteliste-eintragen (ab Fassung 10) einen
   eigenen Code zurück. Dann erscheint unter der Meldung der Einladelink.
   Mit ?stand=CODE zeigt die Seite den Stand – nur Zahlen.
   NEUE REGEL (Jan, 28.11.2026 spät, geschaeft.md): Eine eingeladene Person
   zählt erst, wenn sie ab 25.01.2027 ein Konto mit derselben Mail anlegt und
   ihr Profil fertig ausfüllt. 3 fertige Profile bis 28.02.2027 = 1 Monat Pro,
   automatisch aufs Konto (kein Code). Daten: einladungen_info(code) aus
   intern/datenbank/2026-11-28-einladen-profil-fertig.sql – die alte Fassung
   liefert nur „anzahl“ (= eingeladen), dann steht bei „fertig“ eine 0.  */
(function () {
  'use strict';
  var ZIEL = 3;
  var form = document.getElementById('d-wl-formular');
  if (!form) return;
  var EN = (document.documentElement.lang || '').indexOf('en') === 0;
  if (EN) return;
  var cfg = window.WERKSTUDIA_CONFIG || {};
  var REGEL = 'Eine Einladung zählt, sobald die Person ab dem 25. Januar ein Konto mit derselben Mail-Adresse anlegt und ihr Profil fertig ausfüllt. ' +
    'Sind bis 28. Februar 2027 drei Profile fertig, buchen wir dir automatisch 1 Monat Pro – du brauchst dafür selbst ein Konto mit fertigem Profil. ' +
    'Ohne Pro beginnt der Monat sofort und endet von selbst; hast du schon Pro, kommt er danach. Kein Abo, keine Zahlungsdaten.';

  function bloecke(n) {
    var h = '';
    for (var i = 0; i < ZIEL; i++) h += '<i' + (i < n ? ' class="an"' : '') + '></i>';
    return '<span class="d-wl-ein-bloecke" aria-hidden="true">' + h + '</span>';
  }
  function standZeile(eingeladen, fertig) {
    return '<p class="d-wl-ein-stand">' + bloecke(fertig) + '<span>' + eingeladen + ' eingeladen · ' +
      fertig + ' von ' + ZIEL + ' Profilen fertig</span></p>';
  }

  function karte(code) {
    var link = 'https://werkstudia.de/warteliste?einladung=' + code;
    var standLink = 'https://werkstudia.de/warteliste?stand=' + code;
    var k = document.createElement('div');
    k.className = 'd-wl-einladen';
    k.innerHTML =
      '<p class="d-wl-ein-titel">Du bist gleich dabei.<span>Wer lernt mit dir?</span></p>' +
      '<p class="d-wl-ein-text">Schick deinen Link in die Lerngruppe. Lade 3 Leute ein – sobald alle drei ab dem 25. Januar ihr Profil fertig haben, bekommst du 1 Monat Pro geschenkt.</p>' +
      '<div class="d-wl-ein-zeile"><input type="text" readonly value="' + link + '" aria-label="Dein Einladelink"><button type="button" class="d-wl-ein-kopie">Link kopieren</button></div>' +
      standZeile(0, 0) +
      '<p class="d-wl-ein-fein">' + REGEL + ' Deinen Stand siehst du unter <a href="' + standLink + '">diesem Link</a>, heb ihn dir auf.</p>';
    form.insertAdjacentElement('afterend', k);
    var feld = k.querySelector('input'), knopf = k.querySelector('.d-wl-ein-kopie');
    knopf.addEventListener('click', function () {
      function ok() { knopf.textContent = 'Kopiert'; setTimeout(function () { knopf.textContent = 'Link kopieren'; }, 1800); }
      function markieren() { feld.focus(); feld.select(); knopf.textContent = 'Markiert – jetzt kopieren'; }
      if (navigator.share && /Mobi|Android|iPhone/i.test(navigator.userAgent)) {
        navigator.share({ title: 'Werkstudia', text: 'Werkstudentenstellen, die in deinen Stundenplan passen. Trag dich mit mir auf die Warteliste ein:', url: link }).catch(function () {});
        return;
      }
      try { navigator.clipboard.writeText(link).then(ok, markieren); } catch (e) { markieren(); }
    });
  }
  document.addEventListener('ws-warteliste-code', function (e) {
    var code = String(e.detail || '');
    if (/^[a-f0-9]{8}$/.test(code) && !form.parentNode.querySelector('.d-wl-einladen')) karte(code);
  });

  //  Stand ansehen: /warteliste?stand=CODE
  //  Fund E1: Hier steht nie ein Code oder ein Datum – den Code aus ?stand=
  //  kennt jede eingeladene Person (er steckt im Einladelink).
  var m = /[?&]stand=([a-f0-9]{8})(?:&|$)/i.exec(location.search);
  if (!m) return;
  function zeigen(info) {
    var eingeladen = Math.max(0, (typeof info.eingeladen === 'number' ? info.eingeladen : info.anzahl) | 0);
    var fertig = Math.max(0, Math.min(ZIEL, (info.regel === 'profil_fertig' ? info.fertig : 0) | 0));
    var k = document.createElement('div');
    k.className = 'd-wl-einladen d-wl-ein-nur-stand';
    k.innerHTML = '<p class="d-wl-ein-titel">Deine Einladungen<span>' + (fertig >= ZIEL ? 'geschafft.' : 'bisher') + '</span></p>' +
      standZeile(eingeladen, fertig) +
      (fertig >= ZIEL ? '<div class="d-wl-ein-code"><span>Dein Pro-Monat</span><p>' + (info.gebucht
          ? 'Ist auf deinem Konto gebucht. Bis wann er läuft, steht in deinem Profil.'
          : 'Kommt automatisch, sobald du selbst ein Konto mit derselben Mail-Adresse wie auf der Warteliste hast und dein Profil fertig ist.') +
        '</p></div>' : '') +
      '<p class="d-wl-ein-fein">' + REGEL + '</p>';
    form.insertAdjacentElement('beforebegin', k);
  }
  //  ?stand=…&probe=… zeigt Beispielzahlen ohne Datenbank (nur zum Prüfen)
  var probe = /[?&]probe=(\d)(\d)(g?)(?:&|$)/.exec(location.search);
  if (probe) { zeigen({ regel: 'profil_fertig', eingeladen: +probe[1], fertig: +probe[2], gebucht: !!probe[3] }); return; }
  if (!cfg.supabaseUrl || !cfg.supabaseKey) return;
  fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/einladungen_info', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'apikey': cfg.supabaseKey, 'Authorization': 'Bearer ' + cfg.supabaseKey },
    body: JSON.stringify({ code: m[1].toLowerCase() })
  }).then(function (a) { return a.ok ? a.json() : null; }).then(function (info) {
    if (info && (typeof info.anzahl === 'number' || typeof info.eingeladen === 'number')) zeigen(info);
  }).catch(function () {});
})();
