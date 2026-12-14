/* ============================================================
   Werkstudia · Einzelne Stelle
   ------------------------------------------------------------
   Zeigt eine Stelle vollstaendig an. Der Bewerben-Knopf legt
   sie zuerst in "Deine Bewerbungen" und oeffnet dann die Seite
   des Arbeitgebers - damit die Bewerbung nicht verloren geht.
   ============================================================ */

(function () {

    var kicker  = document.getElementById('ws-kicker');
    var titel   = document.getElementById('ws-titel');
    var unter   = document.getElementById('ws-untertitel');
    var inhalt  = document.getElementById('ws-inhalt');

    if (!inhalt) return;

    var t = WSJobs.text;
    var nutzerId = null;
    var profil = null;
    var job = null;

    function meldung(k, ueberschrift, beschreibung, aktionen) {
        kicker.textContent = k;
        titel.innerHTML = ueberschrift;
        unter.textContent = beschreibung;
        inhalt.innerHTML = '<div class="ws-empty">' +
            '<div class="ws-empty-icon">🔍</div>' +
            '<h3>Was du stattdessen tun kannst</h3>' +
            '<p>Sieh dir die aktuellen Werkstudentenstellen an – vielleicht ist etwas Besseres dabei.</p>' +
            '<div class="ws-hero-actions">' + aktionen + '</div>' +
        '</div>';
    }

    var beobachtet = false;      // beobachte ich diesen Arbeitgeber?

    function faktenListe() {
        var zeilen = [];

        /*  Seit 10.11.2026 (Jan): Stunden, Lohn, Arbeitsmodell, Start
            und Befristung stehen nur noch links in "Die Anzeige auf
            einen Blick" - rechts waren sie doppelt. Die Seitenleiste ist
            der Steckbrief mit allem, was links NICHT steht.  */
        if (job.ort) zeilen.push(['Ort', job.ort + (job.plz ? ' (' + job.plz + ')' : '')]);
        if (job.kategorie) zeilen.push(['Bereich', WSJobs.bereichName(job.kategorie)]);

        //  Wenn die Anzeige selbst einen Studiengang vorschreibt,
        //  gehoert das zu den harten Fakten - nicht in den Fliesstext,
        //  wo es jeder ueberliest.
        if (job.studienfach && job.studienfach.length) {
            zeilen.push(['Verlangtes Studium',
                job.studienfach.join(', ') +
                (job.studienfach_offen === false ? '' : ' (oder vergleichbar)')]);
        }
        //  Die FAQ verspricht: Das Semester steht als Anforderung da,
        //  wenn die Anzeige eins nennt (seit 10.10.2026 in den Fakten).
        if (job.semester_ab) zeilen.push(['Ab Semester', job.semester_ab + '.']);
        /*  Wie lange die Anzeige beim Arbeitgeber schon laeuft. Nicht wie
            lange sie bei uns liegt - das interessiert niemanden. Alte
            Anzeigen sind oft langst besetzt, und das darf man sehen.  */
        var tage = WSJobs.tageSeit(job.veroeffentlicht_am);
        if (tage !== null) {
            zeilen.push(['Anzeige online seit',
                tage <= 0 ? 'heute' : (tage === 1 ? 'einem Tag' :
                (tage < 31 ? tage + ' Tagen' :
                (tage < 60 ? 'einem Monat' :
                (tage < 365 ? Math.floor(tage / 30) + ' Monaten' : 'über einem Jahr'))))]);
        }

        /*  Seit 10.10.2026: Wann wir zuletzt beim Arbeitgeber nach-
            gesehen haben, ob es die Anzeige noch gibt. Das ist die
            "Aktualitaet", die FAQ und Startseite versprechen - und sie
            steht auch bei Anzeigen ohne Veroeffentlichungsdatum.  */
        var geprueft = [job.link_geprueft_am, job.geprueft_am].filter(Boolean).sort().pop();
        var gTage = geprueft ? WSJobs.tageSeit(String(geprueft).slice(0, 10)) : null;
        if (gTage !== null) {
            zeilen.push(['Zuletzt geprüft', gTage <= 0 ? 'heute' : (gTage === 1 ? 'gestern' : 'vor ' + gTage + ' Tagen')]);
        }

        return '<dl class="ws-detail-fakten">' + zeilen.map(function (z) {
            return '<div><dt>' + t(z[0]) + '</dt><dd>' + t(z[1]) + '</dd></div>';
        }).join('') + '</dl>';
    }

    /* ---------- Arbeitsweg (Free, seit 31.10.2026) ----------
       Wie weit ist es, und wie komme ich hin? Fuer alle, nicht nur
       Pro - der Weg zur Arbeit entscheidet mit, ob eine Stelle
       ueberhaupt in die Woche passt. Fahrzeiten rechnen wir NICHT
       selbst aus (das waere geraten); die echten Zeiten zeigt der
       Routenplaner. Der Startpunkt bleibt nur auf diesem Geraet
       (localStorage) und geht erst beim Klick an Google Maps. */
    var WEG_SPEICHER = 'ws-arbeitsweg-start';

    function wegStart() {
        var s = '';
        try { s = localStorage.getItem(WEG_SPEICHER) || ''; } catch (e) { s = ''; }
        return s || (profil && profil.suchregion) || '';
    }

    function wegZiel() {
        var ort = [job.plz, job.ort || job.region].filter(Boolean).join(' ');
        if (!ort) return '';
        return (job.arbeitgeber ? job.arbeitgeber + ', ' : '') + ort;
    }

    function wegLink(start, art) {
        return 'https://www.google.com/maps/dir/?api=1'
            + (start ? '&origin=' + encodeURIComponent(start) : '')
            + '&destination=' + encodeURIComponent(wegZiel())
            + '&travelmode=' + art;
    }

    function arbeitswegHtml() {
        if (job.arbeitsmodell === 'remote') {
            return '<div class="ws-weg">'
                + '<p class="ws-weg-kicker">Dein Arbeitsweg</p>'
                + '<p class="ws-weg-satz">Komplett remote – hier gibt es keinen Arbeitsweg.</p>'
                + '</div>';
        }
        if (!wegZiel()) return '';

        var start = wegStart();
        var satz;
        var km = typeof job.entfernung_km === 'number' ? Math.round(job.entfernung_km) : null;
        var wo = job.ort || job.region;
        if (km !== null && profil && profil.suchregion) {
            satz = job.ort_geschaetzt === true
                ? 'Die Stelle ist in ' + wo + '. Die genaue Adresse kennen wir nicht – '
                  + 'der Routenplaner führt dich bis zur Ortsmitte.'
                : (km <= 2
                    ? 'Die Stelle ist direkt in ' + profil.suchregion + '.'
                    : 'Rund ' + km + ' km Luftlinie von ' + profil.suchregion + '. '
                      + 'Der echte Weg ist meist etwas länger.');
        } else {
            satz = 'Die Stelle ist in ' + wo + '.';
        }
        if (job.arbeitsmodell === 'hybrid') {
            satz += ' Hybrid: Den Weg hast du nur an den Bürotagen.';
        }

        var arten = [
            ['transit',   'Bus & Bahn'],
            ['bicycling', 'Fahrrad'],
            ['driving',   'Auto']
        ];

        return '<div class="ws-weg" id="ws-weg">'
            + '<p class="ws-weg-kicker">Dein Arbeitsweg</p>'
            + '<p class="ws-weg-satz">' + t(satz) + '</p>'
            + '<label class="ws-weg-feld"><span>Von wo fährst du los?</span>'
            +   '<input type="text" id="ws-weg-start" autocomplete="street-address" '
            +   'placeholder="z. B. deine Adresse oder deine Uni" value="' + t(start) + '"></label>'
            + '<div class="ws-weg-knoepfe">'
            +   arten.map(function (a) {
                    return '<a class="ws-weg-knopf" data-art="' + a[0] + '" href="' + t(wegLink(start, a[0]))
                        + '" target="_blank" rel="noopener">' + t(a[1]) + '</a>';
                }).join('')
            + '</div>'
            + '<p class="ws-weg-fuss">Öffnet Google Maps mit den echten Fahrzeiten. '
            + 'Dein Startpunkt bleibt nur auf diesem Gerät – an Werkstudia geht er nicht.</p>'
            + '</div>';
    }

    function arbeitswegBinden() {
        var feld = document.getElementById('ws-weg-start');
        if (!feld) return;
        function auffrischen() {
            var start = feld.value.trim();
            try {
                if (start) localStorage.setItem(WEG_SPEICHER, start);
                else localStorage.removeItem(WEG_SPEICHER);
            } catch (e) { /* ohne Speicher gilt der Startpunkt eben nur jetzt */ }
            var knoepfe = document.querySelectorAll('#ws-weg .ws-weg-knopf');
            for (var i = 0; i < knoepfe.length; i++) {
                knoepfe[i].href = wegLink(start, knoepfe[i].getAttribute('data-art'));
            }
        }
        feld.addEventListener('input', auffrischen);
        feld.addEventListener('change', auffrischen);
    }

    function wocheKarteSetzen(job, profil, prozent) {
        function los() {
            var seite = document.querySelector('.ws-detail-seite');
            if (!seite || !window.WSD || !window.WSD.wocheKarte) return false;
            var alt = seite.querySelector('.d-wk'); if (alt) alt.remove();
            var w = window.WSFunktionen && window.WSFunktionen.stunden ? window.WSFunktionen.stunden.woche() : null;
            seite.insertBefore(window.WSD.wocheKarte({
                h: Number(job.stunden_pro_woche) || 0, min: Number(job.stunden_min) || 0,
                wunsch: profil && profil.stunden_pro_woche ? Number(profil.stunden_pro_woche) : 0,
                andere: w ? w.summe : 0, prozent: prozent, profil: !!profil
            }), seite.firstChild);
            window.WSD.bewerbenLeiste && window.WSD.bewerbenLeiste(prozent);
            return true;
        }
        if (!los()) window.addEventListener('load', los);
    }

    function zeichnen(gemerkt) {
        kicker.textContent = job.kategorie ? WSJobs.bereichName(job.kategorie) : 'Werkstudentenstelle';
        titel.textContent = job.titel;
        document.title = job.titel + ' | Werkstudia';

        var teile = [];
        if (job.arbeitgeber) teile.push(job.arbeitgeber);
        if (job.ort) teile.push(job.ort);
        unter.textContent = teile.join(' · ') || 'Werkstudentenstelle';

        var passungHtml = '';
        var pruefHtml = '';
        if (profil) {
            var p = WSJobs.passung(job, profil);
            passungHtml = WSJobs.passungBlock(p, false);
            pruefHtml = '<h2>Wie wir das beurteilen ' +
                '<button class="ws-hilfe" type="button" id="ws-hilfe-passung" ' +
                'aria-label="Wie kommt die Prozentzahl zustande?">?</button></h2>' +
                WSJobs.pruefliste(p);
        }

        /*  Der eigentliche Sinn des Career Atlas: Wer "Werkstudent
            SAP Support" liest und nicht weiss, was das ist, soll
            es hier nachschlagen koennen - ohne die Seite zu
            verlassen und ohne zu googeln. */
        var atlasHtml = job.atlas_slug
            ? '<a class="ws-atlas-hinweis-karte" href="atlas-beruf.html?beruf=' +
                  encodeURIComponent(job.atlas_slug) + '">' +
                  '<span class="ws-atlas-hinweis-symbol">🧭</span>' +
                  '<span><strong>Was macht man da eigentlich?</strong>' +
                  '<small>Im Career Atlas nachschlagen: Aufgaben, passende Studiengänge, ' +
                  'wie man einsteigt – und was ehrlich gesagt anstrengend daran ist.</small></span>' +
                  '<span class="ws-atlas-hinweis-pfeil">→</span></a>'
            : '';

        var alt = WSJobs.altersHinweis(job);
        var altHtml = alt
            ? '<p class="ws-alt-hinweis"><span>⏳</span>' + t(alt) + '</p>'
            : '';

        var beschreibung = job.beschreibung
            ? '<h2>Die Stelle</h2><div class="ws-detail-text ws-detail-gegliedert">' + WSJobs.beschreibungHtml(job.beschreibung) + '</div>'
            : '<h2>Die Stelle</h2><p class="ws-detail-text">Der Arbeitgeber hat hier keine ausführliche Beschreibung hinterlegt. ' +
              'Alles Weitere steht auf seiner Ausschreibung – der Knopf rechts bringt dich direkt hin.</p>';

        var skills = '';
        if (job.skills && job.skills.length) {
            skills = '<h2>Gesucht wird</h2><ul class="ws-job-tags">' +
                job.skills.slice(0, 20).map(function (s) { return '<li class="ws-tag">' + t(s) + '</li>'; }).join('') +
                '</ul>';
        }

        var merkKnopf = nutzerId
            ? '<button class="ws-btn ws-btn-quiet" type="button" id="ws-merken" aria-pressed="' +
              (gemerkt ? 'true' : 'false') + '">' + (gemerkt ? '★ Gemerkt' : '☆ Merken') + '</button>'
            : '<a class="ws-btn ws-btn-quiet" href="login.html?weiter=stelle.html">Anmelden zum Merken</a>';

        /*  Arbeitgeber beobachten: Wer eine Stelle interessant findet,
            will oft die naechste derselben Firma auch sehen. Nur fuer
            angemeldete Nutzer - wir muessen ja wissen, wem wir schreiben.  */
        var wachKnopf = (nutzerId && job.arbeitgeber)
            ? '<button class="ws-btn ws-btn-quiet" type="button" id="ws-wache" aria-pressed="' +
              (beobachtet ? 'true' : 'false') + '">' +
              (beobachtet ? '🔔 Wird beobachtet' : '🔔 Neue Stellen melden') + '</button>'
            : '';

        var bewerben = job.bewerbungslink
            ? '<button class="ws-btn ws-btn-primary" type="button" id="ws-bewerben">Zur Bewerbung</button>'
            : '<p class="ws-detail-quelle">Für diese Stelle liegt uns kein Bewerbungslink vor.</p>';

        /*  Was an dieser Anzeige nicht stimmt, steht ganz oben - nicht
            im Kleingedruckten. Wer sich auf uns verlaesst, soll von
            uns erfahren, wo es hakt, und nicht erst beim Arbeitgeber. */
        var maengel = WSJobs.maengelListe(job);
        var maengelHtml = maengel.length
            ? '<div class="ws-mangel-hinweis">'
                + '<strong>Was du zu dieser Anzeige wissen solltest</strong>'
                + '<ul>' + maengel.map(function (m) {
                      return '<li>' + t(WSJobs.mangelText(m)) + '</li>';
                  }).join('') + '</ul>'
              + '</div>'
            : '';

        inhalt.innerHTML =
            '<div class="ws-detail">' +
                '<div class="ws-detail-main">' +
                    maengelHtml +
                    passungHtml +
                    altHtml +
                    atlasHtml +
                    blickHtml() +
                    beschreibung +
                    skills +
                    pruefHtml +
                '</div>' +
                '<aside class="ws-detail-seite">' +
                    faktenListe() +
                    arbeitswegHtml() +
                    '<div id="ws-antwortquote"></div>' +
                    '<div id="ws-problocks" class="ws-problocks"></div>' +
                    bewerben +
                    merkKnopf +
                    wachKnopf +
                    '<button class="ws-btn ws-btn-quiet" type="button" id="ws-teilen">↗ Stelle teilen</button>' +
                    (nutzerId && job.arbeitgeber && beobachtet
                        ? '<p class="ws-detail-quelle">Du bekommst eine Mail, sobald von '
                          + t(job.arbeitgeber) + ' eine neue Stelle dazukommt. '
                          + '<a href="profil.html">Beobachtung verwalten</a></p>'
                        : '') +
                    (nutzerId
                        ? '<p class="ws-detail-quelle">Wenn du auf „Zur Bewerbung" klickst, legen wir die Stelle in deine Liste. Ob du dich dort wirklich beworben hast, fragen wir dich danach – raten wollen wir das nicht.</p>'
                        : '<p class="ws-detail-quelle">Mit Konto merkt sich Werkstudia, wo du dich beworben hast, und erinnert dich ans Nachfassen.</p>') +
                    (job.quelle_name ? '<p class="ws-detail-quelle">Quelle: ' + t(job.quelle_name) + '</p>' : '') +
                    '<p class="ws-detail-quelle"><a href="stellen.html">← Alle Stellen</a></p>' +
                '</aside>' +
            '</div>';

        binden(gemerkt);
        arbeitswegBinden();
        //  05.12.2026 (Vorschau Teil 3, Jans OK): Karte „Deine Woche“ oben in der Seitenleiste.
        //  Zurück: diese Zeile löschen.
        wocheKarteSetzen(job, profil, (typeof p !== 'undefined' && p) ? p.prozent : null);
        antwortquoteLaden();
        proBloecke();
        if (window.WSKonto) WSKonto.erklaerung('#ws-hilfe-passung', 'ws-dialog-passung');

        //  Für funktionen.js (15.11.2026): Stunden-Wächter, Mappe, Melden, Ähnlich.
        var abgleichBlock = PRO_BLOECKE.filter(function (b) { return b.id === 'abgleich'; })[0];
        WSEreignis('ws:stelle', { detail: {
            job: job, profil: profil, nutzerId: nutzerId,
            abgleichLaden: abgleichBlock ? abgleichBlock.laden : null, abgleichHtml: abgleichHtml } });
    }

    /* ---------- Die Anzeige auf einen Blick (Free, seit 05.11.2026) ----------
       Vorbild: Prompt "Job Post Decoder" (prompts.chat). Sechs Punkte,
       die Werkstudenten wissen muessen, jeweils mit der Stelle aus der
       Anzeige - oder ehrlich "steht nicht drin" und die Frage dazu.
       Darunter: was verlangt wird und was nur ein Plus ist. Gelesen
       wird in WSJobs.anzeigeBlick, im Browser, ohne KI. Fuer alle,
       weil gut lesen zu dem gehoert, was Werkstudia ausmacht.  */
    var BLICK_STAND = { ja: 'steht drin', vage: 'nur ungefähr', fehlt: 'steht nicht drin' };

    function blickHtml() {
        var b = WSJobs.anzeigeBlick(job);
        var zuFragen = b.fragen.length;
        var kacheln = b.punkte.map(function (p) {
            var wert = p.stand === 'ja' ? (p.wert || 'steht drin') : BLICK_STAND[p.stand];
            return '<li class="ws-blick-punkt ws-blick-' + p.stand + '">' +
                '<span class="ws-blick-block" aria-hidden="true"></span>' +
                '<span class="ws-blick-titel">' + t(p.titel) + '</span>' +
                '<span class="ws-blick-wert">' + t(wert) + '</span>' +
                (p.zitat ? '<q class="ws-blick-zitat">' + t(p.zitat) + '</q>' : '') +
                '</li>';
        }).join('');

        var fragen = zuFragen
            ? '<div class="ws-blick-fragen">' +
                  '<p class="ws-blick-unter">Das fragst du am besten nach</p>' +
                  '<ul>' + b.fragen.map(function (f) { return '<li>„' + t(f.frage) + '“</li>'; }).join('') + '</ul>' +
                  //  Rechtslage zu den Stunden (frueher eigener Kasten rechts, seit 10.11.2026 hier).
                  (b.fragen.some(function (f) { return f.id === 'stunden'; })
                      ? '<p class="ws-blick-recht"><b>Gut zu wissen:</b> ' + t(WSJobs.stundenLang().split('Gut zu wissen: ')[1] || '') + '</p>'
                      : '') +
                  (nutzerId
                      ? '<p class="ws-blick-fuss">Kommt es zum Gespräch, liegen diese Fragen bei „Gespräch vorbereiten“ unter „Du fragst“ bereit.</p>'
                      : '') +
              '</div>'
            : '';

        function liste(eintraege, klasse) {
            return '<ul class="ws-blick-liste ' + klasse + '">' + eintraege.map(function (e) {
                return '<li>' + t(e.text) +
                    (e.art === 'muss' ? ' <span class="ws-blick-marke">ausdrücklich</span>' : '') +
                    (e.art === 'gemischt' ? ' <span class="ws-blick-marke ws-blick-marke-plus">teils nur ein Plus</span>' : '') +
                    '</li>';
            }).join('') + '</ul>';
        }
        var anforderungen = '';
        if (b.profilGefunden) {
            anforderungen = '<div class="ws-blick-anf">' +
                '<div><p class="ws-blick-unter">Verlangt <span>' + b.verlangt.length + '</span></p>' +
                    (b.verlangt.length ? liste(b.verlangt, 'ws-blick-verlangt') : '<p class="ws-blick-leer">Nichts ausdrücklich Verlangtes gefunden.</p>') + '</div>' +
                '<div><p class="ws-blick-unter">Nur ein Plus <span>' + b.plus.length + '</span></p>' +
                    (b.plus.length ? liste(b.plus, 'ws-blick-plus') : '<p class="ws-blick-leer">Die Anzeige nennt nichts nur als Plus.</p>') + '</div>' +
                '</div>' +
                '<p class="ws-blick-fuss">Niemand erfüllt jede Zeile. Bringst du das meiste unter „Verlangt“ mit, lohnt sich die Bewerbung – was nur ein Plus ist, schließt dich nicht aus.</p>';
        } else if (job.beschreibung) {
            anforderungen = '<p class="ws-blick-fuss">Die Anzeige trennt ihre Anforderungen nicht klar ab – deshalb sortieren wir hier nichts in „Verlangt“ und „Plus“. Lies den Text unten selbst.</p>';
        }

        return '<section class="ws-blick" aria-labelledby="ws-blick-kopf">' +
            '<h2 id="ws-blick-kopf">Die Anzeige auf einen Blick</h2>' +
            '<p class="ws-blick-satz">' + (zuFragen
                ? (6 - zuFragen) + ' von 6 Punkten ' + (6 - zuFragen === 1 ? 'steht' : 'stehen') + ' in der Anzeige. Zu ' + (zuFragen === 1 ? 'einem' : zuFragen) + ' fragst du besser nach.'
                : 'Alle sechs Punkte stehen in der Anzeige.') + '</p>' +
            '<ul class="ws-blick-raster">' + kacheln + '</ul>' +
            fragen +
            anforderungen +
            '<p class="ws-blick-quelle">Gelesen nach festen Regeln aus dem Anzeigentext, ohne KI. Jede Aussage steht mit ihrer Stelle aus der Anzeige da – was nicht drinsteht, raten wir nicht.</p>' +
            '</section>';
    }

    /* ---------- Pro-Block: Lohn ansprechen (seit 05.11.2026) ----------
       Vorbild: Prompt "Salary Negotiation Prep Sheet" (prompts.chat) -
       eine Untergrenze, ein Ziel, ein Startwert und fertige Saetze,
       ohne erfundene Zahlen. Die Zahlen kommen aus der Anzeige, dem
       Mindestlohn (Rechengroessen) und - nennt die Anzeige selbst
       keinen Lohn - aus Werkstudentenanzeigen im selben Bereich, die
       einen Stundenlohn nennen (ab 8, sonst sagen wir das).  */
    function halbAuf(x) { return Math.ceil(x * 2 - 1e-9) / 2; }
    function halbRund(x) { return Math.round(x * 2) / 2; }
    function anteil(werte, q) {
        var s = werte.slice().sort(function (a, b) { return a - b; });
        var pos = (s.length - 1) * q, u = Math.floor(pos), o = Math.ceil(pos);
        return s[u] + (s[o] - s[u]) * (pos - u);
    }
    function lohnZahl(text) {
        var m = String(text || '').replace(',', '.').match(/(\d{1,2}(?:\.\d{1,2})?)/);
        var n = m ? parseFloat(m[1]) : null;
        return n && n >= 5 && n <= 99 ? n : null;
    }

    async function lohnGespraechLaden() {
        if (!WSKonto.istPro()) return { ok: false, text: 'Das gehört zu Pro.' };
        if (!RECHNER.werte) {
            try {
                var g = await WS.db().rpc('verdienst_groessen');
                if (!g.error && g.data && g.data.ok !== false) {
                    RECHNER.werte = g.data.werte; RECHNER.quellen = g.data.quellen;
                    RECHNER.stand = g.data.stand; RECHNER.jahr = g.data.jahr || new Date().getFullYear();
                }
            } catch (e) { /* ohne Mindestlohn geht es auch */ }
        }
        var ml = Number((RECHNER.werte || {}).mindestlohn) || null;
        var eigen = lohnAusAnzeige();
        var v = null;
        if (eigen) {
            try {
                var r = await WS.db().rpc('lohn_einordnen', { p_job_id: job.id });
                if (!r.error && r.data && r.data.grund === 'pro') return { ok: false, text: 'Das gehört zu Pro.' };
                if (!r.error && r.data && r.data.ok === true && r.data.genug) {
                    v = { n: r.data.n, p25: r.data.p25, median: r.data.median, p75: r.data.p75, ebene: r.data.ebene };
                }
            } catch (e) { v = null; }
        } else if (job.kategorie) {
            //  Die Anzeige nennt keinen Lohn: Vergleich aus Anzeigen im
            //  selben Bereich, die einen nennen. Dieselben Stellen sieht
            //  jeder Angemeldete ohnehin - geschuetzt ist nur die Auswertung.
            try {
                var q = await WS.db().from('job').select('lohn_text,region')
                    .eq('aktiv', true).eq('kategorie', job.kategorie)
                    .not('lohn_text', 'is', null).limit(2000);
                var zeilen = (!q.error && q.data) || [];
                var hier = [], alle = [];
                zeilen.forEach(function (z) {
                    var n = lohnZahl(z.lohn_text);
                    if (!n) return;
                    alle.push(n);
                    if (job.region && z.region === job.region) hier.push(n);
                });
                var basis = hier.length >= 8 ? hier : (alle.length >= 8 ? alle : null);
                if (basis) {
                    v = { n: basis.length, p25: anteil(basis, 0.25), median: anteil(basis, 0.5), p75: anteil(basis, 0.75),
                          ebene: basis === hier ? 'region' : 'bundesweit' };
                }
            } catch (e) { v = null; }
        }
        var tarif = /\btv-?öd\b|\btv-?l\b|entgeltgruppe|tarifvertrag|nach tarif/i.test((job.lohn_text || '') + ' ' + (job.beschreibung || ''));
        if (!ml && !v && !eigen) return { ok: false, text: 'Gerade können wir dazu nichts Verlässliches sagen.' };
        return { ok: true, eigen: eigen, ml: ml, v: v, tarif: tarif };
    }

    function lohnGespraechHtml(d) {
        var bereich = job.kategorie ? WSJobs.bereichName(job.kategorie) : 'diesem Bereich';
        var boden = Math.max(d.ml || 0, d.eigen || 0) || null;
        var ziel = null, start = null;
        if (d.v) {
            ziel = halbRund(Math.max(d.v.median, d.eigen || 0, boden || 0));
            start = Math.max(halbAuf(d.v.p75), ziel + 0.5);
        } else if (d.eigen) {
            ziel = halbRund(d.eigen);
            start = halbAuf(d.eigen + 1);
        }
        function zahl(wert, titel, satz, klasse) {
            return '<div class="ws-lg-zahl ' + klasse + '">' +
                '<span class="ws-lg-titel">' + t(titel) + '</span>' +
                '<strong>' + (wert ? t(centText(wert)) : '–') + '</strong>' +
                '<span class="ws-lg-satz">' + t(satz) + '</span></div>';
        }
        var zahlen = '<div class="ws-lg-zahlen">' +
            zahl(boden, 'Darunter nicht', d.eigen ? 'Was die Anzeige selbst nennt.' : 'Der gesetzliche Mindestlohn.', 'ws-lg-boden') +
            zahl(ziel, 'Dein Ziel', d.v ? 'Die Mitte vergleichbarer Stellen.' : (d.eigen ? 'Der Lohn laut Anzeige.' : 'Ohne Vergleichswerte kein Ziel.'), 'ws-lg-ziel') +
            zahl(start, 'Damit startest du', start ? 'Etwas höher – so bleibt Raum zum Einigen.' : 'Erst den Lohn erfragen.', 'ws-lg-start') +
            '</div>';

        var saetze = [];
        if (!d.eigen) {
            saetze.push(['Wenn niemand den Lohn anspricht', 'Darf ich fragen, welcher Stundenlohn für die Stelle vorgesehen ist?']);
        }
        saetze.push(['Wenn sie fragen: „Was stellen Sie sich vor?“', start
            ? 'Ich habe mir angesehen, was Werkstudenten im Bereich ' + bereich + ' verdienen. Ich stelle mir ' + centText(start) + ' pro Stunde vor.'
            : 'Mir ist ein fairer Stundenlohn wichtig. Was ist bei Ihnen für die Stelle vorgesehen?']);
        if (start && ziel) {
            saetze.push(['Wenn sie sagen: „Das ist mehr als geplant.“',
                'Verstehe. Wären ' + centText(ziel) + ' möglich – oder ein Einstieg darunter und ein Gespräch über den Lohn nach sechs Monaten?']);
        }

        var tarif = d.tarif
            ? '<p class="ws-ag-hinweis ws-ag-info">Diese Anzeige nennt einen Tarif. Der Stundenlohn steht dann meist fest – sprich lieber über die Stufe, die Stundenzahl oder Homeoffice-Tage.</p>'
            : '';

        var quelle = [];
        if (d.ml) quelle.push('Mindestlohn laut Tabelle der Rechengrößen' + (RECHNER.stand ? ', geprüft ' + RECHNER.stand : ''));
        if (d.v) quelle.push('Vergleich aus ' + d.v.n + ' Werkstudentenanzeigen im Bereich ' + bereich +
            (d.v.ebene === 'region' && job.region ? ' in ' + job.region : ' bundesweit') + ', die einen Stundenlohn nennen');
        else if (!d.eigen) quelle.push('Für ' + bereich + ' nennen zu wenige Anzeigen einen Lohn – deshalb hier kein Ziel und kein Startwert');

        return tarif + zahlen +
            '<p class="ws-einsch-titel">So kannst du es sagen</p>' +
            saetze.map(function (s) {
                return '<div class="ws-lg-satzblock"><span>' + t(s[0]) + '</span>„' + t(s[1]) + '“</div>';
            }).join('') +
            '<p class="ws-einsch-titel">Statt mehr Geld geht oft auch</p>' +
            '<p class="ws-ag-hinweis ws-ag-gut">Ein Homeoffice-Tag, weniger Stunden in der Prüfungsphase, ein Zuschuss zum Deutschlandticket – oder später die Abschlussarbeit im Unternehmen.</p>' +
            '<p class="ws-einsch-titel">Danach</p>' +
            '<p class="ws-ag-hinweis ws-ag-info">Lass dir den Stundenlohn mit der Zusage schriftlich bestätigen – eine Mail reicht.</p>' +
            '<p class="ws-ag-quelle">' + t(quelle.join('. ')) + '. Eine Vorbereitung nach festen Regeln – ob der Arbeitgeber zustimmt, kann niemand vorhersagen.</p>';
    }

    /* ---------- Pro-Bereich in der Stellenanzeige ----------
       Alle Pro-Funktionen der Stellenanzeige stehen als eigene
       aufklappbare Bloecke untereinander in der rechten Spalte -
       Pro unter Pro unter Pro. Ein neuer Pro-Block wird nur in
       PRO_BLOECKE eingetragen, Aufbau und Verhalten kommen von
       hier. Free sieht, DASS es etwas zu wissen gibt, und wie
       viel - nur nicht was. Verstecken waere unehrlich, alles
       zeigen waere umsonst. */

    function agHinweise(liste) {
        return (liste || []).map(function (h) {
            return '<p class="ws-ag-hinweis ws-ag-' + t(h.typ) + '">' + t(h.text) + '</p>';
        }).join('');
    }

    /*  Antwortquote: Was aus Bewerbungen ueber Werkstudia geworden ist.
        Bewusst KOSTENLOS - das kann kein anderes Portal, und wer nichts
        zahlt, soll auch merken, warum er hier richtig ist.

        Ebenso bewusst ohne Wertung: keine Sterne, keine Ampel, nackte
        Zahlen mit sichtbarer Stichprobe. Sobald wir werten, sind wir eine
        Arbeitgeber-Bewertungsplattform - rechtlich eine andere Liga.
        Unter fuenf Bewerbungen zeigen wir nichts, sonst liesse sich auf
        einzelne Personen zurueckrechnen.  */
    async function antwortquoteLaden() {
        var ziel = document.getElementById('ws-antwortquote');
        if (!ziel || !job.arbeitgeber) return;

        var q = null;
        try {
            var res = await WS.db().rpc('arbeitgeber_antwortquote', { p_job_id: job.id });
            q = (res && !res.error) ? res.data : null;
        } catch (e) { return; }
        if (!q) return;

        if (q.ok !== true) {
            ziel.innerHTML =
                '<div class="ws-quote-karte ws-quote-leer">' +
                    '<p class="ws-quote-kicker">Antwortquote</p>' +
                    '<p class="ws-quote-text">Zu <strong>' + t(job.arbeitgeber) + '</strong> liegen ' +
                    'uns noch zu wenige Rückmeldungen vor. Ab fünf Bewerbungen über Werkstudia ' +
                    'steht hier, wie oft geantwortet wurde – und wie schnell.</p>' +
                '</div>';
            return;
        }

        var zeilen = [['Bewerbungen über Werkstudia', q.bewerbungen],
                      ['Davon mit Rückmeldung', q.mit_rueckmeldung + ' von ' + q.bewerbungen]];
        if (q.tage != null) {
            zeilen.push(['Antwort kam meist nach', q.tage <= 1 ? 'einem Tag' : q.tage + ' Tagen']);
        }

        ziel.innerHTML =
            '<div class="ws-quote-karte">' +
                '<p class="ws-quote-kicker">Antwortquote</p>' +
                '<h3 class="ws-quote-titel">Meldet sich dieser Arbeitgeber?</h3>' +
                '<dl class="ws-ag-zahlen">' + zeilen.map(function (r) {
                    return '<div><dt>' + t(r[0]) + '</dt><dd>' + t(r[1]) + '</dd></div>';
                }).join('') + '</dl>' +
                '<p class="ws-quote-fuss">Von Studenten selbst gemeldet, nicht vom Arbeitgeber. ' +
                'Kleine Stichprobe – ein Anhaltspunkt, kein Urteil.</p>' +
            '</div>';
    }

    function agZahlen(d) {
        var z = [];
        z.push(['Offene Werkstudentenstellen', d.stellen_aktuell]);
        if (d.orte > 1) z.push(['Standorte', d.orte]);
        z.push(['Diese Anzeige läuft seit', d.tage_online <= 1 ? 'heute' :
                (d.tage_online < 60 ? d.tage_online + ' Tagen'
                                    : Math.round(d.tage_online / 30) + ' Monaten')]);
        if (d.gleiche_stelle > 1) z.push(['Diese Stelle ausgeschrieben', d.gleiche_stelle + ' Mal']);
        if (d.stellen_aktuell > 1) {
            z.push(['Mit Stundenangabe', d.mit_stundenangabe + ' von ' + d.stellen_aktuell]);
        }
        return '<dl class="ws-ag-zahlen">' + z.map(function (r) {
            return '<div><dt>' + t(r[0]) + '</dt><dd>' + t(r[1]) + '</dd></div>';
        }).join('') + '</dl>';
    }

    /* ---------- Pro-Block: Was bleibt dir davon? ----------
       Der Rechner beantwortet die Frage, die sich jeder Student vor
       der Bewerbung stellt und die ihm sonst niemand beantwortet:
       Was macht dieser Job mit meinem Geld, meiner Krankenkasse,
       meinem BAfoeg und meinem Kindergeld?

       Bewusst KEIN Nettolohn. Ein Nettobetrag haengt an Steuerklasse,
       Kirchensteuer, Kinderfreibetrag und Krankenkassenzusatzbeitrag -
       das koennen wir nicht wissen, und eine erfundene Zahl waere
       schlimmer als keine. Was wir sicher sagen koennen, sind die
       GRENZEN: ab wann es teuer wird, und was dann passiert.

       Alle acht Groessen kommen aus der Tabelle rechengroesse, jede
       mit Quelle und Pruefdatum. Am 02.09.2026 waren zwei davon
       falsch (Grundfreibetrag, BAfoeg-Freibetrag) - deshalb steht
       das Pruefdatum sichtbar unter dem Ergebnis. */

    var RECHNER = { werte: null, quellen: null, stand: null, jahr: null, vorlaeufig: false };

    function euro(n) {
        return n.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' €';
    }

    /*  4,333 Wochen im Monat - so rechnet auch die Minijob-Zentrale.
        Nicht 4, sonst faellt jeder knapp unter jede Grenze.  */
    function monatBrutto(lohn, stunden) { return lohn * stunden * 13 / 3; }

    function rechnerErgebnis() {
        var w = RECHNER.werte || {};
        var lohn = parseFloat((document.getElementById('ws-r-lohn') || {}).value) || 0;
        var std  = parseFloat((document.getElementById('ws-r-std') || {}).value) || 0;

        if (lohn <= 0 || std <= 0) {
            return '<p class="ws-ag-laedt">Trag Stundenlohn und Wochenstunden ein.</p>';
        }

        var monat = monatBrutto(lohn, std);
        var jahr  = monat * 12;
        var zeilen = [];

        zeilen.push(['Brutto im Monat', euro(monat)]);
        zeilen.push(['Brutto im Jahr', euro(jahr)]);

        var punkte = [];

        //  1. Werkstudentenprivileg
        if (std > Number(w.werkstudent_stunden || 20)) {
            punkte.push(['warnung', 'Mehr als ' + w.werkstudent_stunden + ' Stunden pro Woche: '
                + 'In der Vorlesungszeit verlierst du damit das Werkstudentenprivileg und wirst '
                + 'voll sozialversicherungspflichtig. In der vorlesungsfreien Zeit ist mehr erlaubt.']);
        } else {
            punkte.push(['gut', 'Mit ' + std + ' Stunden bleibst du im Werkstudentenprivileg – '
                + 'du zahlst nur Rentenversicherung, keine Kranken-, Pflege- und Arbeitslosenversicherung.']);
        }

        //  2. Krankenversicherung ueber die Familie
        var fv = Number(w.familienversicherung || 0);
        var mj = Number(w.minijob_grenze || 0);
        if (monat > mj) {
            punkte.push(['warnung', 'Über ' + euro(mj) + ' im Monat: Die beitragsfreie '
                + 'Familienversicherung endet. Du brauchst eine eigene studentische '
                + 'Krankenversicherung (rund 120 € im Monat).']);
        } else if (monat > fv) {
            punkte.push(['info', 'Zwischen ' + euro(fv) + ' und ' + euro(mj) + ': Die '
                + 'Familienversicherung bleibt nur, solange das ein Minijob ist. '
                + 'Als Werkstudentenstelle zählt die Grenze von ' + euro(fv) + '.']);
        } else {
            punkte.push(['gut', 'Unter ' + euro(fv) + ': Du kannst über deine Eltern '
                + 'familienversichert bleiben.']);
        }

        //  3. Einkommensteuer
        var gf = Number(w.grundfreibetrag || 0);
        if (jahr > gf) {
            punkte.push(['info', 'Über dem Grundfreibetrag von ' + euro(gf) + ' im Jahr: '
                + 'Auf den Teil darüber fällt Einkommensteuer an. Was im Jahr über die '
                + 'Lohnsteuer zu viel abgezogen wurde, holst du dir mit der Steuererklärung zurück.']);
        } else {
            punkte.push(['gut', 'Unter dem Grundfreibetrag von ' + euro(gf) + ' im Jahr: '
                + 'Du zahlst keine Einkommensteuer. Abgezogene Lohnsteuer bekommst du '
                + 'mit der Steuererklärung vollständig zurück.']);
        }

        //  4. BAfoeg
        if (monat > mj) {
            punkte.push(['info', 'Wenn du BAföG beziehst: Über rund ' + euro(mj)
                + ' brutto im Monat wird der Förderbetrag gekürzt. Der Freibetrag liegt bei '
                + euro(Number(w.bafoeg_freibetrag || 0)) + ' auf das bereinigte Einkommen.']);
        } else {
            punkte.push(['gut', 'Wenn du BAföG beziehst: Bis rund ' + euro(mj)
                + ' brutto im Monat wird nichts gekürzt.']);
        }

        //  5. Kindergeld
        punkte.push(['gut', 'Kindergeld (' + euro(Number(w.kindergeld || 0))
            + ' im Monat) bleibt in der Erstausbildung unabhängig davon, was du verdienst.']);

        return '<dl class="ws-ag-zahlen">' + zeilen.map(function (z) {
                   return '<div><dt>' + t(z[0]) + '</dt><dd>' + t(z[1]) + '</dd></div>';
               }).join('') + '</dl>'
             + punkte.map(function (h) {
                   return '<p class="ws-ag-hinweis ws-ag-' + h[0] + '">' + t(h[1]) + '</p>';
               }).join('')
             + '<p class="ws-ag-quelle">Grenzen für ' + t(RECHNER.jahr || new Date().getFullYear())
             + ' aus amtlichen Quellen, zuletzt geprüft am ' + t(RECHNER.stand || '–') + '. '
             //  Seit 10.10.2026: Werte gelten ab Stichtag. Ist einer davon
             //  zwar angekuendigt, aber noch nicht endgueltig beschlossen,
             //  sagen wir das - statt so zu tun, als waere er amtlich.
             + (RECHNER.vorlaeufig
                   ? 'Einzelne Werte beruhen auf dem Gesetzentwurf und können sich noch ändern. '
                   : '')
             + 'Keine Steuer- oder Rechtsberatung.</p>';
    }

    /*  Nur der Ergebnisteil wird neu gezeichnet - sonst springt der
        Cursor bei jeder Eingabe aus dem Feld.  */
    /*  Nennt die Anzeige einen Stundenlohn, rechnet der Rechner damit
        statt mit dem Mindestlohn (bei einer Spanne mit dem unteren Wert). */
    function lohnAusAnzeige() {
        var m = String(job.lohn_text || '').match(/(\d{2}(?:[.,]\d{1,2})?)/);
        return m ? Number(m[1].replace(',', '.')) : null;
    }

    /* ---------- Pro-Block: Wie gut ist der Lohn? (seit 31.10.2026) ----------
       Ordnet den Stundenlohn der Anzeige ein: gegen den gesetzlichen
       Mindestlohn (gilt auch fuer Werkstudenten) und - wenn die
       Datenbank genug Vergleichsanzeigen hat (lohn_einordnen, ab 8) -
       gegen andere Werkstudentenstellen im selben Bereich. Keine
       Schaetzung: verglichen wird nur mit Anzeigen, die selbst einen
       Lohn nennen. */
    function centText(n) {
        return Number(n).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    }

    function lohnEinordnung(d) {
        var lohn = d.lohn, ml = d.mindestlohn, v = d.v && d.v.genug ? d.v : null;
        var urteil, klasse, satz = [];

        if (ml && lohn < ml - 0.005) {
            urteil = 'Unter dem Mindestlohn'; klasse = 'mies';
            satz.push('Der gesetzliche Mindestlohn von ' + centText(ml) + ' gilt auch für Werkstudenten. ' +
                'Vermutlich ist die Angabe veraltet oder meint etwas anderes – frag vor der Bewerbung nach.');
        } else if (v) {
            var a = Number(v.anteil_darunter) || 0;
            if (a >= 75)      { urteil = 'Gut bezahlt';           klasse = 'gut'; }
            else if (a >= 40) { urteil = 'Im üblichen Rahmen';    klasse = 'mittel'; }
            else if (a >= 25) { urteil = 'Etwas unter dem Üblichen'; klasse = 'mittel'; }
            else              { urteil = 'Eher niedrig';          klasse = 'mies'; }
            satz.push('Mehr als bei ' + a + ' von 100 vergleichbaren Anzeigen. Üblich sind ' +
                centText(v.p25) + ' bis ' + centText(v.p75) + ', in der Mitte ' + centText(v.median) + '.');
            if (a < 40) satz.push('Ein guter Punkt fürs Gespräch: Nach einem Semester darf man nach mehr fragen.');
        } else if (ml) {
            var plus = lohn - ml;
            urteil = plus < 0.5 ? 'Knapp am Mindestlohn' : 'Über dem Mindestlohn';
            klasse = plus < 0.5 ? 'mittel' : 'gut';
            satz.push(plus < 0.005 ? 'Genau der gesetzliche Mindestlohn von ' + centText(ml) + '.'
                : centText(plus) + ' mehr als der gesetzliche Mindestlohn von ' + centText(ml) +
                  ' (' + Math.round(plus / ml * 100) + ' % darüber).');
        }

        //  Die Skala: Mindestlohn, uebliche Spanne, Mitte und diese Stelle.
        var werte = [lohn];
        if (ml) werte.push(ml);
        if (v) werte.push(Number(v.p25), Number(v.p75));
        var lo = Math.floor(Math.min.apply(null, werte)) - 1;
        var hi = Math.ceil(Math.max.apply(null, werte)) + 1;
        function pos(x) { return Math.max(0, Math.min(100, (x - lo) / (hi - lo) * 100)).toFixed(1) + '%'; }

        var skala = '<div class="ws-lohn-skala" aria-hidden="true">' +
            (v ? '<span class="ws-lohn-band" style="left:' + pos(v.p25) + ';right:calc(100% - ' + pos(v.p75) + ')"></span>' +
                 '<span class="ws-lohn-strich ws-lohn-mitte" style="left:' + pos(v.median) + '"></span>' : '') +
            (ml ? '<span class="ws-lohn-strich ws-lohn-ml" style="left:' + pos(ml) + '"><em>Mindestlohn</em></span>' : '') +
            '<span class="ws-lohn-punkt" style="left:' + pos(lohn) + '"><em>' + t(centText(lohn)) + '</em></span>' +
        '</div>' +
        '<div class="ws-lohn-legende">' +
            (v ? '<span><i class="ws-lohn-l-band"></i>übliche Spanne</span><span><i class="ws-lohn-l-mitte"></i>Mitte</span>' : '') +
            (ml ? '<span><i class="ws-lohn-l-ml"></i>Mindestlohn ' + t(centText(ml)) + '</span>' : '') +
            '<span><i class="ws-lohn-l-punkt"></i>diese Stelle</span>' +
        '</div>';

        var quelle;
        if (v) {
            quelle = 'Verglichen mit ' + t(v.n) + ' aktiven Werkstudentenstellen' +
                (v.kategorie ? ' im Bereich ' + t(WSJobs.bereichName(v.kategorie)) : '') +
                (v.ebene === 'region' && v.region ? ' in ' + t(v.region) : ' in ganz Deutschland') +
                ', die selbst einen Stundenlohn nennen.';
        } else if (d.v && d.v.genug === false) {
            quelle = 'Für einen Vergleich mit anderen Anzeigen gibt es in diesem Bereich noch zu wenige mit Lohnangabe.';
        } else {
            quelle = 'Mindestlohn laut Tabelle der Rechengrößen' + (RECHNER.stand ? ', geprüft ' + t(RECHNER.stand) : '') + '.';
        }
        if (/[-–]|bis/.test(String(job.lohn_text || ''))) quelle += ' Bei einer Spanne zählt der untere Wert.';

        return '<p class="ws-lohn-urteil ws-lohn-' + klasse + '">' + t(urteil || 'Stundenlohn laut Anzeige') + '</p>' +
            '<p class="ws-lohn-satz">' + t(satz.join(' ')) + '</p>' +
            skala +
            '<p class="ws-ag-quelle">' + quelle + ' Orientierung, keine Garantie – entscheidend ist, was im Vertrag steht.</p>';
    }

    function rechnerAuffrischen() {
        var ziel = document.getElementById('ws-r-ergebnis');
        if (ziel) ziel.innerHTML = rechnerErgebnis();
    }

    /* ---------- Pro-Block: Lohnt sich die Bewerbung? ----------
       Seit 10.10.2026. Die Passung mit Begruendung sieht jeder - sie
       sagt, WAS passt. Die Einschaetzung sagt, was daraus folgt: ob
       sich der Aufwand lohnt, was im Anschreiben nach vorne gehoert
       und was man besser vorher klaert. Dazu nimmt sie mit, was nur
       Pro weiss (Arbeitgeber-Check: wie oft dieselbe Stelle schon
       ausgeschrieben wurde, wie lange sie laeuft).

       Hier laeuft keine KI. Jede Aussage folgt aus einer Regel, die
       auf einer geprueften Angabe beruht. Was wir nicht wissen, sagen
       wir - wir raten nicht.  */

    var RAT_LUECKE = {
        fach: {
            nein:  'Sag im Anschreiben, welche Inhalte aus deinem Studium trotzdem zur Stelle passen – ein, zwei Module oder ein Projekt.',
            teils: 'Nenn ein, zwei Module, die nah an den Aufgaben liegen. So muss niemand raten, ob dein Fach passt.'
        },
        stunden: {
            nein:      'Frag vor der Bewerbung nach, ob auch weniger Stunden gehen – oder ob die Zahl nur für die Semesterferien gilt.',
            teils:     'Die Stunden liegen knapp über deinem Rahmen. Schreib offen, wie viele Stunden du in der Vorlesungszeit schaffst.',
            unbekannt: 'Die Anzeige nennt keine Stunden. Frag im Gespräch nach dem Umfang – in der Vorlesungszeit gelten höchstens 20 Stunden.'
        },
        ort: {
            nein:      'Der Arbeitsort liegt außerhalb deines Umkreises. Klär vorher, ob Remote-Tage möglich sind.',
            teils:     'Der Weg ist etwas weiter. Rechne einmal durch, ob das neben den Vorlesungen machbar ist.',
            unbekannt: 'Die Anzeige nennt keinen Arbeitsort. Frag nach, wo und wie oft du vor Ort sein musst.'
        },
        semester: {
            nein: 'Die Anzeige verlangt ein höheres Semester. Liegst du knapp darunter, bewirb dich trotzdem – und sag offen, wo du stehst.'
        },
        interesse: {
            nein: 'Der Bereich steht nicht in deinen Interessen. Bewirb dich nur, wenn dich die Aufgaben trotzdem reizen – das merkt man sonst im Gespräch.'
        },
        erfahrung: {
            nein: 'Nichts aus deinem Lebenslauf steht in der Anzeige. Such dir aus den Aufgaben eine heraus und belege sie mit einem Beispiel aus Studium oder Nebenjob.'
        },
        modell: {
            nein: 'Das Arbeitsmodell ist nicht das, was du angegeben hast. Klär früh, wie viel Spielraum es gibt.'
        }
    };

    function einschaetzung(d) {
        var p = d.p;
        var ag = d.ag;
        var k = {};
        p.kriterien.forEach(function (x) { k[x.name] = x; });

        var vorschrift = job.studienfach && job.studienfach.length && job.studienfach_offen === false;
        var hart = [];      // spricht ernsthaft dagegen
        var vorbehalt = []; // kann man klaeren
        if (k.fach && k.fach.stand === 'nein' && vorschrift) {
            hart.push('Die Anzeige verlangt ausdrücklich ' + job.studienfach.join(' oder ') +
                      '. Ohne passendes Studium wird eine Bewerbung meist aussortiert, bevor sie jemand liest.');
        } else if (k.fach && k.fach.stand === 'nein') {
            vorbehalt.push('Dein Studium ist nicht das, was hier gesucht wird.');
        }
        if (k.stunden && k.stunden.stand === 'nein') vorbehalt.push('Die Stelle verlangt mehr Stunden, als du angegeben hast.');
        if (k.ort && k.ort.stand === 'nein') vorbehalt.push('Der Arbeitsort liegt außerhalb deines Umkreises.');

        var tage = WSJobs.tageSeit(job.veroeffentlicht_am);
        var lage = [];
        if (tage !== null && tage > 180) {
            vorbehalt.push('Die Anzeige läuft seit über einem halben Jahr.');
            lage.push(['warnung', 'Die Anzeige steht seit ' + (tage > 365 ? 'über einem Jahr' : 'über einem halben Jahr') +
                      ' online. Frag vorher kurz nach, ob die Stelle noch frei ist – das kostet zwei Minuten und spart dir ein Anschreiben.']);
        } else if (tage !== null && tage <= 7) {
            lage.push(['gut', 'Die Anzeige ist erst ' + (tage <= 1 ? 'seit heute' : tage + ' Tage') +
                      ' online. Früh dran zu sein ist bei Werkstudentenstellen oft der halbe Weg.']);
        }
        if (ag && ag.ok !== false) {
            if (ag.gleiche_stelle > 2) {
                lage.push(['info', 'Dieselbe Stelle wurde schon ' + ag.gleiche_stelle + ' Mal ausgeschrieben. ' +
                          'Das spricht für eine Daueraufgabe mit Wechsel – frag im Gespräch, wie lange Werkstudenten typischerweise bleiben.']);
            }
            if (ag.stellen_aktuell >= 5) {
                lage.push(['gut', job.arbeitgeber + ' sucht gerade ' + ag.stellen_aktuell +
                          ' Werkstudenten. Wer so viele sucht, stellt regelmäßig ein.']);
            }
        }

        var urteil, klasse;
        if (hart.length) {
            urteil = 'Eher nicht.'; klasse = 'warnung';
        } else if (p.prozent === null) {
            urteil = 'Schwer zu sagen.'; klasse = 'info';
        } else if (p.prozent >= 65 && !vorbehalt.length) {
            urteil = 'Ja, das lohnt sich.'; klasse = 'gut';
        } else if (p.prozent >= 40) {
            urteil = vorbehalt.length ? 'Ja – wenn du vorher eine Sache klärst.' : 'Ja, mit etwas Mühe im Anschreiben.';
            klasse = 'info';
        } else {
            urteil = 'Eher nicht.'; klasse = 'warnung';
        }

        var begruendung = hart.length ? hart[0]
            : (p.prozent === null
                ? 'In der Anzeige steht zu wenig, um sie sicher mit deinem Profil zu vergleichen. Lies die Aufgaben genau – wenn sie dich reizen, ist der Versuch nicht verschwendet.'
                : (vorbehalt.length
                    ? vorbehalt.join(' ') + ' Das muss kein Ausschluss sein, sollte aber vor dem Anschreiben geklärt sein.'
                    : (p.prozent >= 65
                        ? 'Die wichtigen Punkte passen. Hier lohnt sich ein sorgfältiges Anschreiben.'
                        : 'Einiges passt, anderes nicht. Lieber drei gute Bewerbungen als fünfzehn Absagen – entscheide nach den Punkten unten.')));

        var dafuer = p.kriterien.filter(function (x) { return x.stand === 'ja'; });
        var luecken = p.kriterien.filter(function (x) {
            return (x.stand === 'nein' || x.stand === 'teils' || (x.stand === 'unbekannt' && !x.beiDir))
                   && RAT_LUECKE[x.name] && RAT_LUECKE[x.name][x.stand];
        });
        var profilFehlt = p.kriterien.filter(function (x) { return x.beiDir && x.gewicht > 0; });

        var betonen = [];
        if (k.erfahrung && k.erfahrung.stand === 'ja') betonen.push(k.erfahrung.text);
        if (k.fach && k.fach.stand === 'ja') betonen.push('Dein Studium passt genau – nenn es gleich im ersten Satz.');
        if (job.skills && job.skills.length) {
            betonen.push('Die Anzeige nennt ausdrücklich: ' + job.skills.slice(0, 5).join(', ') +
                         '. Was davon du kannst, gehört mit einem Beispiel ins Anschreiben.');
        }

        function abschnitt(titel, punkte) {
            if (!punkte.length) return '';
            return '<p class="ws-einsch-titel">' + t(titel) + '</p>' + punkte.map(function (h) {
                return '<p class="ws-ag-hinweis ws-ag-' + h[0] + '">' + t(h[1]) + '</p>';
            }).join('');
        }

        return '<p class="ws-einsch-urteil ws-einsch-' + klasse + '">' + t(urteil) + '</p>' +
               '<p class="ws-einsch-satz">' + t(begruendung) + '</p>' +
               abschnitt('Was für dich spricht', dafuer.map(function (x) { return ['gut', x.text]; })) +
               abschnitt('Was du vorher klären solltest', luecken.map(function (x) {
                   return ['warnung', RAT_LUECKE[x.name][x.stand]];
               })) +
               abschnitt('Was ins Anschreiben gehört', betonen.map(function (s) { return ['info', s]; })) +
               abschnitt('Die Lage bei diesem Arbeitgeber', lage) +
               (profilFehlt.length
                   ? '<p class="ws-ag-quelle">Genauer wird es, wenn du in deinem Profil ergänzt: ' +
                     t(profilFehlt.map(function (x) { return x.titel; }).join(', ')) +
                     '. <a href="profil.html">Zum Profil</a></p>'
                   : '') +
               (k.erfahrung && k.erfahrung.stand === 'unbekannt' && /Lebenslauf/.test(k.erfahrung.text)
                   ? '<p class="ws-ag-quelle">Mit hinterlegtem <a href="lebenslauf.html">Lebenslauf</a> steht hier auch, ' +
                     'welche deiner Erfahrungen du betonen solltest.</p>'
                   : '') +
               '<p class="ws-ag-quelle">Eine Einordnung nach festen Regeln aus deinem Profil und der Anzeige – keine Vorhersage, ob du genommen wirst.</p>';
    }

    /* ---------- Pro-Block: Lebenslauf-Abgleich ----------
       Seit 31.10.2026. Die Passung schaut nur in eine Richtung: was
       aus deinem Lebenslauf in der Anzeige vorkommt. Der Abgleich
       schaut von der Anzeige aus: was sie ausdruecklich verlangt -
       und ob das in deinem Lebenslauf steht.

       Hier laeuft keine KI. Verglichen werden nur feste Begriffe,
       die sich eindeutig pruefen lassen (Programme, Programmier-
       sprachen, Sprachen, Fuehrerschein). Aufgaben und weiche
       Faehigkeiten ("Teamgeist") pruefen wir nicht - da wuerden
       wir raten. Gesucht wird auf normalisiertem Text (klein,
       ae->a usw., siehe WSJobs-normal), deshalb stehen die Muster
       hier ohne Umlaute.

       Neuer Begriff: eine Zeile in ABGLEICH_BEGRIFFE.
         anzeige    - Muster fuer den Anzeigentext
         lebenslauf - Muster fuer den Lebenslauf (sonst wie anzeige)
         ueber      - Oberbegriff, der ihn nur indirekt abdeckt
         sprache    - Stufen A1-C2 vergleichen
         firma/beiFirma - heisst der Arbeitgeber selbst so (SAP), steht
                      der Name ueberall im Text; dann zaehlt nur das
                      engere Muster beiFirma (Fund 130, 15.11.2026)  */
    var ABGLEICH_BEGRIFFE = [
        // Office und Buero
        { name: 'Excel',       anzeige: '\\bexcel', ueber: '\\b(ms|microsoft)[ -]?office|\\boffice[ -]?(paket|kenntnisse|anwendungen|365)|\\bmicrosoft 365|\\bm365\\b' },
        { name: 'PowerPoint',  anzeige: '\\bpower ?point', ueber: '\\b(ms|microsoft)[ -]?office|\\boffice[ -]?(paket|kenntnisse|anwendungen|365)|\\bmicrosoft 365|\\bm365\\b' },
        { name: 'Word',        anzeige: '\\b(ms|microsoft)[ -]?word\\b|\\bword,|\\bword und\\b|, word\\b', lebenslauf: '\\bword\\b', ueber: '\\b(ms|microsoft)[ -]?office|\\boffice[ -]?(paket|kenntnisse|anwendungen|365)|\\bmicrosoft 365|\\bm365\\b' },
        { name: 'Outlook',     anzeige: '\\boutlook\\b', ueber: '\\b(ms|microsoft)[ -]?office|\\boffice[ -]?(paket|kenntnisse|anwendungen|365)|\\bmicrosoft 365|\\bm365\\b' },
        { name: 'MS Office',   anzeige: '\\b(ms|microsoft)[ -]?office|\\boffice[ -]?(paket|kenntnisse|anwendungen)|\\bmicrosoft 365|\\bm365\\b',
          lebenslauf: '\\b(ms|microsoft)[ -]?office|\\boffice|\\bmicrosoft 365|\\bm365\\b|\\bexcel|\\bpower ?point|\\bword\\b|\\boutlook\\b' },
        { name: 'SharePoint',  anzeige: '\\bsharepoint' },
        { name: 'SAP',         anzeige: '\\bsap\\b|\\bsap[ -]?(s/?4|hana|fi|co|mm|sd|hcm|erp)',
          firma: '^sap\\b', beiFirma: '\\bsap[ -]?(s/?4|hana|abap|kenntnis|erfahrung|modul|system|(fi|co|mm|sd|hcm|erp)\\b)' },
        { name: 'DATEV',       anzeige: '\\bdatev' },
        { name: 'Salesforce',  anzeige: '\\bsalesforce' },
        { name: 'HubSpot',     anzeige: '\\bhubspot' },
        { name: 'Jira',        anzeige: '\\bjira\\b' },
        { name: 'Confluence',  anzeige: '\\bconfluence\\b' },
        // Daten und Auswertung
        { name: 'Power BI',    anzeige: '\\bpower ?bi\\b' },
        { name: 'Tableau',     anzeige: '\\btableau\\b' },
        { name: 'Google Analytics', anzeige: '\\bgoogle analytics' },
        { name: 'SPSS',        anzeige: '\\bspss\\b' },
        { name: 'Stata',       anzeige: '\\bstata\\b' },
        { name: 'MATLAB',      anzeige: '\\bmatlab\\b' },
        // Programmieren
        { name: 'Python',      anzeige: '\\bpython' },
        { name: 'Java',        anzeige: '\\bjava\\b(?!\\s*script)' },
        { name: 'JavaScript',  anzeige: '\\bjava ?script\\b|\\bjs\\b' },
        { name: 'TypeScript',  anzeige: '\\btype ?script\\b' },
        { name: 'SQL',         anzeige: '\\b(my|postgre|ms|no)?sql\\b' },
        { name: 'C++',         anzeige: '\\bc\\+\\+' },
        { name: 'C#',          anzeige: '\\bc#|\\bc sharp\\b' },
        { name: 'PHP',         anzeige: '\\bphp\\b' },
        { name: 'HTML/CSS',    anzeige: '\\bhtml|\\bcss\\b' },
        { name: 'React',       anzeige: '\\breact(\\.?js)?\\b' },
        { name: 'Angular',     anzeige: '\\bangular\\b' },
        { name: 'VBA',         anzeige: '\\bvba\\b' },
        { name: 'ABAP',        anzeige: '\\babap\\b' },
        { name: 'Git',         anzeige: '\\bgit\\b|\\bgithub\\b|\\bgitlab\\b' },
        { name: 'Docker',      anzeige: '\\bdocker\\b' },
        { name: 'Kubernetes',  anzeige: '\\bkubernetes\\b' },
        { name: 'Linux',       anzeige: '\\blinux\\b' },
        { name: 'AWS',         anzeige: '\\baws\\b|\\bamazon web services' },
        { name: 'Azure',       anzeige: '\\bazure\\b' },
        // Gestaltung und Technik
        { name: 'Figma',       anzeige: '\\bfigma\\b' },
        { name: 'Photoshop',   anzeige: '\\bphotoshop', ueber: '\\badobe (creative )?(cloud|suite)' },
        { name: 'Illustrator', anzeige: '\\billustrator\\b', ueber: '\\badobe (creative )?(cloud|suite)' },
        { name: 'InDesign',    anzeige: '\\bindesign\\b', ueber: '\\badobe (creative )?(cloud|suite)' },
        { name: 'Premiere',    anzeige: '\\bpremiere pro\\b', ueber: '\\badobe (creative )?(cloud|suite)' },
        { name: 'Canva',       anzeige: '\\bcanva\\b' },
        { name: 'WordPress',   anzeige: '\\bwordpress\\b' },
        { name: 'CAD',         anzeige: '\\bcad\\b|\\bcad-' },
        { name: 'AutoCAD',     anzeige: '\\bautocad\\b' },
        { name: 'SolidWorks',  anzeige: '\\bsolidworks\\b' },
        { name: 'CATIA',       anzeige: '\\bcatia\\b' },
        // Sprachen
        { name: 'Deutsch',     sprache: true,
          anzeige: '\\bdeutschkenntnisse|(sehr gute|gute|fliessende|verhandlungssichere|exzellente)n? deutsch|\\bdeutsch( und|,| sowie| &)? englisch|\\bdeutsch (in wort|fliessend|verhandlungssicher|auf (c1|c2|b2))|\\bdeutsch(niveau)? ?\\(?(b2|c1|c2)\\b|\\b(fluent|business fluent|good) german|\\bgerman (skills|language|b2|c1|c2)',
          lebenslauf: '\\bdeutsch\\b|\\bgerman\\b' },
        { name: 'Englisch',    sprache: true, anzeige: '\\benglisch|\\benglish\\b' },
        { name: 'Französisch', sprache: true, anzeige: '\\bfranzosisch|\\bfrench\\b' },
        { name: 'Spanisch',    sprache: true, anzeige: '\\bspanisch|\\bspanish\\b' },
        { name: 'Italienisch', sprache: true, anzeige: '\\bitalienisch|\\bitalian\\b' },
        { name: 'Niederländisch', sprache: true, anzeige: '\\bniederlandisch|\\bdutch\\b' },
        { name: 'Polnisch',    sprache: true, anzeige: '\\bpolnisch|\\bpolish\\b' },
        { name: 'Türkisch',    sprache: true, anzeige: '\\bturkisch|\\bturkish\\b' },
        { name: 'Russisch',    sprache: true, anzeige: '\\brussisch|\\brussian\\b' },
        { name: 'Chinesisch',  sprache: true, anzeige: '\\bchinesisch|\\bmandarin\\b|\\bchinese\\b' },
        // Sonstiges
        { name: 'Führerschein', anzeige: '\\bfuhrerschein|\\bdriving licen[cs]e|\\bdriver.?s licen[cs]e', lebenslauf: '\\bfuhrerschein|\\bklasse b\\b|\\bdriving licen[cs]e' }
    ];

    //  "von Vorteil" & Co.: steht das im selben Satz, ist es ein Plus, kein Muss.
    var ABGLEICH_PLUS = /von vorteil|wunschenswert|idealerweise|ein plus|gern(e)? gesehen|nice to have|optional|vorteilhaft|is a plus|would be a plus|preferred|bonus/;
    var STUFEN = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2'];

    function abgleichNormal(s) {
        return String(s || '').toLowerCase()
            .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
    }

    function stufeIn(text) {
        var m = text.match(/\b([abc][12])\b/);
        if (m) return STUFEN.indexOf(m[1]);
        if (/muttersprach|native/.test(text)) return 5;
        return -1;
    }

    /*  Der Lebenslauf als beschriftete Stuecke - damit wir sagen
        koennen, WO etwas steht. Arbeitgeber und Ort lassen wir weg:
        wer bei der SAP SE gearbeitet hat, kann deshalb noch kein SAP. */
    function lebenslaufStuecke(ll) {
        var st = [];
        if ((ll.faehigkeiten || []).length) {
            st.push({ wo: 'Fähigkeiten', text: abgleichNormal(ll.faehigkeiten.join(' · ')) });
        }
        (ll.sprachen || []).forEach(function (s) {
            if (s && s.titel) st.push({ wo: 'Sprachen', text: abgleichNormal(s.titel + ' ' + (s.text || '')), sprache: true });
        });
        [['erfahrung', 'Erfahrung'], ['ausbildung', 'Ausbildung'], ['engagement', 'Engagement']].forEach(function (a) {
            (ll[a[0]] || []).forEach(function (e) {
                if (!e || !(e.titel || e.text)) return;
                st.push({ wo: a[1] + (e.titel ? ': ' + e.titel : ''),
                          text: abgleichNormal((e.titel || '') + ' · ' + (e.text || '')) });
            });
        });
        if (ll.kurzprofil) st.push({ wo: 'Kurzprofil', text: abgleichNormal(ll.kurzprofil) });
        return st;
    }

    function lebenslaufAbgleich(ll) {
        var anzeige = abgleichNormal((job.titel || '') + '\n' + (job.beschreibung || '') + '\n' + (job.skills || []).join(', '));
        var saetze = anzeige.split(/[\n.;•·!?]+|\s[–-]\s/);
        var stuecke = lebenslaufStuecke(ll);
        var ergebnis = [];

        ABGLEICH_BEGRIFFE.forEach(function (b) {
            var reA = new RegExp(b.firma && new RegExp(b.firma).test(abgleichNormal(job.arbeitgeber))
                                 ? b.beiFirma : b.anzeige);
            var satz = null;
            for (var i = 0; i < saetze.length; i++) {
                if (reA.test(saetze[i])) { satz = saetze[i]; break; }
            }
            if (satz === null) return;

            // Ein Oberbegriff zaehlt in der Anzeige nicht doppelt:
            // nennt sie Excel, ist "MS Office" daneben kein eigener Punkt.
            if (b.name === 'MS Office' && ergebnis.some(function (x) { return x.office; })) return;

            var r = { name: b.name, plus: ABGLEICH_PLUS.test(satz), office: !!b.ueber && /office|365/.test(b.ueber) };
            var reL = new RegExp(b.lebenslauf || b.anzeige);
            var fund = null;
            for (var j = 0; j < stuecke.length; j++) {
                if (reL.test(stuecke[j].text)) { fund = stuecke[j]; break; }
            }

            if (fund) {
                r.stand = 'ja';
                r.wo = fund.wo;
                if (b.sprache) {
                    //  Nur rund um das Wort schauen: "Deutsch C1, Englisch B2"
                    //  steht oft in einem Satz.
                    var pos = satz.search(reA);
                    var soll = stufeIn(satz.slice(Math.max(0, pos), pos + 40));
                    var hab = stufeIn(fund.text);
                    if (soll >= 0 && hab >= 0 && hab < soll) {
                        r.stand = 'teils';
                        r.text = 'Die Anzeige nennt ' + STUFEN[soll].toUpperCase() + ', in deinem Lebenslauf steht '
                               + STUFEN[hab].toUpperCase() + '. Bewirb dich trotzdem, wenn der Rest passt – und sag ehrlich, wo du stehst.';
                    }
                }
            } else if (b.ueber) {
                var reU = new RegExp(b.ueber);
                for (var k = 0; k < stuecke.length; k++) {
                    if (reU.test(stuecke[k].text)) { fund = stuecke[k]; break; }
                }
                if (fund) {
                    r.stand = 'teils';
                    r.wo = fund.wo;
                    r.text = 'Dein Lebenslauf nennt nur den Oberbegriff (bei ' + fund.wo + '). Wenn du '
                           + b.name + ' kannst, schreib es ausdrücklich dazu – so findet man es auf den ersten Blick.';
                } else {
                    r.stand = 'nein';
                }
            } else {
                r.stand = 'nein';
            }
            ergebnis.push(r);
        });
        return ergebnis;
    }

    function abgleichHtml(d) {
        if (d.ohneLebenslauf) {
            return '<p class="ws-einsch-satz">Du hast noch keinen Lebenslauf hinterlegt. Leg ihn in Werkstudia an, ' +
                   'dann steht hier für jede Anzeige, was sie verlangt und was davon in deinem Lebenslauf steht.</p>' +
                   '<a class="ws-btn ws-btn-primary" href="lebenslauf.html">Lebenslauf anlegen</a>';
        }
        var e = d.ergebnis;
        if (!e.length) {
            return '<p class="ws-einsch-urteil ws-einsch-info">Nichts Festes zum Abgleichen.</p>' +
                   '<p class="ws-einsch-satz">Die Anzeige nennt keine Programme, Programmiersprachen, Sprachen oder ' +
                   'einen Führerschein. Lies die Aufgaben genau und such dir für das Anschreiben ein, zwei heraus, ' +
                   'die du mit einem Beispiel aus Studium oder Nebenjob belegen kannst.</p>' +
                   '<p class="ws-ag-quelle">Verglichen werden nur feste Begriffe. Aufgaben und Eigenschaften wie ' +
                   '„Teamgeist“ prüfen wir nicht – da müssten wir raten.</p>';
        }

        var ja = e.filter(function (x) { return x.stand === 'ja'; });
        var teils = e.filter(function (x) { return x.stand === 'teils'; });
        var nein = e.filter(function (x) { return x.stand === 'nein'; });
        var neinMuss = nein.filter(function (x) { return !x.plus; });
        var anteil = (ja.length + teils.length / 2) / e.length;

        var klasse = anteil >= 0.67 ? 'gut' : (anteil >= 0.34 ? 'info' : 'warnung');
        var urteil = ja.length + ' von ' + e.length + (e.length === 1 ? ' Anforderung steht' : ' Anforderungen stehen') +
                     ' in deinem Lebenslauf.';
        var satz = !nein.length && !teils.length
            ? 'Alles, was die Anzeige an festen Kenntnissen nennt, steht schon drin. Achte darauf, dass man es auch schnell findet.'
            : (neinMuss.length
                ? 'Die Anzeige nennt ' + aufzaehlung(neinMuss.map(function (x) { return x.name; })) +
                  ', und das steht nicht in deinem Lebenslauf. Wenn du es kannst: eintragen, bevor du dich bewirbst.'
                : (nein.length
                    ? 'Was fehlt, nennt die Anzeige nur als Plus. Das ist kein Ausschluss.'
                    : 'Fast alles ist da – an einer Stelle lohnt es sich, genauer zu werden.'));

        function abschnitt(titel, punkte) {
            if (!punkte.length) return '';
            return '<p class="ws-einsch-titel">' + t(titel) + '</p>' + punkte.map(function (h) {
                return '<p class="ws-ag-hinweis ws-ag-' + h[0] + '">' + h[1] + '</p>';
            }).join('');
        }
        function aufzaehlung(l) {
            return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1];
        }
        function marke(x) { return x.plus ? ' <span class="ws-abgleich-plus">(von Vorteil)</span>' : ''; }

        return '<p class="ws-einsch-urteil ws-einsch-' + klasse + '">' + t(urteil) + '</p>' +
               '<p class="ws-einsch-satz">' + t(satz) + '</p>' +
               abschnitt('Steht in deinem Lebenslauf', ja.map(function (x) {
                   return ['gut', '<strong>' + t(x.name) + '</strong>' + marke(x) + ' – bei ' + t(x.wo)];
               })) +
               abschnitt('Genauer werden', teils.map(function (x) {
                   return ['info', '<strong>' + t(x.name) + '</strong>' + marke(x) + ' – ' + t(x.text)];
               })) +
               abschnitt('Fehlt in deinem Lebenslauf', nein.map(function (x) {
                   return [x.plus ? 'info' : 'warnung', '<strong>' + t(x.name) + '</strong>' + marke(x)];
               })) +
               (nein.length
                   ? '<p class="ws-ag-quelle">Kannst du etwas davon? Dann trag es mit dem Wort aus der Anzeige in deinen ' +
                     '<a href="lebenslauf.html">Lebenslauf</a> ein – wer Bewerbungen sichtet, sucht oft zuerst genau danach. ' +
                     'Was du nicht kannst, gehört nicht hinein.</p>'
                   : '') +
               '<p class="ws-ag-quelle">Ein Wortabgleich nach festen Regeln, keine KI: Programme, Programmiersprachen, Sprachen ' +
               'und Führerschein. Aufgaben und Eigenschaften wie „Teamgeist“ prüfen wir nicht.</p>';
    }

    /* Reihenfolge hier = Reihenfolge auf der Seite.
       Ein neuer Pro-Block braucht: id, titel, zeigen(), teaser(),
       laden() und inhalt(). Er erscheint automatisch unter dem
       letzten - kein weiterer Umbau noetig. */
    var PRO_BLOECKE = [
        {
            id: 'arbeitgeber',
            titel: 'Arbeitgeber-Check',
            name: 'Der Arbeitgeber-Check',
            zeigen: function () { return !!job.arbeitgeber; },
            teaser: function () {
                return 'Was wir über <strong>' + t(job.arbeitgeber) + '</strong> ' +
                    'aus unserem eigenen Bestand wissen: wie viele Werkstudenten dieser Arbeitgeber ' +
                    'gerade sucht, wie lange diese Anzeige schon läuft und ob dieselbe Stelle ' +
                    'immer wieder neu ausgeschrieben wird.';
            },
            laden: async function () {
                var res = await WS.db().rpc('arbeitgeber_check', { p_job_id: job.id });
                return res.error ? { ok: false } : res.data;
            },
            inhalt: function (d) {
                return agZahlen(d) + agHinweise(d.hinweise) +
                    '<p class="ws-ag-quelle">Aus ' + t(d.stellen_gesamt) +
                    ' Anzeigen dieses Arbeitgebers in unserem Bestand. Keine fremde Quelle, keine Schätzung.</p>';
            }
        },
        {
            id: 'lohn',
            titel: 'Wie gut ist der Lohn?',
            name: 'Die Lohn-Einordnung',
            //  Nur wenn die Anzeige selbst einen Stundenlohn nennt -
            //  sonst gibt es nichts einzuordnen (Fund 66-69: ehrlich bleiben).
            zeigen: function () { return !!lohnAusAnzeige(); },
            teaser: function () {
                return 'Diese Anzeige nennt ' + (job.lohn_text || 'einen Stundenlohn') + '. Pro ordnet ein, ob das ' +
                    'viel oder wenig ist: im Vergleich zum Mindestlohn und zu anderen Werkstudentenstellen ' +
                    'im selben Bereich, die ihren Lohn nennen.';
            },
            laden: async function () {
                var lohn = lohnAusAnzeige();
                if (!lohn) return { ok: false, text: 'Diese Anzeige nennt keinen Stundenlohn.' };
                if (!RECHNER.werte) {
                    try {
                        var g = await WS.db().rpc('verdienst_groessen');
                        if (!g.error && g.data && g.data.ok !== false) {
                            RECHNER.werte = g.data.werte; RECHNER.quellen = g.data.quellen;
                            RECHNER.stand = g.data.stand; RECHNER.jahr = g.data.jahr || new Date().getFullYear();
                            RECHNER.vorlaeufig = !!g.data.vorlaeufig;
                        }
                    } catch (e) { /* ohne Mindestlohn nur der Vergleich */ }
                }
                var v = null;
                try {
                    var r = await WS.db().rpc('lohn_einordnen', { p_job_id: job.id });
                    if (!r.error && r.data) {
                        if (r.data.grund === 'pro') return { ok: false, text: 'Das gehört zu Pro.' };
                        if (r.data.ok === true) v = r.data;
                    }
                } catch (e) { v = null; }
                var ml = Number((RECHNER.werte || {}).mindestlohn) || null;
                if (!ml && !v) return { ok: false, text: 'Gerade können wir den Lohn nicht einordnen.' };
                return { ok: true, lohn: lohn, mindestlohn: ml, v: v };
            },
            inhalt: function (d) { return lohnEinordnung(d); }
        },
        {
            id: 'lohngespraech',
            titel: 'Lohn ansprechen',
            name: 'Die Vorbereitung aufs Lohngespräch',
            zeigen: function () { return true; },
            teaser: function () {
                return 'Was du sagst, wenn es ums Geld geht: eine Untergrenze, ein Ziel und ein Startwert für ' +
                    'diese Stelle – aus Mindestlohn und vergleichbaren Werkstudentenstellen, die ihren Lohn nennen. ' +
                    'Dazu fertige Sätze für die typischen Momente im Gespräch.';
            },
            laden: lohnGespraechLaden,
            inhalt: function (d) { return lohnGespraechHtml(d); }
        },
        {
            id: 'verdienst',
            titel: 'Was bleibt dir davon?',
            name: 'Der Verdienst-Rechner',
            zeigen: function () { return true; },
            teaser: function () {
                return 'Trag deinen Stundenlohn ein, und Werkstudia rechnet aus, was diese '
                     + 'Stelle mit deinem Geld macht: ob die Familienversicherung bleibt, ob '
                     + 'Steuer anfällt, ob BAföG gekürzt wird und ob du im Werkstudentenprivileg '
                     + 'bleibst. Mit den amtlichen Grenzen für ' + new Date().getFullYear() + '.';
            },
            laden: async function () {
                var res = await WS.db().rpc('verdienst_groessen');
                if (res.error || !res.data || res.data.ok === false) return { ok: false };
                RECHNER.werte   = res.data.werte;
                RECHNER.quellen = res.data.quellen;
                RECHNER.stand   = res.data.stand;
                RECHNER.jahr    = res.data.jahr || new Date().getFullYear();
                RECHNER.vorlaeufig = !!res.data.vorlaeufig;
                return res.data;
            },
            inhalt: function () {
                var w = RECHNER.werte || {};
                var std = job.stunden_pro_woche || Number(w.werkstudent_stunden) || 20;
                return '' +
                '<div class="ws-rechner">' +
                    '<div class="ws-rechner-felder">' +
                        '<label><span>Dein Stundenlohn</span>' +
                            '<input type="number" id="ws-r-lohn" data-rechner min="1" max="99" step="0.10" ' +
                                   'value="' + t(lohnAusAnzeige() || w.mindestlohn || 13.9) + '"> €' +
                        '</label>' +
                        '<label><span>Stunden pro Woche</span>' +
                            '<input type="number" id="ws-r-std" data-rechner min="1" max="40" step="1" ' +
                                   'value="' + t(std) + '">' +
                        '</label>' +
                    '</div>' +
                    (job.stunden_pro_woche
                        ? '<p class="ws-rechner-hinweis">Die Wochenstunden stehen so in dieser Anzeige.</p>'
                        : '<p class="ws-rechner-hinweis">Diese Anzeige nennt keine Stundenzahl – ' +
                          'voreingestellt sind die gesetzlich erlaubten ' + t(w.werkstudent_stunden || 20) + '.</p>') +
                    '<div id="ws-r-ergebnis">' + rechnerErgebnis() + '</div>' +
                '</div>';
            }
        },
        {
            id: 'einschaetzung',
            titel: 'Lohnt sich die Bewerbung?',
            name: 'Die Einschätzung vor der Bewerbung',
            zeigen: function () { return !!profil; },
            teaser: function () {
                return 'Bevor du Zeit in ein Anschreiben steckst: eine ehrliche Einordnung, was an ' +
                    'deinem Profil hier gut passt, was fehlt und ob sich der Aufwand lohnt. Dazu, was ' +
                    'ins Anschreiben gehört und was du vorher klären solltest.';
            },
            laden: async function () {
                //  Der Arbeitgeber-Check ist auf dem Server Pro-geschuetzt.
                //  Antwortet er mit "pro", ist es auch die Einschaetzung.
                var ag = null;
                if (job.arbeitgeber) {
                    var res = await WS.db().rpc('arbeitgeber_check', { p_job_id: job.id });
                    if (res.error) ag = null;
                    else if (res.data && res.data.grund === 'pro') return { ok: false, text: 'Das gehört zu Pro.' };
                    else ag = res.data;
                }
                if (!WSKonto.istPro()) return { ok: false, text: 'Das gehört zu Pro.' };
                return { ok: true, p: WSJobs.passung(job, profil), ag: ag };
            },
            inhalt: function (d) { return einschaetzung(d); }
        },
        {
            id: 'abgleich',
            titel: 'Passt dein Lebenslauf?',
            name: 'Der Lebenslauf-Abgleich',
            zeigen: function () { return !!profil; },
            teaser: function () {
                return 'Werkstudia legt deinen Lebenslauf neben die Anzeige: Welche Programme, Sprachen ' +
                    'und Kenntnisse die Stelle verlangt, was davon schon in deinem Lebenslauf steht ' +
                    'und was fehlt – bevor du ihn abschickst.';
            },
            laden: async function () {
                //  Alles hier ist dein eigener Lebenslauf und die Anzeige,
                //  die du ohnehin siehst - nichts, was der Server schuetzen
                //  muesste. Deshalb reicht die Pro-Pruefung im Browser.
                if (!WSKonto.istPro()) return { ok: false, text: 'Das gehört zu Pro.' };
                if (!job.beschreibung) {
                    return { ok: false, text: 'Die Anzeige enthält keinen Beschreibungstext, gegen den wir vergleichen könnten.' };
                }
                var ll = await WSJobs.unterlagenLaden();
                var hatInhalt = ll && ((ll.faehigkeiten || []).length || (ll.erfahrung || []).length ||
                    (ll.sprachen || []).length || (ll.ausbildung || []).length || ll.kurzprofil);
                if (!hatInhalt) return { ok: true, ohneLebenslauf: true };
                return { ok: true, ergebnis: lebenslaufAbgleich(ll) };
            },
            inhalt: function (d) { return abgleichHtml(d); }
        }
    ];

    function proBloecke() {
        var box = document.getElementById('ws-problocks');
        if (!box) return;

        var aktiv = PRO_BLOECKE.filter(function (b) {
            try { return b.zeigen ? b.zeigen() : true; } catch (e) { return false; }
        });
        if (!aktiv.length) return;

        var stand = {};
        aktiv.forEach(function (b) { stand[b.id] = { offen: false, daten: null, laeuft: false, fokus: false }; });

        function blockHtml(b) {
            var s = stand[b.id];
            var kopf =
                '<button class="ws-problock-kopf" type="button" data-block="' + t(b.id) + '" ' +
                        'aria-expanded="' + (s.offen ? 'true' : 'false') + '">' +
                    '<span class="ws-pro-zeichen">Pro</span>' +
                    '<span class="ws-problock-titel">' + t(b.titel) + '</span>' +
                    '<span class="ws-problock-pfeil">' + (s.offen ? '▴' : '▾') + '</span>' +
                '</button>';

            var inhalt;
            if (!WSKonto.istPro()) {
                inhalt = '<div class="ws-problock-inhalt">' +
                    '<p class="ws-ag-gesperrt">' + b.teaser() + '</p>' +
                    '<button class="ws-btn ws-btn-primary" type="button" ' +
                            'data-pro="' + t(b.id) + '">Gehört zu Pro</button>' +
                    '</div>';
            } else if (!s.daten) {
                inhalt = '<div class="ws-problock-inhalt"><p class="ws-ag-laedt">Wird geprüft …</p></div>';
            } else if (s.daten.ok === false) {
                inhalt = '<div class="ws-problock-inhalt"><p class="ws-ag-laedt">' +
                    t(s.daten.text || 'Dazu liegt uns nichts vor.') + '</p></div>';
            } else {
                inhalt = '<div class="ws-problock-inhalt">' + b.inhalt(s.daten) + '</div>';
            }

            return '<div class="ws-problock' + (s.offen ? ' ws-offen' : '') + '" ' +
                        'data-block-id="' + t(b.id) + '">' + kopf + inhalt + '</div>';
        }

        /* Ohne Argument einmal alles, sonst nur der eine Block -
           so behaelt die Tastatur ihren Platz auf dem Kopf. */
        function zeichne(id) {
            if (!id) { box.innerHTML = aktiv.map(blockHtml).join(''); return; }
            var b = finde(id);
            var alt = box.querySelector('[data-block-id="' + id + '"]');
            if (!b || !alt) { box.innerHTML = aktiv.map(blockHtml).join(''); return; }
            var huelle = document.createElement('div');
            huelle.innerHTML = blockHtml(b);
            var neu = huelle.firstChild;
            alt.replaceWith(neu);
            var kopf = neu.querySelector('.ws-problock-kopf');
            if (kopf && stand[id].fokus) { kopf.focus(); stand[id].fokus = false; }
        }

        zeichne();

        //  Der Rechner ist der einzige Pro-Block mit Eingabefeldern.
        //  Er darf NICHT ueber zeichne() laufen: das ersetzt den ganzen
        //  Block, und der Cursor waere nach jedem Tastendruck weg.
        box.addEventListener('input', function (ev) {
            if (ev.target.matches('[data-rechner]')) rechnerAuffrischen();
        });

        box.addEventListener('click', async function (ev) {
            var sperre = ev.target.closest('[data-pro]');
            if (sperre) {
                var gesperrt = finde(sperre.getAttribute('data-pro'));
                WSKonto.proHinweis(gesperrt ? (gesperrt.name || gesperrt.titel) : 'Diese Funktion');
                return;
            }

            var kopf = ev.target.closest('.ws-problock-kopf');
            if (!kopf) return;

            var b = finde(kopf.getAttribute('data-block'));
            if (!b) return;
            var s = stand[b.id];

            s.offen = !s.offen;

            /*  Steht der Inhalt schon, wird nur umgeschaltet - nicht
                neu gezeichnet. Sonst waere im Rechner der eingetippte
                Stundenlohn nach jedem Zuklappen wieder weg.  */
            var huelle = kopf.closest('.ws-problock');
            var steht  = huelle && huelle.querySelector('.ws-problock-inhalt') && s.daten;

            if (steht) {
                huelle.classList.toggle('ws-offen', s.offen);
                kopf.setAttribute('aria-expanded', s.offen ? 'true' : 'false');
                var pfeil = kopf.querySelector('.ws-problock-pfeil');
                if (pfeil) pfeil.textContent = s.offen ? '▴' : '▾';
            } else {
                s.fokus = true;
                zeichne(b.id);
            }

            if (s.offen && WSKonto.istPro() && !s.daten && !s.laeuft) {
                s.laeuft = true;
                try { s.daten = await b.laden(); }
                catch (e) { s.daten = { ok: false }; }
                s.laeuft = false;
                zeichne(b.id);
                //  10.10.2026: Der Rechner rechnet beim ersten Aufklappen
                //  gleich mit dem voreingestellten Lohn - vorher stand dort
                //  "Trag Stundenlohn ein", obwohl beide Felder gefuellt waren.
                if (b.id === 'verdienst') rechnerAuffrischen();
            }
        });

        function finde(id) {
            for (var i = 0; i < aktiv.length; i++) { if (aktiv[i].id === id) return aktiv[i]; }
            return null;
        }
    }

    /*  Stelle teilen (seit 01.11.2026): Wer eine Stelle sieht, die
        eher zu einer Freundin passt, schickt sie weiter. Am Handy
        oeffnet sich das Teilen-Menue des Geraets, am Rechner wird der
        Link kopiert. Der Link fuehrt Gaeste zur Anmeldung bzw. bis zum
        Start zur Warteliste - mit einem Satz, dass ihnen jemand diese
        Stelle geschickt hat. Es wird nichts gezaehlt und nichts
        gespeichert.  */
    function teilenBinden() {
        var knopf = document.getElementById('ws-teilen');
        if (!knopf) return;
        knopf.addEventListener('click', async function () {
            var link = location.origin + '/stelle?id=' + encodeURIComponent(job.id) + '&geteilt=1';
            var text = 'Werkstudentenstelle: ' + job.titel +
                (job.arbeitgeber ? ' bei ' + job.arbeitgeber : '') +
                (job.ort ? ' in ' + job.ort : '') + ' – wär das was für dich?';
            if (navigator.share) {
                try { await navigator.share({ title: job.titel, text: text, url: link }); return; }
                catch (e) { if (e && e.name === 'AbortError') return; }
            }
            var geschafft = false;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text + ' ' + link);
                    geschafft = true;
                }
            } catch (e) { geschafft = false; }
            if (!geschafft) {
                try { window.prompt('Link zum Kopieren:', link); return; } catch (e) { /* ohne Fenster eben nur die Meldung */ }
            }
            WSJobs.flash(geschafft ? 'Link kopiert – jetzt einfach weiterschicken' : 'Kopieren hat nicht geklappt');
        });
    }

    function binden(gemerkt) {
        teilenBinden();
        var wache = document.getElementById('ws-wache');
        if (wache) {
            wache.addEventListener('click', async function () {
                wache.disabled = true;
                try {
                    var res = await WS.db().rpc('arbeitgeber_wache_umschalten', { p_job_id: job.id });
                    var d = res && res.data;
                    if (res.error || !d || d.ok !== true) {
                        WSJobs.flash((d && d.hinweis) || 'Das hat gerade nicht geklappt.');
                    } else {
                        beobachtet = !!d.beobachtet;
                        wache.setAttribute('aria-pressed', beobachtet ? 'true' : 'false');
                        wache.textContent = beobachtet ? '🔔 Wird beobachtet' : '🔔 Neue Stellen melden';
                        WSJobs.flash(beobachtet
                            ? 'Wir melden dir neue Stellen von ' + (d.firma || 'diesem Arbeitgeber')
                            : 'Beobachtung beendet');
                    }
                } catch (e) {
                    WSJobs.flash('Das hat gerade nicht geklappt.');
                }
                wache.disabled = false;
            });
        }

        var merk = document.getElementById('ws-merken');
        if (merk) {
            merk.addEventListener('click', async function () {
                var an = merk.getAttribute('aria-pressed') === 'true';
                merk.setAttribute('aria-pressed', an ? 'false' : 'true');
                merk.textContent = an ? '☆ Merken' : '★ Gemerkt';
                try {
                    if (an) { await WSJobs.entmerken(nutzerId, job.id); WSJobs.flash('Aus deiner Merkliste entfernt'); }
                    else    { await WSJobs.merken(nutzerId, job.id);    WSJobs.flash('Gemerkt'); }
                } catch (e) {
                    merk.setAttribute('aria-pressed', an ? 'true' : 'false');
                    merk.textContent = an ? '★ Gemerkt' : '☆ Merken';

                    //  Volle Merkliste ist kein Fehler, sondern eine Grenze.
                    if (e && e.merklisteVoll) {
                        //  Seit 02.11.2026 eine eigene Karte (hinweise.js), sonst wie bisher.
                        if (window.WSHinweise && WSHinweise.merklisteVoll) WSHinweise.merklisteVoll();
                        else WSKonto.proHinweis('Mehr als drei Stellen zu merken');
                        return;
                    }
                    WSJobs.flash('Das hat nicht geklappt. Versuch es nochmal.');
                }
            });
        }

        var bew = document.getElementById('ws-bewerben');
        if (bew) {
            bew.addEventListener('click', async function () {
                // Erst das Fenster oeffnen, dann speichern - sonst blockiert
                // der Browser den Tab, weil er nicht mehr zum Klick gehoert.
                //  Mit "noopener" liefert window.open immer null - eine Pruefung
                //  "Tab blockiert?" schlug darum bei JEDEM Klick an (Fund 157,
                //  01.11.2026). Ein Klick des Nutzers selbst wird nicht blockiert.
                //  Nur echte Web-Adressen oeffnen (10.11.2026, Fund 363): Die
                //  Links stammen aus fremden Quellen.
                if (/^https?:\/\//i.test(String(job.bewerbungslink || '').trim())) {
                    window.open(job.bewerbungslink, '_blank', 'noopener,noreferrer');
                }
                WSJobs.weiter(job.id);

                if (nutzerId) {
                    var ok = await WSJobs.bewerbungMerken(nutzerId, job.id);
                    WSJobs.flash(ok
                        ? 'Gemerkt. Wir fragen dich gleich im Dashboard, ob du dich wirklich beworben hast.'
                        : 'Weitergeleitet. Speichern hat nicht geklappt.');
                }

            });
        }
    }

    /* ---------- Start ---------- */

    (async function start() {

        var id = new URLSearchParams(location.search).get('id');

        if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
            meldung('Link unvollständig', 'Da fehlt<span>etwas.</span>',
                'Der Link zu dieser Stelle ist nicht vollständig.',
                '<a class="ws-btn ws-btn-primary" href="stellen.html">Alle Stellen ansehen</a>');
            return;
        }

        try {
            var u = window.WS ? await WS.nutzer() : null;
            if (u) {
                nutzerId = u.id;
                //  Sofort umschalten, nicht erst nach Profil/Unterlagen
                //  (kein Aufblitzen der Besucher-Fassung, 04.11.2026).
                document.body.classList.add('ws-angemeldet');
                if (window.WSKonto) WSKonto.leiste('stellen', 0);
                profil = await WS.profilLaden();
                await WSJobs.unterlagenLaden();
            }
        } catch (e) { /* nicht angemeldet ist kein Fehler */ }
        if (!nutzerId) document.documentElement.classList.remove('ws-vorab-app');

        // Angemeldet gehoert die Seite in den Arbeitsbereich
        if (nutzerId) {
            document.body.classList.add('ws-angemeldet');
            if (window.WSKonto) {
                var z = await WSKonto.zahlen();
                WSKonto.leiste('stellen', z ? z.faellig : 0);
            }
        }

        //  Stellen sind nur fuer Angemeldete. Die Datenbank gibt einem
        //  Gast ohnehin nichts heraus - aber ohne diesen Zweig saehe er
        //  "Diese Stelle gibt es nicht mehr", und das waere schlicht
        //  gelogen. Lieber ehrlich sagen, woran es liegt.
        if (!nutzerId) {
            kicker.textContent = 'Nur für Angemeldete';
            titel.innerHTML = 'Dafür brauchst du<span>einen Zugang.</span>';
            unter.textContent = /[?&]geteilt=1/.test(location.search)
                ? 'Dir hat jemand diese Werkstudentenstelle geschickt. Mit einem Zugang siehst du sie.'
                : 'Die Stellen bei Werkstudia sind angemeldeten Nutzern vorbehalten.';
            inhalt.innerHTML = '<div class="ws-vorschau">' +
                '<p class="ws-eyebrow">Noch kein Zugang?</p>' +
                '<h2>Werkstudia startet am 1. Februar 2027.</h2>' +
                (window.WSStart && WSStart.phase() === 'einlass'
                    ? '<p class="ws-vorschau-text">Die Warteliste ist schon drin: Trag dich ein und bestätige deine Adresse – dann legst du ' +
                      'dir sofort einen Zugang an, und diese Stelle steht dir offen.</p>'
                    : '<p class="ws-vorschau-text">Trag dich auf die Warteliste ein – dann bist du ab dem 25. Januar drin und bekommst ' +
                      'genau eine Nachricht von uns: wenn es losgeht. Dann steht dir auch diese Stelle offen.</p>') +
                '<div class="ws-hero-actions">' +
                    '<a class="ws-btn ws-btn-primary" href="/warteliste">Auf die Warteliste</a>' +
                    '<a class="ws-btn ws-btn-quiet" href="login.html?weiter=' +
                        encodeURIComponent('stelle.html?id=' + id) + '">Ich habe schon einen Zugang</a>' +
                '</div></div>';
            return;
        }

        try {
            job = await WSJobs.eine(id);
            /*  Die Einzelabfrage liefert keine Entfernung mit - ohne sie
                verglich die Passung frueher nur Ortsnamen und behauptete
                dann, ein Nachbarort liege ausserhalb der Suchregion.
                Deshalb holen wir sie hier nach.  */
            if (job) {
                try {
                    var ent = await WS.db().rpc('stelle_entfernung', { p_job_id: job.id });
                    var e2 = ent && ent.data;
                    if (e2 && e2.ok === true) {
                        job.entfernung_km  = Number(e2.entfernung_km);
                        job.ort_geschaetzt = !!e2.grob;
                    }
                } catch (e3) { /* ohne Entfernung urteilt die Passung eben vorsichtiger */ }
            }
        } catch (e) {
            meldung('Gerade nicht erreichbar', 'Kurzer<span>Aussetzer.</span>',
                'Wir konnten die Stelle nicht laden. Versuch es in einem Moment noch einmal.',
                '<a class="ws-btn ws-btn-primary" href="stellen.html">Alle Stellen ansehen</a>');
            return;
        }

        if (job) {
            //  Die Anzeige wurde wirklich gelesen, nicht nur in einer
            //  Liste gestreift.
            WSJobs.geoeffnet(job.id);
        }

        if (!job) {
            meldung('Nicht mehr da', 'Diese Stelle<span>gibt es nicht mehr.</span>',
                'Sie wurde zurückgezogen oder ist abgelaufen. Das geht bei Werkstudentenstellen schnell.',
                '<a class="ws-btn ws-btn-primary" href="stellen.html">Alle Stellen ansehen</a>');
            //  Ähnliche Stellen direkt hier (funktionen.js, 15.11.2026)
            WSEreignis('ws:stelle-weg', { detail: { id: id } });
            return;
        }

        var gemerkt = false;
        if (nutzerId) {
            var ids = await WSJobs.gemerkteIds();
            gemerkt = ids.indexOf(job.id) >= 0;
            try {
                var w = await WS.db().rpc('arbeitgeber_wache_stand', { p_job_id: job.id });
                beobachtet = !!(w && w.data);
            } catch (e) { beobachtet = false; }
        }

        zeichnen(gemerkt);
    })();

})();
