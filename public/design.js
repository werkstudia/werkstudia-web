/* ======================================================================
   Werkstudia · Bewegung für das Design „Wochenplan“
   ----------------------------------------------------------------------
   Gehört zu design.css. Ohne fremde Bibliotheken.
   Baut nichts um, was script.js, start.js, bestand.js oder pwa.js
   erledigen - es ergänzt nur:
     - Hauptmenü oben auf großen Bildschirmen (aus dem Seitenmenü gelesen,
       damit menue-bauen.py die einzige Quelle bleibt)
     - Zeitstrich unter dem Kopf (wie weit man gelesen hat)
     - Menü fällt als Blatt herunter
     - Zählwerk für die Bestandszahlen
     - Warteliste: nach dem Eintragen fällt ein Termin in die Woche
     - Bausteine für die Seiten (window.WSD)
   Wer „Bewegung reduzieren“ eingestellt hat, sieht alles ruhig.
   ====================================================================== */
(function () {
'use strict';
var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var $ = function (s, c) { return (c || document).querySelector(s); };
var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var E = {
  io3: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
  o3: function (t) { return 1 - Math.pow(1 - t, 3); },
  back: function (t) { var c = 1.70158 * 1.3, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
};
var SPRING = 'cubic-bezier(.34,1.56,.64,1)', GLIDE = 'cubic-bezier(.2,.8,.2,1)', DROP = 'cubic-bezier(.5,0,.75,0)';
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function tween(ms, ease, fn) {
  return new Promise(function (res) {
    var t0 = null;
    function f(t) { if (t0 === null) t0 = t; var k = clamp((t - t0) / ms, 0, 1); fn((ease || E.io3)(k)); if (k < 1) requestAnimationFrame(f); else res(); }
    requestAnimationFrame(f);
  });
}
function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function anim(el, kf, o) {
  if (RM || !el || !el.animate) return { finished: Promise.resolve(), cancel: function () {} };
  return el.animate(kf, o);
}

/* ---------- Kopf: Hauptmenü, Knopf, Zeitstrich ---------- */
var LINKS = [['studenten', 'Für Studenten'], ['unternehmen', 'Für Unternehmen'], ['stellen', 'Stellen'], ['preise', 'Preise']];
/*  „Wissen“-Menü (05.12.2026, Jans OK): statt Ratgeber/Berufe/FAQ einzeln
    rechts ein Klappmenü mit Symbol und kurzer Erklärung je Seite. Klappt
    beim Drüberfahren und per Klick/Tastatur auf. Einträge: [data-nav,
    Erklärung DE, Erklärung EN, Symbol]. Städte steht nicht im Seitenmenü,
    deshalb mit fester Adresse.  */
var WISSEN = [
  ['ratgeber', 'Stunden, Lohn, Versicherung', 'Hours, pay, insurance', '<path d="M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h6"/>'],
  ['faq', 'Häufige Fragen', 'Common questions', '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5M12 16.6h.01"/>'],
  ['berufe', 'Berufsbilder im Career Atlas', 'Fields in the Career Atlas', '<rect x="3.5" y="7" width="17" height="12" rx="2.5"/><path d="M9 7V5h6v2"/>'],
  ['neuigkeiten', 'Was sich bei Werkstudia tut', 'What is new at Werkstudia', '<rect x="4.5" y="4.5" width="15" height="15" rx="2.5"/><path d="M8 9h8M8 12h8M8 15h5"/>'],
  ['staedte', 'Stellen in deiner Stadt', 'Jobs in your city', '<path d="M12 21s-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>'],
  ['handy', 'In wenigen Schritten installiert', 'Installed in a few steps', '<rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.5 18.5h3"/>']
];
function wissenMenue(menue, hier, en) {
  var w = document.createElement('div'); w.className = 'd-wissen';
  var b = document.createElement('button'); b.type = 'button'; b.className = 'd-wissen-knopf';
  b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'd-wissen-panel');
  b.innerHTML = '<span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  b.firstChild.textContent = en ? 'Knowledge' : 'Wissen';
  var p = document.createElement('div'); p.className = 'd-wissen-panel'; p.id = 'd-wissen-panel';
  var aktiv = false;
  WISSEN.forEach(function (o) {
    var q = menue.querySelector('a[data-nav="' + o[0] + '"]'), href, wort;
    if (q) { href = q.getAttribute('href'); wort = (q.firstChild && q.firstChild.nodeType === 3) ? q.firstChild.nodeValue.trim() : q.textContent.trim(); }
    else if (o[0] === 'staedte') { href = '/stadt/'; wort = en ? 'Cities' : 'Städte'; }
    else return;
    var a = document.createElement('a'); a.href = href;
    a.innerHTML = '<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + o[3] + '</svg></i><span><b></b><small></small></span>';
    a.querySelector('b').textContent = wort; a.querySelector('small').textContent = en ? o[2] : o[1];
    if (pfad(a.href) === hier) { a.setAttribute('aria-current', 'page'); aktiv = true; }
    p.appendChild(a);
  });
  if (aktiv) b.classList.add('ist-hier');
  w.appendChild(b); w.appendChild(p);
  var zu;
  function auf(ja) { clearTimeout(zu); w.classList.toggle('ist-auf', ja); b.setAttribute('aria-expanded', ja ? 'true' : 'false'); }
  b.addEventListener('click', function () { auf(!w.classList.contains('ist-auf')); });
  w.addEventListener('mouseenter', function (e) { if (matchMedia('(hover:hover)').matches) auf(true); });
  w.addEventListener('mouseleave', function () { zu = setTimeout(function () { auf(false); }, 160); });
  w.addEventListener('keydown', function (e) { if (e.key === 'Escape' && w.classList.contains('ist-auf')) { auf(false); b.focus(); } });
  w.addEventListener('focusout', function (e) { if (!w.contains(e.relatedTarget)) auf(false); });
  document.addEventListener('click', function (e) { if (!w.contains(e.target)) auf(false); });
  return w;
}
function pfad(h) {
  try { return new URL(h, location.href).pathname.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1'); }
  catch (e) { return h; }
}
/*  Kopf: links Sprache und die ersten Menüpunkte, in der Mitte das Logo,
    rechts die übrigen Punkte, der Knopf und (auf kleinen Bildschirmen)
    der Menüknopf. Die Einträge kommen aus dem Seitenmenü, damit
    menue-bauen.py die einzige Quelle bleibt.  */
function kopf() {
  var k = $('.site-header'), menue = $('.side-menu');
  if (!k || k.querySelector('.d-kopf-links')) return;
  var hier = pfad(location.pathname);
  var en = document.documentElement.lang === 'en';
  function nav(liste) {
    var n = document.createElement('nav');
    n.className = 'd-kopf-nav';
    n.setAttribute('aria-label', en ? 'Main menu' : 'Hauptmenü');
    liste.forEach(function (o) {
      var q = menue && menue.querySelector('a[data-nav="' + o[0] + '"]');
      if (!q) return;
      var a = document.createElement('a');
      a.href = q.getAttribute('href');
      a.textContent = (q.firstChild && q.firstChild.nodeType === 3) ? q.firstChild.nodeValue.trim() : q.textContent.trim();
      if (o[2]) a.className = 'd-weniger';
      if (pfad(a.href) === hier) a.setAttribute('aria-current', 'page');
      n.appendChild(a);
    });
    return n;
  }
  var links = document.createElement('div'); links.className = 'd-kopf-links';
  var rechts = document.createElement('div'); rechts.className = 'd-kopf-rechts';
  var sprache = k.querySelector('.ws-sprache'); if (sprache) links.appendChild(sprache);
  if (menue) {
    var nl = nav(LINKS); if (nl.children.length) links.appendChild(nl);
    if (nl.children.length) nl.appendChild(wissenMenue(menue, hier, en));
    //  Sprache am Computer rechts neben „App“ (05.12.2026); am Handy bleibt sie links.
    if (sprache) { var sr = sprache.cloneNode(true); sr.classList.add('d-sprache-r'); sprache.classList.add('d-sprache-l'); }
    var aktion = document.createElement('div');
    aktion.className = 'd-kopf-aktion';
    //  Die Knöpfe heißen je nach Seite anders (ws-btn, pricing-button,
    //  student-premium-button) - im Kopf sehen sie überall gleich aus.
    $$('.menu-footer > a[data-start], .menu-footer > a.ws-btn', menue).forEach(function (b) {
      var c = b.cloneNode(true); c.className = 'ws-btn ws-btn-primary d-magnet'; aktion.appendChild(c);
    });
    //  App aufs Handy als Symbol im Kopf (Jan, 04.11.2026, Fund 192):
    //  Computer vor „Anmelden“, Handy links gegenüber dem Menüknopf -
    //  aber nicht, wo dort schon der Sprachschalter sitzt (Startseite).
    var hy = menue.querySelector('a[data-nav="handy"]');
    if (hy) {
      var handy = function (kl) {
        var a = document.createElement('a'), w = hy.textContent.trim();
        a.className = kl; a.href = hy.getAttribute('href');
        a.setAttribute('aria-label', w); a.title = w;
        a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/></svg>';
        if (pfad(a.href) === hier) a.setAttribute('aria-current', 'page');
        return a;
      };
      var hk = handy('d-kopf-handy'); hk.insertAdjacentHTML('beforeend', '<span>App</span>'); rechts.appendChild(hk);
      if (sr) rechts.appendChild(sr);
      if (!sprache) links.appendChild(handy('d-kopf-handy-m'));
    }
    if (sr && !sr.parentNode) rechts.appendChild(sr);
    //  Anmelden: im Kopf sichtbar, nicht nur im Menü (Jans Hinweis, 30.10.2026)
    var lg = menue.querySelector('a[data-nav="login"]');
    if (lg) {
      var la = document.createElement('a');
      la.className = 'd-kopf-login'; la.href = lg.getAttribute('href');
      var wort = lg.textContent.trim();
      la.setAttribute('aria-label', wort);
      la.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4 20.5c1.4-3.8 4.4-5.5 8-5.5s6.6 1.7 8 5.5"/></svg><span></span>';
      la.lastChild.textContent = wort;
      if (pfad(la.href) === hier) la.setAttribute('aria-current', 'page');
      rechts.appendChild(la);
    }
    if (aktion.children.length) rechts.appendChild(aktion);
    $$('nav a', menue).forEach(function (a) {
      if (pfad(a.href) === hier && !a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'page');
    });
  }
  var knopf = k.querySelector('.menu-button'); if (knopf) rechts.appendChild(knopf);
  k.appendChild(links); k.appendChild(rechts);
  var strich = document.createElement('span');
  strich.className = 'd-zeitstrich';
  strich.setAttribute('aria-hidden', 'true');
  k.appendChild(strich);
}

/* ---------- Menü: fällt als Blatt herunter ---------- */
function menueBewegung() {
  var m = $('.side-menu');
  if (!m || !window.MutationObserver) return;
  var war = false;
  new MutationObserver(function () {
    var offen = m.classList.contains('active');
    if (offen === war) return;
    war = offen;
    document.body.classList.toggle('d-menue-offen', offen);
    $$('.menu-button').forEach(function (b) { b.setAttribute('aria-expanded', String(offen)); });
    if (offen) {
      $$('nav a, .menu-titel', m).forEach(function (a, i) {
        anim(a, [{ transform: 'translateY(-34px) rotate(' + (i % 2 ? 3 : -3) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 560, delay: 120 + i * 28, easing: SPRING, fill: 'backwards' });
      });
      var zu = m.querySelector('.menu-close');
      if (zu) setTimeout(function () { zu.focus({ preventScroll: true }); }, 60);
    }
  }).observe(m, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && m.classList.contains('active')) {
      var zu = m.querySelector('.menu-close');
      if (zu) zu.click();
    }
  });
  //  Ein Klick auf einen Anker in derselben Seite schließt das Menü
  $$('nav a, .menu-footer a', m).forEach(function (a) {
    a.addEventListener('click', function () {
      if (pfad(a.href) === pfad(location.pathname) && a.hash) {
        var zu = m.querySelector('.menu-close');
        if (zu) zu.click();
      }
    });
  });
}

/* ---------- Knöpfe folgen leicht der Maus ---------- */
function magnet(el) {
  if (RM || !window.matchMedia('(pointer:fine)').matches || el._mag) return;
  el._mag = 1;
  el.addEventListener('pointermove', function (e) {
    var r = el.getBoundingClientRect();
    el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18) + 'px,' + ((e.clientY - r.top - r.height / 2) * .26) + 'px)';
  });
  el.addEventListener('pointerleave', function () {
    var von = el.style.transform || 'none';
    el.style.transform = '';
    anim(el, [{ transform: von }, { transform: 'none' }], { duration: 520, easing: SPRING });
  });
}

/* ---------- Ratgeber: Schaubild rechnet beim Lesen mit (05.12.2026) ---------- */
function rechnungSchaubild() {
  var ul = document.querySelector('ul[data-d-rechnung]');
  if (!ul) return;
  var li = [].slice.call(ul.children);
  if (li.length < 6) return;
  var MAP = [0, 0, 1, 2, 3, 4];
  var wrap = document.createElement('div'); wrap.className = 'd-rg';
  ul.parentNode.insertBefore(wrap, ul);
  var box = document.createElement('div'); box.className = 'd-rg-bild'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<b class="d-rg-titel">Was vom Lohn übrig bleibt</b><small>Beispielrechnung · 20 Std. pro Woche · 15,00 € pro Stunde · Stand 2026</small>' +
    '<div class="d-rg-stapel"><div class="d-rg-seg d-rg-null" data-k="st"><span>Lohnsteuer</span><span>0 €</span></div>' +
    '<div class="d-rg-seg d-rg-null" data-k="kv"><span>Kranken-, Pflege-, Arbeitslosenvers.</span><span>0 €</span></div>' +
    '<div class="d-rg-seg d-rg-rv" data-k="rv"><span>Rentenversicherung</span><span>93 €</span></div>' +
    '<div class="d-rg-seg d-rg-netto" data-k="ne"><span class="d-rg-nl">Brutto</span><span class="d-rg-nv">1.300 €</span></div></div>' +
    '<div class="d-rg-gross"><span class="d-rg-zahl">1.300 €</span><em>brutto</em></div>';
  wrap.appendChild(ul); wrap.appendChild(box);
  var seg = {}; $$('.d-rg-seg', box).forEach(function (e) { seg[e.getAttribute('data-k')] = e; });
  var nl = box.querySelector('.d-rg-nl'), nv = box.querySelector('.d-rg-nv'), zahl = box.querySelector('.d-rg-zahl'), em = box.querySelector('.d-rg-gross em');
  var H = 260, RV = 40, Z = 32;
  function setH(e, h) { e.style.height = h + 'px'; e.style.opacity = h ? 1 : 0; e.style.paddingTop = e.style.paddingBottom = 0; }
  var cur = -1;
  function schritt(s) {
    if (s === cur) return; cur = s;
    li.forEach(function (l, i) { l.classList.toggle('d-rg-an', MAP[i] === s); l.classList.toggle('d-rg-war', MAP[i] < s); });
    setH(seg.st, s >= 3 ? Z : 0); setH(seg.kv, s >= 2 ? Z : 0); setH(seg.rv, s >= 1 ? RV : 0);
    setH(seg.ne, H - (s >= 1 ? RV + 4 : 0) - (s >= 2 ? Z + 4 : 0) - (s >= 3 ? Z + 4 : 0));
    nl.textContent = s >= 4 ? 'Netto' : s >= 1 ? 'Bleibt bisher' : 'Brutto';
    var neu = s >= 1 ? '1.207 €' : '1.300 €';
    nv.textContent = neu;
    if (zahl._wert !== neu) { zahl._wert = neu; zahl._zaehlt = null; zahl.textContent = neu; if (!RM) zaehlwerk(zahl, 0); }
    em.textContent = s >= 4 ? 'netto' : s >= 1 ? 'nach Abzügen bisher' : 'brutto';
  }
  var schmal = window.matchMedia('(max-width: 820px)');
  if (RM || schmal.matches) { schritt(4); return; }
  wrap.classList.add('d-rg-lebt');
  function lage() {
    var mitte = innerHeight * 0.45, best = 0, bd = 1e9;
    li.forEach(function (l, i) { var r = l.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mitte); if (d < bd) { bd = d; best = i; } });
    schritt(MAP[best]);
  }
  addEventListener('scroll', lage, { passive: true }); lage();
}

/* ---------- Neuigkeiten: Zeitleiste, die beim Scrollen mitwächst (05.12.2026, Vorschau Teil 3) ---------- */
function zeitleiste() {
  var feed = document.querySelector('.neu-feed');
  if (!feed) return;
  feed.classList.add('d-zl');
  var fill = document.createElement('i'); fill.className = 'd-zl-fuell'; fill.setAttribute('aria-hidden', 'true');
  feed.insertBefore(fill, feed.firstChild);
  var ein = $$('.neu-eintrag', feed);
  if (RM) { ein.forEach(function (e) { e.classList.add('d-zl-an'); }); fill.style.height = '100%'; return; }
  var plan = 0;
  function lage() {
    plan = 0;
    var r = feed.getBoundingClientRect(), m = innerHeight * 0.62;
    fill.style.height = Math.max(0, Math.min(r.height, m - r.top)) + 'px';
    ein.forEach(function (e) { if (!e.hidden && e.getBoundingClientRect().top < m) e.classList.add('d-zl-an'); });
  }
  function bitte() { if (!plan) plan = requestAnimationFrame(lage); }
  addEventListener('scroll', bitte, { passive: true }); addEventListener('resize', bitte); lage();
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.neu-blase, .neu-thema')) setTimeout(lage, 50); });
}

/* ---------- Berufe: Suchen und Bereiche statt langer Liste (05.12.2026, Vorschau Teil 3) ---------- */
function berufFinder() {
  var karten = $$('.legal-card').filter(function (k) { return k.querySelector('.ws-beruf-liste') && k.querySelector('h2'); });
  if (karten.length < 5) return;
  var norm = function (t) { return (t || '').toLowerCase().replace(/­/g, '').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'); };
  // Studienfächer, die in den Beschreibungen selten wörtlich stehen
  var FACH = { bwl: 'controlling buchhaltung marketing vertrieb personal einkauf beratung finanzen projektmanagement business logistik',
    wirtschaft: 'controlling buchhaltung marketing vertrieb personal einkauf beratung finanzen projektmanagement business',
    vwl: 'beratung finanzen controlling daten', informatik: 'it software daten sap digitalisierung test',
    wirtschaftsinformatik: 'it software daten sap digitalisierung beratung', jura: 'recht', rechtswissenschaft: 'recht',
    psychologie: 'personal recruiting', medien: 'social media content redaktion design kommunikation marketing',
    kommunikation: 'social media content redaktion kommunikation marketing', maschinenbau: 'ingenieur konstruktion produktion instandhaltung technik',
    elektro: 'elektrotechnik ingenieur energie', lehramt: 'nachhilfe tutorium schulbegleitung kinderbetreuung', paedagogik: 'nachhilfe tutorium schulbegleitung kinderbetreuung betreuung',
    mathe: 'daten controlling', mathematik: 'daten controlling', statistik: 'daten analyse', architektur: 'architektur bau', bau: 'bauingenieurwesen architektur immobilien' };
  var alle = [];
  karten.forEach(function (k) {
    var bereich = k.querySelector('h2').textContent.trim();
    $$('.ws-beruf-liste > li', k).forEach(function (li) { alle.push({ li: li, k: k, t: norm(bereich + ' ' + li.textContent) }); });
  });
  var bar = document.createElement('div'); bar.className = 'd-bf';
  bar.innerHTML = '<div class="d-bf-zeile"><label class="d-bf-feld"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>' +
    '<input type="search" placeholder="Beruf oder Studienfach, z. B. BWL oder Daten" aria-label="Beruf oder Studienfach suchen"></label><span class="d-bf-zahl" aria-live="polite"></span></div>' +
    '<div class="d-bf-chips" role="group" aria-label="Bereich"><button type="button" class="ist-an" aria-pressed="true">Alle</button>' +
    karten.map(function (k, i) { return '<button type="button" aria-pressed="false" data-i="' + i + '">' + k.querySelector('h2').textContent.trim() + '</button>'; }).join('') + '</div>';
  karten[0].parentNode.insertBefore(bar, karten[0]);
  var leer = document.createElement('div'); leer.className = 'legal-card d-bf-leer'; leer.hidden = true;
  leer.innerHTML = '<h2>Kein Beruf gefunden.</h2><p>Versuch ein anderes Wort, zum Beispiel dein Studienfach. <button type="button" class="ws-btn ws-btn-quiet">Alle zeigen</button></p>';
  karten[karten.length - 1].parentNode.insertBefore(leer, karten[karten.length - 1].nextSibling);
  if (innerWidth < 640) bar.querySelector('input').placeholder = 'Beruf oder Studienfach';
  var feld = bar.querySelector('input'), zahl = bar.querySelector('.d-bf-zahl'), chips = $$('.d-bf-chips button', bar), wahl = -1;
  function filtern(springen) {
    var q = norm(feld.value.trim()), worte = q ? q.split(/\s+/) : [];
    var extra = worte.map(function (w) { return FACH[w] ? FACH[w].split(' ') : []; });
    var n = 0;
    alle.forEach(function (b) {
      var imBereich = wahl < 0 || karten[wahl] === b.k;
      var passt = worte.every(function (w, i) { return b.t.indexOf(w) > -1 || extra[i].some(function (x) { return b.t.indexOf(x) > -1; }); });
      var an = imBereich && passt; b.li.hidden = !an; if (an) n++;
    });
    karten.forEach(function (k) { k.hidden = !$$('.ws-beruf-liste > li', k).some(function (li) { return !li.hidden; }); });
    leer.hidden = n > 0;
    zahl.textContent = (q || wahl >= 0) ? n + ' von ' + alle.length + ' Berufen' : alle.length + ' Berufe';
    if (springen) { var y = bar.getBoundingClientRect().top + scrollY - 90; if (scrollY > y) scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' }); }
  }
  feld.addEventListener('input', function () { filtern(false); });
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      wahl = c.hasAttribute('data-i') ? +c.getAttribute('data-i') : -1;
      chips.forEach(function (x) { var an = x === c; x.classList.toggle('ist-an', an); x.setAttribute('aria-pressed', an); });
      filtern(true);
    });
  });
  leer.querySelector('button').addEventListener('click', function () { feld.value = ''; chips[0].click(); });
  filtern(false);
}

/* ---------- Rechtliches: Wegweiser, der mitläuft, und Lesefortschritt (05.12.2026, Vorschau Teil 3) ---------- */
function rechtsWegweiser() {
  if (!/^\/(datenschutz|agb|impressum|widerruf|privacy|terms|legal-notice|withdrawal)(\.html)?\/?$/.test(location.pathname)) return;
  var shell = $$('.legal-shell').sort(function (a, b) { return b.querySelectorAll('.legal-card').length - a.querySelectorAll('.legal-card').length; })[0];
  if (!shell) return;
  var karten = $$('.legal-card', shell).filter(function (k) { return k.querySelector('h2'); });
  if (karten.length < 5) return;
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var slug = function (t) { return t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48); };
  karten.forEach(function (k) { if (!k.id) { var id = slug(k.querySelector('h2').textContent); if (id && !document.getElementById(id)) k.id = id; } });
  var nav = document.createElement('nav'); nav.className = 'd-weg'; nav.setAttribute('aria-label', en ? 'Contents' : 'Inhalt');
  nav.innerHTML = '<p class="d-weg-titel">' + (en ? 'Contents' : 'Inhalt') + '</p><ol>' + karten.map(function (k) {
    return '<li><a href="#' + k.id + '">' + k.querySelector('h2').textContent.trim() + '</a></li>'; }).join('') + '</ol>';
  shell.classList.add('d-mit-weg'); shell.insertBefore(nav, shell.firstChild);
  var mobil = document.createElement('details'); mobil.className = 'd-weg-mobil';
  mobil.innerHTML = '<summary>' + (en ? 'Contents' : 'Inhalt') + ' · ' + karten.length + (en ? ' sections' : ' Abschnitte') + '</summary>' + nav.querySelector('ol').outerHTML;
  shell.insertBefore(mobil, karten[0]);
  var balken = document.createElement('div'); balken.className = 'd-lese'; balken.setAttribute('aria-hidden', 'true'); balken.innerHTML = '<i></i>';
  document.body.appendChild(balken);
  var links = $$('a', nav), plan = 0;
  $$('a', mobil).forEach(function (a) { a.addEventListener('click', function () { mobil.open = false; }); });
  function lage() {
    plan = 0;
    var r = shell.getBoundingClientRect(), weg = Math.min(1, Math.max(0, (innerHeight * .3 - r.top) / Math.max(1, r.height - innerHeight * .6)));
    balken.firstChild.style.transform = 'scaleX(' + weg.toFixed(4) + ')';
    var cur = 0; karten.forEach(function (k, i) { if (k.getBoundingClientRect().top < innerHeight * .3) cur = i; });
    links.forEach(function (a, i) { var an = i === cur; a.classList.toggle('ist-an', an); if (an) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    var aktiv = links[cur], ol = nav.querySelector('ol');
    if (aktiv && ol.scrollHeight > ol.clientHeight) { var t = aktiv.offsetTop - ol.clientHeight / 2; if (Math.abs(ol.scrollTop - t) > 40) ol.scrollTop = t; }
  }
  addEventListener('scroll', function () { if (!plan) plan = requestAnimationFrame(lage); }, { passive: true });
  addEventListener('resize', function () { if (!plan) plan = requestAnimationFrame(lage); }); lage();
}

/* ---------- Stellenanzeige: Karte „Deine Woche“ + Bewerben-Leiste am Handy (05.12.2026, Vorschau Teil 3) ----------
   Ehrlich nur mit dem, was Werkstudia weiß: Stunden der Anzeige, deine Wunschstunden aus dem Profil,
   deine anderen Jobs aus dem Stunden-Wächter und die 20-Stunden-Grenze der Vorlesungszeit. */
function wocheKarte(o) {
  var G = 20, h = o.h || 0, andere = o.andere || 0, frei = Math.max(0, G - andere);
  var k = document.createElement('div'); k.className = 'd-wk';
  var bl = [], i, gesamt = andere + h, n = Math.max(G, gesamt);
  for (i = 0; i < n; i++) {
    var art = i < andere ? 'a' : (h ? (i < gesamt ? (o.min && i >= andere + o.min ? 'jv' : 'j') : 'l') : 'l');
    if (!h && i >= andere) art = 'f';
    bl.push('<i class="d-wk-b d-wk-' + art + (i >= G ? ' d-wk-ueber' : '') + '" style="--i:' + (i * 30) + '"' + (i === G ? ' data-grenze' : '') + '></i>');
  }
  var satz, ton;
  if (!h) { ton = 'offen'; satz = 'Die Anzeige nennt keine Stunden. Bis zur 20-Stunden-Grenze hast du ' + (andere ? 'neben deinen anderen Jobs ' : '') + 'noch ' + frei + ' Std. frei. Frag beim Bewerben nach.'; }
  else if (gesamt > G) { ton = 'eng'; satz = (andere ? 'Mit deinen anderen Jobs wären es ' : 'Das sind ') + gesamt + ' Std. In der Vorlesungszeit liegt die Grenze bei 20, das ginge nur in den Ferien.' + (o.min && andere + o.min <= G ? ' Die Anzeige nennt ab ' + o.min + ' Std., damit ginge es auch im Semester.' : ''); }
  else if (o.wunsch && h > o.wunsch) { ton = 'mittel'; satz = h + ' Std. passen unter die 20-Stunden-Grenze, sind aber ' + (h - o.wunsch) + ' mehr als deine gewünschten ' + o.wunsch + '. Frag nach, ob weniger geht.'; }
  else { ton = 'gut'; satz = 'Passt: ' + h + ' Std. in deiner Woche' + (andere ? ', zusammen mit deinen anderen Jobs ' + gesamt : '') + '. Bis zur 20-Stunden-Grenze bleiben ' + (G - gesamt) + ' Std.'; }
  var ring = (o.prozent != null) ? '<div class="d-wk-ring" style="--p:' + o.prozent + '"><b>' + o.prozent + '&nbsp;%</b><span>Passung</span></div>' : '';
  k.innerHTML = '<div class="d-wk-kopf"><div><p class="d-wk-titel">Deine Woche mit dieser Stelle</p><p class="d-wk-unter">Ein Kästchen = eine Stunde · 20 Kästchen = Grenze im Semester</p></div>' + ring + '</div>' +
    '<div class="d-wk-leiste" role="img" aria-label="' + (h ? h + ' Stunden Job' : 'Stunden unbekannt') + (andere ? ', ' + andere + ' Stunden andere Jobs' : '') + ', Grenze 20 Stunden">' + bl.join('') + '</div>' +
    '<p class="d-wk-satz d-wk-' + ton + '">' + satz + '</p>' +
    '<p class="d-wk-legende">' + (andere ? '<span><i class="d-wk-b d-wk-a"></i>Deine anderen Jobs</span>' : '') + '<span><i class="d-wk-b d-wk-j"></i>Diese Stelle</span>' + (o.min && h && o.min < h ? '<span><i class="d-wk-b d-wk-jv"></i>Nur bei mehr als ' + o.min + ' Std.</span>' : '') +
    (o.wunsch ? '<span>Dein Wunsch: ' + o.wunsch + ' Std.</span>' : '') + '</p>' +
    (!o.profil ? '<p class="d-wk-tipp"><a href="profil.html">Stunden im Profil eintragen</a>, dann rechnet Werkstudia mit deiner Woche.</p>' : '');
  if (!RM && 'IntersectionObserver' in window) {
    k.classList.add('d-wk-warte');
    var io2 = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { k.classList.remove('d-wk-warte'); io2.disconnect(); } }, { threshold: .4 });
    io2.observe(k);
  }
  return k;
}
function bewerbenLeiste(prozent) {
  var knopf = document.getElementById('ws-bewerben');
  var alt = document.querySelector('.d-bl'); if (alt) alt.remove();
  if (!knopf || !window.matchMedia('(max-width: 900px)').matches) return;
  var l = document.createElement('div'); l.className = 'd-bl';
  l.innerHTML = (prozent != null ? '<span class="d-bl-p"><b>' + prozent + '&nbsp;%</b> Passung</span>' : '<span class="d-bl-p">Werkstudentenstelle</span>') +
    '<button type="button" class="ws-btn ws-btn-primary">Zur Bewerbung</button>';
  document.body.appendChild(l);
  l.querySelector('button').addEventListener('click', function () { knopf.click(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { l.classList.toggle('ist-weg', es[0].isIntersecting); }, { threshold: .1 }).observe(knopf);
  }
}

/* ---------- Zählwerk ---------- */
function zaehlwerk(el, delay, still) {
  var txt = el.textContent.trim();
  if (!txt || el._zaehlt === txt) return;
  el._zaehlt = txt;
  if (el._mo) el._mo.disconnect();
  if (!el.getAttribute('aria-label') || el._label) { el.setAttribute('aria-label', txt); el._label = 1; }
  el.classList.add('d-odo');
  el.textContent = '';
  txt.split('').forEach(function (ch, i) {
    if (/\d/.test(ch)) {
      var d = document.createElement('span'); d.className = 'd'; d.setAttribute('aria-hidden', 'true');
      var st = document.createElement('span'); st.style.display = 'block';
      var spins = 10 * (1 + i % 2) + (+ch);
      for (var k = 0; k <= spins; k++) { var s = document.createElement('span'); s.textContent = k % 10; st.appendChild(s); }
      d.appendChild(st); el.appendChild(d);
      if (RM || still || !st.animate) st.style.transform = 'translateY(-' + spins + 'em)';
      else st.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-' + spins + 'em)' }],
        { duration: 1300 + i * 160, delay: (delay || 0) + i * 60, easing: 'cubic-bezier(.15,.8,.25,1)', fill: 'forwards' });
    } else {
      var s2 = document.createElement('span'); s2.textContent = ch === ' ' ? '\u00a0' : ch; s2.setAttribute('aria-hidden', 'true'); el.appendChild(s2);
    }
  });
  //  bestand.js schreibt später die Tageszahl hinein - dann neu rollen
  if (window.MutationObserver) {
    el._mo = new MutationObserver(function () {
      var neu = el.textContent.trim();
      if (/\d/.test(neu) && el.querySelector('.d') === null) { var gleich = neu === el._zaehlt; el._zaehlt = null; zaehlwerk(el, 0, gleich); }
    });
    el._mo.observe(el, { childList: true });
  }
}

/* ---------- Beim Sichtbarwerden einrasten (Ruhezustand ist sichtbar) ---------- */
var ARTEN = {
  fall: function (i) { return [[{ transform: 'translateY(-36px) rotate(' + (i % 2 ? 3 : -3) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: i * 70, easing: SPRING, fill: 'backwards' }]; },
  steig: function (i) { return [[{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: i * 70, easing: GLIDE, fill: 'backwards' }]; },
  wachs: function (i) { return [[{ transform: 'scaleY(0)', transformOrigin: 'top' }, { transform: 'scaleY(1)', transformOrigin: 'top' }], { duration: 620, delay: i * 60, easing: SPRING, fill: 'backwards' }]; },
  breit: function (i) { return [[{ transform: 'scaleX(0)', transformOrigin: 'left' }, { transform: 'scaleX(1)', transformOrigin: 'left' }], { duration: 900, delay: i * 60, easing: GLIDE, fill: 'backwards' }]; },
  plopp: function (i) { return [[{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: i * 45, easing: SPRING, fill: 'backwards' }]; }
};
var io = ('IntersectionObserver' in window) && !RM ? new IntersectionObserver(function (es) {
  es.forEach(function (e) {
    if (!e.isIntersecting) return;
    var g = e.target; io.unobserve(g);
    g.classList.add('d-da');
    if (g._cb) { g._cb(g); return; }
    var art = ARTEN[g.getAttribute('data-d-rast')] || ARTEN.fall;
    var kinder = g.hasAttribute('data-d-selbst') ? [g] : [].slice.call(g.children);
    kinder.forEach(function (c, i) { var a = art(i); if (c.animate) c.animate(a[0], a[1]); });
  });
}, { rootMargin: '0px 0px -12% 0px' }) : null;
if (io) document.documentElement.classList.add('d-io');
function sichtbar(el, cb) { if (!el) return; if (!io) { cb(el, true); return; } el._cb = cb; io.observe(el); }

/* ---------- Überschrift Wort für Wort ---------- */
function worte(el, delay) {
  if (!el || el._worte) return; el._worte = 1;
  var zeilen = $$('[data-zeile]', el); if (!zeilen.length) zeilen = [el];
  zeilen.forEach(function (z) {
    var teile = z.textContent.trim().split(/\s+/); z.textContent = '';
    teile.forEach(function (w, i) {
      var s = document.createElement('span'); s.className = 'd-wort'; s.textContent = w; z.appendChild(s);
      if (i < teile.length - 1) z.appendChild(document.createTextNode(' '));
    });
  });
  $$('.d-wort', el).forEach(function (w, i) {
    anim(w, [{ transform: 'translateY(-0.7em) rotate(' + (i % 2 ? 6 : -5) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 820, delay: (delay || 100) + i * 80, easing: SPRING, fill: 'backwards' });
  });
}

/* ---------- Scroll-Schleife ---------- */
var scrubs = [], laeuft = false;
function scrub(el, fn, art) { if (el) scrubs.push({ el: el, fn: fn, art: art || 'durch' }); tick(); }
function bild() {
  laeuft = false;
  var s = $('.d-zeitstrich');
  if (s) { var max = document.documentElement.scrollHeight - innerHeight; s.style.transform = 'scaleX(' + clamp(scrollY / Math.max(1, max), 0, 1) + ')'; }
  if (RM) return;
  scrubs.forEach(function (x) {
    var r = x.el.getBoundingClientRect(), vh = innerHeight, p;
    if (x.art === 'klebt') { var tot = r.height - vh; p = tot > 0 ? clamp(-r.top / tot, 0, 1) : 0; }
    else p = clamp((vh - r.top) / (vh + r.height), 0, 1);
    x.fn(p, r);
  });
}
function tick() { if (!laeuft) { laeuft = true; requestAnimationFrame(bild); } }
addEventListener('scroll', tick, { passive: true });
addEventListener('resize', tick);

/* ---------- Warteliste: ein Termin fällt in die Woche ---------- */
function warteliste() {
  $$('.ws-waitlist-form').forEach(function (f) {
    if (!window.MutationObserver) return;
    var fertig = false;
    new MutationObserver(function () {
      if (fertig || !f.classList.contains('is-done')) return;
      fertig = true;
      socDanke(f);
      var en = (document.documentElement.lang || '').indexOf('en') === 0;
      var w = document.createElement('div'); w.className = 'd-woche'; w.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 5; i++) w.appendChild(document.createElement('i'));
      f.insertBefore(w, f.firstChild);
      var slot = w.children[2];
      requestAnimationFrame(function () {
        var b = document.createElement('b');
        b.innerHTML = en ? 'Werk&shy;studia<br>launches' : 'Werk&shy;studia<br>startet';
        b.style.cssText = 'left:' + slot.offsetLeft + 'px;top:' + slot.offsetTop + 'px;width:' + slot.offsetWidth + 'px;height:' + slot.offsetHeight + 'px';
        w.appendChild(b);
        anim(b, [{ transform: 'translateY(-200px) rotate(-10deg)', opacity: 0 }, { transform: 'translateY(8px)', opacity: 1, offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 820, easing: DROP })
          .finished.then(function () { anim(b, [{ boxShadow: '0 0 0 0 rgba(46,221,164,.8)' }, { boxShadow: '0 0 0 18px rgba(46,221,164,0)' }], { duration: 700 }); });
      });
    }).observe(f, { attributes: true, attributeFilter: ['class'] });
  });
}


/* ---------- Balken wachsen aus der Grundlinie, Zähler rollen und stehen ---------- */
function balkenStart(liste) {
  var zeilen = $$('li', liste);
  zeilen.forEach(function (li, i) {
    var bar = $('.d-balken-spur i', li), wert = $('[data-d-zahl]', li);
    var ziel = +wert.getAttribute('data-d-zahl'), endung = wert.getAttribute('data-d-endung') || '';
    var fertig = wert.textContent;
    if (RM) return;
    var start = i * 90;
    anim(bar, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 340, delay: start, easing: 'cubic-bezier(0,0,.2,1)', fill: 'backwards' });
    wert.textContent = '0' + endung;
    setTimeout(function () {
      tween(340, E.o3, function (k) {
        var n = Math.round(ziel * k);
        wert.textContent = (k >= 1 ? fertig : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + endung);
      });
    }, start);
  });
}


/* ---------- Anmeldeseiten: die Woche links (30.10.2026) ----------
   Vorlesungen stehen fest, Werkstudentenstunden fallen in die freien
   Felder, bis die Woche voll ist - dann von vorn. Reine Dekoration,
   für Vorleser verborgen. */
function anmeldeBild() {
  var auth = $('.ws-auth'); if (!auth || $('.d-auth-bild', auth)) return;
  var TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
  //  Belegung je Tag: v = Vorlesung, j = Job (Stunden), leer = frei
  var PLAN = [
    [['v', 'Statistik'], ['v', 'Statistik'], ['j', 4], ['j', 4], 0, 0],
    [0, ['v', 'Datenbanken'], ['v', 'Datenbanken'], 0, 0, 0],
    [['v', 'Übung'], 0, ['j', 4], ['j', 3], 0, ['v', 'Seminar']],
    [0, ['v', 'BWL'], ['v', 'BWL'], 0, 0, 0],
    [['j', 4], 0, 0, 0, 0, 0]
  ];
  var b = document.createElement('aside');
  b.className = 'd-auth-bild'; b.setAttribute('aria-hidden', 'true');
  b.innerHTML = '<h2>Stellen, die in <span>deine Woche passen.</span></h2>' +
    '<div class="d-auth-woche">' + TAGE.map(function (t, i) {
      return '<div class="d-auth-tag"><b>' + t + '</b>' + PLAN[i].map(function (f, k) {
        if (f && f[0] === 'v') return '<span class="d-auth-vl">' + f[1] + '</span>';
        if (f && f[0] === 'j') return '<span class="d-auth-feld" data-job="' + f[1] + '"></span>';
        return '<span class="d-auth-feld"></span>';
      }).join('') + '</div>';
    }).join('') + '</div>' +
    '<div class="d-auth-fuss"><div class="d-auth-zeile"><span>Werkstudentenjob diese Woche</span><span><b class="d-auth-std">0</b> von 20 Std.</span></div>' +
    '<div class="d-auth-messer"><i></i></div></div>';
  auth.insertBefore(b, auth.firstChild);

  var felder = $$('[data-job]', b), std = $('.d-auth-std', b), mess = $('.d-auth-messer i', b);
  function fuellen(n) {
    var summe = 0;
    felder.forEach(function (f, i) {
      var an = i < n; f.className = an ? 'd-auth-job' : 'd-auth-feld';
      f.textContent = an ? 'Job · ' + f.getAttribute('data-job') + ' h' : '';
      if (an) summe += +f.getAttribute('data-job');
    });
    std.textContent = summe; mess.style.width = (summe / 20 * 100) + '%';
  }
  if (RM) { fuellen(felder.length); return; }
  var n = 0;
  (async function runde() {
    if (!b.isConnected) return;
    if (getComputedStyle(b).display === 'none') { await wait(2000); return runde(); }
    if (n >= felder.length) { await wait(2600); n = 0; fuellen(0); await wait(500); }
    n++; fuellen(n);
    var f = felder[n - 1];
    anim(f, [{ transform: 'translateY(-26px) rotate(-4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 640, easing: SPRING });
    await wait(900);
    runde();
  })();
}

/* ---------- Einlass der Warteliste: Tage bis zum 25.01.2027 (30.10.2026) ---------- */
function einlass() {
  var ziel = Date.UTC(2027, 0, 24, 23, 0, 0);   // 0 Uhr in Deutschland
  $$('[data-d-einlass]').forEach(function (el) {
    var en = (document.documentElement.lang || '').indexOf('en') === 0;
    var rest = ziel - Date.now();
    if (rest <= 0) { el.hidden = true; return; }
    var tage = Math.floor(rest / 86400000);   // wie der Countdown auf /warteliste
    if (tage === 0) {
      el.innerHTML = en ? '<i aria-hidden="true"></i><span>The waitlist gets in <b>tonight</b> · 25 January 2027</span>'
                        : '<i aria-hidden="true"></i><span>Heute um Mitternacht ist die Warteliste drin · <b>25. Januar 2027</b></span>';
      return;
    }
    el.innerHTML = en
      ? '<i aria-hidden="true"></i><span><b>' + tage + '</b> ' + (tage === 1 ? 'day' : 'days') + ' until the waitlist gets in · 25 January 2027</span>'
      : '<i aria-hidden="true"></i><span>Noch <b>' + tage + '</b> ' + (tage === 1 ? 'Tag' : 'Tage') + ' bis zum Einlass für die Warteliste · 25. Januar 2027</span>';
  });
}

/*  Abmelden und Rückmeldung: Die Seiten setzen ein Emoji als Zeichen
    (abmelden.js, rueckmeldung.js). Hier wird daraus ein gezeichnetes
    Zeichen in den Farben der Seite - Ablauf und Texte bleiben. 30.10.2026 */
function mailzielZeichen() {
  var karte = $('.ws-abmelden-karte'); if (!karte) return;
  var SVG = {
    ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    frage: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 1.9-2.4 3.4M12 16.8v.1"/>',
    warten: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
  };
  function setzen() {
    var z = $('.ws-abmelden-zeichen', karte); if (!z || z.classList.contains('d-zeichen')) return;
    var t = z.textContent.trim();
    var art = t === '\u{1F914}' ? 'frage' : (t === '\u270D\uFE0F' || t === '\u270D' ? 'warten' : 'ok');
    z.classList.add('d-zeichen', 'd-' + art);
    z.setAttribute('aria-hidden', 'true');
    z.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + SVG[art] + '</svg>';
  }
  setzen();
  if (window.MutationObserver) new MutationObserver(setzen).observe(karte, { childList: true, subtree: true });
}

/* ---------- Instagram und TikTok (01.11.2026, Jan, Fund 170) ----------
   Einfache Links (kein eingebetteter Feed, nichts lädt vorab von Meta
   oder TikTok). Fünf Stellen: Fuß jeder Seite, Danke nach dem Eintrag in
   die Warteliste, Kontakt (fest in kontakt.html), Ende von Ratgeber und
   Neuigkeiten, kleine Zeile im Abschluss-Band. Nicht im angemeldeten
   Bereich (Fuß dort aus, Band kommt dort nicht).  */
var SOC = [
  { name: 'Instagram', url: 'https://www.instagram.com/werkstudia.de/',
    svg: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>' },
  { name: 'TikTok', url: 'https://www.tiktok.com/@werkstudia.de',
    svg: '<path d="M13.5 3.5v11.2a3.7 3.7 0 1 1-3.7-3.7"/><path d="M13.5 3.5c.5 2.7 2.3 4.4 5 4.7"/>' }
];
function socEn() { return (document.documentElement.lang || '').indexOf('en') === 0; }
function socPillen(rund) {
  var en = socEn();
  return '<div class="d-soc' + (rund ? ' d-soc-rund' : '') + '">' + SOC.map(function (k) {
    return '<a class="d-soc-k" href="' + k.url + '" target="_blank" rel="noopener" aria-label="' +
      (en ? 'Werkstudia on ' + k.name + ' (opens in a new tab)' : 'Werkstudia auf ' + k.name + ' (öffnet in neuem Tab)') + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + k.svg + '</svg>' +
      '<span>' + k.name + '</span></a>';
  }).join('') + '</div>';
}
/*  Fuß in drei Spalten (05.12.2026, Jans OK): Werkstudia · Wissen ·
    Rechtliches, dazu der Sprachschalter. Alle Links aus dem Fuß der Seite
    bleiben erhalten und werden nur einsortiert; aus dem Seitenmenü kommen
    die Seiten dazu, die nicht mehr einzeln im Kopf stehen.  */
var FUSS_RECHT = /^\/(datenschutz|impressum|agb|widerruf|widerrufen|kuendigen|privacy|legal-notice|terms|withdrawal|withdraw)$/;
var FUSS_WISSEN = /^\/(ratgeber|beruf|stadt|faq|neuigkeiten|atlas)$/;
function fussSpalten() {
  var box = $('footer.site-footer .footer-links'); if (!box || box.classList.contains('d-fuss-spalten')) return;
  var en = (document.documentElement.lang || '').indexOf('en') === 0, menue = $('.side-menu');
  var sp = { w: [], k: [], r: [] }, da = {};
  function rein(a) {
    var pf = pfad(a.getAttribute('href') || ''); if (da[pf]) return; da[pf] = 1;
    (FUSS_RECHT.test(pf) ? sp.r : FUSS_WISSEN.test(pf) ? sp.k : sp.w).push(a);
  }
  var alt = $$('a', box);
  if (menue) ['studenten', 'unternehmen', 'preise', 'handy', 'faq', 'neuigkeiten'].forEach(function (n) {
    var q = menue.querySelector('a[data-nav="' + n + '"]'); if (!q) return;
    var a = document.createElement('a'); a.href = q.getAttribute('href');
    a.textContent = (q.firstChild && q.firstChild.nodeType === 3) ? q.firstChild.nodeValue.trim() : q.textContent.trim();
    rein(a);
  });
  if (!en) { var wz = document.createElement('a'); wz.href = '/studenten#warum'; wz.textContent = 'Warum es Werkstudia gibt'; sp.w.push(wz); }
  alt.forEach(rein);
  var REIHE = ['/studenten', '/unternehmen', '/preise', '/handy', '/kontakt', '/ratgeber', '/beruf', '/stadt', '/faq', '/neuigkeiten'];
  function platz(a) { var i = REIHE.indexOf(pfad(a.getAttribute('href') || '')); return i < 0 ? 50 : i; }
  sp.w.sort(function (x, y) { return platz(x) - platz(y); }); sp.k.sort(function (x, y) { return platz(x) - platz(y); });
  box.textContent = ''; box.classList.add('d-fuss-spalten');
  [['w', 'Werkstudia', 'Werkstudia'], ['k', 'Wissen', 'Knowledge'], ['r', 'Rechtliches', 'Legal']].forEach(function (t) {
    if (!sp[t[0]].length) return;
    var d = document.createElement('div'); d.className = 'd-fuss-spalte';
    var h = document.createElement('p'); h.className = 'd-fuss-titel'; h.textContent = en ? t[2] : t[1]; d.appendChild(h);
    sp[t[0]].forEach(function (a) { d.appendChild(a); });
    box.appendChild(d);
  });
  var spr = $('.site-header .ws-sprache'), marke = $('footer.site-footer .footer-brand');
  if (spr && marke && !$('.d-fuss-sprache', marke)) {
    var c = spr.cloneNode(true); c.classList.remove('d-sprache-l', 'd-sprache-r'); c.classList.add('d-fuss-sprache');
    c.setAttribute('aria-label', en ? 'Language' : 'Sprache');
    $$('a', c).forEach(function (a) { a.textContent = a.getAttribute('lang') === 'en' ? 'English' : 'Deutsch'; });
    marke.appendChild(c);
  }
}
/*  Reagierende Karten (05.12.2026, „GTA 6“-Upgrade, Vorbild family.co):
    In Rastern mit .d-reagiert neigen sich Karten am Computer zur Maus,
    das Symbol wackelt kurz, und lange Texte sind auf drei Zeilen gekürzt
    mit „Mehr lesen“. Am Handy: kein Neigen, Texte ebenfalls gekürzt.  */
function reagierendeKarten() {
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  $$('.d-reagiert').forEach(function (raster) {
    if (raster._reagiert) return; raster._reagiert = 1;
    $$(':scope > article, :scope > .ws-card', raster).forEach(function (k) {
      var txt = $$('p', k).pop();
      if (txt && txt.textContent.trim().length > 150) {
        txt.classList.add('d-kurz');
        var b = document.createElement('button'); b.type = 'button'; b.className = 'd-mehr-knopf';
        b.textContent = en ? 'Read more' : 'Mehr lesen'; b.setAttribute('aria-expanded', 'false');
        b.addEventListener('click', function () {
          var auf = k.classList.toggle('ist-offen');
          b.setAttribute('aria-expanded', auf ? 'true' : 'false');
          b.textContent = auf ? (en ? 'Less' : 'Weniger') : (en ? 'Read more' : 'Mehr lesen');
        });
        txt.parentNode.insertBefore(b, txt.nextSibling);
      }
      if (RM) return;
      k.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = k.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        k.style.transform = 'perspective(900px) rotateY(' + (x * 8).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg) translateY(-3px)';
      });
      k.addEventListener('pointerleave', function () { k.style.transform = ''; });
    });
  });
}
/*  Deutschlandkarte auf den Stadtseiten (05.12.2026, „GTA 6“-Upgrade):
    Säulen aus Stunden-Blöcken, so hoch wie die offenen Stellen. Zahlen
    liest die Karte aus /stadt/ (dieselben wie dort in der Liste), damit
    sie mit jeder Auffrischung der Stadtseiten mitgehen. Auf einer
    Stadtseite ist die eigene Stadt grün. Säulen sind Links.  */
var STADT_ORT = {aachen:[6.08,50.78],augsburg:[10.9,48.37],berlin:[13.4,52.52],bielefeld:[8.53,52.02],bochum:[7.22,51.48],boeblingen:[9.01,48.68],bonn:[7.1,50.73],braunschweig:[10.52,52.27],bremen:[8.8,53.08],darmstadt:[8.65,49.87],dortmund:[7.47,51.51],dresden:[13.74,51.05],duesseldorf:[6.77,51.23],duisburg:[6.76,51.43],erfurt:[11.03,50.98],erlangen:[11,49.59],essen:[7.01,51.46],'frankfurt-am-main':[8.68,50.11],hamburg:[9.99,53.55],hanau:[8.92,50.13],hannover:[9.73,52.37],heidelberg:[8.67,49.4],heilbronn:[9.22,49.14],jena:[11.59,50.93],karlsruhe:[8.4,49.01],kassel:[9.48,51.31],kiel:[10.13,54.32],koblenz:[7.59,50.36],koeln:[6.96,50.94],konstanz:[9.18,47.66],leipzig:[12.37,51.34],magdeburg:[11.63,52.12],mainz:[8.27,50],mannheim:[8.47,49.49],muenchen:[11.58,48.14],muenster:[7.63,51.96],neuss:[6.69,51.2],nuernberg:[11.08,49.45],osnabrueck:[8.05,52.28],regensburg:[12.1,49.01],rostock:[12.1,54.09],sindelfingen:[9,48.71],stuttgart:[9.18,48.78],ulm:[9.99,48.4],waiblingen:[9.32,48.83],walldorf:[8.64,49.3],wiesbaden:[8.24,50.08],wuerzburg:[9.93,49.79],wuppertal:[7.15,51.26]};
var DE_RAND = [[6,51.85],[6.7,51.9],[7,52.25],[6.7,52.5],[7.05,52.65],[7.2,53.25],[7,53.55],[7.9,53.75],[8.5,53.55],[8.7,53.9],[9,53.85],[8.6,54.3],[8.9,54.6],[8.4,54.9],[9.4,54.83],[10,54.7],[10.9,54.4],[11,54],[11.7,54.15],[12.5,54.47],[13.4,54.6],[14.2,53.95],[14.4,53.3],[14.15,52.85],[14.6,52.6],[14.7,52.1],[14.95,51.45],[15.03,51.1],[14.8,50.85],[14.3,51.05],[13.6,50.72],[12.95,50.4],[12.1,50.32],[12.5,49.95],[12.4,49.75],[13,49.3],[13.8,48.78],[13.45,48.55],[13,47.85],[12.75,47.67],[12.2,47.7],[11.2,47.4],[10.45,47.55],[10,47.48],[9.55,47.54],[8.6,47.65],[7.6,47.58],[7.5,47.95],[7.6,48.35],[8.1,48.95],[7.4,49.17],[6.75,49.15],[6.36,49.46],[6.5,49.8],[6.1,50.1],[6.4,50.33],[6,50.75],[5.9,51.05],[6.2,51.4]];
function stadtKarte() {
  var m = location.pathname.match(/^\/stadt\/?([a-z-]*?)(?:\.html)?\/?$/); if (!m) return;
  var hier = m[1] === 'index' ? '' : m[1];
  var hero = $('.legal-hero .legal-shell'); if (!hero || $('.d-karte')) return;
  var box = document.createElement('div'); box.className = 'd-karte';
  box.innerHTML = '<svg role="img" aria-label="Karte: Werkstudentenstellen nach Stadt"></svg><p class="d-karte-fein">Säulen = offene Stellen je Stadt' + (hier ? ' · grün: diese Stadt' : '') + '</p>';
  hero.appendChild(box); hero.classList.add('d-mit-karte');
  var svg = box.firstChild, daten = [];
  function zeichne() {
    var W = svg.clientWidth, H = svg.clientHeight; if (!W || !daten.length) return;
    var lx = [5.7, 15.2], ly = [47.2, 55.1], k = 0.62, pad = 18;
    var sc = Math.min((W - pad * 2) / ((lx[1] - lx[0]) * k), (H - pad * 2) / (ly[1] - ly[0]));
    var ox = (W - (lx[1] - lx[0]) * k * sc) / 2, oy = (H - (ly[1] - ly[0]) * sc) / 2;
    function P(lo, la) { return [ox + (lo - lx[0]) * k * sc, oy + (ly[1] - la) * sc]; }
    var s = '<path d="M' + DE_RAND.map(function (b) { return P(b[0], b[1]).map(function (v) { return v.toFixed(1); }).join(','); }).join('L') + 'Z" fill="#fff" stroke="#CDD5DF" stroke-width="1.5"/>';
    var u = Math.max(9, sc * 0.3), hu = u * 0.55, gap = 2;
    var reihe = daten.slice().sort(function (a, b) { return a[2][1] - b[2][1]; });
    var top = daten.slice().sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6).map(function (d) { return d[0]; });
    reihe.forEach(function (d) {
      var xy = P(d[2][0], d[2][1]), x = xy[0], y = xy[1], an = d[0] === hier;
      var n = Math.max(1, Math.min(5, Math.round(d[1] / 100)));
      var g = '<a href="/stadt/' + d[0] + '" aria-label="' + esc(d[3]) + ': ' + d[1] + '+ Stellen"><g class="d-karte-s' + (an ? ' ist-hier' : '') + (hier && !an ? ' ist-leise' : '') + '">';
      for (var i = 0; i < n; i++) {
        var yy = y - (i + 1) * (hu + gap);
        g += '<rect x="' + (x - u / 2 + 2).toFixed(1) + '" y="' + (yy + 2).toFixed(1) + '" width="' + u.toFixed(1) + '" height="' + hu.toFixed(1) + '" rx="2.5" class="d-karte-sch"/>' +
             '<rect x="' + (x - u / 2).toFixed(1) + '" y="' + yy.toFixed(1) + '" width="' + u.toFixed(1) + '" height="' + hu.toFixed(1) + '" rx="2.5" class="d-karte-blk" style="animation-delay:' + (i * 70) + 'ms"/>';
      }
      if (an || (!hier && top.indexOf(d[0]) >= 0)) g += '<text x="' + (x + u / 2 + 5).toFixed(1) + '" y="' + (y - 2).toFixed(1) + '" class="d-karte-name">' + esc(d[3]) + '</text>';
      s += g + '</g></a>';
    });
    svg.innerHTML = s;
  }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  fetch('/stadt/').then(function (r) { return r.text(); }).then(function (html) {
    var re = /href="([a-z-]+)">([^<]+)<span>([\d.]+)\+?<\/span>/g, t;
    while ((t = re.exec(html))) { if (STADT_ORT[t[1]]) daten.push([t[1], parseInt(t[3].replace(/\./g, ''), 10) || 0, STADT_ORT[t[1]], t[2].trim()]); }
    if (!daten.length) { box.parentNode.removeChild(box); hero.classList.remove('d-mit-karte'); return; }
    zeichne();
    if (window.ResizeObserver) new ResizeObserver(zeichne).observe(svg);
  }).catch(function () { if (box.parentNode) box.parentNode.removeChild(box); hero.classList.remove('d-mit-karte'); });
}
/*  Werkstudia-Figur (05.12.2026, „GTA 6“-Upgrade, Vorbild Duolingo):
    ein Stunden-Block mit Gesicht. Steht auf der 404-Seite und in leeren
    Zuständen (.ws-empty-icon) statt eines Symbols. Stimmungen: froh,
    fragend, schlaeft. Bei „Bewegung reduzieren“ steht sie still.  */
function figurSvg(art) {
  var gruen = art !== 'fragend';
  var k = gruen ? ['#1FB685', '#2EDDA4', '#05301F'] : ['#C9D1DC', '#E6EAF0', '#0C1A2C'];
  var hoch = art === 'schlaeft' ? [70, 62] : [40, 92];
  var augen = art === 'schlaeft'
    ? '<path d="M58 92q5 4 10 0M80 92q5 4 10 0" stroke="' + k[2] + '" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : '<rect class="d-fig-auge" x="56" y="' + (hoch[0] + 26) + '" width="8" height="13" rx="4" fill="' + k[2] + '"/><rect class="d-fig-auge" x="80" y="' + (hoch[0] + 26) + '" width="8" height="13" rx="4" fill="' + k[2] + '"/>';
  var mund = art === 'froh' ? '<path d="M60 ' + (hoch[0] + 54) + 'q12 10 24 0" stroke="' + k[2] + '" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : art === 'fragend' ? '<path d="M63 ' + (hoch[0] + 58) + 'h18" stroke="' + k[2] + '" stroke-width="4" stroke-linecap="round"/>' : '';
  var extra = art === 'fragend' ? '<text class="d-fig-extra" x="108" y="' + (hoch[0] - 2) + '" font-family="Figtree,sans-serif" font-weight="800" font-size="24" fill="#2350F5">?</text>'
    : art === 'schlaeft' ? '<text class="d-fig-zzz" x="108" y="56" font-family="Figtree,sans-serif" font-weight="800" font-size="20" fill="#2350F5">z</text>' : '';
  var w = art === 'schlaeft' ? 80 : 70;
  return '<svg class="d-fig d-fig-' + art + '" viewBox="0 0 150 150" aria-hidden="true" focusable="false"><ellipse cx="75" cy="138" rx="38" ry="6" fill="#E6EAF0"/><g class="d-fig-koerper">' +
    '<rect x="' + (76 - w / 2 + 4) + '" y="' + (hoch[0] + 6) + '" width="' + w + '" height="' + hoch[1] + '" rx="16" fill="' + k[0] + '"/>' +
    '<rect x="' + (76 - w / 2) + '" y="' + hoch[0] + '" width="' + w + '" height="' + hoch[1] + '" rx="16" fill="' + k[1] + '"/>' + augen + mund + '</g>' + extra + '</svg>';
}
function figuren() {
  var pf = location.pathname.replace(/\.html$/, '');
  if (/\/404$/.test(pf) || document.title.indexOf('404') >= 0) {
    var hk = $('.ws-hero .ws-hero-content'); if (hk && !$('.d-fig', hk)) { hk.insertAdjacentHTML('afterbegin', '<div class="d-fig-404">' + figurSvg('fragend') + '</div>'); }
  }
  function tausch(root) {
    $$('.ws-empty-icon:not([data-fig])', root).forEach(function (e) { e.setAttribute('data-fig', '1'); e.innerHTML = figurSvg(e.closest('.ws-empty') && /nichts|keine|Keine/.test(e.closest('.ws-empty').textContent) ? 'fragend' : 'froh'); });
  }
  tausch(document);
  if (window.MutationObserver && /^\/(stellen|bewerbungen|app|merkliste|vergleichen)/.test(pf)) {
    new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { tausch(document); break; } }).observe(document.body, { childList: true, subtree: true });
  }
}
function socFuss() {
  var marke = $('footer.site-footer .footer-brand'); if (!marke || $('.d-soc-fuss', marke)) return;
  var d = document.createElement('div'); d.className = 'd-soc-fuss';
  d.innerHTML = socPillen(true) + '<p><b>@werkstudia.de</b>' + (socEn() ? 'Instagram &amp; TikTok' : 'auf Instagram und TikTok') + '</p>';
  marke.appendChild(d);
}
function socArtikel() {
  var pfad = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  if (!/^\/(ratgeber|neuigkeiten|werkstudent-[a-z-]+|werkstudentenprivileg)$/.test(pfad)) return;
  var shell = $('.legal-content .legal-shell'); if (!shell || $('.d-soc-karte')) return;
  var karte = document.createElement('div');
  karte.className = 'legal-card d-soc-karte';
  karte.innerHTML = '<h2>Kurz erklärt – auf Instagram und TikTok</h2>' +
    '<p>Stunden, Geld, Bewerbung: Was im Werkstudentenjob wichtig ist, gibt es von uns auch als kurze Beiträge und Videos. Folg <b>@werkstudia.de</b>, dann kommt es zu dir.</p>' + socPillen(false);
  // Neuigkeiten (05.11.2026): Der Rahmen ist dort ab 1100 px zweispaltig
  // (links Themen, rechts Beiträge). Hinten an den Rahmen gehängt, landete
  // die Karte in der schmalen Themen-Spalte unter der klebenden Liste und
  // wurde von ihr überdeckt. Deshalb dort ans Ende der Beiträge, vor „Schreib uns“.
  var feed = $('.neu-feed', shell);
  if (feed) { feed.insertBefore(karte, $(':scope > .neu-fuss', feed)); return; }
  var karten = $$(':scope > .legal-card', shell), letzte = karten[karten.length - 1];
  if (letzte && $('.legal-note', letzte)) shell.insertBefore(karte, letzte); else shell.appendChild(karte);
}
function socDanke(form) {
  if ($('.d-soc-danke', form)) return;
  var en = socEn(), d = document.createElement('div'); d.className = 'd-soc-danke';
  d.innerHTML = '<p>' + (en ? 'Until 25 January: short tips on student jobs from @werkstudia.de.' : 'Bis zum 25. Januar: kurze Tipps rund um den Werkstudentenjob von @werkstudia.de.') + '</p>' + socPillen(false);
  form.appendChild(d);
  // Seit 01.11.2026 (Jans Wunsch): direkt nach dem Eintrag auf die App hinweisen –
  // der Moment mit dem meisten Interesse. Kein Kasten, eine Zeile mit Link.
  // Nicht zeigen, wenn Werkstudia schon als App läuft.
  var alsApp = false;
  try { alsApp = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) {}
  if (alsApp) return;
  var app = document.createElement('a'); app.className = 'd-app-danke'; app.href = '/handy';
  app.innerHTML = '<span class="d-app-danke-sym" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.5 18.5h3"/></svg></span>' +
    '<span class="d-app-danke-text"><b>' + (en ? 'Put Werkstudia on your phone now' : 'Leg dir Werkstudia schon jetzt aufs Handy') + '</b>' +
    '<span>' + (en ? 'Own icon, opens full screen – takes 20 seconds.' : 'Eigenes Symbol, startet im Vollbild – in 20 Sekunden erledigt.') + '</span></span>' +
    '<span class="d-app-danke-pfeil" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
  d.insertBefore(app, d.firstChild);
}

/*  Abschluss-Band vor dem Fuß (30.10.2026, Jans Wunsch). Bis zum Start
    ein Ziel: die Warteliste. Ab dem Starttag (start.js setzt
    data-anmeldung="offen") zeigt das Band „Zugang anlegen“.
    Nicht auf: Seiten mit eigenem Abschluss (Warteliste-Block, dunkler
    Streifen, Kaufbereich), Rechtstexten, Unternehmensseite, englischen
    Seiten und im angemeldeten Bereich.  */
function abschlussBand() {
  var fuss = $('footer.site-footer'); if (!fuss) return;
  if ((document.documentElement.lang || '').indexOf('en') === 0) return;
  if ($('#warteliste, .d-streifen, .ws-schluss, .d-wl-seite, .ws-bar, [data-d-kein-band]')) return;
  var pfad = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  if (/^\/(agb|datenschutz|impressum|widerruf|widerrufen|kuendigen|kontakt|unternehmen|404)$/.test(pfad)) return;
  var band = document.createElement('section');
  band.className = 'd-ab';
  band.setAttribute('aria-labelledby', 'd-ab-titel');
  band.innerHTML =
    '<div class="d-ab-innen">' +
      '<div class="d-ab-text">' +
        '<p class="d-ab-marke"><i aria-hidden="true"></i><span class="d-ab-vorher">Werkstudia startet am 1. Februar 2027</span><span class="d-ab-offen">Werkstudia ist gestartet</span></p>' +
        '<h2 id="d-ab-titel"><span class="d-ab-vorher">Hol dir dein Ticket für den 25.\u00a0Januar.</span><span class="d-ab-offen">Werkstudia ist für dich offen.</span></h2>' +
        '<p class="d-ab-satz"><span class="d-ab-vorher">Mit Ticket bist du eine Woche vor allen anderen drin. Kostenlos, ohne Konto, in 30 Sekunden.</span>' +
          '<span class="d-ab-offen">Leg dir einen Zugang an, und du siehst Werkstudentenstellen, die zu deinem Studium und deiner Woche passen.</span></p>' +
      '</div>' +
      '<div class="d-ab-aktion">' +
        /*  06.12.2026 abends: Mini-Ticket wie auf der Startseite (Ticket-Warteliste). Zurück: diese Zeile löschen, Titel/Satz von 727b682.  */
        '<a class="tk-mini d-ab-vorher" href="/warteliste" aria-label="Zur Warteliste: dein Ticket für den 25. Januar"><span class="tk-mini-kopf"><b>Werkstudia</b><i>Early Access</i></span><span class="tk-mini-felder"><span><small>Einlass</small>25.01.2027</span><span><small>Alle anderen</small>01.02.2027</span></span><span class="tk-mini-fuss">Gründerpreis für Pro · +3 Freunde = 1 Monat Pro</span></a>' +
        '<div class="d-mini-uhr d-ab-vorher" data-d-mini-uhr aria-hidden="true"></div>' +
        '<a class="ws-btn ws-btn-primary d-ab-vorher" href="/warteliste">Zur Warteliste</a>' +
        '<a class="ws-btn ws-btn-primary d-ab-offen" href="/login?zugang=neu">Zugang anlegen</a>' +
        '<p class="d-ab-ruhe"><span class="d-ab-vorher">Kostenlos. Eine Mail, wenn es losgeht – sonst nichts.</span>' +
          '<span class="d-ab-offen">Kostenlos. Free bleibt dauerhaft kostenlos.</span></p>' +
        ($('.d-soc-karte') ? '' : '<div class="d-ab-soc"><p>Bis dahin:<br>@werkstudia.de</p>' + socPillen(true) + '</div>') +
      '</div>' +
    '</div>';
  fuss.parentNode.insertBefore(band, fuss);
  //  Angemeldet baut konto.js die Leiste des Arbeitsbereichs erst nach dem
  //  Laden. Taucht sie auf, ist das hier kein Besucher - das Band geht wieder.
  function weg() { if ($('.ws-bar') || document.body.classList.contains('ws-app')) { if (band.parentNode) band.parentNode.removeChild(band); return true; } }
  if (!weg() && window.MutationObserver) {
    var mo = new MutationObserver(function () { if (weg()) mo.disconnect(); });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    setTimeout(function () { mo.disconnect(); }, 15000);
  }
  //  Die Herkunft aus Werbelinks (?von=...) soll auch hier mitgehen.
  try {
    var von = window.WERKSTUDIA_HERKUNFT && window.WERKSTUDIA_HERKUNFT();
    if (von) $$('a[href="/warteliste"]', band).forEach(function (a) { a.setAttribute('href', '/warteliste?von=' + von); });
  } catch (e) {}
}

/*  Kleiner Countdown neben dem Knopf „Zur Warteliste“ (Startseite,
    Studentenseite). Dieselbe Zielzeit wie /warteliste. 30.10.2026 */
function miniUhr() {
  var ziel = Date.UTC(2027, 0, 24, 23, 0, 0);
  $$('[data-d-mini-uhr]').forEach(function (box) {
    var namen = (document.documentElement.lang || '').indexOf('en') === 0 ? ['Days', 'Hrs', 'Min', 'Sec'] : ['Tage', 'Std.', 'Min.', 'Sek.'], felder = [];
    namen.forEach(function (n) {
      var d = document.createElement('div'); d.innerHTML = '<b>–</b><span>' + n + '</span>';
      box.appendChild(d); felder.push(d.firstChild);
    });
    function zwei(n) { return n < 10 ? '0' + n : String(n); }
    function schlag() {
      var rest = Math.max(0, Math.floor((ziel - Date.now()) / 1000));
      if (!rest) { box.hidden = true; return false; }
      var w = [String(Math.floor(rest / 86400)), zwei(Math.floor(rest % 86400 / 3600)), zwei(Math.floor(rest % 3600 / 60)), zwei(rest % 60)];
      w.forEach(function (v, i) { if (felder[i].textContent !== v) felder[i].textContent = v; });
      return true;
    }
    if (schlag()) setTimeout(function los() { if (schlag()) setTimeout(los, 1000 - (Date.now() % 1000)); }, 1000 - (Date.now() % 1000));
  });
}

/*  Hinweis-Karten (02.11.2026, Jans Wunsch): eigene Datei, damit design.js
    schlank bleibt. Wird nur hier nachgeladen - so braucht keine Seite einen
    zusätzlichen Eintrag.  */
function hinweiseLaden() {
  if (window.WSHinweise || $('script[data-hinweise]')) return;
  var s = document.createElement('script');
  s.src = '/hinweise.js'; s.defer = true; s.setAttribute('data-hinweise', '');
  document.body.appendChild(s);
}

function start() {
  document.documentElement.classList.add('d-js');
  kopf();
  menueBewegung();
  anmeldeBild();
  einlass();
  fussSpalten();
  reagierendeKarten();
  stadtKarte();
  figuren();
  rechnungSchaubild();
  zeitleiste();
  berufFinder();
  rechtsWegweiser();
  socFuss();
  socArtikel();
  abschlussBand();
  miniUhr();
  mailzielZeichen();
  $$('.d-magnet, .ws-hero-actions .ws-btn').forEach(magnet);
  $$('[data-bestand-zahl], [data-d-zaehl]').forEach(function (el, i) {
    sichtbar(el, function () { zaehlwerk(el, 200 + i * 160); });
  });
  $$('[data-d-worte]').forEach(function (el) { worte(el, +el.getAttribute('data-d-worte') || 100); });
  if (io) $$('[data-d-rast]').forEach(function (g) { io.observe(g); });
  warteliste();
  hinweiseLaden();
  $$('[data-d-balken]').forEach(function (l) { sichtbar(l, balkenStart); });
  tick();
}

/* ---------- Nachgebaute App-Bilder: Strichsymbole statt Emojis (Fund 103, 01.11.2026) ----------
   Startseite (Film „So läuft eine Bewerbung“) und /studenten zeigen die App
   nachgebaut. Die echte App tauscht Emojis gegen Strichsymbole (design-app.js),
   hier dasselbe, damit Bild und App gleich aussehen. Text bleibt unverändert. */
var SYM = {
  ort: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  zeit: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  modell: '<path d="M4 21V5.5L12 3v18M12 8h8v13M2.5 21h19"/><path d="M7 8.5h2M7 12h2M7 15.5h2M15 12h2M15 15.5h2"/>',
  frist: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
  stift: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/>'
};
var SYM_EMOJI = { '📍': 'ort', '⏱': 'zeit', '🏢': 'modell', '📅': 'frist', '✎': 'stift' };
var SYM_MUSTER = /(📍|⏱️?|🏢|📅|✎️?)/;
function symbolTausch(wurzel) {
  var w = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT, null), liste = [], n;
  while ((n = w.nextNode())) if (SYM_MUSTER.test(n.nodeValue)) liste.push(n);
  liste.forEach(function (t) {
    var teile = t.nodeValue.split(SYM_MUSTER), frag = document.createDocumentFragment();
    teile.forEach(function (teil) {
      var name = SYM_EMOJI[teil.replace('️', '')];
      if (!name) { if (teil) frag.appendChild(document.createTextNode(teil)); return; }
      var sp = document.createElement('span');
      sp.innerHTML = '<svg class="ws-sym" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SYM[name] + '</svg>';
      frag.appendChild(sp.firstChild);
    });
    t.parentNode.replaceChild(frag, t);
  });
}
function symbolWache() {
  $$('#d-cast, .lf-tags, .lf-karte, [data-d-symbole]').forEach(function (el) {
    symbolTausch(el);
    if (window.MutationObserver) new MutationObserver(function () { symbolTausch(el); }).observe(el, { childList: true, subtree: true });
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(symbolWache, 0); });
else setTimeout(symbolWache, 0);

window.WSD = { RM: RM, $: $, $$: $$, clamp: clamp, lerp: lerp, E: E, SPRING: SPRING, GLIDE: GLIDE, DROP: DROP,
  wait: wait, tween: tween, rnd: rnd, anim: anim, sichtbar: sichtbar, scrub: scrub, tick: tick, worte: worte, zaehlwerk: zaehlwerk, wocheKarte: wocheKarte, bewerbenLeiste: bewerbenLeiste, magnet: magnet };

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
})();

/* 966 · Sprungmarke „Zum Inhalt springen“ (Design-Prüfung 30.11.2026):
   erster Tab-Halt jeder Seite, unsichtbar bis zum Fokus, springt hinter das Menü. */
(function () {
  if (document.querySelector('.d-sprung')) return;
  var ziel = document.querySelector('main') || (document.querySelector('h1') || {}).parentElement;
  if (!ziel || !document.body) return;
  if (!ziel.id) ziel.id = 'inhalt';
  if (!ziel.hasAttribute('tabindex')) ziel.setAttribute('tabindex', '-1');
  var a = document.createElement('a');
  a.className = 'd-sprung';
  a.href = '#' + ziel.id;
  a.textContent = /^en/i.test(document.documentElement.lang || '') ? 'Skip to content' : 'Zum Inhalt springen';
  document.body.insertBefore(a, document.body.firstChild);
})();
