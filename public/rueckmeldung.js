/* ============================================================
   Werkstudia · Rückmeldung zu einer Bewerbung
   ------------------------------------------------------------
   Erreichbar über die drei Knöpfe in der Nachfassmail. Bewusst
   ohne Anmeldung: Wer im Postfach sitzt, soll mit einem Klick
   antworten können, statt sich erst einzuloggen.

   Die Kennung im Link kann genau eine Sache - den Stand DIESER
   einen Bewerbung setzen. Sonst nichts.
   ============================================================ */

(function () {

    var karte = document.getElementById('ws-rueckmeldung');
    if (!karte) return;

    function saubere(s) {
        var d = document.createElement('div');
        d.textContent = s == null ? '' : String(s);
        return d.innerHTML;
    }

    function zeigen(zeichen, titel, text, knopf) {
        karte.innerHTML =
            '<p class="ws-abmelden-zeichen">' + zeichen + '</p>' +
            '<h1>' + titel + '</h1>' +
            '<p>' + text + '</p>' +
            (knopf || '');
    }

    var such  = new URLSearchParams(location.search);
    var token = such.get('t');
    var stand = such.get('stand');

    var ERLAUBT = ['keine_antwort', 'absage', 'gespraech', 'zusage'];

    if (!token || ERLAUBT.indexOf(stand) < 0) {
        zeigen('🤔', 'Dieser Link ist unvollständig',
            'Öffne den Link aus deiner Mail noch einmal – oder trag den Stand direkt ' +
            'in deiner Bewerbungsübersicht ein.',
            '<a class="ws-btn ws-btn-primary" href="bewerbungen.html">Zu deinen Bewerbungen</a>');
        return;
    }

    var cfg = window.WERKSTUDIA_CONFIG;
    var c   = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey);

    c.rpc('bewerbung_stand_melden', { p_token: token, p_stand: stand }).then(function (res) {
        var d = res && res.data;

        if (res.error || !d || d.ok !== true) {
            zeigen('🤔', 'Das hat nicht geklappt',
                'Vielleicht wurde der Link schon benutzt oder die Bewerbung ist nicht mehr da. ' +
                'In deiner Übersicht kannst du den Stand jederzeit selbst setzen.',
                '<a class="ws-btn ws-btn-primary" href="bewerbungen.html">Zu deinen Bewerbungen</a>');
            return;
        }

        var wo = d.arbeitgeber ? ' bei ' + saubere(d.arbeitgeber) : '';

        if (stand === 'gespraech' || stand === 'zusage') {
            zeigen('🎉', stand === 'zusage' ? 'Glückwunsch!' : 'Stark.',
                (stand === 'zusage'
                    ? 'Du hast die Zusage' + wo + ' – wir haben das eingetragen. '
                    : 'Du bist' + wo + ' zum Gespräch eingeladen – eingetragen. ') +
                'In deiner Übersicht findest du eine Vorbereitung, die zu dieser Stelle passt.',
                '<a class="ws-btn ws-btn-primary" href="bewerbungen.html">Zu deinen Bewerbungen</a>');
            return;
        }

        if (stand === 'absage') {
            zeigen('💪', 'Eingetragen.',
                'Eine Absage' + wo + ' ist ärgerlich, aber sie sagt nichts über dich – ' +
                'oft entscheiden Kleinigkeiten. Wir merken uns das und halten deine ' +
                'Übersicht sauber, damit du siehst, wo es weitergeht.',
                '<a class="ws-btn ws-btn-primary" href="stellen.html">Passende Stellen ansehen</a>');
            return;
        }

        zeigen('👍', 'Danke dir.',
            'Wir haben notiert, dass noch keine Antwort da ist' + wo + '. ' +
            'Deine Bewerbung bleibt offen – und wenn es sinnvoll wird, melden wir uns wieder.',
            '<a class="ws-btn ws-btn-primary" href="bewerbungen.html">Zu deinen Bewerbungen</a>');

    }).catch(function () {
        zeigen('🤔', 'Das hat nicht geklappt',
            'Bitte versuch es später noch einmal oder trag den Stand in deiner Übersicht ein.',
            '<a class="ws-btn ws-btn-primary" href="bewerbungen.html">Zu deinen Bewerbungen</a>');
    });

})();
