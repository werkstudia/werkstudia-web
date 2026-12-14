/* ======================================================================
   Werkstudia · /handy (Design „Wochenplan“, 30.10.2026)
   - Zeichen statt Emojis bei den drei Vorteilen
   - Der zweite Knopf im Kopf passt sich dem Gerät an: iPhone → Schritte
     fürs iPhone, Computer → QR-Code. Auf Android erscheint ohnehin der
     Knopf „Jetzt installieren“ (pwa.js), sobald Chrome es anbietet.
   Ändert keine Abläufe. Braucht design.js (window.WSD).
   ====================================================================== */
(function () {
'use strict';
var D = window.WSD || {};
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

var Z = {
  tipp: '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.8-2.4L4.3 15.4a1.5 1.5 0 0 1 2.2-2L9 15V11"/>',
  vollbild: '<rect x="6" y="2.5" width="12" height="19" rx="2.6"/><path d="M10.5 18.5h3"/><path d="M9 7.5V6h1.5M15 7.5V6h-1.5M9 13.5V15h1.5M15 13.5V15h-1.5"/>',
  glocke: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>'
};
$$('[data-d-hy-zeichen]').forEach(function (el) {
  var n = el.getAttribute('data-d-hy-zeichen');
  el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (Z[n] || '') + '</svg>';
});

var ua = navigator.userAgent || '';
var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
var android = /Android/.test(ua);
var alsApp = false;
try { alsApp = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) {}
var weg = $('[data-d-hy-weg]');
if (weg && !alsApp) {
  if (ios) { weg.textContent = 'So geht’s auf dem iPhone'; weg.setAttribute('href', '#anleitung'); }
  else if (!android) { weg.textContent = 'QR-Code fürs Handy'; weg.setAttribute('href', '#qr'); }
}
var qr = $('.ws-qr-abschnitt'); if (qr && !qr.id) qr.id = 'qr';
if (alsApp && weg) { weg.textContent = 'Fertig – die App läuft'; weg.removeAttribute('href'); weg.setAttribute('aria-disabled', 'true'); }
})();

/* ---------- Dein Gerät: eine Karte, die genau für diesen Browser sagt, was zu tun ist (05.12.2026, Vorschau Teil 3) ----------
   Erkennt: schon als App gestartet · Browser in Instagram/TikTok/Facebook/LinkedIn/Snapchat (dort geht es nicht) ·
   iPhone mit Safari / mit Chrome oder Edge / mit anderem Browser · Android · Computer. Zurück: diesen Block löschen. */
(function () {
  var text = document.querySelector('.hy-text');
  if (!text) return;
  var ua = navigator.userAgent || '';
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var standalone = false;
  try { standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) {}
  var inApp = /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /musical_ly|BytedanceWebview|TikTok/i.test(ua) ? 'TikTok'
    : /LinkedInApp/.test(ua) ? 'LinkedIn' : /Snapchat/.test(ua) ? 'Snapchat' : '';
  var URL_ = 'https://werkstudia.de/handy';
  var art, titel, satz, knoepfe = '';
  if (standalone) {
    art = 'fertig'; titel = 'Läuft schon als App.'; satz = 'Du hast Werkstudia auf deinem Startbildschirm. Hier ist nichts mehr zu tun.';
  } else if (inApp) {
    art = 'achtung'; titel = 'Du bist im Browser von ' + inApp + '.';
    satz = 'Dort lässt sich Werkstudia nicht aufs Handy legen. Öffne die Seite in ' + (ios ? 'Safari' : 'Chrome') + ': oben rechts auf die drei Punkte und „Im Browser öffnen“ – oder Link kopieren und dort einfügen.';
    knoepfe = (android ? '<a class="ws-btn ws-btn-primary" href="intent://werkstudia.de/handy#Intent;scheme=https;package=com.android.chrome;end">In Chrome öffnen</a>' : '') +
      '<button class="ws-btn ' + (android ? 'ws-btn-secondary' : 'ws-btn-primary') + '" type="button" data-hy-kopie>Link kopieren</button>';
  } else if (ios && /CriOS|EdgiOS/.test(ua)) {
    art = 'gut'; titel = 'Geht auch in ' + (/EdgiOS/.test(ua) ? 'Edge' : 'Chrome') + '.';
    satz = 'Tippe oben rechts in der Adresszeile auf das Teilen-Symbol, dann weiter ab Schritt 3. In Safari ist es einen Tipp kürzer.';
  } else if (ios && /FxiOS|OPiOS|DuckDuckGo/.test(ua)) {
    art = 'achtung'; titel = 'Am sichersten in Safari.';
    satz = 'Nicht jeder Browser auf dem iPhone bietet „Zum Home-Bildschirm“ an. Kopier den Link und öffne ihn in Safari.';
    knoepfe = '<button class="ws-btn ws-btn-primary" type="button" data-hy-kopie>Link kopieren</button>';
  } else if (ios) {
    art = 'gut'; titel = 'Du bist richtig: Safari.'; satz = 'Schritt 1 ist schon erledigt. Tippe unten auf das Teilen-Symbol, das Handy hier zeigt dir jeden weiteren Schritt.';
  } else if (android) {
    art = 'gut'; titel = 'Dein Handy kann das direkt.'; satz = 'Sobald Chrome es anbietet, erscheint oben „Jetzt installieren“. Ein Tipp, fertig. Sonst: Dreipunkt-Menü → „App installieren“.';
  } else {
    art = 'rechner'; titel = 'Du bist am Computer.'; satz = 'Werkstudia gehört aufs Handy. Halt die Handykamera auf den Code unten, du landest genau auf dieser Seite und siehst die Anleitung für dein Handy.';
  }
  var k = document.createElement('div');
  k.className = 'hy-dein-geraet hy-dg-' + art; k.setAttribute('role', 'status');
  k.innerHTML = '<span class="hy-dg-punkt" aria-hidden="true"></span><div><p class="hy-dg-titel">' + titel + '</p><p class="hy-dg-satz">' + satz + '</p>' +
    (knoepfe ? '<div class="hy-dg-knoepfe">' + knoepfe + '</div>' : '') + '</div>' +
    '';
  text.appendChild(k);
  var kb = k.querySelector('[data-hy-kopie]');
  if (kb) kb.addEventListener('click', function () {
    function ok() { kb.textContent = 'Kopiert ✓'; setTimeout(function () { kb.textContent = 'Link kopieren'; }, 2500); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(URL_).then(ok, function () { prompt('Link kopieren:', URL_); });
    else prompt('Link kopieren:', URL_);
  });
})();
