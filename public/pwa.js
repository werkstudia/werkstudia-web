/* ============================================================
   Werkstudia · App aufs Handy
   ------------------------------------------------------------
   Drei Aufgaben in einer Datei:

     1. Den Hintergrunddienst anmelden - ohne ihn bietet kein
        Browser die Installation an.
     2. Das Werbeband zeigen, und zwar passend zum Geraet:
        iPhone bekommt eine Anleitung (Apple bietet keinen Knopf),
        Android einen echten Installieren-Knopf, der Rechner
        einen QR-Code.
     3. Das App-Intro beim ersten Start als installierte App.

   Wichtigste Regel: Wer die App schon hat, sieht NICHTS davon.
   Eine Seite, die zur Installation draengt, die man laengst
   gemacht hat, ist das Gegenteil von professionell.
   ============================================================ */

(function () {
    'use strict';

    var INTRO_GESEHEN = 'ws-intro-gesehen';
    var BAND_WEG      = 'ws-band-weggeklickt';

    /* ---------- kleine Helfer ---------- */

    function merker(schluessel, wert) {
        //  Im privaten Modus wirft der Speicher. Das darf die
        //  Seite nicht umbringen - dann zeigen wir das Intro
        //  eben einmal zu viel.
        try {
            if (wert === undefined) return window.localStorage.getItem(schluessel);
            window.localStorage.setItem(schluessel, wert);
        } catch (e) { return null; }
    }

    /*  Das App-Band ist Dauerwerbung: wer im Browser surft, soll es bei
        jedem Besuch wieder sehen. Das Wegklicken gilt deshalb nur fuer
        die laufende Sitzung (sessionStorage) - nicht fuer immer.  */
    function sitzungsmerker(schluessel, wert) {
        try {
            if (wert === undefined) return window.sessionStorage.getItem(schluessel);
            window.sessionStorage.setItem(schluessel, wert);
        } catch (e) { return null; }
    }

    /*  Frueher lag das Wegklicken dauerhaft im localStorage. Wer damals
        einmal geklickt hat, saehe das Band sonst nie wieder - also raeumen
        wir die alte Markierung einmalig weg.  */
    function alteMarkierungRaeumen() {
        try { window.localStorage.removeItem(BAND_WEG); } catch (e) {}
    }

    /*  Die Startseite gibt es auch auf Englisch (/en). Die Leiste wird
        erst im Browser zusammengesetzt - sie muss sich die Sprache
        also selbst von der Seite holen.  */
    function sprache() {
        var l = (document.documentElement.lang || 'de').toLowerCase();
        return l.indexOf('en') === 0 ? 'en' : 'de';
    }

    var WORTE = {
        de: {
            titel:   'Werkstudia als App',
            unter:   'Ohne App Store – direkt aufs Handy',
            holen:   'Holen',
            zu:      'Hinweis für diesen Besuch ausblenden',
            zuKurz:  'Nur für diesen Besuch ausblenden',
            push:    'Neu in Heilbronn: Werkstudent Datenanalyse',
            gross:   'Werkstudia als App auf dein Handy',
            text:    'Scann den Code mit der Kamera deines Handys – ' +
                     'dann liegt Werkstudia dort als eigene App.',
            qr:      'QR-Code zu werkstudia.de/handy'
        },
        en: {
            titel:   'Werkstudia as an app',
            unter:   'No app store – straight to your phone',
            holen:   'Get it',
            zu:      'Hide this notice for this visit',
            zuKurz:  'Hide for this visit only',
            push:    'New in Heilbronn: working student, data analysis',
            gross:   'Werkstudia as an app on your phone',
            text:    'Scan the code with your phone camera – ' +
                     'then Werkstudia sits there as its own app.',
            qr:      'QR code leading to werkstudia.de/handy'
        }
    };

    function w(schluessel) { return WORTE[sprache()][schluessel]; }

    function alsAppGestartet() {
        //  Apple meldet den Home-Bildschirm-Start ueber ein eigenes
        //  Feld, alle anderen ueber die Anzeigeart.
        if (window.navigator.standalone === true) return true;
        try {
            return window.matchMedia('(display-mode: standalone)').matches
                || window.matchMedia('(display-mode: fullscreen)').matches;
        } catch (e) { return false; }
    }

    function geraet() {
        var ua = navigator.userAgent || '';
        //  iPad meldet sich seit iPadOS als Mac - erkennbar nur
        //  daran, dass der "Mac" ploetzlich Finger hat.
        var istIpad = /iPad/.test(ua)
            || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
        if (/iPhone|iPod/.test(ua) || istIpad) return 'ios';
        if (/Android/.test(ua)) return 'android';
        return 'rechner';
    }

    function istSafari() {
        var ua = navigator.userAgent || '';
        return /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Chromium/.test(ua);
    }

    /*  Das Anmelden des Hintergrunddienstes steht in script.js -
        die Datei liegt auf jeder Seite, diese hier nicht.  */

    /* ---------- 2. Werbeband ---------- */

    var installAngebot = null;   // der vom Browser angebotene Installationsdialog

    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        installAngebot = e;
        var knopf = document.querySelector('[data-pwa="installieren"]');
        if (knopf) knopf.hidden = false;
        var band = document.getElementById('ws-app-band');
        if (band) band.setAttribute('data-bereit', 'ja');
    });

    window.addEventListener('appinstalled', function () {
        installAngebot = null;
        bandVerstecken();
        statusZeichnen();
    });

    function bandVerstecken() {
        var band = document.getElementById('ws-app-band');
        if (band) band.hidden = true;
    }

    var TEILEN_SYMBOL =
        '<svg class="ws-app-ios-icon" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M12 3.5l3.2 3.2-1.1 1.1-1.35-1.35V15h-1.5V6.45L9.9 7.8 8.8 6.7 12 3.5z"/>' +
        '<path d="M5.5 10.5h3v1.5h-3v8h11v-8h-3v-1.5h3a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 20v-8a1.5 1.5 0 0 1 1.5-1.5z"/>' +
        '</svg>';

    function bandSchmal(art) {
        var rechts = (art === 'android')
            ? '<button class="ws-btn ws-btn-primary ws-app-leiste-knopf" type="button" ' +
              'data-pwa="installieren" hidden>' + w('holen') + '</button>' +
              '<span class="ws-app-leiste-pfeil" aria-hidden="true">›</span>'
            : '<span class="ws-app-leiste-pfeil" aria-hidden="true">›</span>';

        return '' +
        '<div class="ws-shell">' +
          '<div class="ws-app-leiste-huelle">' +
            '<a class="ws-app-leiste" href="/handy">' +
              '<img class="ws-app-leiste-icon" src="/icon-192.png" alt="" width="42" height="42">' +
              '<span class="ws-app-leiste-text">' +
                '<strong>' + w('titel') + '</strong>' +
                '<span>' + w('unter') + '</span>' +
              '</span>' +
              rechts +
            '</a>' +
            '<button class="ws-app-band-zu" type="button" aria-label="' + w('zu') + '" title="' + w('zuKurz') + '">×</button>' +
          '</div>' +
        '</div>';
    }

    function bandBreit() {
        return '' +
        '<div class="ws-shell ws-app-band-innen">' +
          '<div class="ws-app-band-bild" aria-hidden="true">' +
            '<div class="ws-app-handy">' +
              '<div class="ws-app-handy-schirm">' +
                '<div class="ws-app-push">' +
                  '<img src="/icon-192.png" alt="" width="26" height="26">' +
                  '<div><strong>Werkstudia</strong>' +
                  '<span>' + w('push') + '</span></div>' +
                '</div>' +
                '<img class="ws-app-handy-icon" src="/icon-192.png" alt="" width="54" height="54">' +
                '<p class="ws-app-handy-name">Werkstudia</p>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="ws-app-band-text-spalte">' +
            '<p class="ws-app-band-titel">' + w('gross') + '</p>' +
            '<p class="ws-app-band-text">' + w('text') + '</p>' +
            '<div class="ws-app-band-aktionen">' +
              '<img class="ws-app-qr" src="/handy-qr.svg" alt="' + w('qr') + '" ' +
                   'width="112" height="112" onerror="this.remove()">' +
              '<a class="ws-app-mehr" href="/handy">werkstudia.de/handy →</a>' +
            '</div>' +
          '</div>' +
          '<button class="ws-app-band-zu" type="button" aria-label="' + w('zu') + '" title="' + w('zuKurz') + '">×</button>' +
        '</div>';
    }

    function bandZeichnen() {
        var band = document.getElementById('ws-app-band');
        if (!band) return;

        //  Seit 05.12.2026 (Jans OK, Vorschau Teil 2): Der App-Kasten unten
        //  ist doppelt, weil "App" im Kopf und im Fuss steht. Er bleibt aus.
        //  Zurueck: die naechsten zwei Zeilen loeschen.
        band.hidden = true;
        if (!window.WS_APP_BAND) return;

        //  Seit 01.11.2026 (Analyse Punkt 6): Das Band steht nicht mehr
        //  direkt unter dem ersten Bildschirm, sondern ganz unten vor dem
        //  Fuss. Vorher drängte es sich vor das eigentliche Angebot.
        //  Zurück: diesen Block löschen - dann bleibt es dort, wo es im
        //  HTML steht.
        var fuss = document.querySelector('footer.site-footer');
        if (fuss && fuss.parentNode && band.nextElementSibling !== fuss) {
            fuss.parentNode.insertBefore(band, fuss);
        }

        //  Nur wer die Seite wirklich als App vom Home-Bildschirm startet,
        //  sieht das Band nicht - dort waere es ja Werbung fuer etwas,
        //  das er schon hat. Alle Browser-Besucher sehen es bei jedem
        //  Besuch neu, auch wenn sie die App schon einmal angelegt haben.
        alteMarkierungRaeumen();
        if (alsAppGestartet()) { band.hidden = true; return; }
        if (sitzungsmerker(BAND_WEG) === 'ja') { band.hidden = true; return; }

        var art = geraet();
        var schmal = (art === 'ios' || art === 'android');

        band.className = 'ws-app-band ws-app-band-' + art + (schmal ? ' ist-schmal' : '');
        band.innerHTML = schmal ? bandSchmal(art) : bandBreit();
        band.hidden = false;

        //  Die Leiste kommt erst nach dem Laden dazu. Damit sie sich
        //  beim Scrollen genauso hereinschiebt wie alle anderen
        //  Abschnitte, meldet sie sich beim Einblenden von script.js an.
        if (typeof window.wsEinblenden === 'function') {
            window.wsEinblenden(band);
        }

        band.querySelector('.ws-app-band-zu').addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            sitzungsmerker(BAND_WEG, 'ja');
            band.hidden = true;
        });
    }

    document.addEventListener('click', function (e) {
        var knopf = e.target.closest ? e.target.closest('[data-pwa="installieren"]') : null;
        if (!knopf) return;
        if (!installAngebot) return;
        installAngebot.prompt();
        installAngebot.userChoice.then(function () { installAngebot = null; });
    });

    /* ---------- 3. Statusanzeige ----------
       Damit sich spaeter niemand fragt, warum keine Nachricht
       kommt: hier steht schwarz auf weiss, welche der drei
       Voraussetzungen erfuellt ist und welche nicht.          */

    function statusZeichnen() {
        var ziel = document.getElementById('ws-push-status');
        if (!ziel) return;

        var app  = alsAppGestartet();
        var art  = geraet();
        var erl  = ('Notification' in window) ? Notification.permission : 'unsupported';

        //  Auf dem iPhone kann der Browser Benachrichtigungen erst
        //  dann ueberhaupt anbieten, wenn die App installiert ist.
        var kannFragen = (erl !== 'unsupported') && (art !== 'ios' || app);

        var zeilen = [
            {
                an: app,
                titel: 'App auf dem Home-Bildschirm',
                ja: 'Erledigt – du hast Werkstudia als App geöffnet.',
                nein: art === 'ios'
                    ? 'Fehlt noch. Auf dem iPhone ist das Pflicht: ohne App auf dem Home-Bildschirm erlaubt Apple keine Benachrichtigungen.'
                    : 'Fehlt noch. Ohne installierte App kommen keine Benachrichtigungen an.'
            },
            {
                an: erl === 'granted',
                titel: 'Benachrichtigungen erlaubt',
                ja: 'Erledigt – du hast Werkstudia die Erlaubnis gegeben.',
                nein: erl === 'denied'
                    ? 'Abgelehnt. Du hast Benachrichtigungen blockiert – das lässt sich nur in den Einstellungen deines Geräts wieder ändern.'
                    : (kannFragen
                        ? 'Noch nicht erteilt. Wir fragen dich danach, sobald du Pro hast.'
                        : 'Geht erst, wenn die App auf dem Home-Bildschirm liegt.')
            },
            {
                an: null,
                titel: 'Werkstudia Pro',
                ja: '',
                nein: 'Push-Benachrichtigungen bei passenden neuen Stellen gehören zu Pro. Eine E-Mail übersieht man, eine Nachricht auf dem Sperrbildschirm nicht.'
            }
        ];

        var h = '';
        zeilen.forEach(function (z) {
            var zustand = z.an === null ? 'offen' : (z.an ? 'ja' : 'nein');
            h += '<li class="ws-push-zeile" data-zustand="' + zustand + '">' +
                 '<span class="ws-push-haken" aria-hidden="true"></span>' +
                 '<div><strong>' + z.titel + '</strong>' +
                 '<span>' + (z.an ? z.ja : z.nein) + '</span></div></li>';
        });
        ziel.innerHTML = '<ul class="ws-push-liste">' + h + '</ul>';
    }

    /* ---------- 4. Einfuehrung beim ersten App-Start ---------- */
    /*  Neu am 02.11.2026 im Wochenplan-Aussehen (vorher Tuerkis-
        Karussell, alte Fassung: Commit 6810edd). Je Seite oben eine
        kleine Szene, die beim Durchklicken abspielt. Beispieldaten
        sind als "Beispiel" markiert. Aussehen: app-einfuehrung.css,
        wird nur geladen, wenn die Einfuehrung wirklich kommt.  */

    var HAKEN = '<span class="d-ein-haken"><svg viewBox="0 0 24 24" fill="none" stroke="#05301F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
    var LUPE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';

    function v(ms) { return ' style="--v:' + ms + 'ms"'; }

    function szeneSuche() {
        var st = [
            ['D', 'Werkstudent Datenanalyse', 'Köln · 16 Std. · Logistik'],
            ['C', 'Werkstudent Controlling', 'Köln · 20 Std. · Handel'],
            ['I', 'Werkstudent IT-Support', 'Köln · 12 Std. · Software']
        ];
        var h = '<div class="d-ein-w d-ein-suche">' +
            '<div class="d-ein-feld" data-a' + v(0) + '>' + LUPE + '<b>Wirtschaftsinformatik</b></div>' +
            '<div><span class="d-ein-chip" data-a="pop"' + v(1000) + '>Köln</span>' +
            '<span class="d-ein-chip" data-a="pop"' + v(1120) + '>bis 20 Std.</span>' +
            '<span class="d-ein-chip ist-grün" data-a="pop"' + v(1240) + '>Werkstudent</span></div>';
        st.forEach(function (x, i) {
            h += '<div class="d-ein-karte d-ein-stelle" data-a' + v(1450 + i * 150) + '>' +
                 '<span class="d-ein-mono">' + x[0] + '</span>' +
                 '<span class="d-ein-st-text"><strong>' + x[1] + '</strong><span class="d-ein-klein">' + x[2] + '</span></span>' +
                 '<span class="d-ein-tag">passt</span></div>';
        });
        return h + '</div>';
    }

    function szeneWoche() {
        var woche = ['uujj', 'uuu.', 'jjuu', 'uujj', 'jjjj', '....', '....'];
        var tage = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
        var nu = 0, nj = 0, h = '<div class="d-ein-w"><div class="d-ein-woche">';
        woche.forEach(function (t, i) {
            h += '<div><div class="d-ein-tagname">' + tage[i] + '</div><div class="d-ein-spur">';
            t.split('').forEach(function (b) {
                if (b === 'u') h += '<i class="d-ein-b u" data-a="pop"' + v(100 + (nu++) * 45) + '></i>';
                else if (b === 'j') h += '<i class="d-ein-b j"' + v(700 + (nj++) * 70) + '></i>';
                else h += '<i class="d-ein-b"></i>';
            });
            h += '</div></div>';
        });
        return h + '</div>' +
            '<div class="d-ein-zaehler"><div class="d-ein-zahl"><span data-zaehl="20" data-ab="700" data-dauer="1300">20</span><small>Std. Job</small></div>' +
            '<span class="d-ein-tag" data-a="pop"' + v(2050) + '>passt neben die Uni</span></div>' +
            '<div class="d-ein-grenze"><i></i><em></em></div>' +
            '<div class="d-ein-grenze-text"><span>pro Woche im Semester</span><b>20-Stunden-Grenze</b></div></div>';
    }

    function szeneWeg() {
        var s = [
            ['Gemerkt', 'Werkstudent Datenanalyse', ''],
            ['Beworben', 'am Dienstag', ''],
            ['Nachfassen', 'Werkstudia erinnert dich', ''],
            ['Im Gespräch', 'Fragen, Termin, Checkliste', '<span class="d-ein-chip ist-grün">Vorbereiten</span>']
        ];
        var h = '<div class="d-ein-w"><div class="d-ein-weg"><i class="d-ein-weg-linie"></i>';
        s.forEach(function (x, i) {
            h += '<div class="d-ein-schritt ist-fertig" data-a' + v(150 + i * 480) + '><span><strong>' + x[0] + '</strong>' +
                 '<span class="d-ein-klein">' + x[1] + '</span></span>' + x[2] + '</div>';
        });
        return h + '</div></div>';
    }

    function szenePro() {
        return '<div class="d-ein-w">' +
            '<div class="d-ein-push" data-a="push"' + v(250) + '><img src="/icon-192.png" alt="">' +
            '<div><span class="d-ein-zeit">jetzt</span><strong>Werkstudia</strong>' +
            '<span>Neue Stelle passt zu dir: Werkstudent Datenanalyse in Köln, 16 Std.</span></div></div>' +
            '<ul class="d-ein-liste">' +
            '<li data-a' + v(1100) + '>' + HAKEN + 'Sofort per Push gemeldet</li>' +
            '<li data-a' + v(1300) + '>' + HAKEN + 'Lebenslauf mit der Stelle abgeglichen</li>' +
            '<li data-a' + v(1500) + '>' + HAKEN + 'Fristen in deinem Kalender</li>' +
            '</ul></div>';
    }

    var INTRO = [
        { pille: 'Willkommen', titel: 'Nur Werkstudenten&shy;stellen.<span>Sonst nichts.</span>',
          text: 'Keine Vollzeitjobs, keine Praktika. Du suchst nach Studium, Ort und Stunden – Werkstudia zeigt dir, was passt.',
          szene: szeneSuche },
        { pille: 'Dein Stundenplan', titel: 'Passt in deine Woche.<span>Oder gar nicht erst.</span>',
          text: 'Wochenstunden sind bei uns ein echtes Feld. Du siehst sofort, ob eine Stelle neben deine Vorlesungen passt – und wo die 20-Stunden-Grenze liegt.',
          szene: szeneWoche },
        { pille: 'Nach dem Klick', titel: 'Werkstudia bleibt dran.<span>Auch nach „Bewerben“.</span>',
          text: 'Merken, bewerben, nachfassen, Gespräch vorbereiten: alle Bewerbungen an einem Ort. Kostenlos.',
          szene: szeneWeg },
        { pille: 'Mit Pro', pro: true, titel: 'Schneller dran.<span>Mit Pro.</span>',
          text: 'Pro meldet sich per Push, sobald eine passende Stelle reinkommt, gleicht deinen Lebenslauf ab und trägt Fristen in deinen Kalender. Free bleibt kostenlos.',
          szene: szenePro }
    ];

    function ruhig() {
        try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
    }

    //  Zahlen hochzaehlen (Szene Woche).
    function zaehlen(szene) {
        szene.querySelectorAll('[data-zaehl]').forEach(function (el) {
            var ziel = +el.getAttribute('data-zaehl');
            if (ruhig()) { el.textContent = ziel; return; }
            var ab = +el.getAttribute('data-ab'), dauer = +el.getAttribute('data-dauer'), t0 = null;
            el.textContent = '0';
            (function schritt(t) {
                if (!el.isConnected) return;
                if (t0 === null) t0 = t;
                var x = Math.min(1, Math.max(0, (t - t0 - ab) / dauer));
                el.textContent = Math.round(ziel * (1 - Math.pow(1 - x, 3)));
                if (x < 1) requestAnimationFrame(schritt);
            })(performance.now());
        });
    }

    function introZeigen() {
        var vorschau = location.hash === '#einfuehrung-vorschau';
        if (!alsAppGestartet() && !vorschau) return;
        if (!vorschau && merker(INTRO_GESEHEN) === 'ja') return;
        if (document.getElementById('ws-intro')) return;

        var css = document.createElement('link');
        css.rel = 'stylesheet'; css.href = '/app-einfuehrung.css';
        document.head.appendChild(css);

        var seite = 0;
        var huelle = document.createElement('div');
        huelle.id = 'ws-intro';
        huelle.className = 'd-ein';
        huelle.setAttribute('role', 'dialog');
        huelle.setAttribute('aria-modal', 'true');
        huelle.setAttribute('aria-label', 'Willkommen bei Werkstudia');
        huelle.style.visibility = 'hidden';   // bis das Aussehen geladen ist

        var szenen = INTRO.map(function (s) { return '<div class="d-ein-szene" aria-hidden="true">' + s.szene() + '</div>'; }).join('');
        var texte = INTRO.map(function (s) {
            return '<article class="d-ein-text"><p class="d-ein-pille' + (s.pro ? ' ist-pro' : '') + '">' + s.pille + '</p>' +
                   '<h2>' + s.titel + '</h2><p>' + s.text + '</p></article>';
        }).join('');
        var punkte = INTRO.map(function () { return '<span class="d-ein-punkt"></span>'; }).join('');

        huelle.innerHTML =
            '<div class="d-ein-buehne">' +
              '<div class="d-ein-kopf"><img src="/logo.png" alt="Werkstudia" class="d-ein-logo">' +
              '<button class="d-ein-ueber" type="button">Überspringen</button></div>' +
              '<div class="d-ein-szenen">' + szenen + '</div>' +
              '<span class="d-ein-beispiel">Beispiel</span>' +
            '</div>' +
            '<div class="d-ein-unten"><div class="d-ein-textfenster"><div class="d-ein-texte">' + texte + '</div></div>' +
            '<div class="d-ein-fuss"><div class="d-ein-punkte" aria-hidden="true">' + punkte + '</div>' +
            '<button class="d-ein-weiter" type="button">Weiter</button></div></div>';

        document.body.appendChild(huelle);
        document.body.classList.add('ws-intro-offen');

        var bandS = huelle.querySelector('.d-ein-szenen');
        var bandT = huelle.querySelector('.d-ein-texte');
        var szeneListe = huelle.querySelectorAll('.d-ein-szene');
        var textListe = huelle.querySelectorAll('.d-ein-text');
        var weiter = huelle.querySelector('.d-ein-weiter');
        var pktListe = huelle.querySelectorAll('.d-ein-punkt');
        var bereit = false;

        function abspielen() {
            szeneListe.forEach(function (sz, i) {
                sz.classList.remove('ist-dran');
                if (i === seite && bereit) {
                    void sz.offsetWidth;   // Neustart der Bewegung erzwingen
                    sz.classList.add('ist-dran');
                    zaehlen(sz);
                }
            });
        }

        function zeichnen() {
            var x = 'translateX(' + (-seite * 100) + '%)';
            bandS.style.transform = x; bandT.style.transform = x;
            pktListe.forEach(function (p, i) { p.classList.toggle('ist-da', i === seite); });
            textListe.forEach(function (t, i) { t.setAttribute('aria-hidden', i === seite ? 'false' : 'true'); });
            var letzte = seite === INTRO.length - 1;
            weiter.textContent = letzte ? 'Los geht’s' : 'Weiter';
            weiter.classList.toggle('ist-los', letzte);
            abspielen();
        }

        function schliessen() {
            merker(INTRO_GESEHEN, 'ja');
            huelle.remove();
            document.body.classList.remove('ws-intro-offen');
        }

        weiter.addEventListener('click', function () {
            if (seite < INTRO.length - 1) { seite++; zeichnen(); }
            else schliessen();
        });
        huelle.querySelector('.d-ein-ueber').addEventListener('click', schliessen);

        var startX = null;
        huelle.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
        huelle.addEventListener('touchend', function (e) {
            if (startX === null) return;
            var weg = e.changedTouches[0].clientX - startX;
            if (weg < -45 && seite < INTRO.length - 1) { seite++; zeichnen(); }
            if (weg >  45 && seite > 0)                { seite--; zeichnen(); }
            startX = null;
        }, { passive: true });

        //  Erst loslegen, wenn das Aussehen geladen ist und das kurze
        //  Start-Intro (d-intro aus index.html) weg ist - sonst liefe
        //  die erste Szene unsichtbar dahinter ab.
        function losWennFrei() {
            if (document.querySelector('.d-intro')) { setTimeout(losWennFrei, 120); return; }
            bereit = true;
            abspielen();
        }
        function sichtbar() { huelle.style.visibility = ''; zeichnen(); losWennFrei(); }
        css.addEventListener('load', sichtbar);
        css.addEventListener('error', sichtbar);
        zeichnen();
    }

    /* ---------- Start ---------- */

    /*  Auf /handy: den Weg nach vorn holen, der zum Geraet passt.
        Die anderen bleiben stehen - jemand richtet vielleicht
        gerade sein Zweitgeraet ein.  */
    function wegeSortieren() {
        var kasten = document.getElementById('ws-app-wege');
        if (!kasten) return;
        var art = alsAppGestartet() ? null : geraet();
        kasten.querySelectorAll('[data-weg]').forEach(function (w) {
            if (w.getAttribute('data-weg') === art) w.setAttribute('data-aktuell', 'ja');
            else w.removeAttribute('data-aktuell');
        });
    }

    function los() {
        bandZeichnen();
        wegeSortieren();
        statusZeichnen();
        introZeigen();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', los);
    } else {
        los();
    }

    //  Fuer die Seite /handy: dort wollen wir den Status auch dann
    //  neu zeichnen, wenn jemand die Erlaubnis gerade erteilt hat.
    window.wsAppStatusNeu = statusZeichnen;
    window.wsAppInstalliert = alsAppGestartet;
})();
