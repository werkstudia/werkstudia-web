/* ============================================================
   Werkstudia · Der Bestand auf der Startseite
   ------------------------------------------------------------
   Wer von einem Video auf die Startseite kommt, soll zuerst
   sehen, dass es hier wirklich etwas gibt - und erst danach
   gefragt werden, ob er seine Adresse dalaesst.

   Zwei Dinge sind dabei wichtig:

   1. Die Zahlen stehen FEST im Quelltext, abgerundet. Das sieht
      die Suchmaschine, das sieht jemand ohne Skript, und das
      steht sofort da, bevor irgendeine Anfrage zurueck ist.
      Dieses Skript frischt sie auf - aber IMMER WIEDER ABGERUNDET,
      nie mit der genauen Zahl.

      Warum abgerundet: "6.093 Stellen" behauptet eine Genauigkeit,
      die eine Stellenboerse gar nicht haben kann - eine Stunde
      spaeter stimmt sie nicht mehr. "Ueber 6.000" stimmt immer,
      klingt nach Groessenordnung statt nach Buchhaltung und altert
      nicht. Abgerundet wird ausserdem nach UNTEN: wir versprechen
      nie mehr, als wirklich da ist.

      Kommt keine Antwort, bleibt die feste Zahl stehen - auch sie
      ist abgerundet und wird mit wachsendem Bestand nie falsch,
      nur bescheiden.

   2. Geholt werden ausschliesslich SUMMEN: Anzahl Stellen,
      Anzahl Arbeitgeber, Anzahl Orte, die haeufigsten Staedte
      und Bereiche. Keine einzelne Anzeige - kein Titel, kein
      Arbeitgeber, kein Link. Die Stellen selbst bleiben
      angemeldeten Nutzern vorbehalten.
   ============================================================ */

(function () {

    /*  Welche Staedte eine eigene Seite haben. Wird unten geholt.  */
    var STADTSEITEN = {};


    var cfg   = window.WERKSTUDIA_CONFIG || {};
    var platz = document.querySelector('[data-bestand]');
    if (!platz) return;

    function t(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    /*  1234567 wird zu "1.234.567" - deutsche Schreibweise. */
    function zahl(n) {
        //  Auf der englischen Startseite trennt ein Komma die Tausender,
        //  im Deutschen ein Punkt. "6.000" liest ein englischer Besucher
        //  sonst als Komma-Zahl.
        var zeichen = (document.documentElement.lang || 'de')
                          .toLowerCase().indexOf('en') === 0 ? ',' : '.';
        return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, zeichen);
    }

    /*  Die grossen Zahlen im Heldenband werden abgerundet und mit
        einem Plus versehen: aus 6.093 wird "6.000+", aus 2.309
        "2.300+", aus 970 "950+".

        Die Stufe richtet sich nach der Groessenordnung, damit das
        Abrunden nicht zu viel verschenkt:
            ab 10.000  in 500er-Schritten
            ab  1.000  in 100er-Schritten
            ab    200  in  50er-Schritten
            darunter   in  10er-Schritten
        Immer nach unten. Unter 20 gibt es nichts mehr abzurunden -
        dann steht die Zahl so da, wie sie ist.  */
    function grob(n) {
        n = Number(n) || 0;
        var stufe = n >= 10000 ? 500
                  : n >=  1000 ? 100
                  : n >=   200 ?  50
                  :               10;
        if (n < 20) return zahl(n);
        return zahl(Math.floor(n / stufe) * stufe) + '+';
    }

    function setzen(name, wert) {
        var felder = document.querySelectorAll('[data-bestand-zahl="' + name + '"]');
        for (var i = 0; i < felder.length; i++) felder[i].textContent = grob(wert);
    }

    function marken(platzhalter, eintraege, bauen) {
        var kasten = document.querySelector(platzhalter);
        if (!kasten || !eintraege || !eintraege.length) return;
        kasten.innerHTML = eintraege.map(bauen).join('');
    }

    /*  Englische Namen der Berufsbereiche fuer /en (10.11.2026, Fund 706).
        Schluessel ist die Adresse der Berufsseite. Kommt ein neues
        Berufsbild dazu, hier eine Zeile ergaenzen - und denselben Namen in
        intern/werkzeuge/en-texte.py, falls er fest auf der Startseite steht.  */
    var ENGLISCH = (document.documentElement.lang || 'de').toLowerCase().indexOf('en') === 0;
    var BEREICH_EN = {
        'architektur': 'Architecture',
        'assistenz-verwaltung': 'Office and administration',
        'bank-finanzdienstleistung': 'Banking and financial services',
        'bauingenieurwesen': 'Civil engineering',
        'betreuung-pflege': 'Care and nursing',
        'buchhaltung': 'Accounting',
        'business-development': 'Business development',
        'content-redaktion': 'Content and editorial',
        'controlling': 'Controlling',
        'data-analytics': 'Data analytics',
        'digitalisierung': 'Digitalisation',
        'einkauf': 'Purchasing',
        'elektrotechnik': 'Electrical engineering',
        'empfang-rezeption': 'Reception',
        'energieberatung-gebaeudetechnik': 'Energy consulting and building services',
        'erneuerbare-energien': 'Renewable energy',
        'event-veranstaltung': 'Events',
        'facility-management': 'Facility management',
        'forschung-labor': 'Research and lab',
        'gastronomie-service': 'Hospitality and service',
        'hilfskraft-hochschule': 'University assistant',
        'immobilienwirtschaft': 'Real estate',
        'instandhaltung-technik': 'Maintenance and technical services',
        'inventur-warenpflege': 'Stocktaking and shelf care',
        'it-administration': 'IT administration',
        'it-sicherheit': 'IT security',
        'it-support': 'IT support',
        'kasse': 'Checkout',
        'kinderbetreuung': 'Childcare',
        'konstruktion-cad': 'Design engineering and CAD',
        'kueche': 'Kitchen',
        'kundenservice': 'Customer service',
        'kundenservice-telefon': 'Customer service by phone',
        'lager-kommissionierung': 'Warehouse and order picking',
        'lieferdienst-fahrer': 'Delivery and driving',
        'logistik': 'Logistics',
        'nachhaltigkeit-esg': 'Sustainability and ESG',
        'nachhilfe-tutorium': 'Tutoring',
        'online-marketing': 'Online marketing',
        'operations': 'Operations and processes',
        'personal-hr': 'HR',
        'produktion-fertigung': 'Production and manufacturing',
        'produktmanagement': 'Product management',
        'projektmanagement': 'Project management and PMO',
        'qualitaetsmanagement': 'Quality management',
        'recht': 'Legal',
        'recruiting': 'Recruiting',
        'sap-support': 'SAP support',
        'schulbegleitung': 'School support',
        'social-media': 'Social media',
        'softwareentwicklung': 'Software development',
        'softwaretest': 'Software testing',
        'steuerberatung': 'Tax advisory',
        'strategie-transformation': 'Strategy and transformation',
        'technische-redaktion': 'Technical writing',
        'unternehmensberatung': 'Management consulting',
        'unternehmenskommunikation': 'Corporate communications',
        'ux-design': 'UX design',
        'verkauf-einzelhandel': 'Retail sales',
        'versicherung': 'Insurance',
        'vertrieb': 'Sales',
        'wissensmanagement': 'Knowledge management'
    };

    function zeichnen(d) {
        if (!d || !d.stellen) return;

        //  Fuer die Suche auf der Startseite (design-start.js, Idee 2):
        //  dieselben Summen, schon abgerundet, ohne zweite Anfrage.
        window.WS_BESTAND = d;
        window.WS_GROB = grob;
        try { document.dispatchEvent(new CustomEvent('ws-bestand', { detail: d })); } catch (e) {}

        setzen('stellen', d.stellen);
        setzen('arbeitgeber', d.arbeitgeber);
        setzen('orte', d.orte);

        /*  Staedte mit eigener Seite werden verlinkt, die uebrigen
            bleiben einfache Marken. Welche eine Seite haben, steht in
            stadt/liste.json - die schreibt der Seitenbauer. So kann
            hier kein Verweis auf eine Seite zeigen, die es nicht gibt.  */
        marken('[data-bestand-staedte]', d.staedte, function (o) {
            var s = STADTSEITEN[o.ort];
            //  Auch die Staedte nur abgerundet mit Plus (Jans Wunsch, 10.10.2026)
            var inhalt = t(o.ort) + ' <span>' + grob(o.anzahl) + '</span>';
            return s
                ? '<li><a class="ws-tag" href="/stadt/' + t(s) + '">' + inhalt + '</a></li>'
                : '<li class="ws-tag">' + inhalt + '</li>';
        });

        marken('[data-bestand-bereiche]', d.bereiche, function (b) {
            //  Auf /en die englischen Namen (10.11.2026, Fund 706). Kennt die
            //  Tabelle einen Bereich nicht, bleibt der deutsche Name stehen.
            var name = (ENGLISCH && BEREICH_EN[b.slug]) || b.name;
            return '<li><a class="ws-tag" href="/beruf/' + t(b.slug) + '">' +
                   //  Auch die Berufszahlen abgerundet (Jan, 15.11.2026, Entscheidung 14)
                   t(name) + ' <span>' + grob(b.anzahl) + '</span></a></li>';
        });
    }

    if (!cfg.supabaseUrl || !cfg.supabaseKey) return;

    function zahlenHolen() {
        fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/oeffentliche_zahlen', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': cfg.supabaseKey,
                'Authorization': 'Bearer ' + cfg.supabaseKey
            },
            body: '{}'
        }).then(function (a) {
            if (!a.ok) throw new Error('nicht erreichbar');
            return a.json();
        }).then(zeichnen).catch(function () {
            /*  Nichts tun. Was im Quelltext steht, stimmt weiterhin. */
        });
    }

    /*  Erst die Liste der Staedte mit eigener Seite holen, dann die
        Zahlen zeichnen. Faellt die Liste aus, bleiben die Staedte
        unverlinkt - angezeigt werden sie in jedem Fall.  */
    fetch('/stadt/liste.json')
        .then(function (a) { return a.ok ? a.json() : {}; })
        .then(function (x) { STADTSEITEN = x || {}; })
        .catch(function () { /*  ohne Liste geht es auch  */ })
        .then(zahlenHolen, zahlenHolen);

})();
