/* ============================================================
   Werkstudia · Zaehlung und Herkunft
   ------------------------------------------------------------
   Diese Datei macht zwei Dinge:

   1. HERKUNFT WEITERREICHEN
      Steht in der Adresse ein "?von=tiktok", merkt sich die Seite
      das fuer DIESEN Seitenaufruf - nur in einer Variablen, nicht
      auf dem Geraet des Besuchers. Kein Cookie, kein Speicher,
      damit auch kein Einwilligungsbanner noetig ist.
      Zusaetzlich bekommen die Knoepfe, die zur Warteliste fuehren,
      den Hinweis angehaengt, damit er beim Klick nicht verloren
      geht. Gespeichert wird spaeter nur der Name der Plattform,
      nichts ueber die Person.

   2. BESUCHER ZAEHLEN
      Laedt den cookiefreien Zaehler von Cloudflare - aber nur,
      wenn in config.js ein Token eingetragen ist. Ist das Feld
      leer, passiert hier gar nichts und die Seite laedt auch
      nichts nach. Der Zaehler setzt keine Cookies und legt
      nichts im Browser ab.
   ============================================================ */

(function () {

    'use strict';

    /* ---------- 1. Herkunft ---------- */

    /*  Nur diese Woerter werden akzeptiert. Alles andere wird
        verworfen - so kann niemand ueber die Adresszeile
        beliebigen Text in unsere Datenbank schreiben.  */
    var ERLAUBT = {
        tiktok: 1, instagram: 1, youtube: 1, linkedin: 1, reddit: 1,
        whatsapp: 1, newsletter: 1, flyer: 1, plakat: 1, uni: 1, freund: 1
    };

    function ausAdresse() {
        try {
            var roh = new URLSearchParams(window.location.search).get('von');
            if (!roh) return null;
            var wort = String(roh).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
            return ERLAUBT[wort] ? wort : null;
        } catch (e) {
            return null;
        }
    }

    var von = ausAdresse();

    /*  Wird von script.js beim Absenden der Warteliste gefragt. */
    window.WERKSTUDIA_HERKUNFT = function () { return von; };

    /*  Damit der Hinweis beim Klick auf "Auf die Warteliste" nicht
        verloren geht, haengen wir ihn genau an diese Links an.
        Alle anderen Links bleiben unveraendert.  */
    if (von) {
        var anhaengen = function () {
            //  Seit 30.10.2026 auch die Links auf die eigene Seite /warteliste.
            var links = document.querySelectorAll('a[href*="#warteliste"], a[href="/warteliste"]');
            for (var i = 0; i < links.length; i++) {
                var ziel = links[i].getAttribute('href');
                if (!ziel || ziel.indexOf('von=') !== -1) continue;
                /*  Reine Sprungmarken (#warteliste) fuehren auf DIESE Seite
                    und laden nichts neu - da geht nichts verloren.  */
                if (ziel.charAt(0) === '#') continue;
                var teile = ziel.split('#');
                var pfad  = teile[0];
                var marke = teile[1] ? '#' + teile[1] : '';

                /*  Zeigt der Link mit Sprungmarke auf genau die Seite, auf
                    der wir gerade stehen? Dann ist es in Wahrheit auch nur
                    ein Sprung - wir wuerden die Seite sonst unnoetig neu
                    laden und das sanfte Scrollen verlieren.  */
                if (marke && pfad) {
                    var hier = location.pathname.replace(/\/$/, '');
                    var dort = pfad.replace(/\?.*$/, '').replace(/\/$/, '');
                    if (dort === hier || (dort === '' && hier === '')) continue;
                }

                links[i].setAttribute(
                    'href',
                    (pfad || '/') + (pfad.indexOf('?') === -1 ? '?' : '&') + 'von=' + von + marke
                );
            }
        };
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', anhaengen);
        } else {
            anhaengen();
        }
    }

    /* ---------- 2. Das Neu-Zeichen im Menue ----------
       Neben "Neuigkeiten" steht ein kleines Zeichen, damit man sieht,
       dass es dort etwas zu holen gibt. Es bleibt dauerhaft stehen -
       die Seite waechst staendig, also gibt es auch staendig etwas
       Neues. Getragen wird es von data-neu, das der Neuigkeiten-Bauer
       auf jeder Seite auf den juengsten Beitrag setzt.

       Bewusst ohne Speicherung im Browser: Wir koennten uns merken,
       wann jemand zuletzt da war - dafuer braeuchten wir aber eine
       Einwilligung nach Paragraf 25 TDDDG, also ein Banner. Das ist
       uns ein kleines Zeichen nicht wert. */

    (function () {

        function zeichnen() {
            var links = document.querySelectorAll('a[data-nav="neuigkeiten"][data-neu]');
            if (!links.length) return;

            Array.prototype.forEach.call(links, function (a) {
                if (a.querySelector('.menu-neu-zeichen')) return;

                /*  Nur ein sauberes Datum traegt das Zeichen. Damit
                    rutscht nichts Fremdes in die Seite, wenn das
                    Kennzeichen einmal leer oder kaputt sein sollte.  */
                var roh = a.getAttribute('data-neu') || '';
                if (!/^\d{4}-\d{2}-\d{2}$/.test(roh)) return;

                var z = document.createElement('span');
                z.className = 'menu-neu-zeichen';
                z.textContent = 'Neu';
                a.appendChild(z);
            });
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', zeichnen);
        } else {
            zeichnen();
        }
    })();

    /* ---------- 3. Zaehler ---------- */

    var cfg   = window.WERKSTUDIA_CONFIG || {};
    var token = cfg.cloudflareToken;

    /*  Ohne Token kein Zaehler. Und nur die Form, die Cloudflare
        wirklich vergibt (Ziffern und a-f), damit hier nichts
        Fremdes eingeschleust werden kann.  */
    if (typeof token !== 'string') return;
    if (!/^[a-f0-9]{16,64}$/i.test(token)) return;

    var el = document.createElement('script');
    el.defer = true;
    el.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    el.setAttribute('data-cf-beacon', JSON.stringify({ token: token }));
    (document.head || document.documentElement).appendChild(el);

})();
