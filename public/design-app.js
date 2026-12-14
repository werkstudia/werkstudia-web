/* ======================================================================
   Werkstudia · Angemeldeter Bereich: Bewegung (Design „Wochenplan“)
   ----------------------------------------------------------------------
   Die Seiten bauen ihre Inhalte selbst (konto.js, app.js, stellen.js …).
   Diese Datei schaut nur zu und setzt Bewegung obendrauf:
   - eigene Strichsymbole statt Emojis in Leiste, Reitern und „Mehr“
   - Überschrift fällt Wort für Wort ein, Kennzahlen rollen
   - Karten und Tabellenzeilen rasten beim Erscheinen ein
   - Passungsbalken wachsen, Merken-Stern ploppt
   Ändert keine Abläufe und keine Daten. Braucht design.js (window.WSD).
   ====================================================================== */
(function () {
'use strict';
var D = window.WSD; if (!D) return;
var $ = D.$, $$ = D.$$, RM = D.RM;

/* ---------- Symbole ---------- */
var P = {
  app: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  stellen: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  bewerbungen: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M8 13.5h8M8 16.5h5"/>',
  atlas: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  lebenslauf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 15.5h6M9 9h2"/>',
  anschreiben: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m14.5 7.5 3 3"/>',
  profil: '<circle cx="12" cy="8.5" r="4"/><path d="M4 20.5c1.4-3.8 4.4-5.5 8-5.5s6.6 1.7 8 5.5"/>',
  abmelden: '<path d="M12 3v8"/><path d="M6.6 6.6a7.5 7.5 0 1 0 10.8 0"/>',
  pro: '<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/>',
  ratgeber: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  neuigkeiten: '<path d="M3 10v4l11 5V5z"/><path d="M14 8h3a4 4 0 0 1 0 8h-3M6 15l1.5 5h3L9 16"/>',
  faq: '<path d="M4 5h16v11H9l-5 4z"/><path d="M9.5 9.2a2.5 2.5 0 0 1 4.8 1c0 1.6-2.3 1.8-2.3 3M12 15.2v.1"/>',
  preise: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
  kontakt: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 6.5 8.5 7 8.5-7"/>',
  mehr: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  vergleichen: '<rect x="3" y="5" width="7" height="14" rx="2"/><rect x="14" y="5" width="7" height="14" rx="2"/>',
  handy: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>'
};
function svg(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
}
function nameFuer(a) {
  var s = a.getAttribute('data-seite');
  if (s && P[s]) return s;
  if (a.hasAttribute('data-abmelden')) return 'abmelden';
  if (a.hasAttribute('data-mehr')) return 'mehr';
  if (a.classList.contains('ws-bar-atlas')) return 'atlas';
  if (a.classList.contains('ws-mehr-pro')) return 'pro';
  var h = (a.getAttribute('href') || '').replace(/^\//, '').replace(/\.html.*$/, '');
  return P[h] ? h : null;
}
function symbole(wurzel) {
  $$('.ws-bar a, .ws-bar button, .ws-tabs a, .ws-tabs button, dialog.ws-mehr a, dialog.ws-mehr button, .ws-konto a, .ws-konto button', wurzel).forEach(function (a) {
    if (a.getAttribute('data-d-sym')) return;
    var n = nameFuer(a); if (!n) return;
    var platz = a.querySelector('.ws-bar-symbol') ||
      (a.closest('.ws-tabs, dialog.ws-mehr') ? a.querySelector(':scope > span:first-child') : null);
    if (!platz) return;
    platz.innerHTML = svg(n);
    a.setAttribute('data-d-sym', '1');
  });
}

/* ---------- Strichsymbole statt Emojis in Schildchen und Hinweisen ----------
   Die Seiten schreiben weiter ihre Emojis (z. B. „📍 Köln“). Hier wird
   das Zeichen gegen ein schlichtes, einfarbiges Symbol getauscht – der
   Text bleibt unverändert. Ergänzt am 31.10.2026.  */
var S = {
  ort: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  zeit: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  lohn: '<path d="M17.5 6.5A7 7 0 1 0 17.5 17.5"/><path d="M4.5 10.5h9M4.5 13.5h9"/>',
  modell: '<path d="M4 21V5.5L12 3v18M12 8h8v13M2.5 21h19"/><path d="M7 8.5h2M7 12h2M7 15.5h2M15 12h2M15 15.5h2"/>',
  warn: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.2M12 16.8v.1"/>',
  notiz: '<path d="M5 4h10l4 4v12H5z"/><path d="M8.5 11h7M8.5 14.5h5"/>',
  frist: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
  wecker: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.3 1.6M4 5.5 6.5 3.5M20 5.5 17.5 3.5"/>',
  stift: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/>',
  suche: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  woche: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M9 9v11M15 9v11"/>',
  zahnrad: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  glocke: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  atlas: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  post: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 6.5 8.5 7 8.5-7"/>'
};
var EMOJI = [
  ['📍', 'ort'], ['⏱', 'zeit'], ['💶', 'lohn'], ['🏢', 'modell'],
  ['⚠', 'warn'], ['📝', 'notiz'], ['📅', 'frist'], ['⏰', 'wecker'],
  ['✍', 'stift'], ['✎', 'stift'], ['✉', 'post'],
  ['⚙', 'zahnrad'], ['🔔', 'glocke'], ['⏳', 'zeit'], ['🧭', 'atlas'],
  ['🔍', 'suche'], ['🔎', 'suche'], ['🌱', 'suche'], ['🗂', 'woche']
];
function sym(name) {
  return '<svg class="ws-sym" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + S[name] + '</svg>';
}
function emojiTauschen(wurzel) {
  //  Kein „schon erledigt“-Merker: Manche Knöpfe schreiben ihren Text
  //  beim Umschalten neu (z. B. „🔔 Wird beobachtet“) – dann wird einfach
  //  noch einmal getauscht. Ohne Emoji am Anfang passiert nichts.
  $$('.ws-tag, .ws-t-notiz, .ws-faellig, .ws-frist-marke, .ws-t-aktion, .ws-empty-icon, #ws-wache, .ws-alt-hinweis > span, .ws-atlas-hinweis-symbol, .ws-zahnrad', wurzel).forEach(function (el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), k = null;
    while (w.nextNode()) if (w.currentNode.nodeValue.trim()) { k = w.currentNode; break; }
    if (!k) return;
    var txt = k.nodeValue.replace(/^\s+/, ''), treffer = null;
    EMOJI.forEach(function (e) { if (!treffer && txt.indexOf(e[0]) === 0) treffer = e; });
    if (!treffer) return;
    el.setAttribute('data-d-sym', '1');
    k.nodeValue = txt.slice(treffer[0].length).replace(/^[︎️]/, '').replace(/^\s+/, el.classList.contains('ws-empty-icon') ? '' : '');
    var tmp = document.createElement('span'); tmp.innerHTML = sym(treffer[1]);
    k.parentNode.insertBefore(tmp.firstChild, k);
    if (el.classList.contains('ws-empty-icon')) k.nodeValue = '';
  });
}

/* ---------- Überschrift und Kennzahlen ---------- */
/*  Wort für Wort - anders als WSD.worte bleiben dabei innere Teile
    wie <span> (zweite Zeile der Überschrift) erhalten.  */
function wortFall(el) {
  var knoten = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
  while (w.nextNode()) if (w.currentNode.nodeValue.trim()) knoten.push(w.currentNode);
  knoten.forEach(function (k) {
    var teile = k.nodeValue.split(/(\s+)/), frag = document.createDocumentFragment();
    teile.forEach(function (t) {
      if (!t) return;
      if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
      var sp = document.createElement('span'); sp.className = 'd-wort'; sp.textContent = t; frag.appendChild(sp);
    });
    k.parentNode.replaceChild(frag, k);
  });
  $$('.d-wort', el).forEach(function (s, i) {
    D.anim(s, [{ transform: 'translateY(-0.6em) rotate(' + (i % 2 ? 5 : -4) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 760, delay: 60 + i * 70, easing: D.SPRING, fill: 'backwards' });
  });
}
function kopf() {
  var h1 = $('.ws-app-kopf:not([hidden]) h1, .ws-auth h1');
  if (!h1 || RM) return;
  //  Die Begrüßung setzt app.js erst nach dem Laden - ein neuer Text
  //  fällt einmal ein, derselbe Text bleibt stehen.
  if (h1.querySelector('.d-wort')) return;
  var txt = h1.textContent.replace(/\s+/g, ' ').trim();
  if (!txt || h1.getAttribute('data-d-text') === txt) return;
  h1.setAttribute('data-d-text', txt);
  wortFall(h1);
}
function zahlen() {
  $$('.ws-zahl:not(.ws-geruest) b, .ws-zahl-gesamt strong, .ws-bilanz-zahl b').forEach(function (b, i) {
    if (b.classList.contains('d-odo')) return;
    if (!/^\s*\d[\d.,]*\+?\s*$/.test(b.textContent) || b.getAttribute('data-d-zahl-fertig') === b.textContent) return;
    var txt = b.textContent;
    b.setAttribute('data-d-zahl-fertig', txt);
    if (RM || !D.zaehlwerk) return;
    D.zaehlwerk(b, 80 + i * 90);
    b.setAttribute('data-d-zahl-fertig', b.getAttribute('aria-label') || txt);
  });
}

/* ---------- Karten, Zeilen, Balken ---------- */
var gesehen = new WeakSet();
function einrasten() {
  var n = 0;
  $$('.ws-job, .ws-tabelle tbody tr, .ws-rat, .ws-bilanz-rat, .ws-eintrag, .ws-einst').forEach(function (el) {
    if (gesehen.has(el)) return; gesehen.add(el);
    if (RM) return;
    var i = n++;
    var balken = $('.ws-balken span', el);
    if (balken) el.classList.add('d-balken-wartet');
    D.sichtbar(el, function () {
      D.anim(el, [{ transform: 'translateY(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 620, delay: Math.min(i, 8) * 55, easing: D.GLIDE, fill: 'backwards' });
      if (balken) setTimeout(function () { el.classList.remove('d-balken-wartet'); }, 160 + Math.min(i, 8) * 55);
    });
  });
}

/* Merken-Stern: kurzer Plopp beim Umschalten */
document.addEventListener('click', function (ev) {
  var m = ev.target.closest && ev.target.closest('.ws-merk');
  if (!m || RM) return;
  setTimeout(function () { m.classList.remove('d-plopp'); void m.offsetWidth; m.classList.add('d-plopp'); }, 30);
}, true);

/* Filterleiste: Schatten, sobald sie oben klebt */
var filter = $('.ws-filter');
if (filter && 'IntersectionObserver' in window) {
  var mark = document.createElement('div'); mark.style.height = '1px'; mark.setAttribute('aria-hidden', 'true');
  filter.parentNode.insertBefore(mark, filter);
  new IntersectionObserver(function (es) { filter.classList.toggle('d-klebt', !es[0].isIntersecting); },
    { rootMargin: '-70px 0px 0px 0px' }).observe(mark);
}

/* ---------- Stellenanzeige am Handy: Aktionsleiste ----------
   Auf dem Handy stehen „Zur Bewerbung“ und „Merken“ erst ganz unten,
   nach Passung, Text und Eckdaten. Diese Leiste läuft unten mit, solange
   die echten Knöpfe nicht zu sehen sind, und drückt beim Tippen genau
   diese Knöpfe – Abläufe und Zählung bleiben unverändert in stelle.js.
   Gebaut am 31.10.2026.  */
var leiste = null, leisteSicht = null;
function aktionsleiste() {
  var merk = $('#ws-merken'), bew = $('#ws-bewerben');
  if (!merk && !bew) { if (leiste) leiste.hidden = true; return; }
  if (!leiste) {
    leiste = document.createElement('div');
    leiste.className = 'd-aktion';
    leiste.setAttribute('role', 'region');
    leiste.setAttribute('aria-label', 'Schnellzugriff für diese Stelle');
    leiste.innerHTML = '<button type="button" class="d-aktion-merk" data-ziel="ws-merken"></button>' +
      '<button type="button" class="d-aktion-bew" data-ziel="ws-bewerben">Zur Bewerbung</button>';
    leiste.addEventListener('click', function (ev) {
      var k = ev.target.closest('button'); if (!k) return;
      var ziel = document.getElementById(k.getAttribute('data-ziel'));
      if (ziel) ziel.click();
    });
    document.body.appendChild(leiste);
    if ('IntersectionObserver' in window) {
      /* Fund 802 (15.11.2026): Am Handy steht „Merken“ nur noch in dieser
         Leiste – unten in der Knopfliste ist es per CSS ausgeblendet. Deshalb
         verschwindet die Leiste am Handy nicht mehr, wenn die echten Knöpfe
         zu sehen sind; dann fällt nur „Zur Bewerbung“ aus ihr heraus (das
         steht ja direkt sichtbar darüber). Am Computer bleibt es wie bisher. */
      var sicht = {};
      var handy = window.matchMedia('(max-width: 900px)');
      var anwenden = function () {
        var bewSicht = !!sicht['ws-bewerben'], merkSicht = !!sicht['ws-merken'];
        if (handy.matches) {
          document.body.classList.remove('d-aktion-weg');
          document.body.classList.toggle('d-aktion-bew-sichtbar', bewSicht);
        } else {
          document.body.classList.remove('d-aktion-bew-sichtbar');
          document.body.classList.toggle('d-aktion-weg', bewSicht || merkSicht);
        }
      };
      leisteSicht = new IntersectionObserver(function (es) {
        es.forEach(function (e) { sicht[e.target.id] = e.isIntersecting; });
        anwenden();
      });
      if (handy.addEventListener) handy.addEventListener('change', anwenden);
    }
  }
  leiste.hidden = false;
  var km = $('.d-aktion-merk', leiste), kb = $('.d-aktion-bew', leiste);
  km.hidden = !merk; kb.hidden = !bew;
  if (merk) {
    var an = merk.getAttribute('aria-pressed') === 'true';
    var text = an ? 'Gemerkt' : 'Merken';
    if (km.getAttribute('data-text') !== text) {
      km.setAttribute('data-text', text);
      km.setAttribute('aria-pressed', an ? 'true' : 'false');
      km.innerHTML = '<svg class="ws-sym" viewBox="0 0 24 24" fill="' + (an ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">' + P.pro + '</svg><span>' + text + '</span>';
    }
  }
  leiste.classList.toggle('d-aktion-einzeln', !(merk && bew));
  if (leisteSicht) {
    [merk, bew].forEach(function (k) {
      if (k && !k.getAttribute('data-d-beobachtet')) { k.setAttribute('data-d-beobachtet', '1'); leisteSicht.observe(k); }
    });
  }
}

/* ---------- Stellenliste am Handy: Filter hinter einem Knopf ----------
   Vorher kam die erste Stelle erst nach rund 1,5 Bildschirmen (Fund 109).
   Am Handy bleibt das Suchfeld stehen, alles andere (Ort, Umkreis,
   Stunden, Bereich, Pro-Filter, Suche speichern) klappt hinter „Filter“
   auf. Die Felder selbst bleiben dieselben – stellen.js merkt nichts.  */
function filterKnopf() {
  var huelle = $('.ws-filter'), form = $('#ws-filter'), suche = $('#f-suche');
  if (!huelle || !form || !suche || $('.d-filter-knopf')) return;
  var k = document.createElement('button');
  k.type = 'button'; k.className = 'd-filter-knopf';
  k.setAttribute('aria-expanded', 'false');
  k.setAttribute('aria-controls', 'ws-filter');
  suche.insertAdjacentElement('afterend', k);
  function wert(id) { var e = document.getElementById(id); return e ? e.value : ''; }
  function an(id) { var e = document.getElementById(id); return !!(e && e.checked); }
  function beschriften() {
    var teile = [];
    if (wert('f-ort')) teile.push(wert('f-ort') + (wert('f-umkreis') ? ' +' + wert('f-umkreis') + ' km' : ''));
    var n = 0;
    if (wert('f-stunden')) n++;
    if (wert('f-bereich')) n++;
    if (wert('f-neutage')) n++;
    ['f-nurstunden', 'f-meinfach', 'f-ohnegesehene'].forEach(function (id) { if (an(id)) n++; });
    k.innerHTML = '<svg class="ws-sym" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>' +
      '<span>Filter</span>' + (n ? '<b>' + n + '</b>' : '') +
      (teile.length ? '<small>' + teile[0].replace(/[<>&]/g, '') + '</small>' : '');
  }
  k.addEventListener('click', function () {
    var offen = !huelle.classList.contains('d-filter-offen');
    huelle.classList.toggle('d-filter-offen', offen);
    k.setAttribute('aria-expanded', offen ? 'true' : 'false');
  });
  huelle.addEventListener('change', beschriften);
  huelle.addEventListener('input', beschriften);
  beschriften();
  setTimeout(beschriften, 1200);   // stellen.js füllt Ort/Umkreis aus dem Profil nach
}

/* ---------- Bewerbungen: gesperrte Pro-Knöpfe hinter „Mehr“ ----------
   Bei Free standen bis zu drei verschlossene Knöpfe in jeder Karte
   (Fund 110). Sie bleiben da – ehrlich sichtbar –, aber gesammelt
   hinter einem Knopf „Mehr“. Am Desktop ist Platz, dort bleibt alles.  */
function proKnoepfeSammeln() {
  if (!document.body.classList.contains('ws-free')) return;
  $$('.ws-t-knoepfe').forEach(function (td) {
    if (td.querySelector('.d-mehr-knopf')) return;
    var gesperrt = $$('.ws-t-aktion', td).filter(function (b) { return b.querySelector('.ws-pro-mini'); });
    if (!gesperrt.length) return;
    gesperrt.forEach(function (b) { b.classList.add('d-gesperrt'); });
    var m = document.createElement('button');
    m.type = 'button'; m.className = 'ws-t-aktion d-mehr-knopf';
    m.setAttribute('aria-expanded', 'false');
    m.innerHTML = 'Mehr <span class="ws-pro-mini">Pro</span>';
    m.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var offen = !td.classList.contains('d-mehr-offen');
      td.classList.toggle('d-mehr-offen', offen);
      m.setAttribute('aria-expanded', offen ? 'true' : 'false');
    });
    var weg = td.querySelector('[data-weg]');
    td.insertBefore(m, weg || null);
  });
}

/* ---------- Pro im Profil: Mitgliedskarte ----------
   Nur für Pro-Nutzer, nur mit echten Angaben (E-Mail aus dem Kopf).  */
function proKarte() {
  if (!document.body.classList.contains('ws-pro') || document.body.getAttribute('data-seite') !== 'profil') return;
  var kopf = $('.ws-app-kopf .ws-shell'); if (!kopf || $('.d-pro-karte')) return;
  var mail = ($('.ws-app-kopf .ws-kicker') || {}).textContent || '';
  var karte = document.createElement('div');
  karte.className = 'd-pro-karte';
  karte.innerHTML = '<div class="d-pro-karte-oben"><span class="d-pro-karte-marke">Werkstudia <b>Pro</b></span>' +
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + P.pro + '</svg></div>' +
    '<p class="d-pro-karte-name"></p>' +
    '<ul class="d-pro-karte-liste"><li>Sofort Bescheid bei neuen Stellen</li><li>Erinnerung ans Nachfassen</li><li>Alle Werkstudenten-Filter</li></ul>' +
    '<span class="d-pro-karte-woche" aria-hidden="true">' + new Array(8).join('<i></i>') + '</span>';
  karte.querySelector('.d-pro-karte-name').textContent = mail.trim();
  kopf.appendChild(karte);
}

/* ---------- Zuschauen ---------- */
var geplant = false;
function alles() {
  geplant = false;
  symbole(document);
  emojiTauschen(document);
  if (document.body.getAttribute('data-seite') === 'stelle' || $('.ws-detail')) aktionsleiste();
  filterKnopf(); proKnoepfeSammeln(); proKarte();
  kopf(); zahlen(); einrasten();
}
function bald() { if (!geplant) { geplant = true; requestAnimationFrame(alles); } }
if (window.MutationObserver) new MutationObserver(bald).observe(document.body, { childList: true, subtree: true });
alles();
})();
