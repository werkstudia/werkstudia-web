/* ======================================================================
   Werkstudia · Film auf „Für Studenten“ (Version 2, 01.11.2026)
   28 Sekunden, jede Einstellung ist eine Funktion der Zeit (seek).
   Neu in Version 2: Karte im heutigen App-Aussehen (Strichsymbole),
   „Im Gespräch“ mit Gespräch vorbereiten und Arbeitsweg, Prüfungsphase-Pause.
   Braucht design.js (window.WSD). Bei ruhiger Bewegung: Standbild.
   ====================================================================== */
(function () {
'use strict';
var D = window.WSD; if (!D || !document.getElementById('lf-filmBox')) return;
var $ = D.$, clamp = D.clamp, lerp = D.lerp, E = D.E;
/* ---------- Launch-Film ---------- */
var T=28, box=$('#lf-filmBox'), stage=$('#lf-stage');
function fit(){var k=box.clientWidth/1280;box.style.setProperty('--k',k.toFixed(4));stage.style.setProperty('--k',k.toFixed(4));}
fit(); addEventListener('resize',fit);
function P(t,a,b,e){return (e||E.io3)(clamp((t-a)/(b-a),0,1));}
function spring(t,a){ // geschlossene Sprungantwort, kleiner Überschwinger
  var x=t-a; if(x<=0) return 0; var w=14, z=.62; return 1-Math.exp(-z*w*x)*(Math.cos(w*Math.sqrt(1-z*z)*x)+z/Math.sqrt(1-z*z)*Math.sin(w*Math.sqrt(1-z*z)*x));}
function set(el,o){var s=el.style;if(o.x!=null||o.y!=null||o.s!=null||o.r!=null)s.transform='translate('+(o.x||0)+'px,'+(o.y||0)+'px) scale('+(o.s==null?1:o.s)+') rotate('+(o.r||0)+'deg)';if(o.o!=null)s.opacity=o.o;if(o.clip!=null)s.clipPath=o.clip;}
// Mini-Karten für den Strom
var minis=$('#lf-minis'), M=[], TITLES=[['Werkstudent Marketing','Werkstudent · 18 h'],['Vertriebsmitarbeiter (m/w/d)','Vollzeit · 40 h'],['Werkstudent Data','Werkstudent · 20 h'],['Sachbearbeiter Einkauf','Vollzeit · 40 h'],['Werkstudent Controlling','Werkstudent · 16 h'],['Teamleitung Logistik','Vollzeit · 40 h'],['Werkstudent Personal','Werkstudent · 15 h'],['Werkstudent IT-Support','Werkstudent · 20 h'],['Projektmanager (m/w/d)','Vollzeit · 40 h'],['Werkstudent Einkauf','Werkstudent · 18 h']];
TITLES.forEach(function(x,i){var d=document.createElement('div');var vz=x[1].indexOf('Vollzeit')===0;d.className='lf-mini'+(vz?' vz':'');d.innerHTML='<b>'+x[0]+'</b><i>'+x[1]+'</i>'+(vz?'<span class="cut"></span>':'');minis.appendChild(d);M.push({el:d,vz:vz,col:i%3,row:Math.floor(i/3),cut:d.querySelector('.cut')});});
var say=[$('#lf-say1'),$('#lf-say2'),$('#lf-say3'),$('#lf-say4'),$('#lf-say5'),$('#lf-say6')], prep=$('#lf-prep'), hak=[].slice.call(document.querySelectorAll('#lf-prep .lf-liste li')), pause=$('#lf-pause'), sch=$('#lf-sch'), marke=$('#lf-marke'), job=$('#lf-job'), pz=$('#lf-pz'), pb=$('#lf-pb'), pg=$('#lf-pg'), merk=$('#lf-merk'), dlg=$('#lf-dlg'), ja=$('#lf-ja'), row=$('#lf-row'), st=$('#lf-st'), fa=$('#lf-fa'), day=$('#lf-day'), fin=$('#lf-fin'), cur=$('#lf-cur'), rip=$('#lf-rip'), grid=$('#lf-lfGrid'), beam=$('#lf-lfBeam');
// Orte der Haken und des Pause-Schalters auf der Bühne (gemessen 01.11.2026)
var HK=[[637,389],[637,435],[637,481]], SCH=[1102,300];
// Zeigerweg: Stützpunkte (Zeit, x, y)
var CP=[[0,1180,760],[6.6,1180,760],[7.4,1020,152],[7.9,1020,152],[9.4,990,470],[10.1,982,486],[11.2,1120,600],[13.5,1120,600],[16.3,1040,382],[16.8,1040,382],[17.4,1060,382],[17.9,1060,382],
        [18.9,1150,640],[19.6,HK[0][0],HK[0][1]],[19.8,HK[0][0],HK[0][1]],[20.2,HK[1][0],HK[1][1]],[20.4,HK[1][0],HK[1][1]],[20.8,HK[2][0],HK[2][1]],[21.1,HK[2][0],HK[2][1]],
        [22.0,1180,640],[22.7,SCH[0],SCH[1]],[23.0,SCH[0],SCH[1]],[23.8,1300,800],[28,1300,800]];
function cursorAt(t){for(var i=0;i<CP.length-1;i++){var a=CP[i],b=CP[i+1];if(t<=b[0]){var k=E.io3(clamp((t-a[0])/(b[0]-a[0]),0,1));var mx=(a[1]+b[1])/2-(b[2]-a[2])*.18,my=(a[2]+b[2])/2+(b[1]-a[1])*.18;var u=1-k;return [u*u*a[1]+2*u*k*mx+k*k*b[1],u*u*a[2]+2*u*k*my+k*k*b[2]];}}return [CP[CP.length-1][1],CP[CP.length-1][2]];}
var CLICKS=[7.9,10.1,16.8,17.9,19.75,20.35,20.95,22.9];
function seek(t){
  // Raster und Strahl
  set(grid,{o:.25+.75*P(t,0,1.2)-.6*P(t,24.2,25.2)});
  var bx=lerp(-20,1300,P(t,.3,1.6,E.io3)); beam.style.left=bx+'px'; beam.style.opacity=(t>.3&&t<1.7)?1:0;
  // Szene 1: Strom aus Karten, Vollzeit fliegt raus
  M.forEach(function(m,i){
    var x=660+m.col*200, base=760+m.row*210+m.col*70;
    var y=base-P(t,1.2,5.2,function(k){return k;})*1050;
    var cut=P(t,2.6+m.row*.25,3.1+m.row*.25,E.o3), show=t>1.1&&t<5.4;
    var o=show?1:0; if(m.vz){m.cut.style.transform='scaleX('+cut+')';o*=1-P(t,3.2+m.row*.25,3.6+m.row*.25);}
    set(m.el,{x:x,y:y,r:(m.col-1)*2,s:m.vz?1-.15*P(t,3.2+m.row*.25,3.6+m.row*.25):1,o:o*(1-P(t,4.8,5.3))});
  });
  // Aussagen
  var W=[[1.4,5.0],[5.6,9.0],[9.6,13.0],[13.4,17.3],[17.7,21.5],[21.9,24.4]];
  say.forEach(function(s,i){var a=W[i][0],b=W[i][1];var inn=P(t,a,a+.6,E.o3),out=P(t,b-.4,b);s.style.opacity=(t>a&&t<b)?1:0;s.style.clipPath='inset(0 '+(100-100*inn)+'% 0 0)';s.style.transform='translateY('+(out*-30)+'px)';s.style.opacity=(t>a&&t<b)?(1-out):0;});
  // Szene 2: Karte, Passung, Merken
  var jIn=spring(t,5.3), jOut=P(t,9.2,9.7);
  set(job,{x:640+(1-jIn)*300,y:250-(1-Math.min(1,jIn))*40,s:.92+.08*Math.min(1,jIn)+.12*P(t,5.9,7.2),o:(t>5.3&&t<9.7)?(Math.min(1,jIn*1.5)*(1-jOut)):0});
  var fill=P(t,6.0,7.0,E.o3); pb.style.width=(fill*100)+'%'; pz.textContent=Math.round(fill*100)+' %';
  pg.style.clipPath='inset(0 '+(100-100*P(t,6.6,7.6,E.o3))+'% 0 0)';
  var on=t>=7.95; merk.classList.toggle('lf-an',on); merk.style.transform='scale('+(1+.3*Math.sin(clamp((t-7.95)/.35,0,1)*Math.PI))+')';
  // Szene 3: Rückfrage
  var dIn=spring(t,9.3), dOut=P(t,10.3,10.7);
  set(dlg,{x:780,y:300+(1-Math.min(1,dIn))*40,s:.96+.04*Math.min(1,dIn),o:(t>9.3&&t<10.7)?Math.min(1,dIn*1.4)*(1-dOut):0});
  ja.style.transform='scale('+(1-.06*Math.sin(clamp((t-10.05)/.25,0,1)*Math.PI))+')';
  var rIn=spring(t,10.5), rOut=P(t,21.3,21.7), rHoch=P(t,18.1,18.7,E.io3);
  set(row,{x:600,y:330-(1-Math.min(1,rIn))*30-rHoch*240,o:(t>10.5&&t<21.7)?Math.min(1,rIn*1.4)*(1-rOut):0});
  var stage2=t<10.6?0:(t<16.85?1:(t<17.95?2:3));
  st.textContent=['Offene Frage','Beworben','Nachgefasst','Im Gespräch'][stage2];
  st.style.background=['#E7ECFE','#EAF0FF','#DCE5FF','#FFF1DC'][stage2]; st.style.color=['#2350F5','#1E3FBF','#1E3FBF','#8A5300'][stage2];
  st.style.transform='scale('+(1+.12*Math.sin(clamp((t-[10.6,10.6,16.85,17.95][stage2])/.3,0,1)*Math.PI))+')';
  // Szene 5: Gespräch vorbereiten - Checkliste wird abgehakt, Arbeitsweg steht dabei
  var pIn=spring(t,18.4), pOut=P(t,21.3,21.7);
  set(prep,{x:600,y:230+(1-Math.min(1,pIn))*40,s:.96+.04*Math.min(1,pIn),o:(t>18.4&&t<21.7)?Math.min(1,pIn*1.4)*(1-pOut):0});
  hak.forEach(function(li,i){li.classList.toggle('lf-an',t>=[19.75,20.35,20.95][i]);});
  // Szene 6: Prüfungsphase-Pause
  var zIn=spring(t,21.8), zOut=P(t,24.2,24.6), an=t>=22.9;
  set(pause,{x:640,y:250+(1-Math.min(1,zIn))*40,s:.96+.04*Math.min(1,zIn),o:(t>21.8&&t<24.6)?Math.min(1,zIn*1.4)*(1-zOut):0});
  sch.classList.toggle('lf-an',an); marke.style.opacity=P(t,23.1,23.4); marke.style.transform='translateY('+((1-P(t,23.1,23.4,E.o3))*8)+'px)';
  // Szene 4: Tage zählen, Nachfassen
  var dd=Math.max(1,Math.min(7,1+Math.floor(P(t,13.6,15.4,function(k){return k;})*6.99)));
  day.firstChild.nodeValue='Tag '+dd; set(day,{x:120,y:380,o:(t>13.4&&t<16.4)?(P(t,13.4,13.7)*(1-P(t,16.0,16.4))):0});
  var fOn=t>15.5&&t<16.85; fa.style.opacity=fOn?P(t,15.5,15.8):0; fa.style.transform='translateY('+(fOn?(1-P(t,15.5,15.8,E.o3))*8:0)+'px)';
  // Finale
  var fIn=P(t,24.7,25.7,E.o3), fOut=P(t,27.3,27.95);
  fin.style.opacity=fIn*(1-fOut); fin.style.transform='scale('+(.94+.06*fIn)+')';
  // Zeiger
  var c=cursorAt(t); cur.style.transform='translate('+(c[0]-4)+'px,'+(c[1]-3)+'px)'; cur.style.opacity=(t>6.5&&t<23.6)?1:0;
  var ck=null; CLICKS.forEach(function(x){if(t>=x&&t<x+.45)ck=x;});
  if(ck!==null){var k=(t-ck)/.45;rip.style.opacity=1-k;rip.style.transform='translate('+c[0]+'px,'+c[1]+'px) scale('+(.3+k)+')';rip.style.left='0';rip.style.top='0';} else rip.style.opacity=0;
}
var playing=!D.RM, t0=null, tNow=D.RM?21.2:0, visible=true;
var fbar=$('#lf-fbar'), btn=$('#lf-play'), scenes=[].slice.call(document.querySelectorAll('#lf-scenes button'));
function ui(){fbar.style.transform='scaleX('+(tNow/T)+')';var si=tNow<5.4?0:tNow<9.5?1:tNow<13.4?2:tNow<17.6?3:tNow<21.8?4:5;scenes.forEach(function(b,i){b.classList.toggle('lf-on',i===si);});}
function loop(ts){ if(playing&&visible){ if(t0===null)t0=ts-tNow*1000; tNow=((ts-t0)/1000)%T; seek(tNow); ui(); } else t0=null; requestAnimationFrame(loop); }
seek(tNow); ui(); requestAnimationFrame(loop);
// 01.11.2026: Strichsymbole statt Zeichen, die iOS als Emoji malt (wie Fund 96)
var SYM='<svg class="dp-sym dp-sym-klein" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">';
function knopf(){btn.innerHTML=playing?SYM+'<path d="M9 5.5v13M15 5.5v13"/></svg> Pause':SYM+'<path d="M7.5 5.2v13.6L19 12z"/></svg> Abspielen';}
knopf();
btn.addEventListener('click',function(){playing=!playing;btn.setAttribute('aria-pressed',playing);knopf();t0=null;});
scenes.forEach(function(b){b.addEventListener('click',function(){tNow=+b.dataset.t;t0=null;seek(tNow);ui();});});
if('IntersectionObserver' in window) new IntersectionObserver(function(es){visible=es[0].isIntersecting;},{threshold:.15}).observe(box);
if(D.RM){btn.setAttribute('aria-pressed','false');knopf();}
window.WSStudFilm={zeigen:function(t){playing=false;tNow=t;t0=null;seek(t);ui();knopf();}};

})();

/* Vorher – Nachher: Bewegung startet, wenn die Karte halb zu sehen ist (30.10.2026) */
(function () {
  var k = document.querySelector('[data-d-vn]'); if (!k) return;
  if (!('IntersectionObserver' in window)) { k.classList.add('ist-da'); return; }
  var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { k.classList.add('ist-da'); io.disconnect(); } }, { threshold: .45 });
  io.observe(k);
})();

/* Ein Film auf „Für Studenten“ (01.11.2026, Fund 151): film-suche.html im iframe.
   Knöpfe und Balken schicken Nachrichten an den Film und bekommen den Stand zurück. */
(function () {
  var f = document.getElementById('sf-film'); if (!f) return;
  var btn = document.getElementById('sf-play'), bar = document.getElementById('sf-bar'),
      sc = [].slice.call(document.querySelectorAll('#sf-scenes button')), lauf = true;
  var SYM = '<svg class="dp-sym dp-sym-klein" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">';
  function knopf() { btn.innerHTML = lauf ? SYM + '<path d="M9 5.5v13M15 5.5v13"/></svg> Pause' : SYM + '<path d="M7.5 5.2v13.6L19 12z"/></svg> Abspielen'; btn.setAttribute('aria-pressed', lauf); }
  function sende(o) { o.ws = 'film'; if (f.contentWindow) f.contentWindow.postMessage(o, location.origin); }
  addEventListener('message', function (e) {
    if (e.origin !== location.origin || e.source !== f.contentWindow || !e.data || e.data.ws !== 'film') return;
    var d = e.data; bar.style.transform = 'scaleX(' + (d.t / d.D).toFixed(4) + ')';
    if (d.lauf !== lauf) { lauf = d.lauf; knopf(); }
    var an = 0; sc.forEach(function (b, i) { if (d.t >= +b.dataset.t - .01) an = i; });
    sc.forEach(function (b, i) { b.classList.toggle('lf-on', i === an); });
  });
  btn.addEventListener('click', function () { lauf = !lauf; knopf(); sende({ cmd: lauf ? 'play' : 'pause' }); });
  sc.forEach(function (b) { b.addEventListener('click', function () { sende({ cmd: 'springe', t: +b.dataset.t }); }); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { sende({ cmd: 'sicht', an: es[0].isIntersecting }); }, { threshold: .15 }).observe(f);
  knopf();
})();

/* Live-Suche im Kopf (05.12.2026, „GTA 6“-Upgrade): Stunden ziehen, Fach wählen,
   die Beispielstellen sortieren sich sofort um. */
(function () {
  var box = document.getElementById('d-ls'); if (!box) return;
  var RMs = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FACH = ['BWL', 'Informatik', 'Marketing', 'Ingenieurwesen'];
  var JOBS = [
    ['Werkstudent Online-Marketing', 'Berlin · flexible Zeiten', [12, 16], ['Marketing', 'BWL']],
    ['Werkstudentin Softwareentwicklung', 'Hamburg · hybrid', [16, 20], ['Informatik']],
    ['Werkstudent Controlling', 'München · vor Ort', [15, 18], ['BWL']],
    ['Werkstudentin Data Analytics', 'Köln · remote', [10, 15], ['Informatik', 'BWL']],
    ['Werkstudent Konstruktion', 'Stuttgart · vor Ort', [18, 20], ['Ingenieurwesen']],
    ['Werkstudentin Social Media', 'Leipzig · hybrid', [8, 12], ['Marketing']],
    ['Werkstudent IT-Support', 'Frankfurt · vor Ort', [12, 16], ['Informatik', 'Ingenieurwesen']]
  ];
  var gew = { BWL: 1, Informatik: 1 };
  var fb = document.getElementById('d-ls-faecher'), li = document.getElementById('d-ls-liste'), std = document.getElementById('d-ls-std');
  fb.innerHTML = FACH.map(function (f) { return '<button type="button" aria-pressed="' + !!gew[f] + '">' + f + '</button>'; }).join('');
  fb.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var f = b.textContent; if (gew[f]) delete gew[f]; else gew[f] = 1;
    b.setAttribute('aria-pressed', !!gew[f]); zeig();
  });
  li.innerHTML = JOBS.map(function (j) {
    return '<div class="d-ls-job"><div><h3>' + j[0] + '</h3><p>' + j[1] + ' · ' + j[2][0] + '–' + j[2][1] + ' Std. · Beispiel</p></div><div class="d-ls-pz"></div><div class="d-ls-bar"><span></span></div></div>';
  }).join('');
  var els = [].slice.call(li.children), alt = 0;
  function wert(j, h) {
    var a = j[2][0], b = j[2][1], s;
    s = h >= a ? (h >= b ? 100 : 70 + 30 * (h - a) / Math.max(1, b - a)) : Math.max(0, 60 - (a - h) * 15);
    if (!j[3].some(function (f) { return gew[f]; })) s = Math.min(s, 20);
    return Math.round(s);
  }
  function zeig() {
    var h = +std.value; document.getElementById('d-ls-wert').textContent = h;
    var vorher = els.map(function (e) { return e.getBoundingClientRect().top; });
    var w = JOBS.map(function (j, i) { return { i: i, s: wert(j, h) }; }).sort(function (x, y) { return y.s - x.s; });
    w.forEach(function (o) {
      var e = els[o.i]; li.appendChild(e);
      e.querySelector('.d-ls-pz').textContent = o.s >= 60 ? o.s + ' %' : 'passt nicht';
      e.querySelector('.d-ls-bar span').style.width = o.s + '%';
      e.classList.toggle('ist-weg', o.s < 60);
    });
    if (!RMs) els.forEach(function (e, i) {
      var d = vorher[i] - e.getBoundingClientRect().top; if (!d) return;
      e.style.transition = 'none'; e.style.transform = 'translateY(' + d + 'px)';
      requestAnimationFrame(function () { requestAnimationFrame(function () { e.style.transition = ''; e.style.transform = ''; }); });
    });
    var n = w.filter(function (o) { return o.s >= 60; }).length, c = document.getElementById('d-ls-anzahl'), von = alt, t0 = performance.now(); alt = n;
    (function tick(t) { var q = RMs ? 1 : Math.min(1, (t - t0) / 400); c.textContent = Math.round(von + (n - von) * q); if (q < 1) requestAnimationFrame(tick); })(t0);
  }
  std.addEventListener('input', zeig); zeig();
})();
