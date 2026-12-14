/* ============================================================
   Werkstudia · Kalenderdatei bauen (iCalendar, .ics)
   ------------------------------------------------------------
   Eine einzige Fassung für zwei Stellen:
     - im Browser (Profil, „Als Datei laden“) über window.WSIcs
     - im kleinen Server (worker/index.js) für das Kalender-Abo
   Termine: [{ uid, art, datum 'JJJJ-MM-TT', uhrzeit 'HH:MM'?,
               text?, titel, arbeitgeber, job_id }]
   ============================================================ */

(function (g) {

    var ARTEN = {
        bewerbungsschluss: 'Bewerbungsschluss',
        gespraech: 'Gespräch',
        sonstiges: 'Termin',
        nachfassen: 'Nachfassen'
    };

    //  Text nach RFC 5545 schützen: Backslash, Komma, Semikolon, Zeilen.
    function schutz(s) {
        return String(s == null ? '' : s)
            .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,')
            .replace(/\r\n|\r|\n/g, '\\n');
    }

    //  Zeilen über 75 Byte umbrechen (Folgezeile beginnt mit Leerzeichen).
    function falten(zeile) {
        var aus = [], stueck = '', laenge = 0;
        for (var i = 0; i < zeile.length; i++) {
            var z = zeile[i];
            var code = zeile.charCodeAt(i);
            if (code >= 0xd800 && code <= 0xdbff && i + 1 < zeile.length) { z += zeile[++i]; }
            var b = encodeURIComponent(z).replace(/%[0-9A-F]{2}/gi, 'x').length;
            if (laenge + b > (aus.length ? 74 : 75)) { aus.push(stueck); stueck = ''; laenge = 0; }
            stueck += z; laenge += b;
        }
        aus.push(stueck);
        return aus.join('\r\n ');
    }

    function tag(iso) { return String(iso).slice(0, 10).replace(/-/g, ''); }

    function stempel(d) {
        return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    }

    function folgetag(iso) {
        var d = new Date(String(iso).slice(0, 10) + 'T12:00:00Z');
        d.setUTCDate(d.getUTCDate() + 1);
        return d.toISOString().slice(0, 10);
    }

    var ZEITZONE = [
        'BEGIN:VTIMEZONE', 'TZID:Europe/Berlin',
        'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST',
        'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
        'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET',
        'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
        'END:VTIMEZONE'
    ];

    function bauen(termine, optionen) {
        optionen = optionen || {};
        var jetzt = stempel(optionen.jetzt || new Date());
        var z = [
            'BEGIN:VCALENDAR', 'VERSION:2.0',
            'PRODID:-//Werkstudia//Fristen//DE',
            'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
            'X-WR-CALNAME:' + schutz(optionen.name || 'Werkstudia – Fristen'),
            'X-WR-TIMEZONE:Europe/Berlin',
            'REFRESH-INTERVAL;VALUE=DURATION:PT6H',
            'X-PUBLISHED-TTL:PT6H'
        ].concat(ZEITZONE);

        (termine || []).forEach(function (e) {
            if (!e || !/^\d{4}-\d{2}-\d{2}/.test(String(e.datum || ''))) return;
            var art = ARTEN[e.art] || 'Termin';
            var wo = [e.titel, e.arbeitgeber].filter(Boolean).join(' – ');
            var titel = art + (wo ? ': ' + wo : '');
            var text = [];
            if (e.art === 'nachfassen') text.push('Eine Woche nach deiner Bewerbung: kurz freundlich nachfragen. Einen Textvorschlag findest du bei Werkstudia.');
            if (e.text) text.push(e.text);
            text.push('https://werkstudia.de/bewerbungen');
            var zeit = /^(\d{2}):(\d{2})/.exec(String(e.uhrzeit || ''));

            z.push('BEGIN:VEVENT');
            z.push('UID:' + schutz(e.uid || (e.art + '-' + e.job_id + '-' + tag(e.datum))) + '@werkstudia.de');
            z.push('DTSTAMP:' + jetzt);
            if (zeit) {
                var start = tag(e.datum) + 'T' + zeit[1] + zeit[2] + '00';
                var h = Math.min(23, Number(zeit[1]) + 1);
                var ende = tag(e.datum) + 'T' + (h < 10 ? '0' : '') + h + zeit[2] + '00';
                z.push('DTSTART;TZID=Europe/Berlin:' + start);
                z.push('DTEND;TZID=Europe/Berlin:' + ende);
            } else {
                z.push('DTSTART;VALUE=DATE:' + tag(e.datum));
                z.push('DTEND;VALUE=DATE:' + tag(folgetag(e.datum)));
                z.push('TRANSP:TRANSPARENT');
            }
            z.push('SUMMARY:' + schutz(titel));
            z.push('DESCRIPTION:' + schutz(text.join('\n\n')));
            z.push('URL:https://werkstudia.de/bewerbungen');
            //  Erinnerung: am Vorabend um 18 Uhr (ganztägig) bzw. 2 Stunden vorher.
            z.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + schutz(titel),
                   'TRIGGER:' + (zeit ? '-PT2H' : '-PT6H'), 'END:VALARM');
            z.push('END:VEVENT');
        });

        z.push('END:VCALENDAR');
        return z.map(falten).join('\r\n') + '\r\n';
    }

    g.WSIcs = { bauen: bauen, ARTEN: ARTEN };

})(typeof globalThis !== 'undefined' ? globalThis : this);
