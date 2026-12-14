/* ============================================================
   WERKSTUDIA - DAS APP-FENSTER AUF DER STARTSEITE
   ------------------------------------------------------------
   Beim ersten Besuch der Startseite legt sich einmal ein Fenster
   ueber die Seite: "Neu: Werkstudia als App". Hintergrund
   verschwommen, davor eine Karte mit dem Geraet aus der
   Handy-Seite.

   Bewusst eingegrenzt:
     - nur die Startseite (diese Datei wird nur dort eingebunden)
     - nur einmal pro Browser (localStorage)
     - nie, wenn die Seite schon als App vom Home-Bildschirm laeuft
     - nie, wenn jemand Bewegung abgestellt hat? Doch, aber ohne
       Animation - der Hinweis selbst ist ja die Nachricht.

   Es gibt keinen zweiten Versuch: Wer das Fenster einmal
   weggeklickt hat, sieht es nicht wieder. Die Leiste weiter unten
   auf der Seite bleibt als leiser Hinweis bestehen.
   ============================================================ */

(function () {
    'use strict';

    var MERKER = 'ws-appfenster-gesehen';

    function gesehen(setzen) {
        try {
            if (setzen) { window.localStorage.setItem(MERKER, 'ja'); return true; }
            return window.localStorage.getItem(MERKER) === 'ja';
        } catch (e) { return false; }
    }

    function alsAppGestartet() {
        if (window.navigator.standalone === true) return true;
        try {
            return window.matchMedia('(display-mode: standalone)').matches
                || window.matchMedia('(display-mode: fullscreen)').matches;
        } catch (e) { return false; }
    }

    function englisch() {
        var l = (document.documentElement.lang || 'de').toLowerCase();
        return l.indexOf('en') === 0;
    }

    var W = englisch() ? {
        marke:  'New',
        titel:  'Werkstudia as an app.',
        text:   'On your home screen, full screen, no app store. In two steps.',
        knopf:  'Show me how',
        spaeter:'Maybe later',
        zu:     'Close',
        kopf:   'Sorted for you',
        zahl:   '1,284 jobs · Heilbronn +50 km',
        chips:  ['All', 'Marketing', 'IT', 'Finance'],
        karten: [['M', 'Working student, marketing', 'Agency · Heilbronn'],
                 ['I', 'Working student, IT support', 'Technology · Stuttgart'],
                 ['C', 'Working student, controlling', 'Industry · Mannheim'],
                 ['P', 'Working student, people & HR', 'Retail · Karlsruhe'],
                 ['V', 'Working student, sales', 'Mid-size · Ludwigsburg'],
                 ['D', 'Working student, data', 'IT services · Karlsruhe'],
                 ['E', 'Working student, purchasing', 'Industry · Heilbronn']]
    } : {
        marke:  'Neu',
        titel:  'Werkstudia als App.',
        text:   'Auf dem Startbildschirm, im Vollbild, ohne App Store. In zwei Schritten.',
        knopf:  'Ansehen',
        spaeter:'Vielleicht später',
        zu:     'Schließen',
        kopf:   'Für dich sortiert',
        zahl:   '1.284 Stellen · Heilbronn +50 km',
        chips:  ['Alle', 'Marketing', 'IT', 'Finanzen'],
        karten: [['M', 'Werkstudent Marketing', 'Agentur · Heilbronn'],
                 ['I', 'Werkstudent IT-Support', 'Technologie · Stuttgart'],
                 ['C', 'Werkstudent Controlling', 'Industrie · Mannheim'],
                 ['P', 'Werkstudent Personal', 'Handel · Karlsruhe'],
                 ['V', 'Werkstudent Vertrieb', 'Mittelstand · Ludwigsburg'],
                 ['D', 'Werkstudent Data', 'IT-Dienstleister · Karlsruhe'],
                 ['E', 'Werkstudent Einkauf', 'Industrie · Heilbronn']]
    };

    function karte(k, i) {
        return '<div class="ws-mini-karte">' +
               '<span class="ws-mini-zeichenflaeche' + (i === 1 ? ' ws-ton-2' : i === 2 ? ' ws-ton-3' : i === 3 ? ' ws-ton-4' : i === 5 ? ' ws-ton-2' : i === 6 ? ' ws-ton-3' : '') + '">' + k[0] + '</span>' +
               '<div class="ws-mini-karte-text"><strong>' + k[1] + '</strong><span>' + k[2] + '</span></div>' +
               '</div>';
    }

    function bauen() {
        var huelle = document.createElement('div');
        huelle.className = 'ws-appfenster';
        huelle.setAttribute('role', 'dialog');
        huelle.setAttribute('aria-modal', 'true');
        huelle.setAttribute('aria-labelledby', 'ws-appfenster-titel');

        huelle.innerHTML =
        '<div class="ws-appfenster-grund" data-zu="1"></div>' +
        '<div class="ws-appfenster-karte">' +
          '<button class="ws-appfenster-zu" type="button" data-zu="1" aria-label="' + W.zu + '">×</button>' +

          '<div class="ws-appfenster-geraet" aria-hidden="true">' +
            '<div class="ws-geraet-rahmen">' +
              '<div class="ws-geraet-schirm">' +
                '<span class="ws-geraet-insel"></span>' +
                '<div class="ws-mini-status"><span>9:41</span>' +
                  '<span class="ws-mini-zeichen">' +
                    '<svg class="ws-mini-sym ws-mini-netz" viewBox="0 0 17 12"><rect x="0" y="8" width="3" height="4" rx="1"></rect><rect x="4.6" y="5.5" width="3" height="6.5" rx="1"></rect><rect x="9.2" y="3" width="3" height="9" rx="1"></rect><rect x="13.8" y="0.4" width="3" height="11.6" rx="1"></rect></svg>' +
                    '<svg class="ws-mini-sym ws-mini-wlan" viewBox="0 0 16 12"><path d="M1.1 4.5a9.8 9.8 0 0 1 13.8 0"></path><path d="M3.7 7.2a6.1 6.1 0 0 1 8.6 0"></path><path d="M6.3 9.9a2.4 2.4 0 0 1 3.4 0"></path></svg>' +
                    '<svg class="ws-mini-sym ws-mini-akku" viewBox="0 0 28 13"><rect class="ws-akku-huelle" x="0.6" y="0.6" width="24" height="11.8" rx="3.8"></rect><rect class="ws-akku-fuellung" x="2.3" y="2.3" width="17.5" height="8.4" rx="2.4"></rect><path class="ws-akku-knubbel" d="M26.3 4.6c1 .4 1.5 1 1.5 1.9s-.5 1.5-1.5 1.9z"></path></svg>' +
                  '</span></div>' +
                '<div class="ws-mini-kopf"><img class="ws-mini-logo" src="/logo.png" alt=""><span class="ws-mini-lupe"></span></div>' +
                '<div class="ws-mini-inhalt">' +
                  '<p class="ws-mini-titel">' + W.kopf + '</p>' +
                  '<p class="ws-mini-zahl">' + W.zahl + '</p>' +
                  '<div class="ws-mini-reihe">' +
                    W.chips.map(function (c, i) {
                        return '<span class="ws-mini-chip' + (i === 0 ? ' ist-an' : '') + '">' + c + '</span>';
                    }).join('') +
                  '</div>' +
                  W.karten.map(karte).join('') +
                '</div>' +
                '<div class="ws-mini-leiste">' +
                  '<span class="ws-mini-knopf ws-sym-stellen ist-an"></span>' +
                  '<span class="ws-mini-knopf ws-sym-merken"></span>' +
                  '<span class="ws-mini-knopf ws-sym-bewerbungen"></span>' +
                  '<span class="ws-mini-knopf ws-sym-ich"></span>' +
                '</div>' +
                '<span class="ws-geraet-strich"></span>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="ws-appfenster-text">' +
            '<p class="ws-appfenster-marke">' + W.marke + '</p>' +
            '<h2 id="ws-appfenster-titel">' + W.titel + '</h2>' +
            '<p class="ws-appfenster-satz">' + W.text + '</p>' +
            '<a class="ws-appfenster-knopf" href="/handy">' + W.knopf + '</a>' +
            '<button class="ws-appfenster-spaeter" type="button" data-zu="1">' + W.spaeter + '</button>' +
          '</div>' +
        '</div>';

        return huelle;
    }

    function zeigen() {
        var fenster = bauen();
        document.body.appendChild(fenster);
        document.body.classList.add('ws-fenster-offen');

        //  Erst im naechsten Bild sichtbar schalten, sonst springt die
        //  Karte ohne Bewegung ins Bild.
        requestAnimationFrame(function () {
            requestAnimationFrame(function () { fenster.classList.add('ist-da'); });
        });

        var knopf = fenster.querySelector('.ws-appfenster-zu');
        if (knopf) knopf.focus();

        function schliessen() {
            gesehen(true);
            fenster.classList.remove('ist-da');
            document.body.classList.remove('ws-fenster-offen');
            window.setTimeout(function () {
                if (fenster.parentNode) fenster.parentNode.removeChild(fenster);
            }, 320);
            document.removeEventListener('keydown', taste);
        }

        function taste(e) { if (e.key === 'Escape') schliessen(); }

        fenster.addEventListener('click', function (e) {
            var ziel = e.target.closest ? e.target.closest('[data-zu]') : null;
            if (ziel) { e.preventDefault(); schliessen(); }
        });

        //  Wer auf "Ansehen" geht, hat den Hinweis verstanden - er soll
        //  beim naechsten Besuch nicht nochmal kommen.
        var weiter = fenster.querySelector('.ws-appfenster-knopf');
        if (weiter) weiter.addEventListener('click', function () { gesehen(true); });

        document.addEventListener('keydown', taste);
    }

    function start() {
        if (gesehen()) return;
        if (alsAppGestartet()) return;
        //  Kurz warten: die Seite soll zuerst da sein, dann kommt der
        //  Hinweis. Sofort beim Laden wirkt es wie eine Fehlermeldung.
        window.setTimeout(zeigen, 900);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }

})();
