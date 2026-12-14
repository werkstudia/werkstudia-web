/* ======================================================================
   Werkstudia · Vorab-App (04.11.2026)
   /stellen und /stelle sind fuer Besucher UND Angemeldete dieselbe
   Seite. Bisher zeigte die Seite zuerst die Besucher-Fassung (oeffent-
   licher Kopf, Startseiten-Look) und schaltete erst nach dem Laden von
   Profil, Unterlagen und Merkliste auf die App um - man sah das alte
   Design kurz aufblitzen und der Kopf sprang (Jan, 04.11.2026).

   Dieses Skript laeuft im <head>, bevor irgendetwas gezeichnet wird:
   Liegt eine Anmeldung im Browser (Supabase-Sitzung), bekommt <html>
   die Klasse "ws-vorab-app". design-app.css zeigt dann sofort die
   App-Leiste, blendet den oeffentlichen Kopf aus und deckt den Inhalt
   ab, bis stellen.js/stelle.js auf "angemeldet" umgeschaltet hat.
   Stellt sich heraus, dass doch niemand angemeldet ist, nehmen die
   Seiten-Skripte die Klasse wieder weg. Notbremse: nach 6 Sekunden
   faellt sie in jedem Fall weg.
   Zurueck: Datei-Einbindung in stellen.html/stelle.html entfernen.
   ====================================================================== */
(function () {
    try {
        var q = new URLSearchParams(location.search);
        if (q.get('ansicht') === 'gast') return;
        var app = window.navigator.standalone === true
            || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
        if (!app && window.sessionStorage.getItem('ws-besuchersicht') === 'ja') return;
        var cfg = window.WERKSTUDIA_CONFIG || {};
        var ref = (cfg.supabaseUrl || 'https://YOUR-PROJECT-REF.supabase.co').replace(/^https?:\/\//, '').split('.')[0];
        if (!window.localStorage.getItem('sb-' + ref + '-auth-token')) return;
        var h = document.documentElement;
        h.classList.add('ws-vorab-app');
        setTimeout(function () { h.classList.remove('ws-vorab-app'); }, 6000);
    } catch (e) { /* ohne Speicherzugriff: wie bisher */ }
})();
