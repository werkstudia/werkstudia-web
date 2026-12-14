/* ======================================================================
   Werkstudia · Push-Ziel abholen (11.12.2026)
   Tippt man auf eine Push, merkt sich sw.js das Ziel. Öffnet iOS die
   Home-Bildschirm-App trotzdem nur auf der Startseite, springt diese
   Datei zum gemerkten Ziel. Nur eigene Pfade, nur 2 Minuten lang, nur
   einmal (der Zettel wird sofort weggeworfen).
   ====================================================================== */
(function () {
  'use strict';
  if (!('caches' in window)) return;
  function abholen() {
    caches.open('ws-push-ziel').then(function (c) {
      return c.match('/__push-ziel').then(function (r) {
        if (!r) return;
        return r.json().then(function (d) {
          c.delete('/__push-ziel');
          var ziel = d && d.ziel;
          if (typeof ziel !== 'string' || ziel.charAt(0) !== '/' || ziel.charAt(1) === '/') return;
          if (Date.now() - (d.zeit || 0) > 120000) return;
          if (location.pathname + location.search === ziel) return;
          if (location.pathname.replace(/\.html$/, '') === ziel.split('?')[0].replace(/\.html$/, '')) return;
          location.replace(ziel);
        });
      });
    }).catch(function () {});
  }
  abholen();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) abholen(); });
})();
