/* ======================================================================
   Werkstudia · Startwahl in der App (06.11.2026, Jan)
   Nach dem App-Intro (nur installierte App, einmal pro Sitzung) fragt
   eine kleine Karte: Dashboard oder Startseite? Angemeldet -> app.html,
   sonst Anmelden -> login.html. "Startseite" schliesst die Karte.
   Ausgeloest vom Ereignis "ws-intro-ende" (index.html / en.html).
   Vorschau: /#intro-vorschau (Intro + Wahl).
   Zurueck: Einbindung in index.html/en.html + diese Datei + Block
   "Startwahl" am Ende von design.css entfernen.
   ====================================================================== */
(function () {
    'use strict';
    window.addEventListener('ws-intro-ende', function () {
        if (document.querySelector('body > .d-wahl')) return;
        var en = (document.documentElement.lang || '').indexOf('en') === 0;
        var drin = false;
        try {
            var cfg = window.WERKSTUDIA_CONFIG || {};
            var ref = (cfg.supabaseUrl || 'https://YOUR-PROJECT-REF.supabase.co').replace(/^https?:\/\//, '').split('.')[0];
            drin = !!window.localStorage.getItem('sb-' + ref + '-auth-token');
        } catch (e) {}
        var T = en
            ? { frage: 'Where to?', dash: 'Dashboard', dashT: 'Your jobs & applications', login: 'Log in', loginT: 'Then straight to your dashboard', start: 'Homepage', startT: 'Browse Werkstudia' }
            : { frage: 'Wohin?', dash: 'Dashboard', dashT: 'Deine Stellen & Bewerbungen', login: 'Anmelden', loginT: 'Danach direkt ins Dashboard', start: 'Startseite', startT: 'Werkstudia entdecken' };
        var ziel = drin ? '/app.html' : '/login.html?weiter=app.html';
        var el = document.createElement('div');
        el.className = 'd-wahl';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-label', T.frage);
        el.innerHTML = '<div class="d-wahl-karte"><p class="d-wahl-frage">' + T.frage + '</p>'
            + '<a class="d-wahl-knopf d-wahl-haupt" href="' + ziel + '"><b>' + (drin ? T.dash : T.login) + '</b><span>' + (drin ? T.dashT : T.loginT) + '</span></a>'
            + '<button class="d-wahl-knopf" type="button"><b>' + T.start + '</b><span>' + T.startT + '</span></button></div>';
        document.body.appendChild(el);
        function zu() {
            el.classList.remove('ist-an');
            document.removeEventListener('keydown', taste);
            setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
        }
        function taste(e) { if (e.key === 'Escape') zu(); }
        document.addEventListener('keydown', taste);
        el.querySelector('button').addEventListener('click', zu);
        el.addEventListener('click', function (e) { if (e.target === el) zu(); });
        requestAnimationFrame(function () { requestAnimationFrame(function () {
            el.classList.add('ist-an');
        }); });
    });
})();
