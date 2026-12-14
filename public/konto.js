/* ============================================================
   Werkstudia · Angemeldeter Bereich
   ------------------------------------------------------------
   Gemeinsame Teile aller Arbeitsseiten: Leiste, Abmelden,
   Zahlen und die Tabelle mit dem, was der Nutzer bisher getan
   hat. Damit steht dieselbe Logik nicht viermal herum.
   ============================================================ */

window.WSKonto = (function () {

    var t = function (wert) {
        return String(wert == null ? '' : wert)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };

    /* ---------- Statusnamen ----------
       Der Nutzer soll lesen, wo er steht - nicht, wie wir es
       in der Datenbank nennen. */

    var STATUS = {
        weiterleitung:   { text: 'Offene Frage',   klasse: 'unklar' },
        gemerkt:         { text: 'Gemerkt',        klasse: 'gemerkt' },
        beworben:        { text: 'Beworben',       klasse: 'beworben' },
        nachgefasst:     { text: 'Nachgefasst',    klasse: 'nachgefasst' },
        gespraech:       { text: 'Im Gespräch',    klasse: 'gespraech' },
        zusage:          { text: 'Zusage',         klasse: 'zusage' },
        absage:          { text: 'Absage',         klasse: 'absage' },
        zurueckgezogen:  { text: 'Zurückgezogen',  klasse: 'zurueckgezogen' }
    };

    /*  Was der Nutzer als Nächstes tun kann.
        ------------------------------------------------------------
        Hier stand lange genau ein Schritt je Zeile. Das war als
        Klarheit gedacht, war aber falsch: Nicht jeder Arbeitgeber
        laesst sich so lange Zeit, dass erst nachgefasst werden muss.
        Wer nach der Bewerbung direkt eingeladen wird, konnte das
        nicht eintragen, ohne ein Nachfassen zu behaupten, das es
        nie gab.

        Deshalb stehen jetzt die Schritte da, die wirklich moeglich
        sind - hoechstens zwei, damit es eine Wahl bleibt und keine
        Liste. Die Reihenfolge ist die wahrscheinlichere zuerst.
        Geaendert am 10.10.2026. */
    var NAECHSTE_SCHRITTE = {
        gemerkt:        [{ ziel: 'beworben',    text: 'Beworben' }],
        beworben:       [{ ziel: 'nachgefasst', text: 'Nachgefasst' },
                         { ziel: 'gespraech',   text: 'Gespräch' }],
        nachgefasst:    [{ ziel: 'gespraech',   text: 'Gespräch' }],
        gespraech:      [{ ziel: 'zusage',      text: 'Zusage' }],
        //  Ein Fehlklick auf "Absage" darf keine Sackgasse sein.
        absage:         [{ ziel: 'beworben',    text: 'Wieder öffnen', still: true }],
        zurueckgezogen: [{ ziel: 'beworben',    text: 'Wieder öffnen', still: true }]
    };

    /*  Eine Absage ist kein naechster Schritt, sondern ein Ausgang.
        Sie stand bisher nirgends in der Uebersicht: eintragen liess
        sie sich nur ueber den Link in der Nachfass-Mail, obwohl der
        Filter oben einen Knopf dafuer hat. Jetzt steht sie in der
        Zeile - zurueckhaltender als die Schritte nach vorn und nur
        dort, wo eine Bewerbung wirklich laeuft. */
    var ABSAGE_MOEGLICH = ['beworben', 'nachgefasst', 'gespraech'];

    /* ---------- Der Rat danach (Pro) ----------
       Den Status setzt jeder selbst - das sind seine Daten.
       Was daraus folgt, wann ein Nachfassen faellig ist und wie
       man es formuliert, gehoert zu Pro. Free sieht, DASS ein
       Schritt ansteht, nicht welcher.

       Der Rat kommt aus dem Status und den vergangenen Tagen.
       Keine Wahrsagerei, keine Prozentzahlen - nur das, was in
       einer Bewerbung ueblich und hoeflich ist. */

    function tageSeit(wert) {
        if (!wert) return null;
        var d = new Date(wert);
        if (isNaN(d)) return null;
        return Math.floor((Date.now() - d.getTime()) / 86400000);
    }

    function rat(e) {
        var tage = tageSeit(e.nachgefasst_am || e.seit);
        var firma = e.arbeitgeber || 'dem Arbeitgeber';

        if (e.status === 'beworben') {
            if (tage === null || tage < 7) return null;
            if (tage < 21) return {
                dringend: true,
                titel: 'Jetzt nachfassen',
                text:  'Deine Bewerbung liegt seit ' + tage + ' Tagen bei ' + firma + '. ' +
                       'Nach einer Woche ohne Antwort ist eine kurze Nachfrage üblich – ' +
                       'sie wirkt interessiert, nicht ungeduldig.',
                wortlaut: 'Sehr geehrte Damen und Herren, am ' + datumKurz(e.seit) +
                       ' habe ich mich bei Ihnen als Werkstudent beworben. ' +
                       'Ich wollte kurz nachfragen, ob meine Unterlagen angekommen sind ' +
                       'und wie der Stand des Verfahrens ist. Über eine kurze Rückmeldung ' +
                       'würde ich mich freuen.'
            };
            return {
                dringend: false,
                titel: 'Abhaken oder ein letztes Mal fragen',
                text:  'Seit ' + tage + ' Tagen keine Antwort von ' + firma + '. ' +
                       'Eine zweite Nachfrage ist erlaubt, führt aber selten noch zum Ziel. ' +
                       'Setz die Stelle auf „Zurückgezogen“ und steck die Zeit in eine neue Bewerbung.'
            };
        }

        if (e.status === 'nachgefasst') {
            if (tage === null || tage < 10) return null;
            return {
                dringend: false,
                titel: 'Es bleibt still',
                text:  'Du hast vor ' + tage + ' Tagen nachgefasst und nichts gehört. ' +
                       'Das ist bei ' + firma + ' vermutlich eine stille Absage. ' +
                       'Halte den Platz in deiner Liste nicht länger frei.'
            };
        }

        if (e.status === 'gespraech') {
            if (tage === null || tage < 5) return null;
            return {
                dringend: true,
                titel: 'Nach dem Gespräch nachhaken',
                text:  'Das Gespräch bei ' + firma + ' ist ' + tage + ' Tage her. ' +
                       'Wenn im Gespräch kein Termin genannt wurde, darfst du jetzt fragen, ' +
                       'wann du mit einer Entscheidung rechnen kannst.'
            };
        }

        if (e.status === 'gemerkt') {
            if (tage === null || tage < 14) return null;
            return {
                dringend: false,
                titel: 'Merken oder loslassen',
                text:  'Diese Stelle liegt seit ' + tage + ' Tagen in deiner Merkliste. ' +
                       'Bewirb dich oder nimm sie raus – eine lange Merkliste hilft niemandem.'
            };
        }

        return null;
    }

    /*  Alle Eintraege, zu denen es gerade etwas zu raten gibt. */
    function raete(eintraege) {
        return (eintraege || []).map(function (e) {
            var r = rat(e);
            return r ? { e: e, r: r } : null;
        }).filter(Boolean).sort(function (a, b) {
            return (b.r.dringend ? 1 : 0) - (a.r.dringend ? 1 : 0);
        });
    }

    function statusPille(status) {
        var s = STATUS[status] || { text: status, klasse: 'gemerkt' };
        return '<span class="ws-status ws-status-' + s.klasse + '">' + t(s.text) + '</span>';
    }

    function datumKurz(wert) {
        if (!wert) return '';
        var d = new Date(wert);
        if (isNaN(d)) return '';
        return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
    }

    function heute() { return new Date().toISOString().slice(0, 10); }

    /* ---------- Daten holen ---------- */

    async function zahlen() {
        var c = WS.db();
        if (!c) return null;
        var res = await c.rpc('meine_zahlen');
        if (res.error) return null;
        if (res.data && res.data.stufe) stufeSetzen(res.data.stufe);
        return res.data;
    }

    async function aktivitaeten() {
        await stufeLaden();
        var c = WS.db();
        if (!c) return [];
        var res = await c.rpc('meine_aktivitaeten');
        var liste = res.error ? [] : (res.data || []);

        //  Fristen (Pro, seit 10.10.2026) kommen aus einer eigenen
        //  Abfrage und werden hier an die Eintraege gehaengt.
        FRISTEN = {};
        if (istPro() && liste.length) {
            try {
                var f = await c.rpc('meine_fristen');
                (f.error ? [] : (f.data || [])).forEach(function (x) { FRISTEN[x.job_id] = x; });
            } catch (e) { /* ohne Fristen geht es auch */ }
        }
        liste.forEach(function (e) { e.frist = FRISTEN[e.job_id] || null; });
        return liste;
    }

    var FRISTEN = {};
    var FRIST_ARTEN = [
        { wert: 'bewerbungsschluss', text: 'Bewerbungsschluss' },
        { wert: 'gespraech',         text: 'Gespräch' },
        { wert: 'sonstiges',         text: 'Anderer Termin' }
    ];

    function fristText(f) {
        if (!f) return '';
        var art = (FRIST_ARTEN.filter(function (a) { return a.wert === f.art; })[0] || {}).text || 'Termin';
        var d = new Date(f.datum + 'T12:00:00');
        var tag = d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
        var bis = Math.round((new Date(f.datum + 'T00:00:00') - new Date(heute() + 'T00:00:00')) / 86400000);
        var wann = bis === 0 ? 'heute' : (bis === 1 ? 'morgen' : tag);
        return art + ' ' + wann + (f.uhrzeit ? ', ' + f.uhrzeit + ' Uhr' : '');
    }

    /* ---------- Der Klang bei einer Zusage ----------
       Kein Startton beim Oeffnen der App: Apple spielt dort ohnehin
       nichts ab, weil ohne vorherige Beruehrung kein Ton erlaubt ist -
       und in der Vorlesung waere er peinlich statt einpraegsam.

       Hier dagegen stimmt alles: Es gibt eine Beruehrung, es gibt
       einen Grund zur Freude, und es stoert niemanden. Zwei Toene,
       eine Quinte aufwaerts - im Programm erzeugt, keine Tondatei,
       damit sich die Frage nach Rechten gar nicht erst stellt.

       Der Tonkanal wird bei der ERSTEN Beruehrung der Seite
       geoeffnet, nicht erst beim Abspielen. Grund: Zwischen dem
       Klick und der Bestaetigung der Datenbank liegt eine Wartezeit,
       und danach gilt die Beruehrung auf dem iPhone als abgelaufen.  */

    var tonKanal = null;

    function tonVorbereiten() {
        if (tonKanal) return;
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try {
            tonKanal = new AC();
            if (tonKanal.state === 'suspended') tonKanal.resume();
        } catch (e) { tonKanal = null; }
    }

    ['pointerdown', 'touchstart', 'keydown'].forEach(function (a) {
        document.addEventListener(a, tonVorbereiten, { once: true, passive: true });
    });

    function tonAus() {
        try { return window.localStorage.getItem('ws-ton') === 'aus'; }
        catch (e) { return false; }
    }

    function erfolgsklang() {
        if (tonAus() || !tonKanal) return;
        try {
            if (tonKanal.state === 'suspended') tonKanal.resume();
            var jetzt = tonKanal.currentTime;
            var summe = tonKanal.createGain();
            summe.gain.value = 0.9;
            summe.connect(tonKanal.destination);

            //  E5 und darueber B5 - freundlich, kurz, nicht albern.
            [[659.25, 0, 0.26], [987.77, 0.10, 0.34]].forEach(function (n) {
                var ton    = tonKanal.createOscillator();
                var huelle = tonKanal.createGain();
                ton.type = 'sine';
                ton.frequency.value = n[0];
                var start = jetzt + n[1];
                huelle.gain.setValueAtTime(0.0001, start);
                huelle.gain.exponentialRampToValueAtTime(0.16, start + 0.012);
                huelle.gain.exponentialRampToValueAtTime(0.0001, start + n[2]);
                ton.connect(huelle); huelle.connect(summe);
                ton.start(start); ton.stop(start + n[2] + 0.05);
            });
        } catch (e) { /* ein fehlender Ton ist kein Grund fuer eine Fehlermeldung */ }
    }

    async function statusSetzen(jobId, neuerStatus) {
        var c = WS.db();
        var u = await WS.nutzer();
        if (!c || !u) throw new Error('Nicht angemeldet.');

        var daten = { profil_id: u.id, job_id: jobId, status: neuerStatus };
        if (neuerStatus === 'nachgefasst') daten.nachgefasst_am = new Date().toISOString();

        var res = await c.from('bewerbung').upsert(daten, { onConflict: 'profil_id,job_id' });
        if (res.error) throw new Error(res.error.message);

        // Aus der Merkliste nehmen - sie ist jetzt eine Bewerbung
        if (neuerStatus !== 'gemerkt') {
            await c.from('merkliste').delete().eq('profil_id', u.id).eq('job_id', jobId);
        }

        //  Die geaenderte Zeile wird beim naechsten Zeichnen der
        //  Tabelle wiedergefunden und dort markiert.
        zeileMerken(jobId, neuerStatus);

        //  Erst wenn gespeichert ist, darf gefeiert werden.
        if (neuerStatus === 'zusage') { erfolgsklang(); zusageMoment(jobId); }

        //  Wer sich gerade beworben hat, kann in einer Woche eine
        //  Erinnerung ans Nachfassen gebrauchen. Genau jetzt ist der
        //  Moment, in dem die Frage danach Sinn ergibt - nicht beim
        //  ersten Besuch. WSPush entscheidet selbst, ob gefragt
        //  werden darf; gibt es die Datei auf dieser Seite nicht,
        //  passiert einfach nichts.
        if (neuerStatus === 'beworben' && window.WSPush) {
            setTimeout(function () { WSPush.frageEinblenden('bewerbung'); }, 1200);
        }
    }

    async function entfernen(jobId) {
        var c = WS.db();
        var u = await WS.nutzer();
        if (!c || !u) return;
        await c.from('merkliste').delete().eq('profil_id', u.id).eq('job_id', jobId);
        await c.from('bewerbung').delete().eq('profil_id', u.id).eq('job_id', jobId);
    }

    /* ---------- Der Statuswechsel wird sichtbar ----------
       Bisher wurde beim Weiterschieben eines Status die ganze
       Tabelle neu geschrieben. Die geaenderte Zeile war danach
       eine andere Zeile - ohne jede Verbindung zu der, die man
       gerade angeklickt hat. Sichtbar passierte nichts.

       Jetzt merkt sich statusSetzen die Stelle. Beim naechsten
       Zeichnen der Tabelle wird sie an ihrer Kennung
       wiedergefunden und einmalig markiert. Findet sie sich
       nicht wieder - weil ein Filter sie aus der Ansicht nimmt -
       merkt sich das die Seite und zeigt, wohin sie gegangen ist.
       Gebaut am 10.10.2026.
       ---------------------------------------------------------- */

    var GERADE = null;       //  { jobId, status } des letzten Wechsels
    var GERADE_DA = false;   //  stand die Zeile danach noch in der Liste?

    function statusText(status) {
        return (STATUS[status] || {}).text || status;
    }

    function gerade() { return GERADE; }
    function geradeDa() { return GERADE_DA; }

    function zeileMerken(jobId, neuerStatus) {
        GERADE = { jobId: String(jobId), status: neuerStatus };
    }

    /*  Wird von tabelle() aufgerufen, direkt nachdem die Zeilen
        stehen. Die Markierung nimmt sich nach zwei Sekunden selbst
        zurueck; sie veraendert nur Farbe und Deckkraft, nie den
        Platz - sonst springt die Tabelle.  */
    function zeileZeigen(ziel) {
        var wechsel = GERADE;
        GERADE = null;
        GERADE_DA = false;
        if (!wechsel || !ziel) return;

        var reihe = ziel.querySelector('tr[data-job="' + wechsel.jobId.replace(/"/g, '') + '"]');
        if (!reihe) return;

        GERADE_DA = true;
        reihe.classList.add('ws-t-frisch');
        //  Eine Zusage leuchtet warm, ein Ende ruhig und grau - das
        //  gleiche helle Blau fuer beides waere unehrlich.
        if (wechsel.status === 'zusage') reihe.classList.add('ws-t-frisch-gut');
        else if (wechsel.status === 'absage' || wechsel.status === 'zurueckgezogen') {
            reihe.classList.add('ws-t-frisch-still');
        }
        window.setTimeout(function () {
            reihe.classList.remove('ws-t-frisch');
            reihe.classList.remove('ws-t-frisch-gut');
            reihe.classList.remove('ws-t-frisch-still');
        }, 2400);
    }

    /*  Der eine Augenblick, auf den die ganze Liste hinarbeitet.
        Eine Zusage ist selten - sie darf fuer zwei Sekunden die
        Seite haben. Dieselbe Sprache wie der Startbildschirm der
        App: eine Bewegung, ruhig, von selbst wieder weg. Ein Klick
        oder Escape beendet sie sofort.  */
    function zusageMoment(jobId) {
        try {
            var reihe = document.querySelector('tr[data-job="' + String(jobId).replace(/"/g, '') + '"]');
            var titelEl = reihe ? reihe.querySelector('.ws-t-titel') : null;
            var firmaEl = reihe ? reihe.querySelector('.ws-t-firma') : null;
            var titel = titelEl ? titelEl.textContent.trim() : '';
            var firma = firmaEl ? firmaEl.textContent.split(' \u00b7 ')[0].trim() : '';

            var platz = document.createElement('div');
            platz.className = 'ws-zusage';
            platz.setAttribute('role', 'status');
            platz.setAttribute('aria-live', 'polite');
            platz.innerHTML =
                '<div class="ws-zusage-satz">' +
                    '<span class="ws-zusage-kranz" aria-hidden="true">\u2713</span>' +
                    '<p class="ws-zusage-wort">Zusage</p>' +
                    '<p class="ws-zusage-stelle"></p>' +
                    '<p class="ws-zusage-firma"></p>' +
                '</div>';
            platz.querySelector('.ws-zusage-stelle').textContent = titel;
            platz.querySelector('.ws-zusage-firma').textContent = firma;
            document.body.appendChild(platz);

            window.requestAnimationFrame(function () { platz.classList.add('ist-an'); });

            var weg = function () {
                if (!platz.parentNode) return;
                platz.classList.remove('ist-an');
                platz.classList.add('ist-weg');
                document.removeEventListener('keydown', taste);
                window.setTimeout(function () {
                    if (platz.parentNode) platz.parentNode.removeChild(platz);
                }, 600);
            };
            var taste = function (ev) { if (ev.key === 'Escape') weg(); };

            platz.addEventListener('click', weg);
            document.addEventListener('keydown', taste);
            window.setTimeout(weg, 2300);
        } catch (e) { /*  ein ausgefallener Augenblick ist kein Fehler  */ }
    }

    /* ---------- Tabelle zeichnen ---------- */

    function zeile(e) {
        // Die Faelligkeits-Marke ist bereits ein Rat. Sie gehoert zu Pro.
        var faellig = istPro() && e.status === 'beworben'
                   && e.erinnerung_am && e.erinnerung_am <= heute();
        var schritte = NAECHSTE_SCHRITTE[e.status] || [];
        var offen   = e.status === 'weiterleitung';

        var titel = e.stelle_aktiv
            ? '<a class="ws-t-titel" href="stelle.html?id=' + t(e.job_id) + '">' + t(e.titel) + '</a>'
            : '<span class="ws-t-titel ws-t-weg">' + t(e.titel) + '</span>';

        // data-feld traegt am Handy die Spaltenueberschrift, weil die
        // Tabelle dort zu Karten wird - eine Tabelle mit fuenf Spalten
        // ist auf 400 Pixeln nicht lesbar.
        return '<tr data-job="' + t(e.job_id) + '"' +
            (offen ? ' class="ws-t-offen" data-frage="1" tabindex="0"' : '') + '>' +
            '<td data-feld="Stelle">' + titel +
                '<span class="ws-t-firma">' + t(e.arbeitgeber || 'Arbeitgeber nicht genannt') +
                (e.ort ? ' · ' + t(e.ort) : '') +
                (e.stelle_aktiv ? '' : ' · nicht mehr ausgeschrieben') + '</span>' +
                (e.notiz ? '<span class="ws-t-notiz">📝 ' + t(e.notiz) + '</span>' : '') + '</td>' +
            '<td data-feld="Bereich">' + (e.kategorie ? t(e.kategorie) : '<span class="ws-t-weg">ohne Bereich</span>') + '</td>' +
            '<td data-feld="Status">' + statusPille(e.status) +
                (faellig ? '<div class="ws-faellig" style="margin-top:7px">⏰ Nachfassen fällig</div>' : '') +
                (e.frist ? '<div class="ws-frist-marke" style="margin-top:7px">📅 ' + t(fristText(e.frist)) + '</div>' : '') +
                (offen ? '<div class="ws-t-offen-text">Hast du dich beworben?</div>' : '') +
            '</td>' +
            '<td data-feld="Seit">' + datumKurz(e.seit) + '</td>' +
            '<td data-feld="Nächster Schritt" class="ws-t-knoepfe">' +
                (offen
                    ? '<button class="ws-t-aktion ws-t-aktion-frage" type="button" data-frage="1">Beantworten</button> '
                    : '') +
                //  Nur im Gespraech: dort und nur dort braucht man eine
                //  Antwort auf die Einladung.
                (e.status === 'gespraech'
                    ? '<button class="ws-t-aktion ws-t-aktion-gespraech" type="button" data-gespraech="1" ' +
                          'title="Termin in den Kalender, Fragen, Checkliste">Gespräch vorbereiten</button> '
                    : '') +
                (e.status === 'gespraech'
                    ? '<button class="ws-t-aktion" type="button" data-einladung="1" ' +
                          'title="Antwort auf die Einladung">✉︎ Antwort' +
                          (istPro() ? '' : ' <span class="ws-pro-mini">Pro</span>') + '</button> '
                    : '') +
                //  Frist (Pro): nur solange noch etwas ansteht.
                (['zusage', 'absage'].indexOf(e.status) < 0 && e.stelle_aktiv !== false || e.frist
                    ? '<button class="ws-t-aktion" type="button" data-frist="1" ' +
                          'title="' + (e.frist ? 'Frist ändern' : 'Frist eintragen') + '">📅' +
                          (istPro() ? '' : ' <span class="ws-pro-mini">Pro</span>') + '</button> '
                    : '') +
                '<button class="ws-t-aktion" type="button" data-notiz="1" ' +
                    'title="' + (e.notiz ? 'Notiz ändern' : 'Notiz schreiben') + '">' +
                    (e.notiz ? '📝' : '✎') +
                    (istPro() ? '' : ' <span class="ws-pro-mini">Pro</span>') + '</button> ' +
                schritte.map(function (s) {
                    return '<button class="ws-t-aktion' + (s.still ? ' ws-t-aktion-ende' : '') +
                           '" type="button" data-weiter="' + t(s.ziel) + '">' +
                           (s.still ? '' : '→ ') + t(s.text) + '</button> ';
                }).join('') +
                (ABSAGE_MOEGLICH.indexOf(e.status) >= 0
                    ? '<button class="ws-t-aktion ws-t-aktion-ende" type="button" ' +
                          'data-weiter="absage" title="Absage eintragen">Absage</button> '
                    : '') +
                '<button class="ws-t-aktion" type="button" data-weg="1" title="Aus deiner Liste entfernen">✕</button>' +
            '</td>' +
        '</tr>';
    }

    /*  ziel      = Element, in das die Tabelle kommt
        eintraege = Ergebnis von aktivitaeten()
        leerText  = was dasteht, wenn noch nichts da ist        */
    function tabelle(ziel, eintraege, leerHtml) {
        if (!eintraege.length) { ziel.innerHTML = leerHtml; zeileZeigen(ziel); return; }

        ziel.innerHTML =
            '<div class="ws-tabelle"><table>' +
            '<thead><tr>' +
                '<th>Stelle</th><th>Bereich</th><th>Status</th><th>Seit</th>' +
                '<th style="text-align:right">Nächster Schritt</th>' +
            '</tr></thead><tbody>' +
            eintraege.map(zeile).join('') +
            '</tbody></table></div>';

        //  Die Zeile, die sich gerade geaendert hat, wiederfinden.
        zeileZeigen(ziel);
    }

    /* ---------- Free und Pro ----------
       Die Stufe kommt aus der Datenbank und wird auch dort
       geprueft. Was hier steht, ist nur die Anzeige: Ein Nutzer,
       der diese Zeilen manipuliert, sieht zwar den Knopf - die
       Datenbank laesst ihn trotzdem nicht durch. */

    var STUFE = 'free';
    var STUFE_LAEUFT = null;

    function istPro() { return STUFE === 'pro'; }

    /*  Die Stufe wird genau einmal geholt und gemerkt. Jede Seite
        darf danach fragen, ohne dass daraus fuenf Anfragen werden. */
    function stufeLaden() {
        if (STUFE_LAEUFT) return STUFE_LAEUFT;
        STUFE_LAEUFT = (async function () {
            try {
                var u = window.WS ? await WS.nutzer() : null;
                if (!u) { stufeSetzen('free'); return 'free'; }
                var c = WS.db();
                var res = await c.rpc('meine_stufe');
                if (!res.error && res.data && res.data.stufe) stufeSetzen(res.data.stufe);
            } catch (e) { stufeSetzen('free'); }
            return STUFE;
        })();
        return STUFE_LAEUFT;
    }

    /*  Einladungen im Profil (neue Regel, Jan 28.11.2026 spät):
        Eine Einladung zählt, wenn die Person ab 25.01.2027 ein Konto mit
        derselben Mail anlegt und ihr Profil fertig hat. 3 fertige Profile
        bis 28.02.2027 = 1 Monat Pro, die DATENBANK bucht ihn automatisch
        (kein Code, nichts einzulösen). Hier wird nur der Stand gezeigt:
        meine_einladungen() aus intern/datenbank/2026-11-28-einladen-profil-fertig.sql.
        Fehlt die Funktion, bleibt der Kasten bei seinem festen Text.
        Prüfen ohne Datenbank: profil?einladen=ef[g|a|p] (Ziffern =
        eingeladen/fertig; g = gebucht sofort, p = nach Pass, a = nach Abo).  */
    function einladenDatum(iso) {
        return new Date(iso + 'T12:00:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    function einladenHtml(g) {
        var heute = new Date().toISOString().slice(0, 10);
        var n = Math.max(0, Math.min(3, g.fertig | 0)), b = '', html = '';
        for (var i = 0; i < 3; i++) b += '<i' + (i < n ? ' class="an"' : '') + '></i>';
        if (g.gebucht && g.art === 'nach_abo') {
            html = g.pro_von
                ? '<p class="ws-geschenk-laeuft"><b>Dein geschenkter Pro-Monat kommt nach deinem bezahlten Monat:</b> vom ' +
                  t(einladenDatum(g.pro_von)) + ' bis ' + t(einladenDatum(g.pro_bis)) + ' wird nichts abgebucht.</p>'
                : '<p class="ws-geschenk-laeuft"><b>Dein geschenkter Pro-Monat kommt nach deinem bezahlten Monat:</b> ' +
                  'Die nächste Abbuchung danach entfällt einmal. Das genaue Datum steht hier, sobald dein laufender Monat bezahlt ist.</p>';
        } else if (g.gebucht && g.pro_bis && g.pro_bis >= heute && (g.art === 'sofort' || g.art === 'nach_pass')) {
            html = '<p class="ws-geschenk-laeuft"><b>' + (g.art === 'nach_pass' && g.pro_von > heute
                    ? 'Dein geschenkter Pro-Monat schließt an deinen Pass an: ' + t(einladenDatum(g.pro_von)) + ' bis ' + t(einladenDatum(g.pro_bis)) + '.'
                    : 'Dein geschenkter Pro-Monat läuft bis ' + t(einladenDatum(g.pro_bis)) + '.') +
                '</b> Danach endet er von selbst – kein Abo, nichts zu kündigen.</p>';
        } else if (g.gebucht) {
            html = '<p class="ws-geschenk-laeuft"><b>Dein geschenkter Pro-Monat ist gebucht.</b></p>';
        }
        html += '<p class="ws-geschenk-zahl"><span class="ws-geschenk-bloecke" aria-hidden="true">' + b + '</span>' +
            '<span>' + (g.eingeladen | 0) + ' eingeladen · ' + n + ' von 3 Profilen fertig' + (n >= 3 ? ' – geschafft.' : '') + '</span></p>';
        if (n >= 3 && !g.gebucht && !g.mein_profil_fertig) {
            html += '<p class="ws-geschenk-dein">Füll dein eigenes Profil fertig aus – dann wird dein Pro-Monat sofort gebucht.</p>';
        } else if (n < 3 && g.stand_code) {
            html += '<p class="ws-geschenk-dein">Deinen Einladelink findest du auf <a href="/warteliste?stand=' +
                encodeURIComponent(g.stand_code) + '">deiner Stand-Seite</a>. Zählen können Profile, die bis 28. Februar 2027 fertig sind.</p>';
        }
        return html;
    }
    async function einladenStand() {
        var block = document.getElementById('ws-geschenk-block');
        if (!block || block.dataset.stand) return;
        block.dataset.stand = '1';
        var g = null;
        var probe = /[?&]einladen=(\d)(\d)([gap]?)(?:&|$)/.exec(location.search);
        if (probe) {
            var heute = new Date(), iso = function (d) { return d.toISOString().slice(0, 10); };
            var inMonat = new Date(heute.getTime() + 30 * 864e5), inZwei = new Date(heute.getTime() + 60 * 864e5);
            g = { ok: true, auf_warteliste: true, stand_code: 'a1b2c3d4', eingeladen: +probe[1], fertig: +probe[2],
                  mein_profil_fertig: true, gebucht: !!probe[3], art: { g: 'sofort', p: 'nach_pass', a: 'nach_abo' }[probe[3]] || null,
                  pro_von: probe[3] === 'g' ? iso(heute) : probe[3] ? iso(inMonat) : null,
                  pro_bis: probe[3] === 'g' ? iso(inMonat) : probe[3] ? iso(inZwei) : null };
        } else {
            try {
                if (!window.WS) return;
                var u = await WS.nutzer();
                if (!u) return;
                var r = await WS.db().rpc('meine_einladungen');
                if (r.error || !r.data || !r.data.ok) return;
                g = r.data;
            } catch (e) { return; }
        }
        if (!g || (!g.auf_warteliste && !g.gebucht)) return;
        var k = document.createElement('div');
        k.className = 'ws-geschenk-stand';
        k.innerHTML = einladenHtml(g);
        var ziel = block.querySelector('.ws-tabelle');
        if (ziel) ziel.insertBefore(k, ziel.firstChild);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', einladenStand); else einladenStand();

    function stufeSetzen(stufe) {
        STUFE = stufe === 'pro' ? 'pro' : 'free';
        document.body.classList.toggle('ws-pro', STUFE === 'pro');
        document.body.classList.toggle('ws-free', STUFE !== 'pro');
    }

    /*  Das Schloss an einer gesperrten Funktion. Bewusst kein
        aufdringlicher Werbebanner - ein kleines Zeichen an genau
        der Stelle, wo die Funktion waere. */
    function proZeichen(text) {
        return '<span class="ws-pro-zeichen" title="' + t(text || 'Gehört zu Werkstudia Pro') + '">Pro</span>';
    }

    /*  Erklaert einmal freundlich, was Pro ist - und fuehrt dann
        zur Seite, statt hier zu verkaufen. */
    function proHinweis(funktion) {
        var dlg = document.getElementById('ws-dialog-pro');
        if (!dlg) {
            dlg = document.createElement('dialog');
            dlg.className = 'ws-erklaer ws-frage';
            dlg.id = 'ws-dialog-pro';
            document.body.appendChild(dlg);
            dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
        }

        dlg.innerHTML =
            '<p class="ws-eyebrow">Werkstudia Pro</p>' +
            '<h3>' + t(funktion || 'Diese Funktion') + ' gehört zu Pro</h3>' +
            '<p>Alles, was du gerade nutzt – Stellensuche, Bewerbungsübersicht, ' +
            'Career Atlas, Lebenslauf und Anschreiben – bleibt kostenlos. ' +
            'Jede Stelle, die Werkstudia kennt, siehst du auch ohne Pro.</p>' +
            '<p>Pro legt Dinge obendrauf, die dir Arbeit abnehmen: sofort Bescheid ' +
            'bei neuen Stellen, eine Einschätzung vor jeder Bewerbung, Erinnerungen ' +
            'ans Nachfassen und an Fristen, Entwürfe für Anschreiben und Nachfassmails, ' +
            'vier Filter speziell für Werkstudenten, den Verdienst-Rechner, die ' +
            'Bewerbungsmappe zu jeder Stelle, die Auswertung deiner Bewerbungen, ' +
            'unbegrenzt merken und eigene Notizen.</p>' +
            //  Seit 14.10.2026: Wer kein Abo will, soll hier erfahren,
            //  dass es auch ohne geht - leise, in einem Satz, und mit
            //  dem Weg dorthin. Verkauft wird weiterhin auf /pro.
            '<p class="ws-pro-zahlweise">Pro kostet <strong data-pro-std="monat">9,99\u00a0\u20ac im Monat</strong>, ' +
            'monatlich k\u00fcndbar \u2013 oder einmalig <strong data-pro-std="pass">24,99\u00a0\u20ac f\u00fcr 4 Monate</strong> ' +
            'als <a href="pro.html#pass">Pro-Pass</a>, ganz ohne Abo. ' +
            //  15.10.2026: Solange Gruenderplaetze frei sind, zahlt man
            //  weniger. Hier nur der Hinweis - die echten Zahlen stehen
            //  auf /pro und kommen dort aus der Datenbank.
            'Solange Gr\u00fcnderpl\u00e4tze frei sind, gelten f\u00fcr beides ' +
            'niedrigere Preise.</p>' +
            '<div class="ws-frage-knoepfe">' +
                '<a class="ws-btn ws-btn-primary" href="pro.html" autofocus>Ansehen, was Pro kann</a>' +
                '<button class="ws-btn ws-btn-quiet" type="button" data-zu>Später</button>' +
            '</div>';

        dlg.querySelectorAll('[data-zu]').forEach(function (z) {
            z.addEventListener('click', function () { dlg.close(); });
        });

        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');

        //  Fund 64 (02.11.2026): Die regulaeren Preise kommen aus der
        //  Datenbank (pro_preise), die Zahlen oben sind nur Ersatz,
        //  falls keine Antwort kommt.
        try {
            var dbp = WS.db && WS.db();
            if (dbp && dbp.rpc) {
                dbp.rpc('pro_preise').then(function (r) {
                    var d = r && r.data;
                    if (!d || !d.monat || !d.pass) return;
                    function eur(c) { return (c / 100).toFixed(2).replace('.', ',') + '\u00a0\u20ac'; }
                    var m = dlg.querySelector('[data-pro-std="monat"]');
                    var p = dlg.querySelector('[data-pro-std="pass"]');
                    if (m && d.monat.standard_cent) m.textContent = eur(d.monat.standard_cent) + ' im Monat';
                    if (p && d.pass.standard_cent) p.textContent = eur(d.pass.standard_cent) + ' f\u00fcr ' + (d.pass_monate || 4) + ' Monate';
                }, function () {});
            }
        } catch (e) { /* Ersatzzahlen bleiben stehen */ }
    }

    /* ---------- Notizen (erste Pro-Funktion) ---------- */

    async function notizSpeichern(jobId, text) {
        var c = WS.db();
        if (!c) throw new Error('Keine Verbindung.');
        var res = await c.rpc('notiz_speichern', { p_job_id: jobId, p_notiz: text });
        if (res.error) throw new Error(res.error.message);
        return res.data || {};
    }

    /*  Fenster zum Schreiben einer Notiz. Fuer Free-Nutzer kommt
        stattdessen der Pro-Hinweis - aber erst, nachdem sie den
        Knopf gesehen haben. Verstecken waere unehrlich. */
    function notizFenster(jobId, beschriftung, vorhanden, fertig) {
        if (!istPro()) { proHinweis('Notizen'); return; }

        var dlg = document.getElementById('ws-dialog-notiz');
        if (!dlg) {
            dlg = document.createElement('dialog');
            dlg.className = 'ws-erklaer ws-frage';
            dlg.id = 'ws-dialog-notiz';
            document.body.appendChild(dlg);
            dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
        }

        dlg.innerHTML =
            '<p class="ws-eyebrow">Deine Notiz</p>' +
            '<h3>Was willst du dir merken?</h3>' +
            '<p class="ws-frage-stelle">' + t(beschriftung || '') + '</p>' +
            '<textarea id="ws-notiz-text" rows="5" maxlength="4000" ' +
                'placeholder="Ansprechpartnerin heißt Frau Weber. Sagt, sie meldet sich bis Freitag.">' +
                t(vorhanden || '') + '</textarea>' +
            '<div class="ws-frage-knoepfe">' +
                '<button class="ws-btn ws-btn-primary" type="button" data-sichern>Speichern</button>' +
                '<button class="ws-btn ws-btn-quiet" type="button" data-zu>Abbrechen</button>' +
            '</div>';

        dlg.querySelectorAll('[data-zu]').forEach(function (z) {
            z.addEventListener('click', function () { dlg.close(); });
        });

        dlg.querySelector('[data-sichern]').addEventListener('click', async function (ev) {
            var knopf = ev.currentTarget;
            knopf.disabled = true;
            try {
                var antwort = await notizSpeichern(jobId, document.getElementById('ws-notiz-text').value);
                if (antwort.ok === false) {
                    if (antwort.grund === 'pro') { dlg.close(); proHinweis('Notizen'); return; }
                    if (window.WSJobs) WSJobs.flash(antwort.text || 'Das hat nicht geklappt.');
                    knopf.disabled = false;
                    return;
                }
                if (window.WSJobs) WSJobs.flash('Notiz gespeichert');
                dlg.close();
                if (fertig) await fertig();
            } catch (e) {
                if (window.WSJobs) WSJobs.flash('Das hat nicht geklappt.');
                knopf.disabled = false;
            }
        });

        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
        var feld = document.getElementById('ws-notiz-text');
        if (feld) feld.focus();
    }

    /* ---------- Fristen (Pro, seit 10.10.2026) ----------
       Bewerbungsschluss, Gespraechstermin oder sonst ein Datum, das
       man nicht verpassen darf. Am Abend davor um 18 Uhr kommt die
       Erinnerung - als Push, wenn ein Geraet angemeldet ist, sonst
       als Mail. Gespeichert und geprueft wird auf dem Server.  */

    function fristFenster(jobId, beschriftung, vorhanden, fertig) {
        if (!istPro()) { proHinweis('Die Erinnerung an Fristen'); return; }

        var dlg = document.getElementById('ws-dialog-frist');
        if (!dlg) {
            dlg = document.createElement('dialog');
            dlg.className = 'ws-erklaer ws-frage';
            dlg.id = 'ws-dialog-frist';
            document.body.appendChild(dlg);
            dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
        }

        var f = vorhanden || { art: 'bewerbungsschluss', datum: '', uhrzeit: '', text: '' };
        dlg.innerHTML =
            '<p class="ws-eyebrow">Frist</p>' +
            '<h3>Woran sollen wir dich erinnern?</h3>' +
            '<p class="ws-frage-stelle">' + t(beschriftung || '') + '</p>' +
            '<div class="ws-briefchips" id="ws-frist-art">' +
                FRIST_ARTEN.map(function (a) {
                    return '<button class="ws-briefchip" type="button" data-art="' + a.wert + '" ' +
                           'aria-pressed="' + (a.wert === f.art ? 'true' : 'false') + '">' + t(a.text) + '</button>';
                }).join('') +
            '</div>' +
            '<div class="ws-frist-felder">' +
                '<label>Datum <input type="date" id="ws-frist-datum" min="' + heute() + '" value="' + t(f.datum || '') + '"></label>' +
                '<label>Uhrzeit <span class="ws-freiwillig">wenn bekannt</span>' +
                    '<input type="time" id="ws-frist-zeit" value="' + t(f.uhrzeit || '') + '"></label>' +
            '</div>' +
            '<label class="ws-frist-notiz">Notiz <span class="ws-freiwillig">freiwillig</span>' +
                '<input type="text" id="ws-frist-text" maxlength="200" value="' + t(f.text || '') + '" ' +
                'placeholder="Videocall mit Frau Weber, Link kommt per Mail"></label>' +
            '<p class="ws-brief-hinweis">Am Abend davor um 18 Uhr erinnern wir dich – aufs Handy, ' +
                'wenn du Mitteilungen eingeschaltet hast, sonst per Mail.</p>' +
            '<div class="ws-frage-knoepfe">' +
                '<button class="ws-btn ws-btn-primary" type="button" data-sichern>Speichern</button>' +
                (vorhanden ? '<button class="ws-btn ws-btn-quiet" type="button" data-entfernen>Frist entfernen</button>' : '') +
                '<button class="ws-btn ws-btn-quiet" type="button" data-zu>Abbrechen</button>' +
            '</div>';

        var art = f.art;
        dlg.querySelector('#ws-frist-art').addEventListener('click', function (ev) {
            var k = ev.target.closest('[data-art]');
            if (!k) return;
            art = k.getAttribute('data-art');
            dlg.querySelectorAll('#ws-frist-art [data-art]').forEach(function (x) {
                x.setAttribute('aria-pressed', x === k ? 'true' : 'false');
            });
        });

        dlg.querySelectorAll('[data-zu]').forEach(function (z) {
            z.addEventListener('click', function () { dlg.close(); });
        });

        var weg = dlg.querySelector('[data-entfernen]');
        if (weg) weg.addEventListener('click', async function () {
            weg.disabled = true;
            try {
                await WS.db().rpc('frist_entfernen', { p_job_id: jobId });
                if (window.WSJobs) WSJobs.flash('Frist entfernt');
                dlg.close();
                if (fertig) await fertig();
            } catch (e) { weg.disabled = false; }
        });

        dlg.querySelector('[data-sichern]').addEventListener('click', async function (ev) {
            var knopf = ev.currentTarget;
            var datum = document.getElementById('ws-frist-datum').value;
            if (!datum) { if (window.WSJobs) WSJobs.flash('Bitte ein Datum wählen'); return; }
            knopf.disabled = true;
            try {
                var res = await WS.db().rpc('frist_setzen', {
                    p_job_id: jobId, p_datum: datum, p_art: art,
                    p_text: document.getElementById('ws-frist-text').value || null,
                    p_uhrzeit: document.getElementById('ws-frist-zeit').value || null
                });
                var d = res.data || {};
                if (res.error || d.ok === false) {
                    if (d.grund === 'pro') { dlg.close(); proHinweis('Die Erinnerung an Fristen'); return; }
                    if (window.WSJobs) WSJobs.flash(d.text || 'Das hat nicht geklappt.');
                    knopf.disabled = false;
                    return;
                }
                if (window.WSJobs) WSJobs.flash('Frist gespeichert – wir erinnern dich am Vorabend');
                dlg.close();
                if (fertig) await fertig();
            } catch (e) {
                if (window.WSJobs) WSJobs.flash('Das hat nicht geklappt.');
                knopf.disabled = false;
            }
        });

        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
    }

    /* ---------- Antwort auf eine Einladung (Pro) ----------
       Der dritte Textbaustein, den die Pro-Seite verspricht. Er
       greift genau in dem Moment, in dem eine Firma zum Gespraech
       einlaedt: Man sitzt vor der Mail und weiss nicht, wie man
       antwortet.

       Drei Lagen, weil einem Studenten genau drei Dinge passieren:
       zusagen, um einen anderen Termin bitten, absagen. Das Absagen
       ist mit Absicht dabei - wer schon eine andere Stelle hat,
       laesst es meistens weg, und genau das merken sich Arbeitgeber.

       Die Texte kommen aus der Datenbank (einladung_vorschlaege),
       damit sie an einer Stelle stehen und nicht in jeder Seite neu.  */

    var EINLADUNG_ARTEN = [
        { schluessel: 'zusage',      text: 'Zusagen' },
        { schluessel: 'verschieben', text: 'Termin verschieben' },
        { schluessel: 'absage',      text: 'Absagen' }
    ];

    async function einladungFenster(jobId, beschriftung) {
        if (!istPro()) { proHinweis('Die Antwort auf eine Einladung'); return; }

        var dlg = document.getElementById('ws-dialog-einladung');
        if (!dlg) {
            dlg = document.createElement('dialog');
            dlg.className = 'ws-erklaer ws-frage';
            dlg.id = 'ws-dialog-einladung';
            document.body.appendChild(dlg);
            dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
        }

        dlg.innerHTML =
            '<p class="ws-eyebrow">Antwort auf die Einladung</p>' +
            '<h3>Wird geladen …</h3>';
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');

        var daten = null;
        try {
            var res = await WS.db().rpc('einladung_vorschlaege', { p_job_id: jobId });
            if (!res.error) daten = res.data;
        } catch (e) { /* unten abgefangen */ }

        if (!daten || daten.ok === false) {
            dlg.innerHTML =
                '<p class="ws-eyebrow">Antwort auf die Einladung</p>' +
                '<h3>Das hat gerade nicht geklappt</h3>' +
                '<p class="ws-brief-hinweis">Versuch es in einem Moment noch einmal.</p>' +
                '<div class="ws-frage-knoepfe">' +
                    '<button class="ws-btn ws-btn-quiet" type="button" data-zu>Schließen</button>' +
                '</div>';
            dlg.querySelector('[data-zu]').addEventListener('click', function () { dlg.close(); });
            return;
        }

        var gewaehlt = 'zusage';

        function zeichne() {
            dlg.innerHTML =
                '<p class="ws-eyebrow">Antwort auf die Einladung</p>' +
                '<h3>Wie willst du antworten?</h3>' +
                '<p class="ws-frage-stelle">' + t(beschriftung || '') + '</p>' +
                '<div class="ws-briefchips">' +
                    EINLADUNG_ARTEN.map(function (a) {
                        return '<button class="ws-briefchip" type="button" ' +
                               'data-art="' + a.schluessel + '" ' +
                               'aria-pressed="' + (a.schluessel === gewaehlt ? 'true' : 'false') + '">' +
                               t(a.text) + '</button>';
                    }).join('') +
                '</div>' +
                '<p class="ws-brief-hinweis">' +
                    (gewaehlt === 'absage'
                        ? 'Kurz, freundlich, ohne Ausrede. Eine Absage, die niemand schreibt, ' +
                          'bleibt dem Arbeitgeber länger im Gedächtnis als eine, die er bekommt.'
                        : gewaehlt === 'verschieben'
                            ? 'Setz den genannten Termin und einen Grund ein – eine Vorlesung ' +
                              'ist einer, den jeder Arbeitgeber versteht.'
                            : 'Kurz halten. Eine Zusage in fünf Zeilen wirkt souveräner ' +
                              'als eine in fünfzehn.') +
                '</p>' +
                '<textarea id="ws-einladung-text" rows="12">' +
                    t(daten[gewaehlt] || '') + '</textarea>' +
                '<div class="ws-frage-knoepfe">' +
                    '<button class="ws-btn ws-btn-primary" type="button" data-kopieren>Text kopieren</button>' +
                    '<button class="ws-btn ws-btn-quiet" type="button" data-zu>Schließen</button>' +
                '</div>';

            dlg.querySelectorAll('[data-art]').forEach(function (k) {
                k.addEventListener('click', function () {
                    gewaehlt = k.getAttribute('data-art');
                    zeichne();
                });
            });

            dlg.querySelector('[data-zu]').addEventListener('click', function () { dlg.close(); });

            dlg.querySelector('[data-kopieren]').addEventListener('click', function () {
                var feld = document.getElementById('ws-einladung-text');
                feld.select();
                var geschafft = false;
                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(feld.value);
                        geschafft = true;
                    } else {
                        geschafft = document.execCommand('copy');
                    }
                } catch (e) { geschafft = false; }

                if (window.WSJobs) {
                    WSJobs.flash(geschafft
                        ? 'Text kopiert – jetzt in deine Mail einfügen'
                        : 'Markiert. Mit Strg+C bzw. Cmd+C kopieren.');
                }
            });
        }

        zeichne();
        var feld = document.getElementById('ws-einladung-text');
        if (feld) feld.focus();
    }

    /* ---------- Gespraech vorbereiten (Free, seit 01.11.2026) ----------
       Sobald eine Bewerbung "Im Gespraech" steht, gibt es einen Knopf
       mit vier Reitern: den Termin in den eigenen Kalender legen, was
       Arbeitgeber Werkstudenten fragen, was man selbst fragen sollte,
       und eine Checkliste fuer davor und danach.

       Bewusst ohne Datenbank: Der Termin wird nicht gespeichert, er
       landet nur im Kalender des Nutzers (Datei oder Google-Link).
       Pro-Nutzer mit eingetragener Gespraechs-Frist bekommen Datum und
       Uhrzeit vorausgefuellt. Die Haekchen merkt sich nur der Browser.
       Keine festen Euro- oder Stundengrenzen im Text - die Zahlen
       stehen in den Ratgebern und aendern sich jedes Jahr.  */

    var SIE_FRAGEN = [
        ['Erzählen Sie etwas über sich.',
         'Eine Minute reicht: Studiengang und Semester, was du bisher gemacht hast, und warum genau diese Stelle dich reizt. Kein Lebenslauf zum Mitsprechen.'],
        ['Warum möchten Sie bei uns Werkstudent werden?',
         'Nenn eine Sache aus der Anzeige und eine über die Firma. „Ich will Praxis neben dem Studium“ allein sagt jeder.'],
        ['Wie viele Stunden können Sie pro Woche arbeiten?',
         'Mit deinem Stundenplan im Kopf antworten und ehrlich bleiben. In der Vorlesungszeit gilt für Werkstudenten in der Regel die 20-Stunden-Grenze.',
         'werkstudent-stunden', 'Mehr zur Stundengrenze'],
        ['Wie sieht es bei Ihnen in der Prüfungsphase aus?',
         'Zeig, dass du vorausdenkst: früh Bescheid geben, in der Prüfungsphase weniger, in den Semesterferien dafür mehr. Das hören Arbeitgeber gern.'],
        ['Wie lange studieren Sie noch?',
         'Nenn deinen geplanten Abschluss. Viele Firmen wünschen sich Werkstudenten für mindestens ein Jahr – sag offen, wenn ein Master geplant ist.'],
        ['Was wissen Sie über uns?',
         'Zwei, drei Dinge von der Website oder aus den Nachrichten: was die Firma macht, für wen, und was dich daran interessiert.'],
        ['Welche Kenntnisse bringen Sie mit?',
         'Leg die Anzeige neben deinen Lebenslauf. Zu jeder gesuchten Fähigkeit ein kurzes Beispiel aus Studium, Projekt oder Nebenjob.'],
        ['Was stellen Sie sich beim Stundenlohn vor?',
         'Eine Zahl nennen, keine Gegenfrage. Schau vorher, was in deinem Bereich und deiner Stadt üblich ist, und nenn eher eine kleine Spanne.',
         'werkstudent-verdienst', 'Was Werkstudenten verdienen']
    ];

    var DU_FRAGST = [
        'Mit wie vielen Stunden planen Sie im Semester – und in den Semesterferien?',
        'Kann ich die Stunden in der Prüfungsphase reduzieren?',
        'Gibt es feste Arbeitstage, oder kann ich sie nach meinem Stundenplan legen?',
        'Ist Homeoffice möglich, und wie oft?',
        'Wie hoch ist der Stundenlohn?',
        'Wer ist mein Ansprechpartner, und wie läuft die Einarbeitung?',
        'Ist die Stelle befristet? Kann ich später auch meine Abschlussarbeit hier schreiben?',
        'Wie geht es nach dem Gespräch weiter, und bis wann höre ich von Ihnen?'
    ];

    var CHECKLISTE = [
        ['vorher', 'Die Anzeige noch einmal lesen und markieren, was gesucht wird'],
        ['vorher', 'Lebenslauf und Anschreiben griffbereit haben – so, wie du sie geschickt hast'],
        ['vorher', 'Immatrikulationsbescheinigung bereitlegen, viele Firmen fragen danach'],
        ['vorher', 'Stundenplan fürs Semester parat haben'],
        ['vorher', 'Videocall: Link, Kamera und Ton zehn Minuten vorher testen. Vor Ort: Weg prüfen und Puffer einplanen'],
        ['dabei',  'Namen der Gesprächspartner notieren'],
        ['dabei',  'Deine eigenen Fragen stellen – mindestens zwei'],
        ['danach', 'Am selben oder nächsten Tag kurz Danke sagen'],
        ['danach', 'Hier eintragen, wie es ausgegangen ist: Zusage oder Absage']
    ];

    var GESPRAECH_REITER = [
        { wert: 'termin', text: 'Termin' },
        { wert: 'sie',    text: 'Sie fragen' },
        { wert: 'ueben',  text: 'Üben' },
        { wert: 'du',     text: 'Du fragst' },
        { wert: 'liste',  text: 'Checkliste' }
    ];

    /*  Welche der festen eigenen Fragen ein Thema aus der Anzeige schon
        abdeckt (Index in DU_FRAGST -> Punkt aus WSJobs.anzeigeBlick).
        Steht die Frage schon oben unter "Offen in dieser Anzeige",
        zeigen wir sie unten nicht noch einmal.  */
    var DU_THEMA = { 0: 'stunden', 1: 'studium', 2: 'studium', 3: 'homeoffice', 4: 'lohn', 6: 'dauer' };

    /*  Ueben (Free, seit 05.11.2026). Vorbild: Prompts "Job Interviewer"
        und "Interview Preparation Coach" (prompts.chat): eine Frage nach
        der anderen, laut antworten, erst danach der Tipp. Ohne KI und
        ohne Speichern - Karteikarten mit Uhr. Fragen aus der Anzeige
        (Verlangtes, Aufgaben) kommen nach den Einstiegsfragen dazu.  */
    function uebungsFragen(blick) {
        var fest = SIE_FRAGEN.map(function (f) { return { frage: f[0], tipp: f[1] }; });
        var eigen = [];
        if (blick) {
            //  Studium und Sprachen sind keine Uebungsfrage ("Wo haben Sie
            //  ein laufendes Studium schon gezeigt?").
            blick.verlangt.filter(function (v) {
                return !/studium|studieng|immatrikul|eingeschrieben|studierst|student|kenntnisse in wort|deutsch|englisch|sprachkenntnis|führerschein/i.test(v.text);
            }).slice(0, 2).forEach(function (v) {
                eigen.push({ frage: 'In der Anzeige steht: ‚' + v.text.replace(/[.\s…]+$/, '') + '‘. Wo haben Sie das schon gezeigt?',
                    tipp: 'Ein Beispiel reicht: die Lage in einem Satz, was du getan hast, was dabei herauskam. Studium, Projekt, Nebenjob oder Ehrenamt – alles zählt.' });
            });
            if (blick.aufgaben[0]) {
                eigen.push({ frage: 'Eine Ihrer Aufgaben wäre: ‚' + blick.aufgaben[0].replace(/[.\s…]+$/, '') + '‘. Wie würden Sie da vorgehen?',
                    tipp: 'Zeig, wie du denkst: erst verstehen, nachfragen, dann loslegen. Niemand erwartet, dass du als Werkstudent schon alles kannst.' });
            }
        }
        return fest.slice(0, 2).concat(eigen, fest.slice(2));
    }

    function haekchenLesen(jobId) {
        try { return JSON.parse(window.localStorage.getItem('ws-gespraech-' + jobId) || '{}') || {}; }
        catch (e) { return {}; }
    }
    function haekchenSchreiben(jobId, stand) {
        try { window.localStorage.setItem('ws-gespraech-' + jobId, JSON.stringify(stand)); }
        catch (e) { /* ohne Speicher gehen die Haekchen beim Schliessen verloren - kein Fehler */ }
    }

    //  Kalenderzeit in UTC (20261105T130000Z) - so stimmt die Uhrzeit
    //  auch, wenn das Handy spaeter in einer anderen Zeitzone ist.
    function kalZeit(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    function kalTag(datum, plusTage) {
        var d = new Date(datum + 'T12:00:00');
        d.setDate(d.getDate() + (plusTage || 0));
        return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    }
    function kalText(s) {
        return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
    }

    function kalenderDaten(termin) {
        var anfang = null, ende = null;
        if (termin.uhrzeit) {
            anfang = new Date(termin.datum + 'T' + termin.uhrzeit + ':00');
            ende = new Date(anfang.getTime() + termin.dauer * 60000);
        }
        return { anfang: anfang, ende: ende };
    }

    function icsBauen(termin) {
        var z = kalenderDaten(termin);
        var zeilen = [
            'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Werkstudia//Gespraech//DE', 'CALSCALE:GREGORIAN',
            'BEGIN:VEVENT',
            'UID:gespraech-' + termin.jobId + '-' + termin.datum + '@werkstudia.de',
            'DTSTAMP:' + kalZeit(new Date())
        ];
        if (z.anfang) {
            zeilen.push('DTSTART:' + kalZeit(z.anfang), 'DTEND:' + kalZeit(z.ende));
        } else {
            zeilen.push('DTSTART;VALUE=DATE:' + kalTag(termin.datum), 'DTEND;VALUE=DATE:' + kalTag(termin.datum, 1));
        }
        zeilen.push('SUMMARY:' + kalText(termin.titel));
        if (termin.ort) zeilen.push('LOCATION:' + kalText(termin.ort));
        zeilen.push('DESCRIPTION:' + kalText(termin.beschreibung));
        if (z.anfang) {
            zeilen.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + kalText(termin.titel),
                        'TRIGGER:-PT1H', 'END:VALARM');
        }
        zeilen.push('END:VEVENT', 'END:VCALENDAR');
        //  Lange Zeilen falten (Kalenderregel: hoechstens 75 Zeichen),
        //  sonst lehnen strenge Kalender die Datei ab.
        return zeilen.map(function (z) {
            var teile = [];
            while (z.length > 60) { teile.push(z.slice(0, 60)); z = z.slice(60); }
            teile.push(z);
            return teile.join('\r\n ');
        }).join('\r\n');
    }

    function googleLink(termin) {
        var z = kalenderDaten(termin);
        var zeit = z.anfang
            ? kalZeit(z.anfang) + '/' + kalZeit(z.ende)
            : kalTag(termin.datum) + '/' + kalTag(termin.datum, 1);
        return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
            '&text=' + encodeURIComponent(termin.titel) +
            '&dates=' + zeit +
            '&details=' + encodeURIComponent(termin.beschreibung) +
            (termin.ort ? '&location=' + encodeURIComponent(termin.ort) : '');
    }

    function gespraechFenster(jobId, stelle, firma) {
        var dlg = document.getElementById('ws-dialog-gespraech');
        if (!dlg) {
            dlg = document.createElement('dialog');
            dlg.className = 'ws-erklaer ws-frage ws-gespraech';
            dlg.id = 'ws-dialog-gespraech';
            document.body.appendChild(dlg);
            dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
        }

        var frist = FRISTEN[jobId];
        var vorbelegt = frist && frist.art === 'gespraech' ? frist : null;
        var termin = {
            jobId: jobId,
            datum: vorbelegt ? vorbelegt.datum : '',
            uhrzeit: vorbelegt ? (vorbelegt.uhrzeit || '').slice(0, 5) : '',
            dauer: 45,
            ort: ''
        };
        var reiter = 'termin';
        var haken = haekchenLesen(jobId);
        var wer = firma || 'dem Arbeitgeber';
        var blick = null;           // die Anzeige auf einen Blick, sobald geladen
        var ueben = { nr: 0, tipp: false, rest: 0, uhr: null };
        var fragen = uebungsFragen(null);

        function uhrStopp() {
            if (ueben.uhr) { clearInterval(ueben.uhr); ueben.uhr = null; }
            ueben.rest = 0;
        }
        dlg.onclose = uhrStopp;

        //  Die Anzeige im Hintergrund lesen: offene Fragen und Uebungsfragen
        //  zu genau dieser Stelle. Ist sie nicht mehr online, bleibt es
        //  bei den festen Fragen.
        if (window.WSJobs && WSJobs.eine && WSJobs.anzeigeBlick && jobId) {
            WSJobs.eine(jobId).then(function (job) {
                if (!job) return;
                blick = WSJobs.anzeigeBlick(job);
                fragen = uebungsFragen(blick);
                if (dlg.open && (reiter === 'du' || (reiter === 'ueben' && !ueben.uhr && ueben.nr === 0))) zeichne();
            }, function () {});
        }

        function terminHtml() {
            return '<p class="ws-brief-hinweis">Leg das Gespräch in deinen Kalender. ' +
                    'Werkstudia speichert den Termin dafür nicht – er landet nur bei dir.</p>' +
                '<div class="ws-frist-felder">' +
                    '<label>Datum <input type="date" id="ws-gs-datum" min="' + heute() + '" value="' + t(termin.datum) + '"></label>' +
                    '<label>Uhrzeit <span class="ws-freiwillig">wenn bekannt</span>' +
                        '<input type="time" id="ws-gs-zeit" value="' + t(termin.uhrzeit) + '"></label>' +
                    '<label>Dauer <select id="ws-gs-dauer">' +
                        [30, 45, 60, 90].map(function (m) {
                            return '<option value="' + m + '"' + (m === termin.dauer ? ' selected' : '') + '>' + m + ' Minuten</option>';
                        }).join('') +
                    '</select></label>' +
                '</div>' +
                '<label class="ws-frist-notiz">Ort oder Link <span class="ws-freiwillig">freiwillig</span>' +
                    '<input type="text" id="ws-gs-ort" maxlength="200" value="' + t(termin.ort) + '" ' +
                    'placeholder="Adresse oder Link zum Videocall"></label>' +
                (vorbelegt
                    ? '<p class="ws-brief-hinweis">Aus deiner Frist übernommen. Am Abend davor erinnern wir dich zusätzlich.</p>'
                    : (istPro()
                        ? '<p class="ws-brief-hinweis">Tipp: Trag das Gespräch auch als Frist ein, dann erinnern wir dich am Vorabend.</p>'
                        : '')) +
                '<div class="ws-frage-knoepfe">' +
                    '<button class="ws-btn ws-btn-primary" type="button" data-ics>In den Kalender</button>' +
                    '<button class="ws-btn ws-btn-quiet" type="button" data-google>Google Kalender</button>' +
                '</div>' +
                '<p class="ws-brief-hinweis ws-gs-klein">„In den Kalender“ lädt eine Kalenderdatei – sie passt zu Apple, Outlook und den meisten Handys. ' +
                    'Eine Stunde vorher meldet sich dein Kalender.</p>';
        }

        function sieHtml() {
            return '<p class="ws-brief-hinweis">Diese Fragen hören Werkstudenten am häufigsten. ' +
                    'Tipp auf eine Frage, dann siehst du, worauf es ankommt.</p>' +
                '<div class="ws-gs-fragen">' +
                SIE_FRAGEN.map(function (f) {
                    return '<details class="ws-gs-frage"><summary>' + t(f[0]) + '</summary>' +
                        '<p>' + t(f[1]) +
                        (f[2] ? ' <a href="/' + f[2] + '">' + t(f[3]) + ' →</a>' : '') +
                        '</p></details>';
                }).join('') +
                '</div>';
        }

        function hakenListe(schluessel, eintraege) {
            return '<ul class="ws-gs-haken">' + eintraege.map(function (e, i) {
                var id = schluessel + i;
                var an = !!haken[id];
                return '<li><label' + (an ? ' class="ist-an"' : '') + '>' +
                    '<input type="checkbox" data-haken="' + id + '"' + (an ? ' checked' : '') + '>' +
                    '<span>' + t(e) + '</span></label></li>';
            }).join('') + '</ul>';
        }

        function duHtml() {
            var offen = blick ? blick.fragen : [];
            var themen = offen.map(function (f) { return f.id; });
            var rest = [];
            DU_FRAGST.forEach(function (f, i) {
                if (themen.indexOf(DU_THEMA[i]) < 0) rest.push([i, f]);
            });
            return '<p class="ws-brief-hinweis">Am Ende heißt es fast immer: „Haben Sie noch Fragen?“ ' +
                    'Nimm dir zwei, drei davon mit und hak ab, was beantwortet ist.</p>' +
                (offen.length
                    ? '<p class="ws-gs-abschnitt">Offen in dieser Anzeige</p>' +
                      hakenListe('an', offen.map(function (f) { return f.frage; })) +
                      '<p class="ws-gs-abschnitt">Außerdem gut zu fragen</p>'
                    : '') +
                '<ul class="ws-gs-haken">' + rest.map(function (r) {
                    var id = 'du' + r[0];
                    var an = !!haken[id];
                    return '<li><label' + (an ? ' class="ist-an"' : '') + '>' +
                        '<input type="checkbox" data-haken="' + id + '"' + (an ? ' checked' : '') + '>' +
                        '<span>' + t(r[1]) + '</span></label></li>';
                }).join('') + '</ul>';
        }

        function uhrText() {
            var s = ueben.rest;
            return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
        }

        function uebenHtml() {
            var f = fragen[ueben.nr] || fragen[0];
            var laeuft = !!ueben.uhr;
            var ausAnzeige = fragen.length - SIE_FRAGEN.length;
            return '<p class="ws-brief-hinweis">Antworte laut, als säße dir jemand gegenüber. Eine gute Antwort dauert etwa eine Minute. ' +
                    'Erst danach den Tipp ansehen.</p>' +
                '<div class="ws-ueben">' +
                    '<p class="ws-ueben-zaehler">Frage ' + (ueben.nr + 1) + ' von ' + fragen.length +
                        (ausAnzeige && ueben.nr >= 2 && ueben.nr < 2 + ausAnzeige ? ' · aus dieser Anzeige' : '') + '</p>' +
                    '<p class="ws-ueben-frage">„' + t(f.frage) + '“</p>' +
                    '<div class="ws-ueben-uhr' + (laeuft ? ' laeuft' : '') + '">' +
                        '<span class="ws-ueben-balken" aria-hidden="true"><i style="width:' + (laeuft ? Math.round(ueben.rest / 60 * 100) : 100) + '%"></i></span>' +
                        '<span class="ws-ueben-zeit">' + (laeuft ? uhrText() : '1:00') + '</span>' +
                    '</div>' +
                    '<div class="ws-frage-knoepfe">' +
                        '<button class="ws-btn ' + (laeuft ? 'ws-btn-quiet' : 'ws-btn-primary') + '" type="button" data-ueben="uhr">' +
                            (laeuft ? 'Fertig geantwortet' : 'Antwort starten') + '</button>' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-ueben="tipp" aria-expanded="' + (ueben.tipp ? 'true' : 'false') + '">Worauf es ankommt</button>' +
                    '</div>' +
                    (ueben.tipp ? '<p class="ws-ueben-tipp">' + t(f.tipp) + '</p>' : '') +
                    '<div class="ws-ueben-weiter">' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-ueben="zurueck"' + (ueben.nr === 0 ? ' disabled' : '') + '>← Zurück</button>' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-ueben="weiter">' +
                            (ueben.nr + 1 < fragen.length ? 'Nächste Frage →' : 'Von vorn') + '</button>' +
                    '</div>' +
                '</div>';
        }

        function listeHtml() {
            var teile = { vorher: 'Vorher', dabei: 'Im Gespräch', danach: 'Danach' };
            return Object.keys(teile).map(function (k) {
                var punkte = [];
                CHECKLISTE.forEach(function (c, i) { if (c[0] === k) punkte.push([i, c[1]]); });
                return '<p class="ws-gs-abschnitt">' + teile[k] + '</p>' +
                    '<ul class="ws-gs-haken">' + punkte.map(function (p) {
                        var id = 'li' + p[0];
                        var an = !!haken[id];
                        return '<li><label' + (an ? ' class="ist-an"' : '') + '>' +
                            '<input type="checkbox" data-haken="' + id + '"' + (an ? ' checked' : '') + '>' +
                            '<span>' + t(p[1]) + '</span></label></li>';
                    }).join('') + '</ul>';
            }).join('');
        }

        function terminLesen() {
            var d = document.getElementById('ws-gs-datum');
            if (!d) return;
            termin.datum = d.value;
            termin.uhrzeit = document.getElementById('ws-gs-zeit').value;
            termin.dauer = parseInt(document.getElementById('ws-gs-dauer').value, 10) || 45;
            termin.ort = document.getElementById('ws-gs-ort').value.trim();
        }

        function terminFertig() {
            terminLesen();
            if (!termin.datum) {
                if (window.WSJobs) WSJobs.flash('Bitte ein Datum wählen');
                var f = document.getElementById('ws-gs-datum');
                if (f) f.focus();
                return null;
            }
            termin.titel = 'Vorstellungsgespräch: ' + wer;
            termin.beschreibung = (stelle ? stelle + '\n' : '') +
                'Deinen Spickzettel findest du bei Werkstudia unter „Bewerbungen“: https://werkstudia.de/bewerbungen';
            return termin;
        }

        function zeichne() {
            dlg.innerHTML =
                '<p class="ws-eyebrow">Gespräch vorbereiten</p>' +
                '<h3>Gut vorbereitet zu ' + t(wer) + '</h3>' +
                (stelle ? '<p class="ws-frage-stelle">' + t(stelle) + '</p>' : '') +
                '<div class="ws-briefchips ws-gs-reiter" role="tablist">' +
                    GESPRAECH_REITER.map(function (r) {
                        return '<button class="ws-briefchip" type="button" role="tab" data-reiter="' + r.wert + '" ' +
                               'aria-selected="' + (r.wert === reiter ? 'true' : 'false') + '" ' +
                               'aria-pressed="' + (r.wert === reiter ? 'true' : 'false') + '">' + t(r.text) + '</button>';
                    }).join('') +
                '</div>' +
                '<div class="ws-gs-inhalt" role="tabpanel">' +
                    (reiter === 'termin' ? terminHtml()
                        : reiter === 'sie' ? sieHtml()
                        : reiter === 'ueben' ? uebenHtml()
                        : reiter === 'du' ? duHtml()
                        : listeHtml()) +
                '</div>' +
                '<div class="ws-frage-knoepfe ws-gs-fuss">' +
                    '<button class="ws-btn ws-btn-quiet" type="button" data-zu>Schließen</button>' +
                '</div>';

            dlg.querySelectorAll('[data-reiter]').forEach(function (k) {
                k.addEventListener('click', function () {
                    terminLesen();
                    uhrStopp();
                    reiter = k.getAttribute('data-reiter');
                    zeichne();
                    var neu = dlg.querySelector('[data-reiter="' + reiter + '"]');
                    if (neu) neu.focus();
                });
            });

            dlg.querySelector('[data-zu]').addEventListener('click', function () { dlg.close(); });

            dlg.querySelectorAll('[data-ueben]').forEach(function (k) {
                k.addEventListener('click', function () {
                    var was = k.getAttribute('data-ueben');
                    if (was === 'uhr') {
                        if (ueben.uhr) { uhrStopp(); ueben.tipp = true; }
                        else {
                            ueben.rest = 60;
                            ueben.uhr = setInterval(function () {
                                ueben.rest = Math.max(0, ueben.rest - 1);
                                var zeit = dlg.querySelector('.ws-ueben-zeit');
                                var balken = dlg.querySelector('.ws-ueben-balken i');
                                if (zeit) zeit.textContent = uhrText();
                                if (balken) balken.style.width = Math.round(ueben.rest / 60 * 100) + '%';
                                if (!ueben.rest) { uhrStopp(); ueben.tipp = true; zeichne(); fokus('tipp'); }
                            }, 1000);
                        }
                    } else if (was === 'tipp') {
                        ueben.tipp = !ueben.tipp;
                    } else {
                        uhrStopp();
                        ueben.tipp = false;
                        if (was === 'weiter') ueben.nr = ueben.nr + 1 < fragen.length ? ueben.nr + 1 : 0;
                        else ueben.nr = Math.max(0, ueben.nr - 1);
                    }
                    zeichne();
                    fokus(was === 'zurueck' && ueben.nr === 0 ? 'weiter' : was);
                });
            });
            function fokus(was) {
                var k = dlg.querySelector('[data-ueben="' + was + '"]');
                if (k) k.focus();
            }

            dlg.querySelectorAll('[data-haken]').forEach(function (box) {
                box.addEventListener('change', function () {
                    var id = box.getAttribute('data-haken');
                    if (box.checked) haken[id] = 1; else delete haken[id];
                    box.closest('label').classList.toggle('ist-an', box.checked);
                    haekchenSchreiben(jobId, haken);
                });
            });

            var ics = dlg.querySelector('[data-ics]');
            if (ics) ics.addEventListener('click', function () {
                var tm = terminFertig();
                if (!tm) return;
                var a = document.createElement('a');
                a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsBauen(tm));
                a.download = 'gespraech-' + (wer.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '') || 'werkstudia') + '.ics';
                document.body.appendChild(a);
                a.click();
                a.parentNode.removeChild(a);
                if (window.WSJobs) WSJobs.flash('Kalenderdatei geladen – öffnen, um den Termin einzutragen');
            });

            var gg = dlg.querySelector('[data-google]');
            if (gg) gg.addEventListener('click', function () {
                var tm = terminFertig();
                if (!tm) return;
                window.open(googleLink(tm), '_blank', 'noopener');
            });
        }

        zeichne();
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
        var erst = dlg.querySelector('[data-reiter="termin"]');
        if (erst) erst.focus();
    }

    /* ---------- Die eine Nachfrage ----------
       Wir wissen nur, dass der Nutzer beim Arbeitgeber war. Ob er
       sich beworben hat, kann uns niemand sagen ausser ihm. Also
       fragen wir - einmal, freundlich, mit einer ehrlichen dritten
       Antwortmoeglichkeit. */

    function frageBauen() {
        if (document.getElementById('ws-dialog-frage')) return;

        var dlg = document.createElement('dialog');
        dlg.className = 'ws-erklaer ws-frage';
        dlg.id = 'ws-dialog-frage';
        dlg.innerHTML =
            '<p class="ws-eyebrow">Kurze Rückfrage</p>' +
            '<h3>Hast du dich beworben?</h3>' +
            '<p class="ws-frage-stelle" data-frage-stelle></p>' +
            '<p>Wir haben dich zu diesem Arbeitgeber weitergeleitet – aber was du auf ' +
            'seiner Seite gemacht hast, sehen wir nicht. Sag es uns einmal, dann stimmt ' +
            'deine Übersicht.</p>' +
            '<div class="ws-frage-knoepfe">' +
                '<button class="ws-btn ws-btn-primary" type="button" data-antwort="ja">Ja, abgeschickt</button>' +
                '<button class="ws-btn ws-btn-quiet" type="button" data-antwort="nein">Nein, doch nicht</button>' +
            '</div>' +
            '<a class="ws-frage-brief" data-brief-link href="anschreiben.html">' +
                '<svg class="ws-sym" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/></svg> Passendes Anschreiben dazu schreiben</a>' +  // Fund 165: Strich statt Emoji
            '<button class="ws-frage-spaeter" type="button" data-antwort="spaeter">Später entscheiden</button>';

        document.body.appendChild(dlg);

        dlg.addEventListener('click', function (e) {
            if (e.target === dlg) dlg.close();
        });
    }

    /*  Doch nicht beworben: die Stelle bleibt gemerkt, statt aus
        der Liste zu verschwinden. Wer sie angesehen hat, will sie
        meistens noch nicht loswerden. */
    async function nichtBeworben(jobId) {
        var c = WS.db();
        var u = await WS.nutzer();
        if (!c || !u) throw new Error('Nicht angemeldet.');

        var weg = await c.from('bewerbung').delete()
            .eq('profil_id', u.id).eq('job_id', jobId);
        if (weg.error) throw new Error(weg.error.message);

        await c.from('merkliste').upsert(
            { profil_id: u.id, job_id: jobId },
            { onConflict: 'profil_id,job_id', ignoreDuplicates: true });
    }

    /*  Oeffnet die Frage fuer eine Zeile und meldet zurueck, ob
        sich etwas geaendert hat. */
    function fragen(jobId, beschriftung, fertig) {
        frageBauen();
        var dlg = document.getElementById('ws-dialog-frage');
        var stelle = dlg.querySelector('[data-frage-stelle]');
        stelle.textContent = beschriftung || '';
        stelle.hidden = !beschriftung;

        //  Wer hier steht, hat sich die Stelle angesehen. Dann ist
        //  der naheliegendste naechste Schritt ein Anschreiben -
        //  aber leise angeboten, nicht aufgedraengt.
        var brief = dlg.querySelector('[data-brief-link]');
        if (brief) brief.href = 'anschreiben.html?job=' + encodeURIComponent(jobId);

        function antwort(ev) {
            var knopf = ev.target.closest('[data-antwort]');
            if (!knopf) return;
            var wahl = knopf.getAttribute('data-antwort');

            if (wahl === 'spaeter') { schliessen(); return; }

            dlg.querySelectorAll('[data-antwort]').forEach(function (k) { k.disabled = true; });

            (async function () {
                try {
                    if (wahl === 'ja') await statusSetzen(jobId, 'beworben');
                    else               await nichtBeworben(jobId);
                    if (window.WSJobs) {
                        WSJobs.flash(wahl === 'ja'
                            ? (istPro()
                                ? 'Notiert – wir erinnern dich in einer Woche ans Nachfassen'
                                : 'Notiert. Die Stelle steht jetzt als Bewerbung in deiner Liste.')
                            : 'Gut, dann bleibt sie erst mal nur gemerkt');
                    }
                    schliessen();
                    if (fertig) await fertig();
                } catch (e) {
                    if (window.WSJobs) WSJobs.flash('Das hat nicht geklappt. Versuch es nochmal.');
                    dlg.querySelectorAll('[data-antwort]').forEach(function (k) { k.disabled = false; });
                }
            })();
        }

        function schliessen() {
            dlg.removeEventListener('click', antwort);
            dlg.querySelectorAll('[data-antwort]').forEach(function (k) { k.disabled = false; });
            dlg.close();
        }

        dlg.addEventListener('click', antwort);

        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.setAttribute('open', '');
    }

    /*  Klicks auf die Knöpfe in der Tabelle. Wird einmal je Seite
        gebunden, nicht je Zeile. */
    function tabelleBedienen(ziel, neuLaden) {
        ziel.addEventListener('click', async function (ev) {
            var reihe = ev.target.closest('tr[data-job]');
            if (!reihe) return;
            var jobId = reihe.getAttribute('data-job');

            //  In einer Zeile mit "Offene Frage" fuehrt jeder Klick zur Frage -
            //  ausser auf einen Link, der woanders hin will.
            if (reihe.getAttribute('data-frage') && !ev.target.closest('a')) {
                var text = reihe.querySelector('.ws-t-titel');
                var firma = reihe.querySelector('.ws-t-firma');
                fragen(jobId,
                    (text ? text.textContent : '') +
                    (firma ? ' · ' + firma.textContent.split(' · ')[0] : ''),
                    neuLaden);
                return;
            }

            if (ev.target.closest('[data-gespraech]')) {
                var gtEl = reihe.querySelector('.ws-t-titel');
                var gfEl = reihe.querySelector('.ws-t-firma');
                var gFirma = gfEl ? gfEl.textContent.split(' · ')[0] : '';
                gespraechFenster(jobId, gtEl ? gtEl.textContent : '',
                    gFirma === 'Arbeitgeber nicht genannt' ? '' : gFirma);
                return;
            }

            if (ev.target.closest('[data-einladung]')) {
                var tEl = reihe.querySelector('.ws-t-titel');
                var fEl = reihe.querySelector('.ws-t-firma');
                einladungFenster(jobId,
                    (tEl ? tEl.textContent : '') +
                    (fEl ? ' · ' + fEl.textContent.split(' · ')[0] : ''));
                return;
            }

            if (ev.target.closest('[data-frist]')) {
                var ftEl = reihe.querySelector('.ws-t-titel');
                var ffEl = reihe.querySelector('.ws-t-firma');
                fristFenster(jobId,
                    (ftEl ? ftEl.textContent : '') +
                    (ffEl ? ' · ' + ffEl.textContent.split(' · ')[0] : ''),
                    FRISTEN[jobId] || null, neuLaden);
                return;
            }

            if (ev.target.closest('[data-notiz]')) {
                var titelEl = reihe.querySelector('.ws-t-titel');
                var firmaEl = reihe.querySelector('.ws-t-firma');
                var notizEl = reihe.querySelector('.ws-t-notiz');
                notizFenster(jobId,
                    (titelEl ? titelEl.textContent : '') +
                    (firmaEl ? ' · ' + firmaEl.textContent.split(' · ')[0] : ''),
                    notizEl ? notizEl.textContent.replace(/^📝\s*/, '') : '',
                    neuLaden);
                return;
            }

            var weiter = ev.target.closest('[data-weiter]');
            if (weiter) {
                var neuerStatus = weiter.getAttribute('data-weiter');
                weiter.disabled = true;
                //  Solange gespeichert wird, tritt die Zeile zurueck.
                //  Das Speichern dauert einen Augenblick, und ein
                //  Knopf, der nichts tut, sieht aus wie ein Fehler.
                reihe.classList.add('ws-t-arbeitet');
                try {
                    await statusSetzen(jobId, neuerStatus);
                    //  Bei einer Zusage sagt der Augenblick selbst, was
                    //  passiert ist - dann braucht es keine Meldung.
                    if (window.WSJobs && neuerStatus !== 'zusage') {
                        WSJobs.flash('Jetzt: ' + statusText(neuerStatus));
                    }
                    await neuLaden();
                } catch (e) {
                    reihe.classList.remove('ws-t-arbeitet');
                    weiter.disabled = false;
                    if (window.WSJobs) WSJobs.flash('Das hat nicht geklappt.');
                }
                return;
            }

            if (ev.target.closest('[data-weg]')) {
                if (!confirm('Diese Stelle aus deiner Liste entfernen?')) return;
                try {
                    await entfernen(jobId);
                    if (window.WSJobs) WSJobs.flash('Entfernt');
                    await neuLaden();
                } catch (e) {
                    if (window.WSJobs) WSJobs.flash('Das hat nicht geklappt.');
                }
            }
        });
    }

    /*  Mit der Tastatur bedienbar: Enter oder Leertaste auf einer
        offenen Zeile oeffnet dieselbe Frage wie ein Klick. */
    function tabelleTastatur(ziel) {
        ziel.addEventListener('keydown', function (ev) {
            if (ev.key !== 'Enter' && ev.key !== ' ') return;
            var reihe = ev.target.closest('tr[data-frage]');
            if (!reihe || ev.target.closest('button, a')) return;
            ev.preventDefault();
            reihe.click();
        });
    }

    /* ---------- Leiste ---------- */

    /*  Die Menueleiste steht genau hier - einmal. Vorher stand sie in
        fuenf HTML-Dateien; jede Aenderung musste fuenfmal gemacht
        werden, und beim fuenften Mal vergisst man eine. */

    /*  Umgebaut am 02.11.2026 (Analyse angemeldeter Bereich, Funde 202-205):
        oben nur noch die vier Arbeitsbereiche, Career Atlas und Hilfe
        wohnen im Konto-Fenster hinter dem Profilsymbol, Abmelden steht
        nicht mehr als nacktes Symbol neben dem Profil. Die zweite Reihe,
        die nur beim Verweilen ausfuhr, ist weg. Vorher-Stand: Commit
        8cc78e0. */
    var LINKS = [
        { seite: 'app',         ziel: 'app.html',        symbol: '🏠', text: 'Übersicht' },
        { seite: 'stellen',     ziel: 'stellen.html',    symbol: '🔎', text: 'Stellen' },
        { seite: 'bewerbungen', ziel: 'bewerbungen.html', symbol: '🗂', text: 'Bewerbungen', zahl: true, auch: 'vergleichen' },
        { seite: 'lebenslauf',  ziel: 'lebenslauf.html',  symbol: '📄', text: 'Unterlagen', auch: 'anschreiben' }
    ];

    function punkt(p, nurSymbol) {
        return '<a href="' + p.ziel + '" data-seite="' + p.seite + '"' +
            (p.auch ? ' data-auch="' + p.auch + '"' : '') +
            (nurSymbol ? ' class="ws-bar-knapp" title="' + t(p.text) + '" aria-label="' + t(p.text) + '"' : '') +
            '><span class="ws-bar-symbol">' + p.symbol + '</span>' +
            (nurSymbol ? '' : '<span>' + t(p.text) + '</span>') +
            (p.zahl ? '<span class="ws-bar-zahl" data-zahl="faellig" hidden></span>' : '') +
            '</a>';
    }

    //  Datum des juengsten Neuigkeitsbeitrags - daran haengt das Neu-Zeichen.
    var JUENGSTE_NEUIGKEIT = '2026-11-30';

    //  Ein Eintrag im Konto-Fenster und in "Mehr": Symbol, Titel, Satz.
    function eintrag(ziel, seite, symbol, titel, satz, extra) {
        return '<a href="' + ziel + '"' + (seite ? ' data-seite="' + seite + '"' : '') + (extra || '') + '>' +
            '<span class="ws-bar-symbol">' + symbol + '</span>' +
            '<span><strong>' + titel + '</strong><small>' + satz + '</small></span></a>';
    }

    var E_VERGLEICH = function () { return eintrag('vergleichen.html', 'vergleichen', '⚖️',
        'Stellen vergleichen <span class="ws-pro-mini">Pro</span>', 'Gemerkte Stellen nebeneinander'); };
    var E_ATLAS = function () { return eintrag('atlas.html', 'atlas', '🧭', 'Career Atlas', 'Was man in welchem Job eigentlich macht'); };
    var E_RATGEBER = function () { return eintrag('/ratgeber', 'ratgeber', '📚', 'Ratgeber', 'Verdienst, Steuern, Versicherung, Vertrag'); };
    var E_NEU = function () { return eintrag('/neuigkeiten', 'neuigkeiten', '📣',
        'Neuigkeiten <span class="ws-bar-neu" data-neu-punkt hidden>Neu</span>', 'Was sich bei Werkstudia getan hat',
        ' data-neu="' + JUENGSTE_NEUIGKEIT + '"'); };
    var E_FAQ = function () { return eintrag('/faq', 'faq', '💬', 'Häufige Fragen', 'Kurze Antworten auf das Wichtigste'); };
    var E_PREISE = function () { return eintrag('/preise', 'preise', '🏷', 'Preise', 'Free und Pro im Vergleich'); };
    var E_KONTAKT = function () { return eintrag('/kontakt', 'kontakt', '✉️', 'Kontakt', 'Schreib uns, wir antworten persönlich'); };
    var E_HANDY = function () { return eintrag('/handy', 'handy', '📱', 'Werkstudia aufs Handy', 'Als App auf den Startbildschirm legen'); };

    function leisteHtml() {
        return '' +
        '<header class="ws-bar">' +
            '<nav class="ws-bar-nav ws-links" aria-label="Bereiche">' +
                LINKS.map(function (p) { return punkt(p, false); }).join('') +
            '</nav>' +
            '<a class="ws-bar-logo" href="app.html" aria-label="Werkstudia – zur Übersicht">' +
                '<img src="logo.png" alt="Werkstudia">' +
                '<span class="ws-bar-pro">Pro</span></a>' +
            '<nav class="ws-bar-nav ws-rechts" aria-label="Konto">' +
                /*  Nur fuer Free-Konten: der Weg zu Pro. Er steht
                    genau dort, wo Pro-Konten ihr Abzeichen sehen.
                    Sichtbar wird er ueber body.ws-free.  */
                '<a class="ws-bar-hol" href="pro.html" data-seite="pro" ' +
                    'title="Werkstudia Pro ansehen">' +
                    '<span class="ws-bar-hol-stern" aria-hidden="true">✦</span>' +
                    '<span class="ws-bar-hol-wort">Pro</span>' +
                    '<span class="ws-bar-hol-mehr">entdecken</span></a>' +
                '<button class="ws-bar-knapp ws-bar-konto" type="button" data-seite="profil" data-konto ' +
                    'aria-haspopup="true" aria-expanded="false" aria-controls="ws-konto" ' +
                    'title="Konto und Hilfe" aria-label="Konto und Hilfe">' +
                    '<span class="ws-bar-symbol">👤</span>' +
                    '<span class="ws-bar-konto-wort">Konto</span></button>' +
            '</nav>' +
        '</header>' +

        /*  Das Konto-Fenster. Am Computer zwei Spalten: links Werkzeuge,
            Wissen und Hilfe, rechts das Konto. Am Handy nur das Konto -
            der Rest steht dort unter "Mehr".  */
        '<div class="ws-konto" id="ws-konto" hidden>' +
            '<div class="ws-konto-teil ws-konto-hilfe">' +
                '<p class="ws-konto-titel">Werkzeuge und Wissen</p>' +
                E_VERGLEICH() + E_ATLAS() + E_RATGEBER() + E_NEU() +
                '<p class="ws-konto-titel">Hilfe</p>' +
                E_FAQ() + E_PREISE() + E_KONTAKT() + E_HANDY() +
            '</div>' +
            '<div class="ws-konto-teil ws-konto-ich">' +
                '<p class="ws-konto-titel">Dein Konto</p>' +
                eintrag('profil.html', 'profil', '👤', 'Mein Profil', 'Studiengang, Stunden, Interessen') +
                '<a class="ws-konto-pro" href="pro.html" data-seite="pro"><span class="ws-bar-symbol">✦</span>' +
                    '<span><strong class="ws-nur-free">Werkstudia Pro</strong><strong class="ws-nur-pro">Dein Pro</strong>' +
                    '<small class="ws-nur-free">Lebenslauf-Abgleich, Stellen vergleichen, Lohn im Vergleich</small>' +
                    '<small class="ws-nur-pro">Alles, was Pro für dich tut</small></span></a>' +
                //  Seit 06.11.2026: nur für das Gründerkonto sichtbar (siehe unten).
                '<a href="/gruender" class="ws-konto-gruender" hidden><span class="ws-bar-symbol">' +
                    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 20V14M9.5 20V10M15 20V12M20.5 20V5M3 20.5h18.5"/></svg></span>' +
                    '<span><strong>Gründer-Übersicht</strong><small>Besucher, Warteliste, Partner – live</small></span></a>' +
                '<button type="button" data-abmelden><span class="ws-bar-symbol">⏻</span>' +
                    '<span><strong>Abmelden</strong><small>Auf diesem Gerät abmelden</small></span></button>' +
            '</div>' +
            RECHT_ZEILE +
        '</div>' +

        /*  Am Handy fuenf Reiter. Die Arbeitsbereiche in der Reihenfolge,
            in der man sie am haeufigsten braucht; der Rest unter "Mehr". */
        '<nav class="ws-tabs" aria-label="Bereiche">' +
            '<a href="app.html" data-seite="app"><span>🏠</span><span>Übersicht</span></a>' +
            '<a href="stellen.html" data-seite="stellen"><span>🔎</span><span>Stellen</span></a>' +
            '<a href="bewerbungen.html" data-seite="bewerbungen" data-auch="vergleichen"><span>🗂</span><span>Bewerbungen</span>' +
                '<span class="ws-bar-zahl" data-zahl="faellig" hidden></span></a>' +
            '<a href="lebenslauf.html" data-seite="lebenslauf" data-auch="anschreiben"><span>📄</span><span>Unterlagen</span></a>' +
            '<button type="button" data-mehr><span>☰</span><span>Mehr</span></button>' +
        '</nav>' +

        '<dialog class="ws-mehr" id="ws-mehr" aria-label="Weitere Bereiche">' +
            '<div class="ws-mehr-griff"></div>' +
            '<a class="ws-mehr-pro" href="pro.html" data-seite="pro"><span>✦</span>' +
                '<span><strong>Werkstudia Pro</strong>' +
                '<small>Lebenslauf-Abgleich, Stellen vergleichen, Lohn im Vergleich, Erinnerung ans Nachfassen</small></span></a>' +
            '<p class="ws-mehr-titel">Werkzeuge</p>' +
            E_VERGLEICH() +
            '<p class="ws-mehr-titel">Wissen</p>' +
            E_ATLAS() + E_RATGEBER() + E_NEU() +
            '<p class="ws-mehr-titel">Hilfe</p>' +
            E_FAQ() + E_PREISE() + E_KONTAKT() + E_HANDY() +
            RECHT_ZEILE +
            '<button class="ws-mehr-zu" type="button" data-zu>Schließen</button>' +
        '</dialog>';
    }

    /*  Dezente Rechtszeile im Konto-Fenster und unter "Mehr" (10.11.2026,
        Fund 406, Jans Entscheidung): Impressum, Datenschutz, Kuendigen und
        Widerrufen sind damit von jeder Arbeitsseite aus erreichbar - als
        eine kleine Zeile, kein grosser Fuss. Die vollen Knopf-Namen
        ("Vertraege hier kuendigen", "Vertrag widerrufen") stehen als
        Beschriftung fuer Vorleseprogramme und als Tooltip dabei.  */
    var RECHT_ZEILE =
        '<p class="ws-recht">' +
            '<a href="/impressum">Impressum</a><i aria-hidden="true">·</i>' +
            '<a href="/datenschutz">Datenschutz</a><i aria-hidden="true">·</i>' +
            '<a href="/kuendigen" title="Verträge hier kündigen" aria-label="Verträge hier kündigen">Kündigen</a><i aria-hidden="true">·</i>' +
            '<a href="/widerrufen" title="Vertrag widerrufen" aria-label="Vertrag widerrufen">Widerrufen</a>' +
        '</p>';

    //  Lebenslauf und Anschreiben teilen sich den Bereich "Unterlagen" -
    //  oben auf beiden Seiten ein Umschalter zwischen den beiden.
    function unterlagenWahl(seite) {
        if (seite !== 'lebenslauf' && seite !== 'anschreiben') return;
        var kopf = document.querySelector('main .ws-app-kopf .ws-shell');
        if (!kopf || kopf.querySelector('.ws-unterlagen-wahl')) return;
        var nav = document.createElement('nav');
        nav.className = 'ws-unterlagen-wahl';
        nav.setAttribute('aria-label', 'Unterlagen');
        nav.innerHTML =
            '<a href="lebenslauf.html"' + (seite === 'lebenslauf' ? ' aria-current="page"' : '') + '>Lebenslauf</a>' +
            '<a href="anschreiben.html"' + (seite === 'anschreiben' ? ' aria-current="page"' : '') + '>Anschreiben</a>';
        kopf.insertBefore(nav, kopf.firstChild);
    }

    //  Das Konto-Fenster oeffnen und schliessen: Klick aufs Profilsymbol,
    //  Klick daneben, Escape.
    function kontoFenster(platz) {
        var knopf = platz.querySelector('[data-konto]');
        var fenster = platz.querySelector('#ws-konto');
        if (!knopf || !fenster) return;
        function zu() {
            fenster.hidden = true;
            knopf.setAttribute('aria-expanded', 'false');
        }
        knopf.addEventListener('click', function (e) {
            e.stopPropagation();
            var offen = fenster.hidden;
            fenster.hidden = !offen;
            knopf.setAttribute('aria-expanded', offen ? 'true' : 'false');
            if (offen) {
                var erstes = fenster.querySelector('.ws-konto-teil:not([hidden]) a');
                if (erstes && !window.matchMedia('(hover: none)').matches) erstes.focus({ preventScroll: true });
            }
        });
        document.addEventListener('click', function (e) {
            if (!fenster.hidden && !fenster.contains(e.target)) zu();
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !fenster.hidden) { zu(); knopf.focus(); }
        });
    }

    /*  Baut die Leiste, sobald die Seite steht. Welche Seite gerade
        offen ist, steht am body: <body data-seite="app">. */
    function leisteBauen() {
        var platz = document.getElementById('ws-leiste');
        if (!platz || platz.getAttribute('data-fertig')) return;

        platz.innerHTML = leisteHtml();
        platz.setAttribute('data-fertig', '1');

        markieren(document.body.getAttribute('data-seite') || '');
        unterlagenWahl(document.body.getAttribute('data-seite') || '');
        kontoFenster(platz);
        stufeLaden();

        var mehr = document.getElementById('ws-mehr');
        //  Es gibt zwei Oeffner: den Reiter am Handy und den Knopf in
        //  der Leiste am Schreibtisch. Beide muessen dasselbe tun.
        var oeffner = platz.querySelectorAll('[data-mehr]');
        if (mehr && oeffner.length) {
            Array.prototype.forEach.call(oeffner, function (k) {
                k.addEventListener('click', function () {
                    if (typeof mehr.showModal === 'function') mehr.showModal();
                    else mehr.setAttribute('open', '');
                });
            });

            /*  Das Neu-Zeichen: Die Leiste traegt neben "Neuigkeiten"
                ein Zeichen, der Mehr-Knopf am Handy einen Punkt. Beide
                bleiben dauerhaft stehen - es gibt dort staendig etwas
                Neues zu sehen. Kein Speichern im Browser noetig, also
                auch keine Einwilligung nach Paragraf 25 TDDDG.  */
            (function () {
                var link = platz.querySelector('a[data-neu]');
                if (!link) return;
                var roh = link.getAttribute('data-neu') || '';
                if (!/^\d{4}-\d{2}-\d{2}$/.test(roh)) return;
                Array.prototype.forEach.call(platz.querySelectorAll('[data-neu-punkt]'), function (p) {
                    p.hidden = false;
                });
                var reiter = platz.querySelector('.ws-tabs [data-mehr]');
                if (reiter) reiter.classList.add('ist-neu');
                var leiste = platz.querySelector('.ws-bar');
                if (leiste) leiste.classList.add('hat-neues');
            })();
            mehr.querySelectorAll('[data-zu]').forEach(function (z) {
                z.addEventListener('click', function () { mehr.close(); });
            });
            mehr.addEventListener('click', function (e) {
                if (e.target === mehr) mehr.close();
            });
        }

        document.querySelectorAll('[data-abmelden]').forEach(function (b) {
            b.addEventListener('click', function (e) {
                e.preventDefault();
                WS.abmelden();
            });
        });

        //  Gründer-Übersicht: Link nur zeigen, wenn die Datenbank das
        //  Konto als Gründerkonto kennt. Für alle anderen bleibt er versteckt.
        try {
            var cg = WS.db && WS.db();
            if (cg) cg.rpc('ist_gruender').then(function (r) {
                if (r && r.data === true) document.querySelectorAll('.ws-konto-gruender').forEach(function (a) { a.hidden = false; });
            }, function () {});
        } catch (e) {}
    }

    function markieren(seite) {
        var punkte = document.querySelectorAll('[data-seite]');
        for (var i = 0; i < punkte.length; i++) {
            if (seite && (punkte[i].getAttribute('data-seite') === seite
                          || punkte[i].getAttribute('data-auch') === seite)) {
                punkte[i].setAttribute('aria-current', 'page');
            } else {
                punkte[i].removeAttribute('aria-current');
            }
        }
    }

    /*  Markiert den aktuellen Menuepunkt und haengt die Zahl der
        faelligen Nachfassungen an. */
    function leiste(seite, anzahlFaellig) {
        leisteBauen();
        markieren(seite);

        //  Wer die Leiste des Arbeitsbereichs bekommt, ist im eigenen
        //  Bereich angekommen - ab hier gilt die Besuchersicht der
        //  Startseite nicht mehr (19.10.2026).
        if (window.WS && WS.besucherAus) WS.besucherAus();

        var zahlen = document.querySelectorAll('[data-zahl="faellig"]');
        for (var j = 0; j < zahlen.length; j++) {
            if (anzahlFaellig > 0) {
                zahlen[j].textContent = anzahlFaellig;
                zahlen[j].hidden = false;
            } else {
                zahlen[j].hidden = true;
            }
        }
    }

    /*  Sofort bauen, damit die Leiste nicht erst nach dem
        Datenabruf erscheint. */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', leisteBauen);
    } else {
        leisteBauen();
    }

    /* ---------- Erklärfenster ---------- */

    function erklaerung(knopfWaehler, dialogId) {
        var dlg = document.getElementById(dialogId);
        if (!dlg) return;

        document.querySelectorAll(knopfWaehler).forEach(function (k) {
            k.addEventListener('click', function () {
                if (typeof dlg.showModal === 'function') dlg.showModal();
                else dlg.setAttribute('open', '');
            });
        });

        dlg.querySelectorAll('[data-zu]').forEach(function (z) {
            z.addEventListener('click', function () { dlg.close(); });
        });

        // Klick auf den dunklen Rand schliesst ebenfalls
        dlg.addEventListener('click', function (e) {
            if (e.target === dlg) dlg.close();
        });
    }

    /*  Trennstellen fuer lange Woerter in Ueberschriften (Career Atlas,
        05.11.2026). Setzt ein weiches Trennzeichen (U+00AD) an die
        Wortfuge - der Browser trennt nur dort und nur, wenn es eng wird.
        Sonst bricht z. B. "Unternehmenskommunikation" an beliebiger
        Stelle um. Neue lange Woerter hier als "Teil|Teil" ergaenzen. */
    var FUGEN = ('Unternehmens|kommunikation Unternehmens|beratung Immobilien|wirtschaft ' +
        'Finanz|dienst|leistung Software|entwicklung Software|test Qualitäts|management ' +
        'Gebäude|management Gebäude|technik Integrations|hilfe Produkt|management ' +
        'Wissens|management Projekt|management Bau|ingenieur|wesen Kommissio|nierung ' +
        'System|betreuung Energie|beratung Kunden|betreuung Kunden|kontakt Kunden|service ' +
        'Automati|sierung Schul|begleitung Digitali|sierung Kinder|betreuung Transfor|mation ' +
        'Adminis|tration Instand|haltung Elektro|technik Steuer|beratung Rechnungs|wesen ' +
        'Nachhaltig|keit Veranstal|tung Dokumen|tation Versiche|rung Konstruk|tion Einzel|handel').split(' ');

    //  ab: nur Woerter mit mindestens so vielen Buchstaben trennen. Der
    //  Browser fuellt Zeilen gierig auf - in schmalen Karten trennt er sonst
    //  auch Woerter, die locker in die naechste Zeile passen wuerden.
    function trennen(s, ab) {
        var out = String(s == null ? '' : s);
        FUGEN.forEach(function (f) {
            var wort = f.replace(/\|/g, '');
            if (ab && wort.length < ab) return;
            out = out.split(wort).join(f.replace(/\|/g, '\u00AD'));
        });
        return out;
    }

    return {
        text: t,
        trennen: trennen,
        STATUS: STATUS,
        statusPille: statusPille,
        statusText: statusText,
        gerade: gerade,
        geradeDa: geradeDa,
        datumKurz: datumKurz,
        zahlen: zahlen,
        aktivitaeten: aktivitaeten,
        statusSetzen: statusSetzen,
        entfernen: entfernen,
        tabelle: tabelle,
        tabelleBedienen: tabelleBedienen,
        tabelleTastatur: tabelleTastatur,
        fragen: fragen,
        nichtBeworben: nichtBeworben,
        leiste: leiste,
        rat: rat,
        raete: raete,
        istPro: istPro,
        stufeLaden: stufeLaden,
        stufeSetzen: stufeSetzen,
        proZeichen: proZeichen,
        proHinweis: proHinweis,
        notizFenster: notizFenster,
        einladungFenster: einladungFenster,
        leisteBauen: leisteBauen,
        erklaerung: erklaerung
    };

})();
