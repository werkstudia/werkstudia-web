/* ======================================================================
   Werkstudia · „Pro in 24 Sekunden“ (Version 2, 01.11.2026)
   Eine Form, nie geschnitten. Jeder Wert ist eine Summe von Federn,
   also eine reine Funktion der Zeit (seek). Bei ruhiger Bewegung steht
   ein Standbild. Braucht design.js (window.WSD).
   ====================================================================== */
(function () {
'use strict';
var D = window.WSD; if (!D || !document.getElementById('d-reel-box')) return;
var $ = D.$, $$ = D.$$, clamp = D.clamp, lerp = D.lerp, E = D.E;
var T=24, box=$('#d-reel-box'), rs=$('#rs');
function fit(){var k=box.clientWidth/1280;box.style.setProperty('--k',k.toFixed(4));rs.style.setProperty('--k',k.toFixed(4));}
fit(); addEventListener('resize',fit);
function sp(x,w,z){ if(x<=0) return 0; w=w||16; z=z||.78; var wd=w*Math.sqrt(1-z*z); return 1-Math.exp(-z*w*x)*(Math.cos(wd*x)+z/Math.sqrt(1-z*z)*Math.sin(wd*x)); }
// Version 2 (01.11.2026): sechs Szenen statt vier.
// Zustände der Form: Zeitpunkt, x, y, Breite, Höhe, Radius, Farbe (0 = Grün, 1 = Weiß, 2 = Tinte)
var K=[[0,600,320,80,80,18,0],[1.0,370,300,540,120,26,1],[4.0,330,190,620,340,26,1],[7.6,340,150,600,420,26,1],[11.2,340,190,600,340,26,1],
       [14.8,300,170,680,380,26,2],[18.4,320,195,640,330,26,1],[21.6,390,250,500,220,30,2],[23.4,600,320,80,80,18,0]];
function val(t,idx){var v=K[0][idx];for(var i=1;i<K.length;i++){v+=(K[i][idx]-K[i-1][idx])*sp(t-K[i][0]);}return v;}
var COLS=[[46,221,164],[255,255,255],[19,36,58]];
function col(t){var c=COLS[K[0][6]].slice();for(var i=1;i<K.length;i++){var a=COLS[K[i-1][6]],b=COLS[K[i][6]],k=clamp(sp(t-K[i][0],12,.9),0,1);for(var j=0;j<3;j++)c[j]+=(b[j]-a[j])*k;}return 'rgb('+c.map(Math.round).join(',')+')';}
var shape=$('#shape'), Ls=$$('#shape .layer'), LW=[[1.25,3.85],[4.3,7.35],[7.9,10.95],[11.5,14.55],[15.1,18.15],[18.7,21.35],[21.9,23.2]];
var words=$$('#rs .word'), WW=[[.9,4.1],[3.9,7.6],[7.5,11.3],[11.1,14.9],[14.7,18.5],[18.3,21.7]];
var draft=$('#draft'), DRAFT='Guten Tag, ich hatte mich am 27. Januar als Werkstudent Prozessmanagement beworben und wollte höflich nachfragen, ob es schon einen Stand gibt …';
var llZ=$$('#shape .l-ll li'), lpk=$('#lpk'), lwert=$('#lwert'), vorn=$$('#shape .l-ver .v'), evs=$$('#shape .l-kal .ev'), grid=$('#rgrid');
// Lohn-Leiste: 12 € bis 19 € auf 548 px
function lohnX(v){return (v-12)/7*548;}
function seek(t){
  var x=val(t,1), y=val(t,2), w=val(t,3), h=val(t,4), r=val(t,5);
  shape.style.left=x+'px'; shape.style.top=y+'px'; shape.style.width=Math.max(20,w)+'px'; shape.style.height=Math.max(20,h)+'px'; shape.style.borderRadius=r+'px'; shape.style.background=col(t);
  // Auf Tinte (Vergleich, Schluss) eine feine Linie, damit die Tafel vom Grund absteht
  var tinte=(t>14.9&&t<18.3)||(t>21.7&&t<23.3);
  shape.style.boxShadow='0 40px 80px -30px rgba(0,0,0,.7)'+(tinte?',inset 0 0 0 1.5px #2B425E':'');
  // Inhalte wechseln mit kurzer Unschärfe, jede Ebene mit eigenem Ein- und Austritt
  Ls.forEach(function(l,i){var a=LW[i][0],b=LW[i][1];var o=clamp((t-a)/.22,0,1)*(1-clamp((t-(b-.22))/.22,0,1));l.style.opacity=o;l.style.filter='blur('+((1-o)*6).toFixed(1)+'px)';});
  // große Wörter laufen quer, Schlag für Schlag
  words.forEach(function(wd,i){var a=WW[i][0],b=WW[i][1],k=clamp((t-a)/(b-a),0,1);wd.style.opacity=(t>a&&t<b)?Math.min(1,k*6,(1-k)*6):0;wd.style.transform='translate('+lerp(1300,-2100,k)+'px,-50%)';});
  // Textvorschlag tippt
  var n=Math.floor(clamp((t-4.7)/2.0,0,1)*DRAFT.length); draft.textContent=DRAFT.slice(0,n);
  // Lebenslauf: Zeilen kommen nacheinander
  llZ.forEach(function(li,i){var k=clamp(sp(t-8.4-i*.38,18,.7),0,1.2);li.style.opacity=clamp(k,0,1);li.style.transform='translateY('+((1-k)*18).toFixed(1)+'px)';});
  // Lohn: der Punkt läuft vom Mindestlohn auf 16 €
  var lk=sp(t-12.1,10,.72), lv=lerp(13.9,16,clamp(lk,0,1.05));
  lpk.style.transform='translateX('+lohnX(lerp(13.9,16,lk)).toFixed(1)+'px)';
  lwert.textContent=lv.toFixed(2).replace('.',',')+' €';
  // Vergleich: „vorn“ leuchtet auf, Feld für Feld
  vorn.forEach(function(v,i){v.classList.toggle('an',t>15.9+i*.4);});
  // Kalender: die Einträge fallen in die Woche
  evs.forEach(function(e,i){var k=clamp(sp(t-19.2-i*.42,16,.6),0,1.2);e.style.opacity=clamp(k*1.5,0,1);e.style.transform='translateY('+((1-k)*-26).toFixed(1)+'px) scale('+(.9+.1*k).toFixed(3)+')';});
  // Raster atmet auf jedem Schlag
  var beat=(t%1); grid.style.opacity=(.5+.5*Math.exp(-beat*6)).toFixed(2);
}
var playing=!D.RM, t0=null, tNow=D.RM?13.8:0, vis=true, rbar=$('#rbar'), rp=$('#rplay');
function loop(ts){if(playing&&vis){if(t0===null)t0=ts-tNow*1000;tNow=((ts-t0)/1000)%T;seek(tNow);rbar.style.transform='scaleX('+(tNow/T)+')';}else t0=null;requestAnimationFrame(loop);}
seek(tNow); requestAnimationFrame(loop);
window.WSProFilm={zeigen:function(t){playing=false;tNow=t;seek(t);knopf();}};
// 31.10.2026: Strichsymbole statt Zeichen, die iOS als Emoji malt (Fund 96)
var SYM='<svg class="dp-sym dp-sym-klein" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">';
function knopf(){rp.innerHTML=playing?SYM+'<path d="M9 5.5v13M15 5.5v13"/></svg> Pause':SYM+'<path d="M7.5 5.2v13.6L19 12z"/></svg> Abspielen';}
rp.addEventListener('click',function(){playing=!playing;knopf();t0=null;});
knopf();
if('IntersectionObserver' in window) new IntersectionObserver(function(es){vis=es[0].isIntersecting;},{threshold:.15}).observe(box);

/* ---------- Free oder Pro: am Handy zwei Karten aus derselben Tabelle (30.10.2026) ---------- */
(function () {
  var box = document.querySelector('.d-tarif'); if (!box) return;
  var tab = box.querySelector('table'); if (!tab) return;
  var kopf = tab.querySelectorAll('thead th');
  function karte(spalte, pro) {
    var k = document.createElement('section');
    k.className = 'd-tk' + (pro ? ' d-tk-pro' : '');
    k.setAttribute('aria-label', kopf[spalte].firstChild.nodeValue.trim());
    var h = document.createElement('h3'); h.textContent = kopf[spalte].firstChild.nodeValue.trim(); k.appendChild(h);
    var p = document.createElement('p'); p.className = 'd-tk-preis';
    Array.prototype.forEach.call(kopf[spalte].querySelectorAll('span'), function (sp) { var c = sp.cloneNode(true); p.appendChild(c); });
    k.appendChild(p);
    var ul = null;
    Array.prototype.forEach.call(tab.querySelectorAll('tbody tr'), function (tr) {
      if (tr.classList.contains('d-gruppe')) {
        var h4 = document.createElement('h4'); h4.textContent = tr.textContent.trim(); k.appendChild(h4);
        ul = document.createElement('ul'); k.appendChild(ul); return;
      }
      var zelle = tr.children[spalte]; if (!zelle || !ul) return;
      var li = document.createElement('li');
      var nein = !!zelle.querySelector('.d-nein');
      if (nein) li.className = 'ist-nein';
      var mark = zelle.querySelector('.d-mark');
      var a = document.createElement('span'); if (mark) a.appendChild(mark.cloneNode(true)); li.appendChild(a);
      var t = document.createElement('span'); t.textContent = tr.querySelector('th').textContent.trim(); li.appendChild(t);
      var w = zelle.querySelector('.d-wert'); var r = document.createElement('span'); if (w) r.appendChild(w.cloneNode(true)); li.appendChild(r);
      ul.appendChild(li);
    });
    return k;
  }
  var wrap = document.createElement('div'); wrap.className = 'd-tarif-karten';
  wrap.appendChild(karte(2, true)); wrap.appendChild(karte(1, false));
  box.parentNode.insertBefore(wrap, box.nextSibling);
  box.classList.add('hat-karten');
})();
})();

/* ======================================================================
   Pro-Gefühl (31.10.2026) – läuft auf /pro und /preise
   1. „Deine Woche – Free oder Pro“: aus zwei fertigen Wochen wird ein
      Schalter (Tabs, Pfeiltasten). Bei „Bewegung reduzieren“ bleibt es
      bei beiden Wochen untereinander, nichts bewegt sich.
   2. Pro-Karte: neigt sich leicht mit dem Zeiger (nur mit Maus).
   3. Pro-Pass im Monat gerechnet – nur mit Preisen aus der Datenbank.
   ====================================================================== */
(function () {
'use strict';
var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function alle(w, r) { return Array.prototype.slice.call((r || document).querySelectorAll(w)); }

/* ---------- 1. Woche ---------- */
alle('[data-dw]').forEach(function (dw) {
  var tabs = alle('[data-dw-tab]', dw), schalter = dw.querySelector('[data-dw-schalter]');
  var panels = {};
  alle('[data-dw-panel]', dw).forEach(function (p) {
    panels[p.getAttribute('data-dw-panel')] = p;
    alle('.dw-block', p).forEach(function (b, i) { b.style.setProperty('--i', i); });
  });
  if (RM || !schalter || !panels.free || !panels.pro) return;   // beide fertig untereinander

  dw.classList.add('dw-an');
  schalter.hidden = false;
  schalter.setAttribute('role', 'tablist');
  var angefasst = false, jetzt = null;
  tabs.forEach(function (t) {
    var p = panels[t.getAttribute('data-dw-tab')];
    t.setAttribute('role', 'tab'); t.id = p.id + '-tab';
    p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', t.id); p.tabIndex = 0;
  });
  function zeigen(art, fokus) {
    if (art === jetzt) return; jetzt = art;
    tabs.forEach(function (t) {
      var an = t.getAttribute('data-dw-tab') === art;
      t.setAttribute('aria-selected', an ? 'true' : 'false'); t.tabIndex = an ? 0 : -1;
      if (an && fokus) t.focus();
    });
    Object.keys(panels).forEach(function (k) {
      var p = panels[k], an = k === art;
      if (an) { p.removeAttribute('data-aus'); p.removeAttribute('aria-hidden'); p.inert = false; }
      else { p.setAttribute('data-aus', ''); p.setAttribute('aria-hidden', 'true'); p.inert = true; }
    });
  }
  zeigen('free');
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { angefasst = true; zeigen(t.getAttribute('data-dw-tab')); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = tabs.length - 1;
      if (n === null) return;
      e.preventDefault(); angefasst = true; zeigen(tabs[n].getAttribute('data-dw-tab'), true);
    });
  });
  // Einmal von selbst auf Pro, wenn die Woche in Ruhe gelesen wurde –
  // nur, solange niemand selbst geschaltet hat. Kein Endlos-Wechsel.
  if ('IntersectionObserver' in window) {
    var uhr = 0;
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { uhr = setTimeout(function () { if (!angefasst) zeigen('pro'); io.disconnect(); }, 2600); }
      else clearTimeout(uhr);
    }, { threshold: .55 });
    io.observe(dw.querySelector('.dw-buehne'));
  }
});

/* ---------- 2. Pro-Karte ---------- */
var karte = document.querySelector('[data-dp-karte]');
if (karte && !RM && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
  var rahmen = karte.parentNode, raf = 0, ziel = null;
  function setzen() {
    raf = 0; if (!ziel) { karte.style.transform = ''; karte.style.removeProperty('--gx'); karte.style.removeProperty('--gy'); return; }
    karte.style.transform = 'rotateX(' + (-ziel.y * 6).toFixed(2) + 'deg) rotateY(' + (ziel.x * 8).toFixed(2) + 'deg)';
    karte.style.setProperty('--gx', (ziel.x * 40).toFixed(1) + '%'); karte.style.setProperty('--gy', (ziel.y * 40).toFixed(1) + '%');
  }
  rahmen.addEventListener('pointermove', function (e) {
    var r = karte.getBoundingClientRect();
    ziel = { x: Math.max(-.5, Math.min(.5, (e.clientX - r.left) / r.width - .5)), y: Math.max(-.5, Math.min(.5, (e.clientY - r.top) / r.height - .5)) };
    if (!raf) raf = requestAnimationFrame(setzen);
  });
  rahmen.addEventListener('pointerleave', function () { ziel = null; if (!raf) raf = requestAnimationFrame(setzen); });
}

/* ---------- 3. Pro-Pass im Monat (nur mit Datenbank) ---------- */
var pm = alle('[data-dp-promonat]');
if (pm.length && window.WS_PREISE_LADEN) window.WS_PREISE_LADEN.then(function (d) {
  if (!d || !d.pass || !d.pass.jetzt_cent) return;
  var monate = d.pass_monate || 4, cent = Math.round(d.pass.jetzt_cent / monate);
  var euro = (cent / 100).toFixed(2).replace('.', ',') + ' €';
  pm.forEach(function (el) {
    el.textContent = '';
    el.appendChild(document.createTextNode('Als Pro-Pass rechnerisch '));
    var b = document.createElement('b'); b.textContent = euro; el.appendChild(b);
    // Vergleich nur, solange er sicher stimmt (Kinokarte in Deutschland um 10 €)
    el.appendChild(document.createTextNode(' im Monat' + (cent <= 800 ? ' – weniger als ein Kinobesuch.' : '.')));
    el.hidden = false;
  });
});
})();
