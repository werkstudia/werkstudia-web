/* ============================================================
   Werkstudia · Abmeldung von den Stellen-Mails
   ------------------------------------------------------------
   Erreichbar ueber den Link am Ende jeder Mail. Bewusst ohne
   Anmeldung: niemand soll sich erst einloggen muessen, um Ruhe
   zu bekommen. Der Link enthaelt nur eine Zufallskennung, die
   ausser dem Abschalten nichts kann.
   ============================================================ */

(function () {

    var karte = document.getElementById('ws-abmelden');

    function zeigen(zeichen, titel, text, knopf) {
        karte.innerHTML =
            '<p class="ws-abmelden-zeichen">' + zeichen + '</p>' +
            '<h1>' + titel + '</h1>' +
            '<p>' + text + '</p>' +
            (knopf || '');
    }

    var such  = new URLSearchParams(location.search);
    var token = such.get('t');
    var wache = such.get('wache');

    /*  Zweiter Weg: der Link aus der Arbeitgeber-Alarm-Mail. Er beendet
        alle Beobachtungen auf einmal - einzeln abwaehlen geht im Profil.  */
    if (wache) {
        var c2 = window.supabase.createClient(
            window.WERKSTUDIA_CONFIG.supabaseUrl, window.WERKSTUDIA_CONFIG.supabaseKey);
        c2.rpc('arbeitgeber_wache_abmelden', { p_token: wache }).then(function (res) {
            if (res.error || !res.data || res.data.ok !== true) {
                zeigen('🤔', 'Das hat nicht geklappt',
                    'Vielleicht war der Link schon einmal benutzt. In deinem Profil kannst du ' +
                    'die beobachteten Arbeitgeber jederzeit selbst abwählen.',
                    '<a class="ws-btn ws-btn-primary" href="profil.html">Zum Profil</a>');
                return;
            }
            zeigen('👍', 'Erledigt',
                'Du beobachtest keine Arbeitgeber mehr und bekommst dazu keine Mails. ' +
                'Dein Konto und deine Bewerbungen bleiben unverändert – beobachten kannst du ' +
                'jederzeit wieder, direkt auf einer Stelle.',
                '<a class="ws-btn ws-btn-primary" href="stellen.html">Stellen ansehen</a>');
        }).catch(function () {
            zeigen('🤔', 'Das hat nicht geklappt',
                'Bitte versuch es später noch einmal oder wähle die Arbeitgeber in deinem Profil ab.',
                '<a class="ws-btn ws-btn-primary" href="profil.html">Zum Profil</a>');
        });
        return;
    }

    if (!token) {
        zeigen('🤔', 'Dieser Link ist unvollständig',
            'Öffne den Link aus deiner Mail noch einmal – oder ändere die Einstellung direkt in deinem Profil.',
            '<a class="ws-btn ws-btn-primary" href="profil.html">Zum Profil</a>');
        return;
    }

    var cfg = window.WERKSTUDIA_CONFIG;
    var c   = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey);

    c.rpc('benachrichtigung_abmelden', { p_token: token }).then(function (res) {
        if (res.error || !res.data || res.data.ok !== true) {
            zeigen('🤔', 'Das hat nicht geklappt',
                'Vielleicht war der Link schon einmal benutzt. In deinem Profil kannst du ' +
                'die Benachrichtigungen jederzeit selbst abschalten.',
                '<a class="ws-btn ws-btn-primary" href="profil.html">Zum Profil</a>');
            return;
        }

        zeigen('👍', 'Erledigt',
            'Wir schicken dir keine Mails mehr über neue Stellen. ' +
            'Dein Konto und deine Bewerbungsübersicht bleiben unverändert – ' +
            'neue Stellen findest du weiterhin in deinem Dashboard.',
            '<a class="ws-btn ws-btn-primary" href="app.html">Zu deinem Dashboard</a>');
    }).catch(function () {
        zeigen('🤔', 'Das hat nicht geklappt',
            'Bitte versuch es später noch einmal oder schalte die Benachrichtigungen in deinem Profil ab.',
            '<a class="ws-btn ws-btn-primary" href="profil.html">Zum Profil</a>');
    });

})();
