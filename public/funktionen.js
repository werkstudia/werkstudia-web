/* ============================================================
   Werkstudia · Funktionen aus Jans Plan vom 02.11.2026
   ------------------------------------------------------------
   Gebaut am 15.11.2026 (Strang 2). Alles ohne KI, nach festen
   Regeln, im Browser:

   Free
     1  Stunden-Wächter       Profil „Meine Jobs“, Band auf der
                              Übersicht, Satz an jeder Stelle
     2  Interessiert mich nicht / Neu seit letztem Besuch
     3  Ähnliche Stellen      unter jeder Anzeige
     4  Anzeige melden        „Stimmt etwas nicht?“
     5  Daten herunterladen   Profil › Konto
   Pro
     6  Bewerbungs-Auswertung auf „Deine Bewerbungen“
     7  Bewerbungsmappe       „Bewerbung vorbereiten“ in der Anzeige

   Gespeichert wird im Browser (localStorage, je Konto getrennt).
   Seit 15.11.2026 (Jan, Entscheidung 17) liegen Meine Jobs und
   ausgeblendete Stellen zusätzlich im Konto (Tabellen mein_job,
   ausgeblendet; intern/datenbank/2026-11-15-ortsnamen-und-
   geraete.sql), damit Handy und Computer dasselbe zeigen. Beim
   ersten Öffnen nach dem Einspielen wird übernommen, was schon im
   Browser lag. Fehlen die Tabellen, bleibt alles wie vorher nur im
   Browser. Der letzte Besuch und die Checkliste der Mappe bleiben
   im Browser. „Anzeige melden“ nutzt die Datenbank
   (intern/datenbank/anzeige-melden.sql).

   Zurück: diese Datei, die <script>-Zeilen in app, stellen,
   stelle, bewerbungen und profil, die Ereignis-Zeilen
   („ws:stelle“, „ws:stellen“) in stelle.js, stellen.js und
   app.js und den Block „Funktionen Strang 2“ am Ende von
   design-app.css entfernen.
   ============================================================ */

(function () {
    'use strict';

    var seite = document.body.getAttribute('data-seite') || '';
    var GRENZE = 20;
    var JAHR_WOCHEN = 26;

    function t(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function db() { return window.WS && WS.db ? WS.db() : null; }
    function flash(text) { if (window.WSJobs) WSJobs.flash(text); }
    function istPro() { return !!(window.WSKonto && WSKonto.istPro()); }
    function proMini() { return istPro() ? '' : ' <span class="ws-pro-mini">Pro</span>'; }

    var KREUZ = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

    /* ---------- Speicher im Browser, je Konto getrennt ---------- */

    var UID = null;
    var bereit = (async function () {
        try { var u = window.WS ? await WS.nutzer() : null; UID = u ? u.id : null; } catch (e) { UID = null; }
        return UID;
    })();

    function schluessel(name) { return 'ws-' + name + (UID ? ':' + UID : ''); }
    function lesen(name, ersatz) {
        try {
            var v = localStorage.getItem(schluessel(name));
            return v ? JSON.parse(v) : ersatz;
        } catch (e) { return ersatz; }
    }
    function schreiben(name, wert) {
        try { localStorage.setItem(schluessel(name), JSON.stringify(wert)); return true; }
        catch (e) { return false; }
    }

    /* ---------- Im Konto: auf allen Geräten gleich (15.11.2026) ----------
       Der Browser bleibt der schnelle Speicher, aus dem gezeichnet wird.
       Beim Laden wird mit dem Konto abgeglichen:
         - was im Konto steht, gilt;
         - was nur im Browser liegt und noch nie im Konto war (ohne
           Merker „db“), wird hochgeladen – so kommt der alte Stand mit;
         - was im Browser den Merker „db“ trägt, im Konto aber fehlt,
           wurde auf einem anderen Gerät entfernt und fällt weg.
       Antwortet das Konto nicht (Tabellen fehlen, offline), bleibt
       alles wie bisher nur im Browser.  */

    var IM_KONTO = false;
    var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    function jobZeile(j) {
        return { profil_id: UID, kennung: j.id, arbeitgeber: j.arbeitgeber, stunden: j.stunden,
                 seit: j.seit, bis: j.bis || null, ferien: !!j.ferien };
    }
    function jobAusKonto(r) {
        return { id: r.kennung, arbeitgeber: r.arbeitgeber, stunden: r.stunden,
                 seit: r.seit, bis: r.bis || '', ferien: !!r.ferien, db: true };
    }
    function ausZeile(x) {
        return { profil_id: UID, job_id: x.id, titel: x.titel || null, firma: x.firma || null,
                 am: x.am || iso(new Date()) };
    }
    function ausAusKonto(r) {
        return { id: r.job_id, titel: r.titel || '', firma: r.firma || '', am: r.am, db: true };
    }

    function zusammenfuehren(lokal, konto) {
        var da = {};
        konto.forEach(function (x) { da[x.id] = true; });
        var neu = (lokal || []).filter(function (x) { return x && !da[x.id] && !x.db; });
        return { liste: neu.concat(konto), neu: neu };
    }

    function merken(name, id) {
        var l = lesen(name, []);
        l.forEach(function (x) { if (x.id === id) x.db = true; });
        schreiben(name, l);
    }

    function jobHoch(j) {
        var c = db();
        if (!IM_KONTO || !c || !UID) return;
        c.from('mein_job').upsert(jobZeile(j), { onConflict: 'profil_id,kennung' })
            .then(function (r) { if (!r.error) merken('meine-jobs', j.id); }, function () {});
    }
    function ausHoch(x) {
        var c = db();
        if (!IM_KONTO || !c || !UID || !UUID.test(String(x.id))) return;
        c.from('ausgeblendet').upsert(ausZeile(x), { onConflict: 'profil_id,job_id' })
            .then(function (r) { if (!r.error) merken('ausgeblendet', x.id); }, function () {});
    }
    function imKontoWeg(tabelle, spalte, id) {
        var c = db();
        if (!IM_KONTO || !c || !UID) return;
        c.from(tabelle).delete().eq(spalte, id).then(function () {}, function () {});
    }

    async function abgleich() {
        var c = db();
        if (!c || !UID) return;
        try {
            var r1 = await c.from('mein_job').select('kennung,arbeitgeber,stunden,seit,bis,ferien').order('erstellt_am');
            var r2 = await c.from('ausgeblendet').select('job_id,titel,firma,am')
                .order('am', { ascending: false }).limit(500);
            if (r1.error || r2.error) return;
            IM_KONTO = true;
            var j = zusammenfuehren(lesen('meine-jobs', []), (r1.data || []).map(jobAusKonto));
            var a = zusammenfuehren(lesen('ausgeblendet', []), (r2.data || []).map(ausAusKonto));
            schreiben('meine-jobs', j.liste);
            schreiben('ausgeblendet', a.liste.slice(0, 500));
            j.neu.forEach(jobHoch);
            a.neu.forEach(ausHoch);
        } catch (e) { /* dann eben nur im Browser */ }
    }

    /*  Gezeichnet wird erst nach dem Abgleich – aber höchstens 2,5 s
        gewartet, damit eine langsame Leitung nichts aufhält.  */
    var geladen = bereit.then(function () {
        return Promise.race([abgleich(), new Promise(function (ok) { setTimeout(ok, 2500); })]);
    });

    function speicherSatz() {
        return IM_KONTO
            ? 'Gespeichert in deinem Konto – auf Handy und Computer gleich.'
            : 'Gespeichert wird nur in diesem Browser.';
    }

    /* ---------- Datum ---------- */

    function tag(d) { var x = new Date(d); x.setHours(12, 0, 0, 0); return x; }
    function iso(d) {
        var x = tag(d);
        return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2);
    }
    function montag(d) { var x = tag(d); var w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x; }
    function plusTage(d, n) { var x = tag(d); x.setDate(x.getDate() + n); return x; }
    function datumKurz(s) {
        if (!s) return '';
        var p = String(s).slice(0, 10).split('-');
        return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : String(s);
    }
    function zahl(n) { return String(n).replace('.', ','); }

    /* ============================================================
       1  STUNDEN-WÄCHTER (Free)
       ============================================================ */

    var Stunden = {
        jobs: function () { return lesen('meine-jobs', []); },
        speichern: function (l) { return schreiben('meine-jobs', l); },

        /* läuft ein Job in der Woche ab „start“ (Montag)? */
        laeuft: function (j, start) {
            var ende = iso(plusTage(start, 6));
            var anf = iso(start);
            return (!j.seit || j.seit <= ende) && (!j.bis || j.bis >= anf);
        },

        woche: function (datum) {
            var start = montag(datum || new Date());
            var jahr = [], ferien = [];
            Stunden.jobs().forEach(function (j) {
                if (!Stunden.laeuft(j, start)) return;
                (j.ferien ? ferien : jahr).push(j);
            });
            var summe = jahr.reduce(function (s, j) { return s + (Number(j.stunden) || 0); }, 0);
            return { jahr: jahr, ferien: ferien, summe: summe };
        },

        /*  Die 26-Wochen-Grenze: Wochen mit mehr als 20 Stunden in den
            letzten zwölf Monaten. Reine Ferienjobs zählen nicht mit
            (Ratgeber /werkstudent-stunden, Abschnitt 1).  */
        jahr: function () {
            var heute = montag(new Date());
            var ueber = 0;
            for (var i = 0; i < 52; i++) {
                if (Stunden.woche(plusTage(heute, -7 * i)).summe > GRENZE) ueber++;
            }
            return ueber;
        },

        namen: function (liste) {
            //  „Mit deinen 8 Stunden bei X und 4 bei Y“ – das Wort „Stunden“ nur beim ersten (15.11.2026)
            var teile = liste.map(function (j, i) {
                var h = Number(j.stunden) || 0;
                return h + (i === 0 ? (h === 1 ? ' Stunde' : ' Stunden') : '') + ' bei ' + (j.arbeitgeber || 'deinem Job');
            });
            if (teile.length <= 1) return teile.join('');
            return teile.slice(0, -1).join(', ') + ' und ' + teile[teile.length - 1];
        }
    };

    var FARBEN = ['d-sw-j0', 'd-sw-j1', 'd-sw-j2', 'd-sw-j3'];

    function bandHtml(woche, mitKopf) {
        var bloecke = [];
        woche.jahr.forEach(function (j, i) {
            for (var k = 0; k < (Number(j.stunden) || 0); k++) bloecke.push(FARBEN[i % FARBEN.length]);
        });
        bloecke = bloecke.slice(0, 40);
        var innen = '', drueber = '';
        for (var n = 0; n < GRENZE; n++) {
            innen += '<i class="d-sw-b ' + (bloecke[n] || 'd-sw-frei') + '"></i>';
        }
        for (var m = GRENZE; m < bloecke.length; m++) drueber += '<i class="d-sw-b d-sw-zu"></i>';

        var s = woche.summe;
        var satz;
        if (!woche.jahr.length) {
            satz = woche.ferien.length
                ? 'Diese Woche läuft nur dein Ferienjob – er zählt nicht zur 20-Stunden-Grenze der Vorlesungszeit.'
                : 'Diese Woche ist kein Job eingetragen.';
        } else if (s < GRENZE) {
            satz = 'Noch ' + (GRENZE - s) + (GRENZE - s === 1 ? ' Stunde' : ' Stunden') + ' Platz bis zur 20-Stunden-Grenze.';
        } else if (s === GRENZE) {
            satz = 'Genau an der Grenze. Mehr geht in der Vorlesungszeit nur ausnahmsweise.';
        } else {
            satz = s + ' Stunden – in den Semesterferien ist das in Ordnung. In der Vorlesungszeit zählt jede solche Woche zur 26-Wochen-Grenze.';
        }

        var legende = woche.jahr.map(function (j, i) {
            return '<li><i class="d-sw-b ' + FARBEN[i % FARBEN.length] + '"></i>' + t(j.arbeitgeber || 'Job') +
                ' · ' + t(j.stunden) + ' Std.</li>';
        }).concat(woche.ferien.map(function (j) {
            return '<li><i class="d-sw-b d-sw-ferien"></i>' + t(j.arbeitgeber || 'Ferienjob') + ' · ' + t(j.stunden) +
                ' Std. nur in den Ferien</li>';
        })).join('');

        var ueber = Stunden.jahr();
        var jahrBl = '';
        for (var w = 0; w < JAHR_WOCHEN; w++) jahrBl += '<i class="' + (w < ueber ? 'd-an' : '') + '"></i>';

        return '<div class="d-sw' + (s > GRENZE ? ' d-sw-ueber' : '') + '">' +
            (mitKopf === false ? '' :
                '<div class="d-sw-kopf"><strong>Deine Stunden diese Woche</strong>' +
                '<span><b>' + s + '</b> von ' + GRENZE + '</span></div>') +
            '<div class="d-sw-band" role="img" aria-label="' + s + ' von ' + GRENZE + ' Stunden in dieser Woche">' +
                '<div class="d-sw-reihe">' + innen + '</div>' +
                (drueber ? '<div class="d-sw-reihe d-sw-reihe-zu">' + drueber + '</div>' : '') +
            '</div>' +
            '<p class="d-sw-skala" aria-hidden="true"><span>0</span><span>Grenze 20</span></p>' +
            (legende ? '<ul class="d-sw-legende">' + legende + '</ul>' : '') +
            '<p class="d-sw-satz">' + t(satz) + '</p>' +
            '<div class="d-sw-jahr">' +
                '<p>Wochen über 20 Stunden in den letzten 12 Monaten: <b>' + ueber + ' von ' + JAHR_WOCHEN + '</b></p>' +
                '<div class="d-sw-jahr-band' + (ueber >= 20 ? ' d-sw-knapp' : '') + '" aria-hidden="true">' + jahrBl + '</div>' +
            '</div>' +
        '</div>';
    }

    /* Übersicht: Band oder eine ruhige Einladung */
    function stundenUebersicht() {
        var block = document.getElementById('ws-stunden-block');
        var ziel = document.getElementById('ws-stunden');
        if (!block || !ziel) return;
        var jobs = Stunden.jobs();
        if (!jobs.length) {
            ziel.innerHTML = '<div class="d-sw-leer">' +
                '<span class="d-sw-leer-bl" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
                '<p><strong>Hast du schon einen Job?</strong> Trag ihn im Profil ein. Dann zeigt dir Werkstudia, ' +
                'wie viel Platz bis zur 20-Stunden-Grenze bleibt – und bei jeder Stelle, ob sie noch dazupasst.</p>' +
                '<a class="ws-btn ws-btn-secondary" href="profil.html#meine-jobs">Job eintragen</a></div>';
        } else {
            ziel.innerHTML = bandHtml(Stunden.woche());
        }
        block.hidden = false;
    }

    /* Profil: „Meine Jobs“ verwalten */
    function stundenProfil() {
        var ziel = document.getElementById('ws-meine-jobs');
        if (!ziel) return;

        function zeichnen(meldung) {
            var jobs = Stunden.jobs();
            ziel.innerHTML =
                (jobs.length
                    ? '<ul class="d-sw-liste">' + jobs.map(function (j) {
                        return '<li><div><strong>' + t(j.arbeitgeber) + '</strong>' +
                            '<span>' + t(j.stunden) + ' Std. pro Woche · seit ' + t(datumKurz(j.seit)) +
                            (j.bis ? ' · bis ' + t(datumKurz(j.bis)) : '') +
                            (j.ferien ? ' · nur in den Semesterferien' : '') + '</span></div>' +
                            '<button class="ws-btn ws-btn-quiet" type="button" data-job-weg="' + t(j.id) + '">Entfernen</button></li>';
                    }).join('') + '</ul>' + bandHtml(Stunden.woche())
                    : '<p class="ws-einst-vor">Noch kein Job eingetragen.</p>') +
                '<form class="d-sw-form" id="ws-job-form" novalidate>' +
                    '<label class="ws-field-block"><span class="ws-label">Arbeitgeber</span>' +
                        '<input class="ws-input" name="arbeitgeber" maxlength="80" required placeholder="z. B. Beispiel GmbH"></label>' +
                    '<label class="ws-field-block"><span class="ws-label">Stunden pro Woche</span>' +
                        '<input class="ws-input" name="stunden" type="number" min="1" max="40" step="1" required inputmode="numeric"></label>' +
                    '<label class="ws-field-block"><span class="ws-label">Seit wann</span>' +
                        '<input class="ws-input" name="seit" type="date" required></label>' +
                    '<label class="ws-field-block"><span class="ws-label">Bis <em>optional</em></span>' +
                        '<input class="ws-input" name="bis" type="date"></label>' +
                    '<label class="d-sw-check"><input type="checkbox" name="ferien"> Nur in den Semesterferien' +
                        ' <small>(zählt nicht zur Grenze der Vorlesungszeit)</small></label>' +
                    '<button class="ws-btn ws-btn-primary" type="submit">Job hinzufügen</button>' +
                '</form>' +
                '<p class="ws-form-status" role="status" aria-live="polite">' + t(meldung || '') + '</p>' +
                '<p class="d-fn-fuss">Mehr Stunden für eine Zeit, etwa in den Ferien? Leg sie als eigenen Eintrag mit Enddatum an. ' +
                speicherSatz() + ' Orientierung, keine Rechtsberatung – im Zweifel entscheidet deine Krankenkasse.</p>';
        }

        ziel.addEventListener('submit', function (e) {
            if (e.target.id !== 'ws-job-form') return;
            e.preventDefault();
            var f = e.target;
            var ag = f.arbeitgeber.value.trim();
            var std = Math.round(Number(f.stunden.value));
            var seit = f.seit.value;
            var bis = f.bis.value;
            if (!ag || !(std >= 1 && std <= 40) || !seit) {
                zeichnen('Bitte Arbeitgeber, Stunden (1 bis 40) und „Seit wann“ ausfüllen.');
                return;
            }
            if (bis && bis < seit) { zeichnen('„Bis“ liegt vor „Seit wann“.'); return; }
            var jobs = Stunden.jobs();
            var neu = { id: 'j' + Date.now().toString(36), arbeitgeber: ag.slice(0, 80), stunden: std,
                        seit: seit, bis: bis || '', ferien: !!f.ferien.checked };
            jobs.push(neu);
            Stunden.speichern(jobs);
            jobHoch(neu);
            zeichnen('Gespeichert.');
        });
        ziel.addEventListener('click', function (e) {
            var k = e.target.closest('[data-job-weg]');
            if (!k) return;
            var id = k.getAttribute('data-job-weg');
            Stunden.speichern(Stunden.jobs().filter(function (j) { return j.id !== id; }));
            imKontoWeg('mein_job', 'kennung', id);
            zeichnen('Entfernt.');
        });
        zeichnen();
    }

    /* Stelle: „Mit deinen 12 Stunden bei X wären es 28 …“ */
    function stundenStelle(job, seiteEl) {
        var w = Stunden.woche();
        if (!w.jahr.length || !seiteEl) return;
        var meine = Stunden.namen(w.jahr);
        var h = Number(job.stunden_pro_woche) || 0;
        var satz, klasse;
        if (h) {
            var zusammen = w.summe + h;
            if (zusammen <= GRENZE) {
                klasse = 'd-sw-passt';
                satz = 'Mit deinen ' + meine + ' wären es ' + zusammen + ' Stunden – das passt auch in die Vorlesungszeit.';
            } else {
                klasse = 'd-sw-ferien-satz';
                satz = 'Mit deinen ' + meine + ' wären es ' + zusammen + ' Stunden – nur in den Ferien möglich.';
                var min = Number(job.stunden_min) || 0;
                if (min && min < h && w.summe + min <= GRENZE) {
                    satz += ' Die Anzeige nennt ab ' + min + ' Stunden – damit ginge es auch im Semester.';
                }
            }
        } else {
            klasse = 'd-sw-offen';
            var rest = Math.max(0, GRENZE - w.summe);
            satz = 'Die Anzeige nennt keine Stunden. Neben deinen ' + meine + ' blieben dir in der Vorlesungszeit ' +
                rest + (rest === 1 ? ' Stunde.' : ' Stunden.');
        }
        var alt = seiteEl.querySelector('.d-sw-stelle');
        if (alt) alt.remove();
        var box = document.createElement('div');
        box.className = 'd-sw-stelle ' + klasse;
        box.innerHTML = '<strong>Stunden-Wächter</strong><p>' + t(satz) + '</p>' +
            '<a href="profil.html#meine-jobs">Meine Jobs</a>';
        var fakten = seiteEl.querySelector('.ws-detail-fakten');
        if (fakten && fakten.nextSibling) seiteEl.insertBefore(box, fakten.nextSibling);
        else seiteEl.insertBefore(box, seiteEl.firstChild);
    }

    /* ============================================================
       2  INTERESSIERT MICH NICHT  ·  NEU SEIT LETZTEM BESUCH (Free)
       ============================================================ */

    var Aus = {
        liste: function () { return lesen('ausgeblendet', []); },
        ist: function (id) { return Aus.liste().some(function (x) { return x.id === id; }); },
        setzen: function (eintrag) {
            var l = Aus.liste().filter(function (x) { return x.id !== eintrag.id; });
            l.unshift(eintrag);
            schreiben('ausgeblendet', l.slice(0, 500));
            ausHoch(eintrag);
        },
        weg: function (id) {
            schreiben('ausgeblendet', Aus.liste().filter(function (x) { return x.id !== id; }));
            imKontoWeg('ausgeblendet', 'job_id', id);
        }
    };

    /*  Der letzte Besuch: Ein Besuch endet nach 30 Minuten ohne Aufruf
        (gilt über alle Tabs). „Neu für dich“ ist eine Stelle, die seit dem
        Tag des letzten Besuchs erschienen ist und dir vor diesem Besuch
        noch nie gezeigt wurde.  */
    var BESUCH = null;
    function besuch() {
        if (BESUCH) return BESUCH;
        var jetzt = Date.now();
        var b = lesen('besuch', null);
        var zuletzt = lesen('zuletzt-gesucht', null);
        if (!b || !zuletzt || jetzt - zuletzt > 30 * 60 * 1000) {
            b = { start: jetzt, vorher: zuletzt };
            schreiben('besuch', b);
        }
        schreiben('zuletzt-gesucht', jetzt);
        BESUCH = b;
        return b;
    }
    var GESEHEN = null;
    function gesehen() { if (!GESEHEN) GESEHEN = lesen('gesehen', {}); return GESEHEN; }
    function gesehenMerken(ids) {
        var g = gesehen(), jetzt = Date.now(), neu = false;
        ids.forEach(function (id) { if (!g[id]) { g[id] = jetzt; neu = true; } });
        if (!neu) return;
        var alle = Object.keys(g);
        if (alle.length > 4000) {
            alle.sort(function (a, b) { return g[a] - g[b]; }).slice(0, alle.length - 4000)
                .forEach(function (id) { delete g[id]; });
        }
        schreiben('gesehen', g);
    }
    function istNeu(job) {
        var b = besuch();
        if (!b.vorher || !job) return false;
        var g = gesehen()[job.id];
        if (g && g < b.start) return false;
        var d = job.veroeffentlicht_am || job.sortdatum;
        if (!d) return false;
        return String(d).slice(0, 10) >= iso(b.vorher);
    }

    var NUR_NEU = false;
    var rueckEl = null, rueckTimer = null;

    function rueckgaengig(text, zurueck) {
        if (!rueckEl) {
            rueckEl = document.createElement('div');
            rueckEl.className = 'ws-flash d-rueck';
            rueckEl.setAttribute('role', 'status');
            rueckEl.setAttribute('aria-live', 'polite');
            document.body.appendChild(rueckEl);
        }
        rueckEl.innerHTML = '<span>' + t(text) + '</span><button type="button">Rückgängig</button>';
        rueckEl.querySelector('button').onclick = function () {
            zurueck();
            rueckEl.classList.remove('is-an');
        };
        requestAnimationFrame(function () { rueckEl.classList.add('is-an'); });
        clearTimeout(rueckTimer);
        rueckTimer = setTimeout(function () { rueckEl.classList.remove('is-an'); }, 6000);
    }

    function kartenBearbeiten(liste, stellen) {
        if (!liste) return;
        var nachId = {};
        (stellen || []).forEach(function (s) { nachId[String(s.id)] = s; });
        var ids = [];
        var mitNeu = 0;
        liste.querySelectorAll('article.ws-job').forEach(function (art) {
            if (art.classList.contains('ws-geruest') || art.classList.contains('ws-job-beispiel')) return;
            var a = art.querySelector('a[href*="stelle.html?id="], a[href*="stelle?id="]');
            if (!a) return;
            var id = (a.getAttribute('href').match(/id=([0-9a-f-]{36})/i) || [])[1];
            if (!id) return;
            ids.push(id);
            var job = nachId[id] || { id: id };
            art.setAttribute('data-job', id);
            if (Aus.ist(id)) { art.hidden = true; art.classList.add('d-aus-weg'); }
            var neu = istNeu(job);
            art.classList.toggle('d-neu', neu);
            if (neu) {
                mitNeu++;
                if (!art.querySelector('.d-neu-dir')) {
                    var p = document.createElement('p');
                    p.className = 'd-neu-dir';
                    p.textContent = 'neu für dich';
                    art.firstElementChild.insertBefore(p, art.firstElementChild.firstChild);
                }
            }
            if (!art.querySelector('.d-aus')) {
                var k = document.createElement('button');
                k.type = 'button';
                k.className = 'd-aus';
                k.setAttribute('data-aus', id);
                k.setAttribute('aria-label', 'Interessiert mich nicht – ausblenden');
                k.title = 'Interessiert mich nicht';
                k.innerHTML = KREUZ;
                art.appendChild(k);
            }
        });
        if (!liste._dAus) {
            liste._dAus = true;
            liste.addEventListener('click', function (e) {
                var k = e.target.closest('[data-aus]');
                if (!k) return;
                e.preventDefault();
                var art = k.closest('article');
                var id = k.getAttribute('data-aus');
                var titel = (art.querySelector('h3') || {}).textContent || '';
                var firma = (art.querySelector('.ws-job-firma') || {}).textContent || '';
                Aus.setzen({ id: id, titel: titel.trim().slice(0, 140), firma: firma.trim().slice(0, 100), am: iso(new Date()) });
                art.classList.add('d-aus-geht');
                setTimeout(function () { art.hidden = true; art.classList.remove('d-aus-geht'); nurNeuAnwenden(liste); auswahlZeile(liste); }, 220);
                rueckgaengig('Ausgeblendet – du findest sie im Profil', function () {
                    Aus.weg(id);
                    art.hidden = false;
                    nurNeuAnwenden(liste);
                    auswahlZeile(liste);
                });
            });
        }
        gesehenMerken(ids);
        if (liste.id === 'ws-liste') { neuLeiste(liste, mitNeu); auswahlZeile(liste); nurNeuAnwenden(liste); }
    }

    function neuLeiste(liste, mitNeu) {
        var meta = document.querySelector('.ws-jobs-meta');
        if (!meta) return;
        var k = document.getElementById('ws-nur-neu');
        if (!k) {
            k = document.createElement('button');
            k.type = 'button';
            k.id = 'ws-nur-neu';
            k.className = 'ws-artknopf d-nur-neu';
            k.addEventListener('click', function () {
                NUR_NEU = !NUR_NEU;
                k.setAttribute('aria-pressed', NUR_NEU ? 'true' : 'false');
                nurNeuAnwenden(liste);
            });
            meta.appendChild(k);
        }
        var n = liste.querySelectorAll('article.d-neu:not(.d-aus-weg)').length;
        k.hidden = !n && !NUR_NEU;
        k.setAttribute('aria-pressed', NUR_NEU ? 'true' : 'false');
        k.innerHTML = '<i aria-hidden="true"></i>Nur neue <span>' + n + '</span>';
    }

    function nurNeuAnwenden(liste) {
        liste.classList.toggle('d-nur-neu-an', NUR_NEU);
        var leer = document.getElementById('ws-nur-neu-leer');
        var sichtbar = liste.querySelectorAll('article.d-neu:not([hidden])').length;
        if (NUR_NEU && !sichtbar) {
            if (!leer) {
                leer = document.createElement('p');
                leer.id = 'ws-nur-neu-leer';
                leer.className = 'd-fn-leer';
                liste.parentNode.insertBefore(leer, liste);
            }
            leer.textContent = 'Seit deinem letzten Besuch ist hier nichts Neues dazugekommen.';
            leer.hidden = false;
        } else if (leer) leer.hidden = true;
    }

    function auswahlZeile(liste) {
        var meta = document.querySelector('.ws-jobs-meta');
        if (!meta) return;
        var n = liste.querySelectorAll('article.d-aus-weg[hidden], article[hidden][data-job]').length;
        var z = document.getElementById('ws-aus-zeile');
        if (!z) {
            z = document.createElement('a');
            z.id = 'ws-aus-zeile';
            z.className = 'd-aus-zeile';
            z.href = 'profil.html#ausgeblendet';
            meta.appendChild(z);
        }
        z.hidden = !n;
        z.textContent = n + (n === 1 ? ' ausgeblendet' : ' ausgeblendet') + ' · verwalten';
    }

    /* Profil: Liste der ausgeblendeten Stellen */
    function ausProfil() {
        var ziel = document.getElementById('ws-ausgeblendet');
        if (!ziel) return;
        function zeichnen() {
            var l = Aus.liste();
            ziel.innerHTML = l.length
                ? '<ul class="d-sw-liste">' + l.map(function (x) {
                    return '<li><div><a href="stelle.html?id=' + t(x.id) + '"><strong>' + t(x.titel || 'Stelle') + '</strong></a>' +
                        '<span>' + t(x.firma || '') + (x.am ? ' · ausgeblendet am ' + t(datumKurz(x.am)) : '') + '</span></div>' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-wieder="' + t(x.id) + '">Wieder zeigen</button></li>';
                }).join('') + '</ul>'
                : '<p class="ws-einst-vor">Keine. Mit dem Kreuz an einer Stellenkarte blendest du Stellen aus, die dich nicht interessieren.</p>';
        }
        ziel.addEventListener('click', function (e) {
            var k = e.target.closest('[data-wieder]');
            if (!k) return;
            Aus.weg(k.getAttribute('data-wieder'));
            zeichnen();
            flash('Die Stelle erscheint wieder in deinen Listen');
        });
        zeichnen();
    }

    /* ============================================================
       3  ÄHNLICHE STELLEN (Free)
       ============================================================ */

    function aehnlichKarte(j) {
        var std = window.WSJobs ? WSJobs.stundenText(j) : null;
        var teile = [];
        if (j.ort) teile.push(t(j.ort));
        if (j.entfernung_km != null && !isNaN(j.entfernung_km)) teile.push(zahl(Math.round(j.entfernung_km * 10) / 10) + ' km');
        teile.push(std ? t(std) : 'Stunden offen');
        return '<a class="d-ae-karte" href="stelle.html?id=' + t(j.id) + '">' +
            '<span class="d-ae-titel">' + t(j.titel) + '</span>' +
            '<span class="d-ae-firma">' + t(j.arbeitgeber || 'Arbeitgeber nicht genannt') + '</span>' +
            '<span class="d-ae-zeile">' + teile.join(' · ') + '</span></a>';
    }

    async function aehnlichSuchen(basis, ohneId, profil) {
        if (!window.WSJobs) return [];
        var wunsch = profil && profil.stunden_pro_woche ? Number(profil.stunden_pro_woche) : null;
        var versuche = [
            { bereich: basis.bereich, ort: basis.ort, umkreis: 25, stunden: wunsch },
            { bereich: basis.bereich, ort: basis.ort, umkreis: 50 },
            { bereich: basis.bereich }
        ];
        var gefunden = [], schon = {};
        schon[ohneId] = true;
        for (var i = 0; i < versuche.length && gefunden.length < 3; i++) {
            var f = versuche[i];
            if (!f.bereich && !f.ort) continue;
            if (f.ort === undefined) delete f.ort;
            try {
                var res = await WSJobs.laden(f, 0, 11);
                (res.stellen || []).forEach(function (j) {
                    if (schon[j.id] || Aus.ist(j.id)) return;
                    schon[j.id] = true;
                    gefunden.push(j);
                });
            } catch (e) { break; }
        }
        /* Nähe zuerst, dann wie gut die Stunden zum Wunsch passen */
        gefunden.sort(function (a, b) {
            var ea = a.entfernung_km == null ? 999 : a.entfernung_km, eb = b.entfernung_km == null ? 999 : b.entfernung_km;
            if (ea !== eb) return ea - eb;
            if (!wunsch) return 0;
            var sa = a.stunden_pro_woche ? Math.abs(a.stunden_pro_woche - wunsch) : 10;
            var sb = b.stunden_pro_woche ? Math.abs(b.stunden_pro_woche - wunsch) : 10;
            return sa - sb;
        });
        return gefunden.slice(0, 3);
    }

    async function aehnlichZeigen(ziel, basis, ohneId, profil, titel) {
        var box = document.createElement('section');
        box.className = 'd-aehnlich';
        box.innerHTML = '<h2>' + t(titel || 'Ähnlich') + '</h2>' +
            '<p class="d-aehnlich-unter">Gleicher Bereich, in der Nähe, passende Stunden.</p>' +
            '<div class="d-aehnlich-liste"><span class="d-ae-geruest"></span><span class="d-ae-geruest"></span><span class="d-ae-geruest"></span></div>';
        ziel.appendChild(box);
        var l = await aehnlichSuchen(basis, ohneId, profil);
        var liste = box.querySelector('.d-aehnlich-liste');
        if (!l.length) { box.remove(); return; }
        liste.innerHTML = l.map(aehnlichKarte).join('');
    }

    /* ============================================================
       4  ANZEIGE MELDEN (Free)
       ============================================================ */

    var GRUENDE = [
        { wert: 'abgelaufen',       text: 'Die Stelle ist abgelaufen' },
        { wert: 'stunden',          text: 'Die Stunden stimmen nicht' },
        { wert: 'kein_werkstudent', text: 'Das ist kein Werkstudentenjob' },
        { wert: 'sonstiges',        text: 'Etwas anderes' }
    ];

    function meldenHtml(job) {
        var schon = lesen('gemeldet', {})[job.id];
        if (schon) {
            return '<div class="d-melden d-melden-fertig"><p><strong>Danke für deine Meldung.</strong> ' +
                'Wir sehen uns die Anzeige an.</p></div>';
        }
        return '<div class="d-melden">' +
            '<button class="d-melden-auf" type="button" aria-expanded="false" aria-controls="ws-melden-form">' +
                'Stimmt etwas nicht? <span>Anzeige melden</span></button>' +
            '<form class="d-melden-form" id="ws-melden-form" hidden novalidate>' +
                '<fieldset><legend>Was stimmt nicht?</legend>' +
                GRUENDE.map(function (g, i) {
                    return '<label class="d-melden-grund"><input type="radio" name="grund" value="' + g.wert + '"' +
                        (i === 0 ? ' required' : '') + '> ' + t(g.text) + '</label>';
                }).join('') +
                '</fieldset>' +
                '<label class="ws-field-block"><span class="ws-label">Was genau? <em>freiwillig</em></span>' +
                    '<textarea class="ws-input" name="text" rows="3" maxlength="500" ' +
                    'placeholder="z. B. Laut Firmenseite seit Oktober besetzt"></textarea></label>' +
                '<div class="d-melden-knoepfe">' +
                    '<button class="ws-btn ws-btn-primary" type="submit">Meldung senden</button>' +
                    '<button class="ws-btn ws-btn-quiet" type="button" data-melden-zu>Abbrechen</button>' +
                '</div>' +
                '<p class="d-fn-fuss">Wir prüfen jede Meldung von Hand und entscheiden dann, ob die Anzeige bleibt. ' +
                'Gespeichert werden Stelle, Grund, dein Text und dein Konto.</p>' +
                '<p class="ws-form-status" role="status" aria-live="polite"></p>' +
            '</form>' +
        '</div>';
    }

    function meldenBinden(box, job) {
        var auf = box.querySelector('.d-melden-auf');
        var form = box.querySelector('form');
        if (!auf || !form) return;
        auf.addEventListener('click', function () {
            form.hidden = !form.hidden;
            auf.setAttribute('aria-expanded', form.hidden ? 'false' : 'true');
            if (!form.hidden) { var r = form.querySelector('input'); if (r) r.focus(); }
        });
        form.querySelector('[data-melden-zu]').addEventListener('click', function () {
            form.hidden = true; auf.setAttribute('aria-expanded', 'false'); auf.focus();
        });
        form.addEventListener('submit', async function (e) {
            e.preventDefault();
            var status = form.querySelector('.ws-form-status');
            var grund = (form.querySelector('input[name="grund"]:checked') || {}).value;
            var text = form.text.value.trim().slice(0, 500);
            if (!grund) { status.textContent = 'Bitte wähl einen Grund.'; return; }
            var knopf = form.querySelector('[type="submit"]');
            knopf.disabled = true;
            status.textContent = 'Wird gesendet …';

            var ok = false, fehlt = false, hinweis = '';
            try {
                var res = await db().rpc('anzeige_melden', { p_job_id: job.id, p_grund: grund, p_text: text || null });
                if (res.error) {
                    fehlt = res.error.code === 'PGRST202' || /Could not find the function|does not exist/i.test(res.error.message || '');
                    if (!fehlt) hinweis = 'Das hat gerade nicht geklappt.';
                } else if (res.data && res.data.ok === false) {
                    hinweis = res.data.hinweis || 'Das hat gerade nicht geklappt.';
                } else ok = true;
            } catch (err) { fehlt = true; }

            if (ok) {
                var g = lesen('gemeldet', {}); g[job.id] = iso(new Date()); schreiben('gemeldet', g);
                box.className = 'd-melden d-melden-fertig';
                box.innerHTML = '<p><strong>Danke für deine Meldung.</strong> Wir sehen uns die Anzeige an.</p>';
                flash('Gemeldet – danke');
                return;
            }
            knopf.disabled = false;
            if (fehlt) {
                /*  Ohne die Datenbank-Funktion: eine fertige Mail an den
                    Meldeweg aus dem Impressum (Art. 16 DSA).  */
                var gText = (GRUENDE.filter(function (x) { return x.wert === grund; })[0] || {}).text || grund;
                var body = 'Stelle: ' + (job.titel || '') + ' (' + (job.arbeitgeber || '') + ')\n' +
                    'Link: https://werkstudia.de/stelle?id=' + job.id + '\n' +
                    'Grund: ' + gText + (text ? '\nGenauer: ' + text : '');
                status.innerHTML = 'Direkt melden geht gerade nicht. ' +
                    '<a href="mailto:kontakt@werkstudia.de?subject=' + encodeURIComponent('Anzeige melden') +
                    '&body=' + encodeURIComponent(body) + '">Als Mail an kontakt@werkstudia.de schicken</a>';
            } else status.textContent = hinweis;
        });
    }

    /* ============================================================
       5  DATEN HERUNTERLADEN (Free)
       ============================================================ */

    function ohneGeheimes(wert) {
        if (Array.isArray(wert)) return wert.map(ohneGeheimes);
        if (wert && typeof wert === 'object') {
            var o = {};
            Object.keys(wert).forEach(function (k) { if (!/token/i.test(k)) o[k] = ohneGeheimes(wert[k]); });
            return o;
        }
        return wert;
    }

    async function datenSammeln() {
        var c = db();
        var u = window.WS ? await WS.nutzer() : null;
        async function tabelle(name) {
            try {
                var r = await c.from(name).select('*');
                return r.error ? null : (r.data || []);
            } catch (e) { return null; }
        }
        var profil = await tabelle('profil');
        var lokal = function (k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
        return ohneGeheimes({
            erstellt_am: new Date().toISOString(),
            hinweis: 'Deine Daten bei Werkstudia (Art. 15 und 20 DSGVO). Stellenanzeigen selbst sind nicht enthalten, nur deine Einträge dazu.',
            konto: { email: u && u.email ? u.email : null, angelegt_am: u && u.created_at ? u.created_at : null },
            profil: Array.isArray(profil) ? (profil[0] || null) : (profil || null),
            bewerbungen: await tabelle('bewerbung'),
            merkliste: await tabelle('merkliste'),
            lebenslauf: await tabelle('lebenslauf'),
            anschreiben: await tabelle('anschreiben'),
            gespeicherte_suchen: await tabelle('suche_wache'),
            beobachtete_arbeitgeber: await tabelle('arbeitgeber_wache'),
            nur_in_diesem_browser: {
                meine_jobs: Stunden.jobs(),
                ausgeblendete_stellen: Aus.liste(),
                gemeldete_stellen: lesen('gemeldet', {}),
                bewerbungsmappe_checklisten: lesen('mappe', {}),
                pruefungsplan: lokal('ws-pruefplan'),
                arbeitsweg_start: (function () { try { return localStorage.getItem('ws-arbeitsweg-start'); } catch (e) { return null; } })()
            }
        });
    }

    function datenProfil() {
        var ziel = document.getElementById('ws-daten-laden');
        if (!ziel) return;
        ziel.innerHTML =
            '<div class="d-daten">' +
                '<button class="ws-btn ws-btn-secondary" type="button" id="ws-daten-knopf">Meine Daten herunterladen</button>' +
            '</div>' +
            '<p class="d-fn-fuss">Eine Datei mit deinem Profil, deinen Bewerbungen, der Merkliste mit Notizen, ' +
            'Lebenslauf, Anschreiben, gespeicherten Suchen und beobachteten Arbeitgebern – dazu, was nur in diesem ' +
            'Browser liegt (Meine Jobs, ausgeblendete Stellen). Format JSON, lesbar mit jedem Texteditor.</p>' +
            '<p class="ws-form-status" id="ws-daten-status" role="status" aria-live="polite"></p>';
        var k = document.getElementById('ws-daten-knopf');
        var st = document.getElementById('ws-daten-status');
        k.addEventListener('click', async function () {
            k.disabled = true;
            st.textContent = 'Wird zusammengestellt …';
            try {
                var daten = await datenSammeln();
                var blob = new Blob([JSON.stringify(daten, null, 2)], { type: 'application/json' });
                var a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'werkstudia-meine-daten-' + iso(new Date()) + '.json';
                document.body.appendChild(a);
                a.click();
                setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
                st.textContent = 'Fertig – die Datei liegt in deinen Downloads.';
            } catch (e) {
                st.textContent = 'Das hat gerade nicht geklappt. Versuch es gleich noch einmal.';
            }
            k.disabled = false;
        });
    }

    /* ============================================================
       6  BEWERBUNGS-AUSWERTUNG (Pro)
       ============================================================ */

    var BEWORBEN = ['beworben', 'nachgefasst', 'gespraech', 'zusage', 'absage'];
    var ANTWORT = ['gespraech', 'zusage', 'absage'];
    var GESPRAECH = ['gespraech', 'zusage'];

    function median(l) {
        if (!l.length) return null;
        var s = l.slice().sort(function (a, b) { return a - b; });
        var m = Math.floor(s.length / 2);
        return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
    }

    async function auswertungDaten() {
        var akt = window.WSKonto ? await WSKonto.aktivitaeten() : [];
        var c = db();
        var zeilen = {};
        try {
            var r = await c.from('bewerbung').select('job_id,status,beworben_am,aktualisiert_am,rueckmeldung_am,nachgefasst_am');
            (r.data || []).forEach(function (b) { zeilen[b.job_id] = b; });
        } catch (e) { /* ohne Zeitangaben fehlt nur die Dauer */ }
        var mitBrief = {};
        try {
            var a = await c.from('anschreiben').select('job_id');
            (a.data || []).forEach(function (x) { if (x.job_id) mitBrief[x.job_id] = true; });
        } catch (e) { /* ohne Anschreiben-Vergleich */ }

        var liste = akt.filter(function (e) { return BEWORBEN.indexOf(e.status) >= 0; }).map(function (e) {
            var b = zeilen[e.job_id] || {};
            return {
                status: e.status,
                bereich: e.kategorie || 'Ohne Bereich',
                brief: !!mitBrief[e.job_id],
                nachgefasst: !!(e.nachgefasst_am || b.nachgefasst_am || e.status === 'nachgefasst'),
                beworben: b.beworben_am || null,
                antwort: b.rueckmeldung_am || (ANTWORT.indexOf(e.status) >= 0 ? b.aktualisiert_am : null)
            };
        });
        return liste;
    }

    function quote(teil, ganz) { return ganz ? Math.round(teil / ganz * 100) : 0; }

    function vergleichZeilen(liste, gruppe, namen) {
        var g = {};
        liste.forEach(function (e) {
            var k = gruppe(e);
            g[k] = g[k] || { n: 0, gespraech: 0 };
            g[k].n++;
            if (GESPRAECH.indexOf(e.status) >= 0) g[k].gespraech++;
        });
        var keys = Object.keys(g).filter(function (k) { return g[k].n >= 2; });
        if (keys.length < 2) return '';
        keys.sort(function (a, b) { return quote(g[b].gespraech, g[b].n) - quote(g[a].gespraech, g[a].n) || g[b].n - g[a].n; });
        var beste = keys.length ? quote(g[keys[0]].gespraech, g[keys[0]].n) : 0;
        return keys.slice(0, 4).map(function (k) {
            var q = quote(g[k].gespraech, g[k].n);
            return '<div class="d-ausw-zeile' + (q > 0 && q === beste && keys.length > 1 ? ' d-vorn' : '') + '">' +
                '<span class="d-ausw-name">' + t(namen ? namen[k] : k) + '</span>' +
                '<span class="d-vgl-balken"><i style="--w:' + q + '%"></i></span>' +
                '<span class="d-ausw-wert">' + g[k].gespraech + ' von ' + g[k].n + '</span></div>';
        }).join('');
    }

    function auswertungHtml(liste) {
        var n = liste.length;
        if (n < 5) {
            var bl = '';
            for (var i = 0; i < 5; i++) bl += '<i class="' + (i < n ? 'd-an' : '') + '"></i>';
            return '<div class="d-vgl d-ausw">' +
                '<p class="d-ausw-kicker">Noch zu wenig</p>' +
                '<p class="d-ausw-gross">Ab fünf Bewerbungen zeigt diese Tafel, wo es klappt.</p>' +
                '<div class="d-vgl-woche d-ausw-fuenf">' + bl + '</div>' +
                '<p class="d-vgl-woche-text">' + n + ' von 5 eingetragen</p></div>';
        }
        var antworten = liste.filter(function (e) { return ANTWORT.indexOf(e.status) >= 0; });
        var gespraeche = liste.filter(function (e) { return GESPRAECH.indexOf(e.status) >= 0; }).length;
        var tage = antworten.map(function (e) {
            if (!e.beworben || !e.antwort) return null;
            var d = Math.round((new Date(e.antwort) - new Date(e.beworben)) / 864e5);
            return d >= 0 && d < 365 ? d : null;
        }).filter(function (d) { return d !== null; });
        var dauer = tage.length >= 2 ? median(tage) : null;

        var bereich = vergleichZeilen(liste, function (e) { return e.bereich; });
        var brief = vergleichZeilen(liste, function (e) { return e.brief ? 'mit' : 'ohne'; },
            { mit: 'Mit Anschreiben aus Werkstudia', ohne: 'Ohne' });
        var nach = vergleichZeilen(liste, function (e) { return e.nachgefasst ? 'ja' : 'nein'; },
            { ja: 'Nachgefasst', nein: 'Nicht nachgefasst' });

        function teil(titel, inhalt) {
            return '<div class="d-ausw-teil"><p class="d-ausw-teil-titel">' + t(titel) + '</p>' +
                (inhalt || '<p class="d-ausw-leer">Noch zu wenig zum Vergleichen – je Gruppe mindestens zwei Bewerbungen.</p>') + '</div>';
        }

        return '<div class="d-vgl d-ausw">' +
            '<div class="d-ausw-zahlen">' +
                '<div><b>' + quote(antworten.length, n) + ' %</b><span>Antwortquote · ' + antworten.length + ' von ' + n + '</span></div>' +
                '<div><b>' + (dauer === null ? '–' : 'ca. ' + dauer + (dauer === 1 ? ' Tag' : ' Tage')) + '</b><span>bis zur Antwort' +
                    (dauer === null ? ' · noch zu wenig Antworten mit Datum' : ' · Mittel aus ' + tage.length) + '</span></div>' +
                '<div><b>' + gespraeche + '</b><span>' + (gespraeche === 1 ? 'Gespräch' : 'Gespräche') + ' · ' + quote(gespraeche, n) + ' % der Bewerbungen</span></div>' +
            '</div>' +
            '<p class="d-ausw-zwischen">Wo es zum Gespräch kam</p>' +
            teil('Nach Bereich', bereich) +
            teil('Anschreiben', brief) +
            teil('Nachfassen', nach) +
        '</div>' +
        '<p class="d-vgl-fuss">Gezählt werden Stellen, die du als beworben eingetragen hast. Antwort heißt Gespräch, Zusage oder Absage; ' +
        'die Dauer reicht bis zu dem Tag, an dem du die Antwort eingetragen hast. Die Größe der Firma nennt kaum eine Anzeige – deshalb fehlt sie.</p>';
    }

    function auswertungGrau() {
        function grau() { return '<span class="d-vgl-grau"></span>'; }
        return '<div class="d-vgl d-ausw d-vgl-free">' +
            '<div class="d-ausw-zahlen"><div>' + grau() + '<span>Antwortquote</span></div>' +
            '<div>' + grau() + '<span>bis zur Antwort</span></div><div>' + grau() + '<span>Gespräche</span></div></div>' +
            '<p class="d-ausw-zwischen">Wo es zum Gespräch kam</p>' +
            ['Nach Bereich', 'Anschreiben', 'Nachfassen'].map(function (x) {
                return '<div class="d-ausw-teil"><p class="d-ausw-teil-titel">' + x + '</p>' +
                    '<div class="d-ausw-zeile"><span class="d-ausw-name">' + grau() + '</span><span class="d-vgl-balken"><i style="--w:40%"></i></span></div></div>';
            }).join('') +
            '<div class="d-vgl-schloss"><span class="ws-pro-zeichen">Pro</span>' +
                '<h3>Die Bewerbungs-Auswertung gehört zu Pro</h3>' +
                '<p>Antwortquote, Zeit bis zur Antwort und wo es zum Gespräch kam – nach Bereich, mit oder ohne Anschreiben, ' +
                'mit oder ohne Nachfassen. Ab fünf Bewerbungen, aus deinen eigenen Einträgen.</p>' +
                '<a class="ws-btn ws-btn-primary" href="pro.html">Ansehen, was Pro kann</a></div>' +
        '</div>';
    }

    async function auswertungSeite() {
        var tab = document.getElementById('ws-tabelle');
        if (!tab || !window.WSKonto) return;
        var ctx = await WS.schuetzen({ profil: true });
        if (!ctx) return;
        await WSKonto.stufeLaden();
        var block = document.createElement('section');
        block.className = 'ws-block d-ausw-block';
        block.id = 'ws-auswertung';
        block.innerHTML = '<div class="ws-block-kopf"><h2>Was deine Bewerbungen zeigen</h2>' +
            (istPro() ? '' : '<span class="ws-pro-zeichen">Pro</span>') + '</div><div id="ws-auswertung-inhalt"></div>';
        tab.parentNode.insertBefore(block, tab.nextSibling);
        var inhalt = document.getElementById('ws-auswertung-inhalt');
        async function zeichnen() {
            if (!istPro()) { inhalt.innerHTML = auswertungGrau(); return; }
            inhalt.innerHTML = auswertungHtml(await auswertungDaten());
        }
        await zeichnen();
        /* Status geändert? Kurz danach neu rechnen. */
        var warte = null;
        tab.addEventListener('click', function () { clearTimeout(warte); warte = setTimeout(zeichnen, 1800); });
    }

    /* ============================================================
       7  BEWERBUNGSMAPPE (Pro)
       ============================================================ */

    var UNTERLAGEN = [
        { id: 'zeugnis',   muster: /zeugnis/i,                                        text: 'Zeugnisse (Schule, Ausbildung, frühere Jobs)' },
        { id: 'portfolio', muster: /portfolio|arbeitsprobe/i,                         text: 'Arbeitsproben oder Portfolio' },
        { id: 'motiv',     muster: /motivationsschreiben/i,                           text: 'Motivationsschreiben' },
        { id: 'gehalt',    muster: /gehaltsvorstellung|lohnvorstellung|verg[uü]tungsvorstellung/i, text: 'Deine Gehaltsvorstellung (Stundenlohn)' },
        { id: 'eintritt',  muster: /eintrittstermin|fr[uü]hestm[oö]glich|verf[uü]gbarkeit/i,      text: 'Frühester Starttermin und Stunden pro Woche' }
    ];

    function mappeCheckliste(job) {
        var text = (job.titel || '') + ' ' + (job.beschreibung || '');
        var punkte = [
            { id: 'lebenslauf', text: 'Lebenslauf – mit den Punkten aus Schritt 1 weiter oben', art: 'üblich' },
            { id: 'brief', text: 'Anschreiben aus Schritt 2', art: 'üblich' },
            { id: 'noten', text: 'Aktuelle Notenübersicht', art: 'üblich' },
            { id: 'immatrikulation', text: 'Immatrikulationsbescheinigung', art: 'üblich' }
        ];
        UNTERLAGEN.forEach(function (u) {
            if (u.muster.test(text)) punkte.push({ id: u.id, text: u.text, art: 'steht in der Anzeige' });
        });
        if (!job.stunden_pro_woche) punkte.push({ id: 'stundenfrage', text: 'Nach den Stunden fragen – die Anzeige nennt keine', art: 'fehlt in der Anzeige' });
        return punkte;
    }

    async function mappeHtml(d) {
        var job = d.job;
        var stand = (lesen('mappe', {})[job.id] || {});

        /* Schritt 1: Lebenslauf-Abgleich (gleiche Regeln wie der Pro-Block) */
        var s1 = '<p class="ws-einsch-satz">Der Abgleich ist gerade nicht erreichbar.</p>';
        try {
            if (d.abgleichLaden && d.abgleichHtml) {
                var a = await d.abgleichLaden();
                if (a && a.ok) {
                    var hervor = (a.ergebnis || []).filter(function (x) { return x.stand === 'ja'; }).map(function (x) { return x.name; });
                    s1 = (hervor.length
                        ? '<p class="d-mappe-tipp"><b>Hervorheben:</b> ' + t(hervor.slice(0, 6).join(', ')) +
                          ' – das steht in der Anzeige und in deinem Lebenslauf. Stell es dort nach oben.</p>'
                        : '') + d.abgleichHtml(a);
                } else if (a && a.text) s1 = '<p class="ws-einsch-satz">' + t(a.text) + '</p>';
            }
        } catch (e) { /* bleibt beim Hinweis */ }

        /* Schritt 2: Anschreiben-Vorschlag */
        var brief = null;
        try {
            var r = await db().from('anschreiben').select('job_id,aktualisiert_am').eq('job_id', job.id).maybeSingle();
            brief = r && r.data ? r.data : null;
        } catch (e) { brief = null; }
        var blick = window.WSJobs ? WSJobs.anzeigeBlick(job) : { aufgaben: [] };
        var aufgaben = (blick.aufgaben || []).slice(0, 3);
        var skills = (job.skills || []).slice(0, 4);
        var s2 = brief
            ? '<p>Du hast schon ein Anschreiben zu dieser Stelle' +
              (brief.aktualisiert_am ? ' – zuletzt geändert am ' + t(datumKurz(brief.aktualisiert_am)) : '') + '.</p>' +
              '<a class="ws-btn ws-btn-secondary" href="anschreiben.html?job=' + t(job.id) + '">Anschreiben öffnen</a>'
            : '<p>Der Vorschlag füllt die fünf Fragen deines Anschreibens mit dem, was diese Anzeige verlangt' +
              (skills.length ? ' (' + t(skills.join(', ')) + ')' : '') + '. Was in [eckigen Klammern] steht, ersetzt du durch dein eigenes Beispiel.</p>' +
              (aufgaben.length ? '<p class="ws-einsch-titel">Darauf gehst du am besten ein</p><ul class="d-mappe-liste">' +
                  aufgaben.map(function (x) { return '<li>' + t(x) + '</li>'; }).join('') + '</ul>' : '') +
              '<a class="ws-btn ws-btn-secondary" href="anschreiben.html?job=' + t(job.id) + '&amp;vorschlag=1">Anschreiben mit Vorschlag öffnen</a>';

        /* Schritt 3: Checkliste */
        var punkte = mappeCheckliste(job);
        var s3 = '<ul class="d-mappe-check">' + punkte.map(function (p) {
            return '<li><label><input type="checkbox" data-mappe-punkt="' + t(p.id) + '"' + (stand[p.id] ? ' checked' : '') + '>' +
                '<span>' + t(p.text) + '</span><em>' + t(p.art) + '</em></label></li>';
        }).join('') + '</ul>';
        var erledigt = punkte.filter(function (p) { return stand[p.id]; }).length;

        function schritt(nr, titel, inhalt) {
            return '<li class="d-mappe-schritt"><div class="d-mappe-nr" aria-hidden="true">' + nr + '</div>' +
                '<div class="d-mappe-inhalt"><h3>' + t(titel) + '</h3>' + inhalt + '</div></li>';
        }

        return '<div class="d-mappe-kopf">' +
                '<button class="ws-btn ws-btn-quiet" type="button" data-mappe-zu>← Zurück zur Anzeige</button>' +
                '<p class="d-mappe-kicker"><span class="ws-pro-zeichen">Pro</span> Bewerbungsmappe</p>' +
                '<h2>In drei Schritten zur Bewerbung' + (job.arbeitgeber ? ' bei ' + t(job.arbeitgeber) : '') + '</h2>' +
                '<div class="d-vgl-woche d-mappe-stand" aria-hidden="true"><i class="d-an"></i><i class="' + (brief ? 'd-an' : '') + '"></i><i class="' +
                    (erledigt === punkte.length ? 'd-an' : '') + '"></i></div>' +
            '</div>' +
            '<ol class="d-mappe-schritte">' +
                schritt(1, 'Lebenslauf abgleichen', s1) +
                schritt(2, 'Anschreiben vorbereiten', s2) +
                schritt(3, 'Unterlagen zusammenstellen', s3 + '<p class="d-fn-fuss" data-mappe-zahl>' + erledigt + ' von ' + punkte.length + ' bereit · gespeichert nur in diesem Browser</p>') +
            '</ol>' +
            '<div class="d-mappe-ende">' +
                (job.bewerbungslink
                    ? '<button class="ws-btn ws-btn-primary" type="button" data-mappe-bewerben>Zur Bewerbung</button>'
                    : '<p>Für diese Stelle liegt uns kein Bewerbungslink vor.</p>') +
                '<p class="d-fn-fuss">Werkstudia verschickt nichts. Du bewirbst dich direkt beim Arbeitgeber.</p>' +
            '</div>';
    }

    var MAPPE = null;

    async function mappeOeffnen(d) {
        var inhalt = document.getElementById('ws-inhalt');
        var detail = inhalt && inhalt.querySelector('.ws-detail');
        if (!detail) return;
        if (!istPro()) { WSKonto.proHinweis('Die Bewerbungsmappe'); return; }
        var box = document.getElementById('ws-mappe');
        if (!box) {
            box = document.createElement('section');
            box.id = 'ws-mappe';
            box.className = 'd-mappe';
            box.setAttribute('aria-live', 'polite');
            inhalt.insertBefore(box, detail);
        }
        box.innerHTML = '<p class="ws-einst-vor">Die Mappe wird zusammengestellt …</p>';
        box.hidden = false;
        detail.hidden = true;
        document.body.classList.add('d-mappe-offen');
        if (location.hash !== '#mappe') history.pushState(null, '', location.pathname + location.search + '#mappe');
        box.innerHTML = await mappeHtml(d);
        var kopf = box.querySelector('h2');
        if (kopf) { kopf.setAttribute('tabindex', '-1'); kopf.focus({ preventScroll: true }); }
        window.scrollTo({ top: Math.max(0, box.getBoundingClientRect().top + window.scrollY - 90) });

        box.onclick = function (e) {
            if (e.target.closest('[data-mappe-zu]')) { mappeSchliessen(true); return; }
            if (e.target.closest('[data-mappe-bewerben]')) {
                var b = document.getElementById('ws-bewerben');
                if (b) b.click();
            }
        };
        box.onchange = function (e) {
            var k = e.target.closest('[data-mappe-punkt]');
            if (!k) return;
            var alle = lesen('mappe', {});
            alle[d.job.id] = alle[d.job.id] || {};
            alle[d.job.id][k.getAttribute('data-mappe-punkt')] = k.checked;
            var ids = Object.keys(alle);
            if (ids.length > 60) delete alle[ids[0]];
            schreiben('mappe', alle);
            var n = box.querySelectorAll('[data-mappe-punkt]').length;
            var an = box.querySelectorAll('[data-mappe-punkt]:checked').length;
            var z = box.querySelector('[data-mappe-zahl]');
            if (z) z.textContent = an + ' von ' + n + ' bereit · gespeichert nur in diesem Browser';
            var st = box.querySelectorAll('.d-mappe-stand i');
            if (st[2]) st[2].className = an === n ? 'd-an' : '';
        };
    }

    function mappeSchliessen(zurueck) {
        var box = document.getElementById('ws-mappe');
        var detail = document.querySelector('#ws-inhalt .ws-detail');
        if (box) box.hidden = true;
        if (detail) detail.hidden = false;
        document.body.classList.remove('d-mappe-offen');
        if (zurueck && location.hash === '#mappe') history.back();
        var k = document.getElementById('ws-mappe-knopf');
        if (k) k.focus({ preventScroll: true });
    }

    window.addEventListener('popstate', function () {
        if (!MAPPE) return;
        if (location.hash === '#mappe') mappeOeffnen(MAPPE);
        else mappeSchliessen(false);
    });

    /* ============================================================
       Seiten
       ============================================================ */

    /* Stellenanzeige: Stunden-Wächter, Mappe, Melden, Ähnlich */
    document.addEventListener('ws:stelle', async function (e) {
        var d = e.detail || {};
        var job = d.job;
        if (!job) return;
        await geladen;
        var inhalt = document.getElementById('ws-inhalt');
        var haupt = inhalt && inhalt.querySelector('.ws-detail-main');
        var seiteEl = inhalt && inhalt.querySelector('.ws-detail-seite');
        if (!d.nutzerId) return;

        stundenStelle(job, seiteEl);

        /* Mappe: Knopf vor „Zur Bewerbung“ */
        MAPPE = d;
        if (seiteEl && !document.getElementById('ws-mappe-knopf')) {
            if (window.WSKonto) await WSKonto.stufeLaden();
            var k = document.createElement('button');
            k.type = 'button';
            k.id = 'ws-mappe-knopf';
            k.className = 'ws-btn ws-btn-secondary d-mappe-knopf';
            k.innerHTML = 'Bewerbung vorbereiten' + proMini();
            var vor = document.getElementById('ws-bewerben') || seiteEl.querySelector('#ws-merken, .ws-detail-quelle');
            if (vor) seiteEl.insertBefore(k, vor); else seiteEl.appendChild(k);
            k.addEventListener('click', function () { mappeOeffnen(d); });
            if (location.hash === '#mappe' && istPro()) mappeOeffnen(d);
        }

        if (haupt) {
            var m = document.createElement('div');
            m.innerHTML = meldenHtml(job);
            var box = m.firstChild;
            haupt.appendChild(box);
            meldenBinden(box, job);
            aehnlichZeigen(haupt, { bereich: job.kategorie, ort: job.ort }, job.id, d.profil, 'Ähnlich');
        }
    });

    /* Stelle nicht mehr ausgeschrieben: Ähnliche direkt an dieser Stelle */
    document.addEventListener('ws:stelle-weg', async function (e) {
        var id = (e.detail || {}).id;
        var inhalt = document.getElementById('ws-inhalt');
        if (!inhalt || !window.WS) return;
        await geladen;
        if (!UID) return;
        var basis = { bereich: null, ort: null };
        var profil = null;
        try {
            var akt = window.WSKonto ? await WSKonto.aktivitaeten() : [];
            var x = akt.filter(function (a) { return a.job_id === id; })[0];
            if (x) { basis.bereich = x.kategorie || null; basis.ort = x.ort || null; }
            profil = await WS.profilLaden();
            if (!basis.bereich && profil && profil.interessen && profil.interessen.length) basis.bereich = profil.interessen[0];
            if (!basis.ort && profil) basis.ort = profil.suchregion || null;
        } catch (err) { /* dann eben ohne */ }
        if (!basis.bereich && !basis.ort) return;
        var huelle = document.createElement('div');
        huelle.className = 'd-aehnlich-weg';
        inhalt.appendChild(huelle);
        aehnlichZeigen(huelle, basis, id, profil, 'Ähnliche Stellen, die noch ausgeschrieben sind');
    });

    /* Stellenliste und „Passend für dich“ */
    document.addEventListener('ws:stellen', async function (e) {
        var d = e.detail || {};
        await geladen;
        if (!UID) return;
        besuch();
        kartenBearbeiten(d.liste, d.stellen);
    });

    /* Für app.js: ausgeblendete Stellen gar nicht erst vorschlagen */
    window.WSFunktionen = {
        nichtAusgeblendet: function (j) { return !(j && Aus.ist(j.id)); },
        stunden: Stunden
    };

    /* Was schon gezeichnet war, bevor diese Datei geladen wurde */
    (window.WSEreignisse || []).forEach(function (x) {
        document.dispatchEvent(new CustomEvent(x[0], x[1]));
    });
    window.WSEreignisse = [];

    (async function start() {
        await geladen;
        if (!UID) return;
        if (seite === 'app') stundenUebersicht();
        if (seite === 'profil') { stundenProfil(); ausProfil(); datenProfil(); }
        if (seite === 'bewerbungen') auswertungSeite();
    })();

})();
