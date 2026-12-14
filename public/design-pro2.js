/* Werkstudia Pro, neue Seite (05.12.2026): Karte, Szenen, Handy, Rennen, Werkzeuge, Preis, Einladen. Nichts hängt am Scrollen. */

(function(){
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function $(s,r){return (r||document).querySelector(s)}function $$(s,r){return [].slice.call((r||document).querySelectorAll(s))}
function kl(x,a,b){return Math.min(b,Math.max(a,x))}function teil(p,a,b){return kl((p-a)/(b-a),0,1)}
function ei(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function fort(el){var r=el.getBoundingClientRect();return kl(-r.top/Math.max(1,r.height-innerHeight),0,1)}

/* ---------- Name: Karte vorne, Abschluss, Leiste ---------- */
var nin=$('#nin');
nin.addEventListener('input',function(){var v=nin.value.trim();
  $$('[data-name]').forEach(function(n){n.textContent=v||'Dein Name';n.classList.toggle('leer',!v)});
  $$('[data-ini]').forEach(function(x){x.textContent=v?v.charAt(0).toUpperCase():'Du'});$('#bis').textContent=v?'Bereit, wenn du es bist, '+v+'.':'Bereit, wenn du es bist.';
  $('#lname').textContent=v?v+', ':'';
});
nin.addEventListener('keydown',function(e){if(e.key==='Enter')nin.blur()});

/* ---------- 1 Bühne: Karte steht auf, dreht sich von selbst; Tippen dreht, Finger dreht mit ---------- */
var karte=$('#karte'),LI=$$('#liste li'),ST=$$('#stufen i'),dreh=0,ziehen=null,mx=0,my=0,seite=0,winkel=0,ziel=0,auf=RM?1:0,t0=performance.now(),letzt=performance.now(),pauseBis=0,lt=[];
function malen(){
  var ry=winkel+dreh+mx*10, rx=(1-auf)*70+my*-6, s=.8+auf*.2, ty=(1-auf)*60;
  karte.style.transform='translateY('+ty+'px) rotateX('+rx+'deg) rotateY('+ry+'deg) scale('+s+')';
  var g=(120-((((ry%360)+360)%360)/360)*140)+'%';$$('.seite-k',karte).forEach(function(x){x.style.setProperty('--glanz',g)});
}
function listeAn(an){lt.forEach(clearTimeout);lt=[];LI.forEach(function(l){l.classList.remove('an')});
  if(an)LI.forEach(function(l,i){lt.push(setTimeout(function(){l.classList.add('an')},RM?0:450+i*380))})}
function zeigeSeite(n){seite=n;ziel=n*180;var hinten=((n%2)+2)%2===1;
  ST.forEach(function(x,i){x.classList.toggle('an',i===(hinten?1:0))});listeAn(hinten)}
var wechsel=performance.now()+1400;
function takt(n){
  var dt=Math.min(50,n-letzt);letzt=n;
  if(auf<1)auf=ei(kl((n-t0-200)/1400,0,1));
  winkel+=(ziel-winkel)*Math.min(1,dt/150);
  if(!ziehen&&n>pauseBis&&auf>=1&&Math.abs(ziel-winkel)<1){
    var halt=(((seite%2)+2)%2)?5200:3400; if(n-wechsel>halt){wechsel=n;zeigeSeite(seite+1)}}
  malen();requestAnimationFrame(takt)}
if(RM){malen()}else requestAnimationFrame(takt);
var mitte=$('#b-mitte'),bewegt=0;
mitte.addEventListener('pointerdown',function(e){ziehen={x:e.clientX,d:dreh};bewegt=0;mitte.setPointerCapture(e.pointerId)});
mitte.addEventListener('pointermove',function(e){if(ziehen){bewegt=Math.max(bewegt,Math.abs(e.clientX-ziehen.x));dreh=ziehen.d+(e.clientX-ziehen.x)*.6;if(RM)malen()}else if(e.pointerType==='mouse'){var r=mitte.getBoundingClientRect();mx=(e.clientX-r.left)/r.width*2-1;my=(e.clientY-r.top)/r.height*2-1;if(RM)malen()}});
function los(){if(!ziehen)return;ziehen=null;pauseBis=performance.now()+6000;wechsel=performance.now();
  if(bewegt<8){zeigeSeite(seite+1)}else{var halb=Math.round(dreh/180);winkel+=dreh;dreh=0;zeigeSeite(seite+halb)}
  if(RM){winkel=ziel;malen()}}
mitte.addEventListener('pointerup',los);mitte.addEventListener('pointercancel',los);
mitte.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'&&!ziehen){mx=0;my=0;if(RM)malen()}});
karte.tabIndex=0;
karte.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();pauseBis=performance.now()+6000;zeigeSeite(seite+1);if(RM){winkel=ziel;malen()}}});

var io=('IntersectionObserver' in window)?IntersectionObserver:null;
function sichtbar(el,fn,th){if(!io){fn(true);return}new io(function(es){fn(es[0].isIntersecting)},{threshold:th||.4}).observe(el)}
function zaehle(el,von,bis,ms,fmt){var t0=performance.now();(function f(n){var t=kl((n-t0)/ms,0,1),v=von+(bis-von)*ei(t);el.textContent=fmt?fmt(v):Math.round(v);if(t<1&&!RM)requestAnimationFrame(f);else el.textContent=fmt?fmt(bis):bis})(t0)}
function tippe(el,txt,ms,fertig){el.textContent='';if(RM){el.textContent=txt;return}var i=0;var h=setInterval(function(){i+=2;el.textContent=txt.slice(0,i);if(i>=txt.length){clearInterval(h);if(fertig)fertig()}},ms);return h}
/* Schleife: Schritte [ms, fn], läuft nur, solange sichtbar */
function schleife(el,schritte,th){var an=false,i=0,h=null;function lauf(){if(!an)return;var s=schritte[i];s[1]();i=(i+1)%schritte.length;h=setTimeout(lauf,RM?999999:s[0])}
  sichtbar(el,function(v){if(v&&!an){an=true;i=0;lauf()}else if(!v&&an){an=false;clearTimeout(h)}},th)}

/* ---------- 2 Drei Szenen ---------- */
(function(){var A=$('#szA'),z=$('[data-z=zeit]',A),bw=$('[data-z=bew]',A),st=$$('.stempel',A),gl=$('.glocke',A);
 schleife(A,[[3600,function(){A.classList.remove('mitpro');st.forEach(function(s){s.classList.remove('an')});gl.classList.remove('an');zaehle(z,0,72,2400,function(v){return Math.round(v)+' Std.'});zaehle(bw,0,148,2400);setTimeout(function(){st[0].classList.add('an')},2500)}],
  [3800,function(){A.classList.add('mitpro');st[0].classList.remove('an');z.textContent='0 Min.';bw.textContent='0';gl.classList.add('an');setTimeout(function(){zaehle(z,0,4,900,function(v){return Math.round(v)+' Min.'});zaehle(bw,0,3,900)},500);setTimeout(function(){st[1].classList.add('an')},1700)}]],.5);
 var B=$('#szB'),tg=$('[data-z=tag]',B),bl=$('#blA'),en=$('.bl.ent',B),tp=$('[data-tipp]',B),th=null;
 schleife(B,[[3800,function(){B.classList.remove('mitpro');en.classList.remove('da');tp.textContent='';bl.classList.remove('alt');clearInterval(th);zaehle(tg,1,14,2600,function(v){return 'Tag '+Math.round(v)+' ohne Antwort'});setTimeout(function(){bl.classList.add('alt')},2600)}],
  [5200,function(){B.classList.add('mitpro');bl.classList.remove('alt');tg.textContent='Tag 7 · Nachfassen fällig';setTimeout(function(){en.classList.add('da');th=tippe(tp,'Hallo Frau Weber, ich wollte kurz nachfragen, ob meine Bewerbung angekommen ist. Ich freue mich auf Ihre Rückmeldung!',38)},500)}]],.5);
 var g=$('#kalg'),h='';['Mo','Di','Mi','Do','Fr','Sa','So'].forEach(function(d){h+='<b>'+d+'</b>'});for(var i=1;i<=28;i++)h+='<span'+([5,12,19].indexOf(i)>-1?' class="fx"':'')+'>'+i+'</span>';g.innerHTML=h;
 var C=$('#szC'),fr=$$('.fx',g),kz=$('[data-z=kal]',C);
 schleife(C,[[3600,function(){C.classList.remove('mitpro');fr.forEach(function(f){f.classList.remove('ok','weg')});kz.textContent='3 Fristen';setTimeout(function(){fr[1].classList.add('weg');kz.textContent='1 Frist verpasst'},1600)}],
  [3800,function(){C.classList.add('mitpro');fr.forEach(function(f){f.classList.remove('weg')});kz.textContent='Erinnerung am Abend davor';fr.forEach(function(f,i){setTimeout(function(){f.classList.add('ok')},300+i*450)})}]],.5);
})();

/* ---------- 3 Das Handy ---------- */
var bu=$('#bu'),phs=$('#phs'),EB=$$('.eb',bu),SB=$$('#story i b'),LI2=$$('#schritte li'),LA=$$('#schritte .lauf'),UHR=['7:42','8:15','12:30','18:05','20:00'],DAUER=5200,tn=0,tstart=0,psicht=false,halten=false,vor=0,tipH=null;
function mass(){bu.style.transform='scale('+(phs.clientWidth/440)+')'}mass();if(window.ResizeObserver)new ResizeObserver(mass).observe(phs);
function tagZeig(n){tn=(n+5)%5;tstart=performance.now();
  EB.forEach(function(e,i){e.classList.toggle('da',i===tn)});bu.classList.toggle('hell',tn>0);
  $('#uhr').textContent=UHR[tn];$('.sp-uhr').textContent=UHR[0];
  SB.forEach(function(b,i){b.style.width=i<tn||RM&&i===tn?'100%':'0%'});
  LI2.forEach(function(l,i){l.classList.toggle('an',i===tn)});LA.forEach(function(b){b.style.width='0'});
  $$('.gz',bu).forEach(function(g){g.classList.remove('da')});clearInterval(tipH);
  var e=EB[tn];
  if(tn===1){$('#ring').style.setProperty('--p',0);zaehle($('#ringz'),0,92,1300,function(v){$('#ring').style.setProperty('--p',v);return Math.round(v)+' %'});$$('.gz',e).forEach(function(g,i){setTimeout(function(){g.classList.add('da')},RM?0:900+i*350)})}
  if(tn===2){$('#balk').style.width='0%';setTimeout(function(){$('#balk').style.width='66%'},300);$$('.gz',e).forEach(function(g,i){setTimeout(function(){g.classList.add('da')},RM?0:400+i*500)})}
  if(tn===3){tipH=tippe($('#tipp2'),'Hallo Frau Weber, vor einer Woche habe ich mich als Werkstudent Marketing beworben. Ich wollte kurz nachfragen, ob meine Unterlagen angekommen sind. Viele Grüße',30)}
  if(tn===4){$('#kmeld').classList.remove('da');setTimeout(function(){$('#kmeld').classList.add('da')},RM?0:1500)}
}
function tagTakt(n){var dt=n-(vor||n);vor=n;
  if(!psicht||halten||RM){tstart+=dt}else{var p=(n-tstart)/DAUER;SB[tn].style.width=Math.min(100,p*100)+'%';LA[tn].style.width=Math.min(100,p*100)+'%';if(p>=1)tagZeig(tn+1)}
  requestAnimationFrame(tagTakt)}
tagZeig(0);requestAnimationFrame(tagTakt);
sichtbar($('#ph'),function(v){if(v&&!psicht)tagZeig(0);psicht=v},.5);
var ph=$('#ph'),hz=null,lang=false;
ph.addEventListener('pointerdown',function(){lang=false;hz=setTimeout(function(){lang=true;halten=true;$('#phpause').classList.add('da')},350)});
function phLos(e){clearTimeout(hz);if(lang){halten=false;$('#phpause').classList.remove('da');return}if(e.type!=='pointerup')return;var r=ph.getBoundingClientRect();tagZeig(e.clientX<r.left+r.width*.33?tn-1:tn+1)}
ph.addEventListener('pointerup',phLos);ph.addEventListener('pointercancel',phLos);ph.addEventListener('contextmenu',function(e){e.preventDefault()});
LI2.forEach(function(l,i){l.addEventListener('click',function(){tagZeig(i)})});

/* ---------- 4 Wettrennen ---------- */
(function(){var R=$('#rennen'),RR=$$('.rr',R),lin=$('#rlinie'),tim=[],lief=false;
 function setz(){tim.forEach(clearTimeout);tim=[];RR.forEach(function(r){r.classList.remove('an')});$$('.pkt i',R).forEach(function(i){i.classList.remove('ok','nein')});$('#zf').textContent=0;$('#zp').textContent=0;lin.style.opacity=0}
 function los(){setz();var zp=0;lin.style.opacity=RM?0:1;
  RR.forEach(function(r,i){tim.push(setTimeout(function(){lin.style.transform='translateY('+(r.offsetTop+r.offsetHeight-1)+'px)';r.classList.add('an');
    if(r.dataset.f)$('#pf [data-k='+r.dataset.f+']').classList.add('nein');
    if(r.dataset.p){$('#pp [data-k='+r.dataset.p+']').classList.add('ok');zp++;$('#zp').textContent=zp}
    if(i===RR.length-1)tim.push(setTimeout(function(){lin.style.opacity=0},700))},RM?0:400+i*1100))})}
 lin.style.transition='transform 1s cubic-bezier(.2,.8,.2,1),opacity .3s';
 sichtbar(R,function(v){if(v&&!lief){lief=true;los()}},.45);
 $('#rnoch').addEventListener('click',los);
})();

/* ---------- 5 Werkzeugkasten ---------- */
(function(){var WZ=$$('.wz');
 var hzc=$('#herzen');for(var i=0;i<15;i++)hzc.appendChild(document.createElement('i'));var HZ=$$('i',hzc);
 var hs=$('#hist'),H=[18,30,44,58,72,86,94,80,64,48,34,22,14];H.forEach(function(v){var e=document.createElement('i');e.style.height=v+'%';hs.appendChild(e)});var HI=$$('i',hs);
 var demos=[function(){},function(w){HZ.forEach(function(h){h.classList.remove('an')});var n=0;var t=setInterval(function(){if(n>=HZ.length||!w.classList.contains('an')){clearInterval(t);return}HZ[n].classList.add('an');n++;$('#hz').textContent=n<=3?n:n+' · ohne Grenze'},RM?0:160);$('#hz').textContent='0'},
  function(){var m=$('#mark');m.style.left='0%';HI.forEach(function(h){h.classList.remove('unter')});setTimeout(function(){m.style.left='64%';HI.forEach(function(h,i){if(i/HI.length<.64)setTimeout(function(){h.classList.add('unter')},i*90)})},200)},function(){},function(){},function(){}];
 WZ.forEach(function(w,i){function spiel(){w.classList.remove('an');void w.offsetWidth;w.classList.add('an');demos[i](w)}
  var an=false,h=null;sichtbar(w,function(v){if(v&&!an){an=true;spiel();h=setInterval(function(){w.classList.remove('an');setTimeout(spiel,600)},RM?99999999:6000)}else if(!v&&an){an=false;clearInterval(h)}},.5);
  w.addEventListener('click',spiel)});
 var FREE=['Profil anlegen','Alle Werkstudentenstellen','Sortierung nach deinem Profil','Begründung, warum es passt','Tägliche Mail','Arbeitsweg','Ähnliche Stellen','Antwortquote des Arbeitgebers','Arbeitgeber beobachten','Bewerbungen verfolgen','Bilanz','Gespräch vorbereiten','Prüfungsphase-Pause','Stunden-Wächter','Lebenslauf und Anschreiben erstellen','Daten herunterladen'];
 var bh=FREE.map(function(f){return '<span>'+f+'</span>'}).join('');$('#bandz').innerHTML=bh+bh;
 var T=[['Finden'],['Profil anlegen',1,1],['Alle Werkstudentenstellen sehen',1,1],['Sortierung nach deinem Profil',1,1],['Begründung, warum eine Stelle passt',1,1],['Tägliche Mail mit neuen Treffern',1,1],['Vier Filter speziell für Werkstudenten',0,1],['Sofort Bescheid bei neuen Stellen',0,1],['Arbeitsweg zu jeder Stelle',1,1],['Ähnliche Stellen unter jeder Anzeige',1,1],
 ['Merken und entscheiden'],['Stellen merken','bis 3','alle'],['Eigene Notizen an Stellen',0,1],['Antwortquote des Arbeitgebers',1,1],['Arbeitgeber beobachten',1,1],['Einschätzung und Arbeitgeber-Check',0,1],['Verdienst-Rechner in jeder Anzeige',0,1],['Lohn im Vergleich',0,1],['Bis zu drei Stellen nebeneinander',0,1],
 ['Bewerben und dranbleiben'],['Bewerbungen verfolgen und Bilanz',1,1],['Gespräch vorbereiten',1,1],['Prüfungsphase-Pause',1,1],['Stunden-Wächter (20-Stunden-Grenze)',1,1],['Erinnerungen ans Nachfassen und an Fristen',0,1],['Fristen im eigenen Kalender',0,1],['Entwürfe für Anschreiben und Nachfassen',0,1],['Deine Quote im Vergleich',0,1],['Bewerbungs-Auswertung (ab 5)',0,1],
 ['Unterlagen'],['Lebenslauf und Anschreiben erstellen',1,1],['Lebenslauf-Abgleich mit jeder Anzeige',0,1],['Bewerbungsmappe in drei Schritten',0,1]];
 function ze(v){return v===1?'<span class="tja">✓</span>':v===0?'<span class="tnein">–</span>':'<span class="txt">'+v+'</span>'}
 $('#tab').innerHTML='<div class="zr kopf"><div><b>Funktion</b></div><span><b>Free</b></span><span><b style="color:var(--job)">Pro</b></span></div>'+T.map(function(r){return r.length===1?'<div class="zr zgr"><div>'+r[0]+'</div><span></span><span></span></div>':'<div class="zr"><div>'+r[0]+'</div><span>'+ze(r[1])+'</span><span>'+ze(r[2])+'</span></div>'}).join('');
 function blatt(a){$('#blatt').classList.toggle('da',a);$('#schleier').classList.toggle('da',a)}
 $('#liste-auf').addEventListener('click',function(){blatt(true)});$('#blatt-zu').addEventListener('click',function(){blatt(false)});$('#schleier').addEventListener('click',function(){blatt(false)});
 addEventListener('keydown',function(e){if(e.key==='Escape')blatt(false)});
})();

/* ---------- 6 Preis: Zahlen aus der Datenbank (preis-anzeige.js), ohne Antwort die regulären Preise ---------- */
(function(){var P=[[4.99,'im Monat, dauerhaft',['Gründerpreis, solange du Pro hast','Bleibt auch nach einer Pause','Nur bis 31. Januar, 50 Plätze']],[9.99,'im Monat, monatlich kündbar',['Alle Pro-Funktionen','Monatlich kündbar, online']],[24.99,'einmal, für 4 Monate',['4 Monate Pro','Kein Abo, endet von selbst','Keine Kündigung nötig']]],cur=1,pz=$('#pz'),SEG=$$('#seg button'),VZ=$$('.p-vz'),gr=false;
 function eur(v){return v.toFixed(2).replace('.',',')}
 function balken(){var w=[P[0][0]*4,P[1][0]*4,P[2][0]],m=Math.max(w[1],w[2],gr?w[0]:0);VZ.forEach(function(z,i){z.querySelector('b').textContent=eur(w[i])+' €';z.querySelector('i').style.setProperty('--w',(w[i]/m*100)+'%');if(z.dataset.voll)z.querySelector('i').style.width=(w[i]/m*100)+'%'})}
 function wahl(i,ohne){var von=P[cur][0];cur=i;var sicht=SEG.filter(function(b){return !b.hidden}),pos=sicht.indexOf(SEG[i]);
  $('#seg').style.gridTemplateColumns='repeat('+sicht.length+',1fr)';$('#seg i').style.width='calc((100% - 10px)/'+sicht.length+')';$('#seg i').style.translate=(pos*100)+'% 0';
  SEG.forEach(function(b,j){b.classList.toggle('an',j===i)});
  if(ohne)pz.textContent=eur(P[i][0]);else zaehle(pz,von,P[i][0],600,eur);$('#pe').textContent=P[i][1];
  $('#pv').innerHTML=P[i][2].map(function(t,k){return '<li style="animation-delay:'+(k*80)+'ms">'+t+'</li>'}).join('');
  VZ.forEach(function(v,k){v.classList.toggle('an',k===i)});
  document.documentElement.setAttribute('data-preis',i===2?'pass':'monat');try{document.dispatchEvent(new Event('ws-zahlweise'))}catch(e){}}
 SEG.forEach(function(b,i){b.addEventListener('click',function(){wahl(i)})});balken();wahl(1,true);
 (window.WS_PREISE_LADEN||Promise.resolve(null)).then(function(d){if(!d||!d.monat||!d.pass||!d.monat.jetzt_cent)return;
  gr=d.gruenderpreis_aktiv===true;var std=(d.monat.standard_cent||d.monat.jetzt_cent)/100;
  P[1][0]=std;P[2][0]=d.pass.jetzt_cent/100;if(d.pass_monate){P[2][1]='einmal, für '+d.pass_monate+' Monate';P[2][2][0]=d.pass_monate+' Monate Pro'}
  if(gr&&d.pass.standard_cent&&d.pass.standard_cent!==d.pass.jetzt_cent){P[2][1]='einmal, für '+(d.pass_monate||4)+' Monate · Gründerpreis';P[2][2]=P[2][2].concat(['Gründerpreis bis 31. Januar, ab 1. Februar '+eur(d.pass.standard_cent/100)+' €'])}
  if(gr){P[0][0]=d.monat.jetzt_cent/100;if(d.plaetze_gesamt)P[0][2][2]='Nur bis 31. Januar, '+d.plaetze_gesamt+' Plätze';SEG[0].hidden=false;VZ[0].hidden=false}
  balken();wahl(gr?0:1,true)});
 sichtbar($('.vier'),function(v){if(v)VZ.forEach(function(z){z.dataset.voll=1;z.querySelector('i').style.width=z.querySelector('i').style.getPropertyValue('--w')})},.5);
 /* Ring: echte freie Plätze aus dem Gründerzähler (kaufen.js) */
 var sr=$('#sring'),zl=$('#ws-gruenderzaehler'),DOT=[];for(var i=0;i<50;i++){var e=document.createElement('i');e.style.setProperty('--a',(i*7.2)+'deg');e.style.transitionDelay=(i*22)+'ms';sr.appendChild(e);DOT.push(e)}
 function lesen(){if(!zl||zl.hidden)return;var t=zl.textContent,m=t.match(/Noch (\d+) von (\d+)/),frei=null,ges=50;
  if(m){frei=+m[1];ges=+m[2]}else if(/Noch ein Gründerplatz/.test(t)){frei=1;m=t.match(/von (\d+)/);if(m)ges=+m[1]}else if(/Alle (\d+)/.test(t)){frei=0;ges=+t.match(/Alle (\d+)/)[1]}
  if(frei===null)return;$('#sfrei').textContent=frei;$('#sklein').textContent='von '+ges+' frei';DOT.forEach(function(x,k){x.style.background=k<Math.round(frei/ges*50)?'':'#2B425E'})}
 if(zl&&window.MutationObserver)new MutationObserver(lesen).observe(zl,{childList:true,subtree:true,attributes:true});lesen();
 sichtbar(sr,function(v){if(v)sr.classList.add('da')},.5);
})();

/* ---------- 7 Einladen ---------- */
(function(){var E=$('#einl'),PA=$$('path',E),FR=$$('.freund',E),tim=[];
 function los(){tim.forEach(clearTimeout);tim=[];E.classList.remove('fertig');PA.forEach(function(p){p.classList.remove('an')});FR.forEach(function(f){f.classList.remove('da')});$('#gesch').classList.remove('da');$('#linkc').classList.remove('da');
  var t=function(ms,fn){tim.push(setTimeout(fn,RM?0:ms))};
  t(300,function(){$('#linkc').classList.add('da')});
  FR.forEach(function(f,i){t(1100+i*900,function(){PA[i].classList.add('an');f.classList.add('da')})});
  t(4100,function(){$('#linkc').classList.remove('da');E.classList.add('fertig');$('#gesch').classList.add('da')})}
 var an=false,h=null;sichtbar(E,function(v){if(v&&!an){an=true;los();h=setInterval(los,RM?99999999:8000)}else if(!v&&an){an=false;clearInterval(h)}},.5);
 E.addEventListener('click',los);
})();

/* ---------- 8 Was Pro nicht ist ---------- */
$$('.nr').forEach(function(n){sichtbar(n,function(v){if(v)n.classList.add('da')},.8)});

/* ---------- 9 Fragen ---------- */
$$('.fq button').forEach(function(b){b.addEventListener('click',function(){var f=b.parentNode,auf=!f.classList.contains('auf');$$('.fq').forEach(function(x){x.classList.remove('auf');$('button',x).setAttribute('aria-expanded','false')});if(auf){f.classList.add('auf');b.setAttribute('aria-expanded','true')}})});

/* ---------- 10 Schluss + Leiste ---------- */
var schl=$('#schluss'),lei=$('#leiste');
sichtbar(schl,function(v){schl.classList.toggle('da',v)},.35);
function leiste(){var nachB=$('#s1').getBoundingClientRect().bottom<innerHeight*.5;var pw=$('.preiswahl').getBoundingClientRect(),inPreis=pw.top<innerHeight*.8&&pw.bottom>innerHeight*.2;var amEnde=schl.getBoundingClientRect().top<innerHeight*.9;var pr=$('#ph').getBoundingClientRect(),amHandy=pr.top<innerHeight&&pr.bottom>innerHeight-110;lei.classList.toggle('da',nachB&&!inPreis&&!amEnde&&!amHandy)}
var plan=0;addEventListener('scroll',function(){if(!plan)plan=requestAnimationFrame(function(){plan=0;leiste()})},{passive:true});leiste();
})();
