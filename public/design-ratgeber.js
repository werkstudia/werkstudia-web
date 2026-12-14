/* ======================================================================
   Werkstudia · Ratgeber zum Ausprobieren (30.10.2026)
   - [data-d-grenzen]: Monatsverdienst ziehen, sehen, welche Grenze greift
   - [data-d-woche]:   eine Woche zusammenstellen, gegen die 20-Stunden-Regel
   Gerechnet wird nur mit den Werten, die im Artikel stehen (data-Attribute).
   ====================================================================== */
(function () {
'use strict';
function $(s, r) { return (r || document).querySelector(s); }
function euro(n) { return Math.round(n).toLocaleString('de-DE') + ' €'; }
var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Grenzen ---------- */
var g = $('[data-d-grenzen]');
if (g) {
  var W = { bafoeg: +g.dataset.bafoeg, familie: +g.dataset.familie, minijob: +g.dataset.minijob, steuer: +g.dataset.steuer / 12, lohn: +g.dataset.mindestlohn };
  var MAX = 1600;
  var box = document.createElement('div'); box.className = 'd-gl-werk';
  box.innerHTML =
    '<div class="d-gl-wert"><output id="d-gl-out" for="d-gl-regler">900 €</output><span>im Monat</span></div>' +
    '<p class="d-gl-std" id="d-gl-std"></p>' +
    '<div class="d-gl-spur">' +
      '<label class="d-gl-sr" for="d-gl-regler">Durchschnittlicher Monatsverdienst in Euro</label>' +
      '<input type="range" id="d-gl-regler" min="0" max="' + MAX + '" step="10" value="900">' +
      '<div class="d-gl-marken" aria-hidden="true">' +
        [['bafoeg', 'BAföG'], ['familie', 'Familie'], ['minijob', 'Minijob'], ['steuer', 'Steuer']].map(function (m) {
          return '<span' + (m[0] === 'minijob' ? ' class="ist-unten"' : '') + ' style="left:' + (W[m[0]] / MAX * 100) + '%"><i></i>' + m[1] + '</span>';
        }).join('') +
      '</div>' +
    '</div>' +
    '<ul class="d-gl-liste" aria-live="polite"></ul>';
  g.appendChild(box);
  var regler = $('#d-gl-regler', g), out = $('#d-gl-out', g), std = $('#d-gl-std', g), liste = $('.d-gl-liste', g);
  var ZEILEN = [
    { name: 'Werkstudentenstatus', fest: true, ok: 'Keine Verdienstgrenze. Es zählen nur die Stunden.' },
    { name: 'BAföG', k: 'bafoeg', unter: 'Unter dem Freibetrag – dein BAföG bleibt, wie es ist.',
      ueber: 'Gerechnet wird mit dem bereinigten Einkommen, also nach Abzügen. Brutto darfst du etwas mehr – aber ab hier lohnt sich das Nachrechnen.', vorsicht: true, link: '#bafoeg' },
    { name: 'Familienversicherung', k: 'familie', unter: 'Du bleibst bei deinen Eltern mitversichert.',
      ueber: 'Regelmäßig darüber endet die Familienversicherung – dann versicherst du dich selbst, meist im günstigen Studententarif.', link: '#familienversicherung' },
    { name: 'Minijob-Grenze', k: 'minijob', unter: 'Als Minijob wäre das möglich.',
      ueber: 'Kein Minijob mehr – als Werkstudent spielt diese Grenze aber keine Rolle.', neutral: true },
    { name: 'Steuer', k: 'steuer', unter: 'Übers Jahr unter dem Grundfreibetrag – keine Einkommensteuer. Was trotzdem abgezogen wird, holst du dir mit der Steuererklärung zurück.',
      ueber: 'Übers Jahr über dem Grundfreibetrag – auf den Teil darüber fällt Einkommensteuer an.', link: '#steuer' },
    { name: 'Kindergeld', fest: true, ok: 'Im Erststudium keine Einkommensgrenze.', link: '#kindergeld' }
  ];
  liste.innerHTML = ZEILEN.map(function (z, i) {
    return '<li data-i="' + i + '"><span class="d-gl-zeichen" aria-hidden="true"></span><div><b>' + z.name +
      (z.k ? ' <em>' + euro(W[z.k]) + (z.k === 'steuer' ? ' im Monat (' + euro(W.steuer * 12) + ' im Jahr)' : '') + '</em>' : '') +
      '</b><p></p></div></li>';
  }).join('');
  var zeilenEl = liste.querySelectorAll('li');
  function rechnen() {
    var v = +regler.value;
    out.textContent = euro(v);
    regler.style.setProperty('--p', (v / MAX * 100) + '%');
    var h = v / W.lohn / (13 / 3);
    std.textContent = v ? 'Bei Mindestlohn (' + W.lohn.toLocaleString('de-DE', { minimumFractionDigits: 2 }) + ' €) sind das etwa ' + Math.round(h) + ' Stunden pro Woche.' : 'Schieb den Regler, um zu sehen, was passiert.';
    ZEILEN.forEach(function (z, i) {
      var li = zeilenEl[i], p = li.querySelector('p'), zustand;
      if (z.fest) { zustand = 'gut'; p.textContent = z.ok; }
      else if (v <= W[z.k]) { zustand = 'gut'; p.textContent = z.unter; }
      else { zustand = z.neutral ? 'neutral' : z.vorsicht ? 'vorsicht' : 'drueber'; p.textContent = z.ueber; }
      if (li.getAttribute('data-zustand') !== zustand) {
        li.setAttribute('data-zustand', zustand);
        if (!RM && li.animate) li.querySelector('.d-gl-zeichen').animate([{ transform: 'scale(.4)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      }
    });
  }
  regler.addEventListener('input', function () {
    rechnen();
    //  Hinweis-Karten (hinweise.js, 02.11.2026): nur nach echter Bedienung melden.
    var v = +regler.value;
    document.dispatchEvent(new CustomEvent('ws:werkzeug', { detail: { werkzeug: 'verdienst', euro: v, stunden: Math.round(v / W.lohn / (13 / 3)) } }));
  });
  rechnen();
}

/* ---------- Woche ---------- */
var w = $('[data-d-woche]');
if (w) {
  var TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], std7 = [4, 0, 4, 4, 4, 0, 0], ferien = false, HOCH = 10;
  var el = document.createElement('div'); el.className = 'd-wo-werk';
  el.innerHTML =
    '<div class="d-wo-wahl" role="group" aria-label="Zeitraum">' +
      '<button type="button" data-zeit="semester" aria-pressed="true">Vorlesungszeit</button>' +
      '<button type="button" data-zeit="ferien" aria-pressed="false">Semesterferien</button></div>' +
    //  Vorführen (17.11.2026): spielt vier Beispielwochen von selbst ab.
    '<button type="button" class="d-wo-vor" data-vor aria-pressed="false">Vorführen</button>' +
    '<p class="d-wo-bsp" aria-live="polite" hidden></p>' +
    '<div class="d-wo-tage">' + TAGE.map(function (t, i) {
      return '<div class="d-wo-tag" data-i="' + i + '"><b>' + t + '</b>' +
        '<div class="d-wo-saeule" aria-hidden="true">' + new Array(HOCH + 1).join('<i></i>') + '</div>' +
        '<output aria-live="off"></output>' +
        '<div class="d-wo-knoepfe"><button type="button" data-d="1" aria-label="' + t + ': eine Stunde mehr">+</button>' +
        '<button type="button" data-d="-1" aria-label="' + t + ': eine Stunde weniger">−</button></div></div>';
    }).join('') + '</div>' +
    '<div class="d-wo-summe"><p class="d-wo-zahl"><output></output><span>Stunden pro Woche</span></p>' +
      '<div class="d-wo-balken" aria-hidden="true"><em></em><i></i></div><p class="d-wo-urteil" aria-live="polite"></p></div>';
  w.appendChild(el);
  var tagEl = el.querySelectorAll('.d-wo-tag');
  function zeichnen() {
    var summe = std7.reduce(function (a, b) { return a + b; }, 0), grenze = ferien ? 40 : 20;
    std7.forEach(function (h, i) {
      var t = tagEl[i];
      t.querySelector('output').textContent = h + ' h';
      t.querySelectorAll('.d-wo-saeule i').forEach(function (b, j) { b.classList.toggle('ist-an', j >= HOCH - h); });
      t.querySelector('[data-d="1"]').disabled = h >= HOCH;
      t.querySelector('[data-d="-1"]').disabled = h <= 0;
    });
    el.querySelector('.d-wo-zahl output').textContent = summe;
    var b = el.querySelector('.d-wo-balken');
    b.querySelector('em').style.width = Math.min(100, summe / 50 * 100) + '%';
    b.querySelector('i').style.left = (grenze / 50 * 100) + '%';
    b.classList.toggle('ist-drueber', summe > grenze);
    var u = el.querySelector('.d-wo-urteil'), ok = summe <= grenze;
    u.setAttribute('data-ok', ok ? 'ja' : 'nein');
    if (!ferien) u.innerHTML = ok
      ? '<b>Passt.</b> ' + summe + ' von 20 Stunden – so bleibt dein Werkstudentenprivileg.'
      : '<b>Über 20 Stunden.</b> Im Semester geht das nur abends, nachts oder am Wochenende – und höchstens 26 Wochen im Jahr. <a href="#abends">Mehr dazu</a>';
    else u.innerHTML = ok
      ? (summe <= 20
        ? '<b>Passt.</b> ' + summe + ' Stunden – damit bist du auch in den Ferien auf der sicheren Seite.'
        //  Fund 149 (01.11.2026): Ferienwochen über 20 Stunden zählen bei einem
        //  durchgehenden Job zur 26-Wochen-Grenze (TK, Firmenkunden-FAQ).
        : '<b>Geht.</b> In den Semesterferien darfst du über 20 Stunden gehen. Läuft dein Job das ganze Jahr, zählt diese Woche aber zu den höchstens 26 Wochen im Jahr. <a href="#ferien">Mehr dazu</a>')
      : '<b>Mehr als 40 Stunden.</b> Das geht auch in den Ferien über das hinaus, was die Regel abdeckt – frag vorher deine Krankenkasse.';
  }
  /* Vorführen: Beispiele aus dem Artikel, Stunden wachsen sichtbar Block für Block.
     Jede echte Bedienung hält die Vorführung an; danach gilt wieder deine Woche. */
  var BSP = [
    ['Beispiel 1 von 4: eine normale Semesterwoche', false, [4, 0, 4, 4, 4, 0, 0]],
    ['Beispiel 2 von 4: genau an der Grenze', false, [4, 4, 4, 4, 4, 0, 0]],
    ['Beispiel 3 von 4: ein paar Stunden zu viel', false, [5, 4, 5, 4, 5, 0, 1]],
    ['Beispiel 4 von 4: dieselbe Stelle in den Semesterferien', true, [8, 8, 8, 8, 0, 0, 0]]];
  var vorKnopf = el.querySelector('[data-vor]'), bspEl = el.querySelector('.d-wo-bsp'), vorUhr = null, vorher = null;
  function zeitSetzen(f) {
    ferien = f;
    el.querySelectorAll('[data-zeit]').forEach(function (x) { x.setAttribute('aria-pressed', (x.dataset.zeit === 'ferien') === f ? 'true' : 'false'); });
  }
  function vorStop(zurueck) {
    clearTimeout(vorUhr); vorUhr = null;
    vorKnopf.setAttribute('aria-pressed', 'false'); vorKnopf.textContent = 'Vorführen';
    bspEl.hidden = true; el.classList.remove('ist-vorfuehrung');
    if (zurueck && vorher) { std7 = vorher.std.slice(); zeitSetzen(vorher.ferien); zeichnen(); }
    vorher = null;
  }
  function vorSchritt(n) {
    if (n >= BSP.length) { vorStop(true); return; }
    var b = BSP[n]; bspEl.textContent = b[0]; zeitSetzen(b[1]);
    function weiter() { vorUhr = setTimeout(function () { vorSchritt(n + 1); }, 2600); }
    if (RM) { std7 = b[2].slice(); zeichnen(); weiter(); return; }
    (function wachsen() {           // eine Stunde je Takt auf das Ziel zu
      var i = -1;
      for (var k = 0; k < 7; k++) if (std7[k] !== b[2][k]) { i = k; break; }
      if (i < 0) { zeichnen(); weiter(); return; }
      std7[i] += std7[i] < b[2][i] ? 1 : -1; zeichnen();
      vorUhr = setTimeout(wachsen, 70);
    })();
  }
  el.addEventListener('click', function (e) {
    var k = e.target.closest('button'); if (!k) return;
    if (k.dataset.vor !== undefined) {
      if (vorUhr) { vorStop(true); return; }
      vorher = { std: std7.slice(), ferien: ferien };
      vorKnopf.setAttribute('aria-pressed', 'true'); vorKnopf.textContent = 'Anhalten';
      bspEl.hidden = false; el.classList.add('ist-vorfuehrung');
      vorSchritt(0); return;
    }
    if (vorUhr) vorStop(false);
    if (k.dataset.zeit) {
      ferien = k.dataset.zeit === 'ferien';
      el.querySelectorAll('[data-zeit]').forEach(function (x) { x.setAttribute('aria-pressed', x === k ? 'true' : 'false'); });
    } else if (k.dataset.d) {
      var i = +k.closest('.d-wo-tag').dataset.i;
      std7[i] = Math.max(0, Math.min(HOCH, std7[i] + +k.dataset.d));
    }
    zeichnen();
    //  Hinweis-Karten (hinweise.js, 02.11.2026): nur nach echter Bedienung melden.
    document.dispatchEvent(new CustomEvent('ws:werkzeug', { detail: { werkzeug: 'woche', stunden: std7.reduce(function (a, b) { return a + b; }, 0), tage: std7.slice(), ferien: ferien } }));
  });
  zeichnen();
}

/* ---------- Rentenbeitrag im Übergangsbereich (17.11.2026) ----------
   Zwischen Minijob-Grenze und 2.000 € zahlen auch Werkstudenten nur einen
   Teil der 9,3 % (DRV, Übergangsbereich; Formel für den Arbeitnehmeranteil:
   2.000 / (2.000 − 603) × (Lohn − 603)). Darüber volle 9,3 %. */
function rvAnteil(lohn, d) {
  var rv = d.rv / 100;
  if (lohn >= d.oben) return lohn * rv;
  if (lohn <= d.minijob) return 0;
  return d.oben / (d.oben - d.minijob) * (lohn - d.minijob) * rv;
}

/* ---------- Brutto zerlegen (17.11.2026) ---------- */
var z = $('[data-d-zerlegen]');
if (z) {
  var ZD = { rv: +z.dataset.rv, minijob: +z.dataset.minijob, oben: +z.dataset.uebergang, frei: +z.dataset.steuer / 12 };
  var zw = document.createElement('div'); zw.className = 'd-zl-werk';
  zw.innerHTML =
    '<div class="d-gl-wert"><output id="d-zl-out" for="d-zl-regler"></output><span>brutto im Monat</span></div>' +
    '<div class="d-gl-spur d-zl-spur"><label class="d-gl-sr" for="d-zl-regler">Bruttolohn im Monat in Euro</label>' +
      '<input type="range" id="d-zl-regler" min="610" max="2500" step="10" value="1300"></div>' +
    '<button type="button" class="d-zl-knopf" aria-pressed="false" aria-controls="d-zl-teile">Zerlegen</button>' +
    '<div class="d-zl-teile" id="d-zl-teile">' +
      '<div class="d-zl-balken" aria-hidden="true"><i class="d-zl-netto"></i><i class="d-zl-rv"></i></div>' +
      '<ul class="d-zl-liste">' +
        '<li data-art="netto"><b>Netto</b><strong></strong><p></p></li>' +
        '<li data-art="rv"><b>Rentenversicherung</b><strong></strong><p></p></li>' +
        '<li data-art="steuer"><b>Lohnsteuer</b><strong></strong><p></p></li>' +
        '<li data-art="weg"><b>Kranken-, Pflege- und Arbeitslosenversicherung</b><strong>0 €</strong>' +
          '<p>Fällt weg – das ist das <a href="/werkstudentenprivileg">Werkstudentenprivileg</a>, solange du die <a href="/werkstudent-stunden">20-Stunden-Regel</a> einhältst.</p></li>' +
      '</ul></div>';
  z.appendChild(zw);
  var zr = zw.querySelector('input'), zk = zw.querySelector('.d-zl-knopf');
  var zli = function (a) { return zw.querySelector('[data-art="' + a + '"]'); };
  function zrechnen() {
    var lohn = +zr.value, rv = rvAnteil(lohn, ZD), netto = lohn - rv, unterFrei = lohn <= ZD.frei;
    zr.style.setProperty('--p', ((lohn - 610) / (2500 - 610) * 100) + '%');
    zw.querySelector('output').textContent = euro(lohn);
    zw.querySelector('.d-zl-netto').style.flexGrow = netto;
    zw.querySelector('.d-zl-rv').style.flexGrow = rv;
    zli('netto').querySelector('strong').textContent = (unterFrei ? 'etwa ' : 'bis zu ') + euro(netto);
    zli('netto').querySelector('p').textContent = unterFrei
      ? 'Das kommt auf deinem Konto an.'
      : 'Das kommt an, falls keine Lohnsteuer abgezogen wird – sonst etwas weniger, bis die Steuererklärung es zurückholt.';
    zli('rv').querySelector('strong').textContent = 'etwa ' + euro(rv);
    zli('rv').querySelector('p').textContent = lohn < ZD.oben
      ? 'Zwischen 603 und 2.000 € zahlst du weniger als 9,3 Prozent (Übergangsbereich). Für deine Rente zählt trotzdem der volle Lohn.'
      : '9,3 Prozent. Zählt als Beitragszeit für deine Rente.';
    zli('steuer').querySelector('strong').textContent = unterFrei ? '0 €' : 'je nach Abrechnung';
    zli('steuer').querySelector('p').innerHTML = unterFrei
      ? 'Bis rund 1.029 € im Monat liegst du unter dem Grundfreibetrag.'
      : 'Darüber kann Lohnsteuer abgezogen werden. Zu viel Gezahltes holst du dir <a href="#lohnsteuer">mit der Steuererklärung</a> zurück.';
    zli('steuer').setAttribute('data-offen', unterFrei ? 'nein' : 'ja');
  }
  zk.addEventListener('click', function () {
    var an = zk.getAttribute('aria-pressed') !== 'true';
    zk.setAttribute('aria-pressed', an ? 'true' : 'false');
    zk.textContent = an ? 'Zusammensetzen' : 'Zerlegen';
    z.classList.toggle('ist-zerlegt', an);
  });
  zr.addEventListener('input', zrechnen);
  zrechnen();
}

/* ---------- Dieselbe Woche, drei Regeln (17.11.2026) ---------- */
var d3 = $('[data-d-drei]');
if (d3) {
  var DD = { minijob: +d3.dataset.minijob, lohn: +d3.dataset.lohn, wochen: +d3.dataset.wochen, rv: 9.3, oben: 2000, frei: +d3.dataset.steuer / 12, rvMini: +d3.dataset.rvMinijob };
  var MAXH = 40;
  var dw = document.createElement('div'); dw.className = 'd-dr-werk';
  var spalte = function (art, name) {
    return '<li class="d-dr-spalte" data-art="' + art + '"><h3>' + name + '</h3>' +
      '<div class="d-dr-spur" aria-hidden="true"><em></em><b></b><i></i></div>' +
      '<p class="d-dr-urteil"></p><p class="d-dr-text"></p></li>';
  };
  dw.innerHTML =
    '<div class="d-gl-wert"><output id="d-dr-out" for="d-dr-regler"></output><span>Stunden pro Woche</span></div>' +
    '<p class="d-gl-std" id="d-dr-geld"></p>' +
    '<div class="d-gl-spur d-dr-regler"><label class="d-gl-sr" for="d-dr-regler">Stunden pro Woche in der Vorlesungszeit</label>' +
      '<input type="range" id="d-dr-regler" min="1" max="' + MAXH + '" step="1" value="12"></div>' +
    '<ul class="d-dr-spalten">' + spalte('minijob', 'Minijob') + spalte('werk', 'Werkstudent') + spalte('prak', 'Pflichtpraktikum') + '</ul>';
  d3.appendChild(dw);
  var dr = dw.querySelector('input');
  function spur(art, h, grenze, zustand) {
    var li = dw.querySelector('[data-art="' + art + '"]'), sp = li.querySelector('.d-dr-spur');
    var g = grenze == null ? MAXH : grenze;
    sp.querySelector('em').style.width = (Math.min(h, g) / MAXH * 100) + '%';
    sp.querySelector('b').style.left = (g / MAXH * 100) + '%';
    sp.querySelector('b').style.width = (Math.max(0, h - g) / MAXH * 100) + '%';
    sp.querySelector('i').style.left = (g / MAXH * 100) + '%';
    sp.querySelector('i').hidden = grenze == null;
    li.setAttribute('data-zustand', zustand);
    return li;
  }
  function setze(li, urteil, text) { li.querySelector('.d-dr-urteil').innerHTML = urteil; li.querySelector('.d-dr-text').innerHTML = text; }
  function drechnen() {
    var h = +dr.value, monat = h * DD.lohn * DD.wochen;
    dr.style.setProperty('--p', ((h - 1) / (MAXH - 1) * 100) + '%');
    dw.querySelector('output').textContent = h;
    dw.querySelector('#d-dr-geld').textContent = 'Bei ' + DD.lohn.toLocaleString('de-DE') + ' € pro Stunde sind das rund ' + euro(monat) + ' im Monat.';
    // Minijob: Grenze ist Geld, nicht Stunden
    var hMini = DD.minijob / (DD.lohn * DD.wochen), mOk = monat <= DD.minijob;
    setze(spur('minijob', h, hMini, mOk ? 'ok' : 'drueber'),
      mOk ? '<b>Passt.</b>' : '<b>Kein Minijob mehr.</b>',
      mOk ? 'Etwa ' + euro(monat * (1 - DD.rvMini / 100)) + ' netto, ohne Befreiung von der Rentenversicherung. Grenze: 603 € im Monat, bei diesem Lohn rund ' + Math.floor(hMini) + ' Stunden.'
          : euro(monat) + ' liegen über 603 € im Monat. Bei diesem Lohn ist bei rund ' + Math.floor(hMini) + ' Stunden Schluss.');
    // Werkstudent: Grenze sind 20 Stunden in der Vorlesungszeit
    var w;
    if (monat <= DD.minijob) w = ['neutral', '<b>Läuft als Minijob.</b>', 'Unter 603 € im Monat gelten die Minijob-Regeln – auch für eine Werkstudentenstelle.'];
    else if (h <= 20) {
      var rv = rvAnteil(monat, { rv: DD.rv, minijob: DD.minijob, oben: DD.oben });
      w = ['ok', '<b>Passt.</b>', (monat <= DD.frei ? 'Etwa ' : 'Bis zu ') + euro(monat - rv) + ' netto. Abgezogen wird nur die Rentenversicherung, etwa ' + euro(rv) + (monat <= DD.frei ? '.' : ' – dazu eventuell Lohnsteuer, die du zurückholst.')];
    } else w = ['drueber', '<b>Über 20 Stunden.</b>', 'In der Vorlesungszeit fällt das Werkstudentenprivileg weg, dann werden volle Sozialabgaben fällig. Ausnahmen: abends, am Wochenende, in den Ferien – <a href="/werkstudent-stunden">mehr dazu</a>.'];
    setze(spur('werk', h, 20, w[0]), w[1], w[2]);
    // Pflichtpraktikum: keine dieser Grenzen, aber kein Mindestlohn
    setze(spur('prak', h, null, 'neutral'), '<b>Andere Regeln.</b>',
      'Die Stunden legt deine Prüfungsordnung fest. Anspruch auf Mindestlohn gibt es nicht – oft unbezahlt oder 400 bis 900 € Aufwandsentschädigung.');
  }
  dr.addEventListener('input', drechnen);
  drechnen();
}

/* ---------- FAQ-Suche (30.10.2026) ---------- */
(function () {
  var f = document.querySelector('[data-d-faq-suche]');
  if (!f) return;
  f.hidden = false;
  var feld = f.querySelector('input'), info = f.querySelector('.d-fs-info');
  var items = Array.prototype.slice.call(document.querySelectorAll('.ws-faq-item'));
  var norm = function (t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss'); };
  var texte = items.map(function (i) { return norm(i.textContent); });
  var titel = items.map(function (i) { return norm(i.querySelector('.ws-faq-q').textContent); });
  var sektionen = Array.prototype.slice.call(document.querySelectorAll('.ws-faq')).map(function (l) { return l.closest('section'); });
  var t;
  function filtern() {
    var q = norm(feld.value.trim()), woerter = q.split(/\s+/).filter(Boolean), n = 0;
    items.forEach(function (it, i) {
      var treffer = !woerter.length || woerter.every(function (w) { return texte[i].indexOf(w) > -1; });
      it.hidden = !treffer;
      it.classList.toggle('ist-treffer', !!woerter.length && treffer && woerter.some(function (w) { return titel[i].indexOf(w) > -1; }));
      if (treffer) { n++; it.classList.add('aktiv', 'sichtbar', 'is-visible'); }
    });
    sektionen.forEach(function (s) { if (s) s.hidden = !!woerter.length && !s.querySelector('.ws-faq-item:not([hidden])'); });
    if (!woerter.length) info.innerHTML = items.length + ' Fragen – tipp ein Stichwort.';
    else if (n) info.innerHTML = '<b>' + n + '</b> ' + (n === 1 ? 'Frage passt' : 'Fragen passen') + ' zu „' + feld.value.trim().replace(/[<>&]/g, '') + '“.';
    else info.innerHTML = 'Nichts gefunden. <a href="/kontakt">Schreib uns deine Frage</a> – wir nehmen sie hier auf.';
  }
  feld.addEventListener('input', function () { clearTimeout(t); t = setTimeout(filtern, 80); });
  feld.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { var e1 = document.querySelector('.ws-faq-item:not([hidden])'); if (e1) { e1.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }); if (!e1.classList.contains('is-open')) e1.querySelector('.ws-faq-q').click(); } }
    if (e.key === 'Escape') { feld.value = ''; filtern(); }
  });
  filtern();
})();
})();
