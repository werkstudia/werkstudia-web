/* ============================================================
   Werkstudia · Stellen
   ------------------------------------------------------------
   Holt Stellen aus der Datenbank, rechnet die Passung zum
   Profil aus und kuemmert sich um Merken und Bewerben.

   Braucht supabase-js, config.js und auth.js.
   ============================================================ */

window.WSJobs = (function () {

    /* ---------- Anzeige-Hilfen ---------- */

    /*  Diese Liste ist die gemeinsame Sprache von drei Stellen:
        dem Onboarding (was interessiert dich?), dem Import
        (welchem Bereich gehoert die Stelle?) und dieser Seite.
        Wird sie hier geaendert, muss sie in onboarding.html und
        intern/import-jobs.mjs mitgeaendert werden - sonst findet
        die Passung nichts mehr. */
    var BEREICHE = [
        'Softwareentwicklung', 'IT und Systeme', 'Daten und Analyse',
        'Marketing', 'Social Media', 'Vertrieb',
        'Handel und Verkauf', 'Gastronomie und Service', 'Bildung und Soziales',
        'Finanzen und Controlling', 'Personal', 'Einkauf und Logistik',
        'Projektmanagement', 'Design und Medien', 'Ingenieurwesen',
        'Produktion und Technik', 'Recht', 'Forschung',
        'Nachhaltigkeit', 'Beratung', 'Kundenbetreuung'
    ];

    var MODELLE = { vor_ort: 'Vor Ort', hybrid: 'Hybrid', remote: 'Remote' };

    function bereichName(k) { return k || 'Sonstiges'; }
    function modellName(k) { return MODELLE[k] || k || null; }

    function text(wert) {
        return String(wert == null ? '' : wert)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /* Wie eine Stelle ihre Arbeitszeit angibt - oder eben ehrlich nicht. */
    function stundenText(job) {
        if (job.stunden_pro_woche) return job.stunden_pro_woche + ' h/Woche';
        if (job.stunden_text) return job.stunden_text;
        return null;
    }

    /*  Zwei Drittel der deutschen Werkstudentenanzeigen nennen keine
        Stundenzahl. Das ist kein Auslesefehler, das ist die Wirklichkeit -
        nachgemessen ueber alle Quellen hinweg.

        Wir zeigen diese Stellen trotzdem (sonst bliebe zu wenig Auswahl)
        und raten an jeder Anzeige ohne Zahl dazu, beim Bewerben nach dem
        Umfang zu fragen - das ist ueblich und kostet nichts. Dazu sagen
        wir, was ohnehin gilt: Das Werkstudentenprivileg endet bei 20
        Wochenstunden in der Vorlesungszeit. Das steht nicht in der
        Anzeige, es steht im Gesetz - und viele Studenten wissen es nicht.
        (Entscheidung Jan, 19.10.2026)  */
    var STUNDEN_KURZ = 'ohne Angabe · beim Bewerben erfragen';

    var STUNDEN_LANG =
        'Der Arbeitgeber nennt keine Stundenzahl – das ist bei vielen Anzeigen so. '
      + 'Frag beim Bewerben einfach nach, wie viele Stunden pro Woche geplant sind. '
      + 'Das ist völlig üblich. Gut zu wissen: In der Vorlesungszeit gilt für '
      + 'Werkstudentenstellen in der Regel eine Grenze von 20 Stunden pro Woche – sonst '
      + 'entfällt das Werkstudentenprivileg in der Kranken-, Pflege- und '
      + 'Arbeitslosenversicherung. In den Semesterferien darfst du mehr arbeiten.';

    function stundenKurz()  { return STUNDEN_KURZ; }


    /* ---------- Maengel an einer Anzeige ----------

       Das System vermerkt, wenn mit einer Anzeige etwas nicht stimmt:
       kein Arbeitsort genannt, mehr als 20 Wochenstunden, eine
       Sammelanzeige fuer mehrere Beschaeftigungsarten. Bisher stand
       das nur in der Datenbank - der Student sah eine solche Anzeige
       wie jede andere.

       Wir blenden sie nicht aus. Wer sucht, soll selbst entscheiden
       koennen - aber er soll es wissen. Genau das unterscheidet ein
       geprueftes Angebot von einer Liste.                          */

    var MANGEL_TEXT = {
        'kein Arbeitsort genannt':
            'Die Anzeige nennt keinen Arbeitsort. Frag beim Arbeitgeber nach, wo die Stelle sitzt.',
        'kein Arbeitgeber genannt':
            'Die Anzeige nennt den Arbeitgeber nicht. Das steht meist erst im Bewerbungsformular.',
        'mehr als 20 Wochenstunden':
            'Die Anzeige nennt mehr als 20 Wochenstunden. Während der Vorlesungszeit entfällt damit '
            + 'das Werkstudentenprivileg – oft ist die Zahl aber die Regelarbeitszeit des Betriebs.',
        'Sammelanzeige für mehrere Beschäftigungsarten':
            'Die Anzeige fasst mehrere Beschäftigungsarten zusammen. Ob wirklich eine '
            + 'Werkstudentenstelle dabei ist, steht im Text.',
        'sehr kurzer Anzeigentext':
            'Die Anzeige ist sehr kurz. Die Einzelheiten stehen vermutlich erst beim Arbeitgeber.',
        'seit über einem Jahr online':
            'Diese Anzeige steht seit über einem Jahr online.',
        'Anzeige beim Arbeitgeber nicht mehr erreichbar':
            'Die Anzeige war beim Arbeitgeber zuletzt nicht erreichbar.'
    };

    /*  Die Reihenfolge entscheidet, welcher Mangel in der Liste
        angezeigt wird, wenn es mehrere gibt: der folgenreichste
        zuerst.  */
    var MANGEL_RANG = [
        'Anzeige beim Arbeitgeber nicht mehr erreichbar',
        'seit über einem Jahr online',
        'mehr als 20 Wochenstunden',
        'Sammelanzeige für mehrere Beschäftigungsarten',
        'kein Arbeitsort genannt',
        'kein Arbeitgeber genannt',
        'sehr kurzer Anzeigentext'
    ];

    function maengelListe(job) {
        var m = (job && job.maengel) || [];
        if (!m.length) return [];
        var sortiert = [];
        MANGEL_RANG.forEach(function (name) {
            if (m.indexOf(name) >= 0) sortiert.push(name);
        });
        m.forEach(function (name) {
            if (sortiert.indexOf(name) < 0) sortiert.push(name);
        });
        return sortiert;
    }

    function mangelText(name) {
        return MANGEL_TEXT[name] || name;
    }
    function stundenLang()  { return STUNDEN_LANG; }

    function tageSeit(datum) {
        if (!datum) return null;
        var d = new Date(datum + 'T00:00:00');
        if (isNaN(d)) return null;
        return Math.floor((Date.now() - d.getTime()) / 86400000);
    }

    function datumText(datum) {
        var t = tageSeit(datum);
        if (t === null) return null;
        if (t <= 0) return 'heute';
        if (t === 1) return 'gestern';
        if (t < 7) return 'vor ' + t + ' Tagen';
        if (t < 14) return 'vor einer Woche';
        if (t < 31) return 'vor ' + Math.floor(t / 7) + ' Wochen';
        if (t < 60) return 'vor einem Monat';
        return 'vor ' + Math.floor(t / 30) + ' Monaten';
    }

    /*  Das Eintrittsdatum ist der FRUEHESTMOEGLICHE Start, kein
        Ablaufdatum. Bei 3.451 von 5.022 aktiven Stellen liegt es in
        der Vergangenheit - der Arbeitgeber hat ein Datum
        hineingeschrieben und die Anzeige stehen lassen, bis jemand
        gefunden ist.

        "Start: 09.08.2026" liest sich dann wie "abgelaufen", obwohl
        die Stelle offen ist. Ein Tester hat genau das gemeldet.
        Deshalb: Was vorbei ist, heisst "ab sofort". Nur ein Datum in
        der Zukunft wird als Datum gezeigt.  */
    function startText(datum) {
        if (!datum) return null;
        var d = new Date(datum + 'T00:00:00');
        if (isNaN(d.getTime())) return null;

        var heute = new Date();
        heute.setHours(0, 0, 0, 0);

        if (d <= heute) return 'ab sofort';
        return 'ab ' + d.toLocaleDateString('de-DE',
               { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    /* ---------- Passung ---------- */

    function normal(s) {
        return String(s || '').toLowerCase()
            .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
    }

    /* ============================================================
       PASSUNG
       ------------------------------------------------------------
       "Passt zu dir" ist ein Versprechen. Wenn es nicht stimmt,
       verliert Werkstudia genau die Person, der es helfen soll.
       Deshalb gelten hier drei Regeln:

       1. Wir behaupten nur, was wir wirklich geprueft haben.
          Steht in der Anzeige keine Stundenzahl, sagen wir das -
          statt so zu tun, als haetten wir sie mit dem Profil
          verglichen.

       2. Die Prozentzahl rechnet nur ueber das, was pruefbar war.
          Eine Anzeige ohne Stundenangabe wird nicht schlechter
          bewertet als eine mit - sie wird bei diesem Punkt
          einfach nicht bewertet. Sonst wuerde Schweigen des
          Arbeitgebers dem Studenten angelastet.

       3. Beim fachlichen Bezug unterscheiden wir zwei Staerken.
          Steht sein Fach woertlich in der Ausschreibung, sagen
          wir das. Ist es nur fachlich verwandt, sagen wir auch
          das - und nicht mehr.
       ============================================================ */

    /*  Welche Felder deckt ein Studiengang ab?
        Bewusst breit: Wirtschaftsinformatik ist beides, Informatik
        und Wirtschaft. Aber jedes Feld muss begruendbar sein -
        "Wirtschaft" fuehrt nicht zu "Pflege". */
    var STUDIENFELDER = {
        informatik:  /informatik|software|computer ?science|data ?science|medieninformatik|games?/,
        daten:       /data|daten|statistik|mathemat|analytics|actuar/,
        wirtschaft:  /wirtschaft|bwl|vwl|betriebswirt|volkswirt|business|okonom|management|handel|international business/,
        finanzen:    /finanz|banking|accounting|steuer|controlling|versicherung|immobilien/,
        marketing:   /marketing|kommunikation|medien|journalis|werbung|pr\b|public relations/,
        gestaltung:  /design|gestaltung|architektur|kunst|film|fotografie|game ?design/,
        technik:     /maschinenbau|elektrotechnik|mechatron|ingenieur|verfahrenstechnik|fahrzeug|luft|raumfahrt|bauingenieur|energietechnik|automatisierung|robotik|technische/,
        naturwiss:   /physik|chemie|biolog|geowiss|pharmaz|material|umweltwiss|life ?science/,
        recht:       /jura|rechtswiss|wirtschaftsrecht|legal/,
        mensch:      /psycholog|sozial|padagog|erziehung|soziolog|politikwiss|personal/,
        gesundheit:  /medizin|pflege|gesundheit|therapie|hebamme/,
        sprachen:    /anglistik|germanistik|romanistik|linguist|ubersetz|sprachwiss|kulturwiss/,
        logistik:    /logistik|supply ?chain|verkehr|mobilitat/,
        nachhaltig:  /nachhaltig|umwelt|energie|klima/
    };

    /*  Und welche Felder deckt eine Stelle ab? Gelesen aus Titel,
        Beruf und Bereich - nicht aus der langen Firmenvorstellung,
        die in fast jeder Anzeige ganz oben steht. */
    var STELLENFELDER = {
        informatik:  /entwickl|software|program|frontend|backend|full ?stack|\bit\b|informatik|system|devops|cloud|security|\bapp\b|web|datenbank|sap\b/,
        daten:       /data|daten|analyt|business ?intelligence|\bbi\b|statist|reporting|kennzahl/,
        wirtschaft:  /betriebswirt|business|kaufmann|kauffrau|einkauf|vertrieb|sales|beratung|consult|strategie|projektmanage|prozess|organisation/,
        finanzen:    /finanz|controll|buchhalt|rechnungswesen|accounting|treasury|steuer|kredit|risiko|versicherung/,
        marketing:   /marketing|kampagn|content|seo|sea|social ?media|brand|werbung|kommunikation|redaktion|pr\b/,
        gestaltung:  /design|\bux\b|\bui\b|grafik|mediengestalt|video|foto|kreativ|illustrat/,
        technik:     /ingenieur|konstrukt|maschinenbau|elektrotechnik|mechatron|\bcad\b|berechnung|simulation|fertigung|produktion|instandhalt|automatisier|robotik|technisch/,
        naturwiss:   /labor|chemie|physik|biolog|pharma|werkstoff|material|analytik|forschung|wissenschaft/,
        recht:       /recht|jurist|legal|compliance|datenschutz|vertrag/,
        mensch:      /personal|\bhr\b|recruit|human ?resources|talent|psycholog|sozial|betreuung|schulung|training/,
        gesundheit:  /medizin|klinik|pflege|gesundheit|patient/,
        sprachen:    /ubersetz|lektorat|redaktion|text|sprach/,
        logistik:    /logistik|supply ?chain|lager|disposition|versand|transport|beschaffung/,
        nachhaltig:  /nachhaltig|sustainab|\besg\b|umwelt|energie|klima|recycling/
    };

    var FELDNAMEN = {
        informatik: 'IT', daten: 'Daten', wirtschaft: 'Wirtschaft', finanzen: 'Finanzen',
        marketing: 'Marketing', gestaltung: 'Gestaltung', technik: 'Technik',
        naturwiss: 'Naturwissenschaft', recht: 'Recht', mensch: 'Menschen',
        gesundheit: 'Gesundheit', sprachen: 'Sprache', logistik: 'Logistik',
        nachhaltig: 'Nachhaltigkeit'
    };

    function felderVon(tabelle, text) {
        var t = normal(text);
        var treffer = [];
        for (var feld in tabelle) if (tabelle[feld].test(t)) treffer.push(feld);
        return treffer;
    }

    /*  Steht ein aussagekraeftiges Wort aus dem Studiengang woertlich
        in Titel oder Beruf? Das ist der staerkste Beleg, den wir haben.
        Kurze Fuellwoerter fliegen raus, sonst passt alles auf alles. */
    /*  Woerter, die in Studiengangsnamen stehen, aber nichts ueber das
        Fach aussagen. "Arbeit" muss hier stehen: sonst behauptet
        Werkstudia einem Studenten der Sozialen ARBEIT gegenueber, sein
        Fach stehe in einer Anzeige fuer einen Kuechen-MITARBEITER. */
    var FUELLWOERTER = [
        'und', 'fuer', 'mit', 'der', 'die', 'das', 'bachelor', 'master',
        'studium', 'science', 'arts', 'dual', 'duales', 'berufsbegleitend',
        'international', 'arbeit', 'arbeiten', 'angewandte', 'angewandter',
        'allgemeine', 'moderne', 'digitale', 'wissenschaft', 'wissenschaften',
        'studies', 'studiengang', 'schwerpunkt', 'bereich', 'praxis'
    ];

    function fachwoerter(studiengang) {
        return normal(studiengang).split(/[^a-z0-9]+/).filter(function (w) {
            return w.length >= 6 && FUELLWOERTER.indexOf(w) < 0;
        });
    }

    /*  Steht das Wort am ANFANG eines Wortes in der Anzeige?
        Ohne diese Bedingung wuerde "Wirtschaftsinformatik" auf
        "MaterialWIRTSCHAFT" passen - deutsche Komposita machen aus
        jeder Teilzeichenkette einen Zufallstreffer. Vorne muss es
        stimmen, hinten darf angehaengt werden ("...informatikER"). */
    function stehtDrin(wort, text) {
        return new RegExp('(^|[^a-z0-9])' + wort, 'i').test(text);
    }

    /*  Ein Ort passt, wenn er als eigenes Wort vorkommt.
        Ohne Wortgrenze wuerde "Berlin" auch auf "Berlingen" passen. */
    function ortPasst(suchregion, job) {
        var region = normal(suchregion).trim();
        if (region.length < 2) return false;
        var wo = ' ' + normal((job.ort || '') + ' ' + (job.region || '') + ' ' + (job.plz || '')) + ' ';
        // Bindestriche und Klammern wie Leerzeichen behandeln
        wo = wo.replace(/[^a-z0-9]+/g, ' ');
        return wo.indexOf(' ' + region.replace(/[^a-z0-9]+/g, ' ') + ' ') >= 0
            || wo.indexOf(' ' + region.replace(/[^a-z0-9]+/g, '') + ' ') >= 0;
    }

    /*  Die Gewichte. Ort und Stunden entscheiden am Ende darueber,
        ob jemand die Stelle ueberhaupt annehmen KANN - deshalb wiegen
        sie am schwersten. Das Arbeitsmodell ist nett, aber selten
        ein Ausschlusskriterium. */
    var GEWICHT = { ort: 30, stunden: 25, fach: 25, interesse: 15, semester: 10, modell: 5, erfahrung: 0 };

    /*  Passung v2 (10.10.2026). Drei Regeln, damit die Zahl haelt, was
        sie verspricht:
        1. Was die ANZEIGE nicht verraet, zaehlt halb - weder als Treffer
           noch als Mangel. Vorher fiel es aus der Rechnung, und aus zwei
           geprueften Punkten wurden "100 % passt sehr gut".
        2. Was DU nicht angegeben hast, faellt weiter aus der Rechnung.
           Das hast du selbst in der Hand.
        3. "Deine Erfahrung" (Lebenslauf) ist ein Hinweis, kein Teil der
           Zahl. Die Liste kennt den Anzeigentext nicht, die Stellenseite
           schon - sonst stuende auf beiden fuer dieselbe Stelle eine
           andere Zahl.  */

    /*  Der Lebenslauf ist freiwillig. Wer keinen anlegt, verliert
        nichts: das Kriterium zaehlt dann als "nicht pruefbar" und
        faellt aus der Rechnung heraus - nicht als Minuspunkt. */
    var UNTERLAGEN = null;

    async function unterlagenLaden() {
        if (UNTERLAGEN !== null) return UNTERLAGEN;
        var c = db();
        if (!c) { UNTERLAGEN = false; return UNTERLAGEN; }
        var res = await c.from('lebenslauf')
            .select('vorname,faehigkeiten,erfahrung,sprachen,kurzprofil,ausbildung,engagement').maybeSingle();
        UNTERLAGEN = (res.error || !res.data) ? false : res.data;
        return UNTERLAGEN;
    }

    /*  Woraus wir vergleichen: die Faehigkeiten, die Titel der
        bisherigen Taetigkeiten und das, was er dazu geschrieben
        hat. Kein Freitext-Raten - nur was er selbst eingetragen
        hat. */
    function erfahrungsWoerter(ll) {
        var raus = [];

        (ll.faehigkeiten || []).forEach(function (f) {
            var w = String(f || '').trim().toLowerCase();
            if (w.length >= 3) raus.push(w);
        });

        (ll.erfahrung || []).forEach(function (e) {
            fachwoerter((e && e.titel) || '').forEach(function (w) { raus.push(w); });
        });

        // doppelte raus
        return raus.filter(function (w, i) { return raus.indexOf(w) === i; }).slice(0, 40);
    }

    /*  Gibt ein vollstaendiges Urteil zurueck:
          prozent    - null, wenn zu wenig pruefbar war
          kriterien  - je Punkt: ja / nein / unbekannt, mit Begruendung
          gruende    - die kurzen Texte fuer die Karte
    */
    function passung(job, profil) {
        var kriterien = [];
        var gruende = [];
        var punkte = 0, moeglich = 0, unklar = 0, profilOffen = 0;

        /*  stand: 'ja' | 'teils' | 'nein' | 'unbekannt'
            "teils" gibt es, seit wir die geforderten Studiengaenge aus
            den Anzeigen lesen. Zwischen "genau dein Fach" und "voellig
            fremd" liegt der haeufigste Fall ueberhaupt: verwandt, und
            die Anzeige sagt selbst "oder vergleichbar". Dafuer braucht
            es eine mittlere Stufe - sonst muessten wir uns fuer eine
            Uebertreibung oder eine Untertreibung entscheiden. */
        function werte(name, titel, stand, text, gewicht, alsGrund) {
            //  "Du hast ..." = die Angabe fehlt im Profil, nicht in der Anzeige.
            var beiDir = stand === 'unbekannt' && /^Du hast/.test(text);
            kriterien.push({ name: name, titel: titel, stand: stand, text: text, gewicht: gewicht, beiDir: beiDir });
            if (stand !== 'unbekannt') moeglich += gewicht;
            else if (beiDir) profilOffen += gewicht;
            else unklar += gewicht;
            if (stand === 'ja')    { punkte += gewicht;             if (alsGrund) gruende.push(alsGrund); }
            if (stand === 'teils') { punkte += Math.round(gewicht / 2); if (alsGrund) gruende.push(alsGrund); }
        }

        if (!profil) return { prozent: null, punkte: 0, moeglich: 0, kriterien: [], gruende: [] };

        /* ---------- Ort ---------- */
        if (!profil.suchregion) {
            werte('ort', 'Ort', 'unbekannt', 'Du hast keine Suchregion angegeben.', GEWICHT.ort);
        } else if (job.arbeitsmodell === 'remote') {
            /*  Seit 10.11.2026 vor allen anderen Ort-Fragen: Bei einer
                Remote-Stelle ist der Ort egal - auch wenn die Anzeige
                keinen nennt (Fund 253, vorher stand dann "?").  */
            werte('ort', 'Ort', 'ja', 'Remote – der Arbeitsort spielt keine Rolle.',
                  GEWICHT.ort, 'komplett remote');
        } else if (!job.ort && !job.region) {
            werte('ort', 'Ort', 'unbekannt', 'Die Anzeige nennt keinen Arbeitsort.', GEWICHT.ort);
        } else if (typeof job.entfernung_km === 'number') {
            /*  Wenn wir die echte Entfernung kennen, urteilen wir
                danach - nicht nach dem Ortsnamen. Neckarsulm ist
                nicht Heilbronn, aber es sind fünf Kilometer. */
            var km = Math.round(job.entfernung_km);

            /*  Bei manchen Stellen kennen wir keine Firmenadresse,
                sondern nur den Ort - die Koordinate ist dann die des
                Ortsmittelpunkts (job.ort_geschaetzt). Fuer die Frage
                "liegt das im Umkreis?" reicht das voellig; eine Zahl
                wie "8 km" waere aber genauer, als wir es wissen.
                Deshalb rechnen wir damit, schreiben aber den Ort hin.  */
            var grob = job.ort_geschaetzt === true;
            var wo   = job.ort || job.region || profil.suchregion;

            /*  Der Massstab ist der Umkreis, den der Nutzer SELBST
                eingestellt hat - nicht eine feste Zahl. Wer aus
                Stuttgart mit +50 km sucht, hat Ludwigsburg bewusst
                gewollt. Ihm dann zu sagen, das passe schlechter, weil
                er ja in Stuttgart wohnt, ist Unsinn: Er sucht dort.  */
            var radius = Number(profil.umkreis_km) > 0 ? Number(profil.umkreis_km) : 25;

            if (km <= radius + 2) {
                werte('ort', 'Ort', 'ja',
                      grob
                        ? 'Die Stelle ist in ' + wo + ' – das liegt in deinem Suchumkreis.'
                        : (km <= 2
                            ? 'Die Stelle ist direkt in ' + profil.suchregion + '.'
                            : km + ' km von ' + profil.suchregion + ' – das liegt in deinem '
                              + 'Umkreis von ' + radius + ' km.'),
                      GEWICHT.ort,
                      grob ? wo : (km <= 2 ? profil.suchregion : km + ' km entfernt'));
            } else if (km <= radius * 2) {
                werte('ort', 'Ort', 'teils',
                      grob
                        ? 'Die Stelle ist in ' + wo + ' – etwas weiter, als du gesucht hast.'
                        : km + ' km von ' + profil.suchregion + ' – das sind '
                          + (km - radius) + ' km mehr, als du eingestellt hast. '
                          + 'Täglich machbar, aber nichts, was man mal eben zwischen '
                          + 'zwei Vorlesungen einschiebt.',
                      GEWICHT.ort, grob ? wo : km + ' km entfernt');
            } else {
                werte('ort', 'Ort', 'nein',
                      grob
                        ? 'Die Stelle ist in ' + wo + ' – deutlich weiter, als du gesucht hast.'
                        : km + ' km von ' + profil.suchregion + ' – mehr als das Doppelte '
                          + 'deines Umkreises von ' + radius + ' km.',
                      GEWICHT.ort);
            }
        } else if (ortPasst(profil.suchregion, job)) {
            werte('ort', 'Ort', 'ja', 'Die Stelle ist in ' + (job.ort || job.region) + '.',
                  GEWICHT.ort, job.ort || job.region);
        } else {
            /*  Ohne Entfernung wissen wir es schlicht nicht. Frueher stand
                hier "liegt nicht in deiner Suchregion" - eine Behauptung,
                die wir nicht belegen konnten und die bei jedem Nachbarort
                falsch war.  */
            werte('ort', 'Ort', 'unbekannt',
                  'Zu ' + (job.ort || job.region) + ' fehlt uns die Koordinate – '
                  + 'wir können die Entfernung zu ' + profil.suchregion + ' nicht berechnen.',
                  GEWICHT.ort);
        }

        /* ---------- Stunden ---------- */
        if (!profil.stunden_pro_woche) {
            werte('stunden', 'Stunden', 'unbekannt', 'Du hast keine Wochenstunden angegeben.', GEWICHT.stunden);
        } else if (!job.stunden_pro_woche) {
            //  Dieselbe Auskunft wie auf der Pille daneben - sonst sagt
            //  dieselbe Karte an zwei Stellen Verschiedenes.
            werte('stunden', 'Stunden', 'unbekannt',
                  //  Seit 10.11.2026 kurz: Die 20-Stunden-Regel steht auf der
                  //  Stellenseite schon im Fragen-Kasten von "Auf einen Blick".
                  'Die Anzeige nennt keine Stundenzahl – frag im Gespräch nach dem geplanten Umfang.',
                  GEWICHT.stunden);
        } else if (job.stunden_pro_woche <= profil.stunden_pro_woche) {
            werte('stunden', 'Stunden', 'ja',
                  job.stunden_pro_woche + ' h passen in deine ' + profil.stunden_pro_woche + ' h.',
                  GEWICHT.stunden, job.stunden_pro_woche + ' h passen in deine Woche');
        } else if (job.stunden_min && job.stunden_min <= profil.stunden_pro_woche) {
            /*  "10-20 Stunden" heisst: ab 10 geht es. Vorher zaehlte nur
                die 20 - und wer 10 Stunden kann, las "passt nicht".  */
            werte('stunden', 'Stunden', 'ja',
                  'Die Anzeige nennt ' + job.stunden_min + '–' + job.stunden_pro_woche + ' h. Mit deinen ' +
                  profil.stunden_pro_woche + ' h liegst du in diesem Rahmen.',
                  GEWICHT.stunden, job.stunden_min + '–' + job.stunden_pro_woche + ' h, deine ' +
                  profil.stunden_pro_woche + ' h passen');
        } else if (job.stunden_pro_woche - profil.stunden_pro_woche <= 5) {
            /*  Ein paar Stunden mehr sind oft Verhandlungssache - aber
                nicht sicher. Deshalb "teils" und ein ehrlicher Satz.  */
            werte('stunden', 'Stunden', 'teils',
                  job.stunden_pro_woche + ' h sind ' + (job.stunden_pro_woche - profil.stunden_pro_woche) +
                  ' h mehr als deine ' + profil.stunden_pro_woche + ' h. Frag nach, ob weniger geht – ' +
                  'bei Werkstudentenstellen ist das oft möglich, aber nicht immer.',
                  GEWICHT.stunden, job.stunden_pro_woche + ' h, etwas mehr als deine ' + profil.stunden_pro_woche + ' h');
        } else {
            werte('stunden', 'Stunden', 'nein',
                  job.stunden_pro_woche + ' h sind mehr als deine ' + profil.stunden_pro_woche + ' h pro Woche.',
                  GEWICHT.stunden);
        }

        /* ---------- Fachlicher Bezug ----------
           Zwei Staerken, klar unterschieden. */
        if (!profil.studiengang) {
            werte('fach', 'Fach', 'unbekannt', 'Du hast keinen Studiengang angegeben.', GEWICHT.fach);
        } else if (job.studienfach && job.studienfach.length) {
            /*  Der beste Fall: die Anzeige sagt selbst, was sie
                verlangt. Dann muessen wir nichts aus dem Titel
                erraten - wir lesen es ab. */
            var verlangt = job.studienfach;
            var offen    = job.studienfach_offen !== false;
            var liste    = verlangt.slice(0, 4).join(', ') +
                           (verlangt.length > 4 ? ' und weitere' : '');

            var meinFach   = normal(profil.studiengang);
            var meineWorte = fachwoerter(profil.studiengang);
            var genau      = null;
            var wortgleich = false;

            for (var v = 0; v < verlangt.length && !genau; v++) {
                var vNorm = normal(verlangt[v]);
                if (vNorm === meinFach) { genau = verlangt[v]; wortgleich = true; break; }

                //  Gleiches Wort auf beiden Seiten - in beide
                //  Richtungen, damit "BWL" und
                //  "Betriebswirtschaftslehre" nicht aneinander
                //  vorbeilaufen.
                if (vNorm && (meinFach.indexOf(vNorm) >= 0 || vNorm.indexOf(meinFach) >= 0)) {
                    genau = verlangt[v];
                    break;
                }
                for (var w = 0; w < meineWorte.length; w++) {
                    if (stehtDrin(meineWorte[w], vNorm)) { genau = verlangt[v]; break; }
                }
            }

            //  Kein wortgleicher Treffer? Dann pruefen, ob wenigstens
            //  dasselbe Fachgebiet gemeint ist.
            var meineF = felderVon(STUDIENFELDER, profil.studiengang);
            var ihreF  = felderVon(STUDIENFELDER, verlangt.join(' '));
            var gemeinF = meineF.filter(function (f) { return ihreF.indexOf(f) >= 0; });

            if (genau) {
                werte('fach', 'Fach', 'ja',
                      wortgleich
                        ? 'Die Anzeige verlangt ' + liste + ' – genau dein Studiengang.'
                        : 'Die Anzeige verlangt ' + liste + '. ' + profil.studiengang +
                          ' fällt darunter.',
                      GEWICHT.fach,
                      wortgleich ? 'die Anzeige verlangt genau dein Fach'
                                 : 'dein Studiengang fällt unter das, was verlangt wird');
            } else if (gemeinF.length && offen) {
                werte('fach', 'Fach', 'teils',
                      'Die Anzeige verlangt ' + liste + '. Das ist nicht dein Studiengang, ' +
                      'liegt aber im selben Feld (' +
                      gemeinF.map(function (f) { return FELDNAMEN[f]; }).join(', ') +
                      ') – und die Anzeige lässt ausdrücklich ein vergleichbares Fach zu.',
                      GEWICHT.fach, 'verwandtes Fach, „oder vergleichbar" erlaubt');
            } else if (gemeinF.length) {
                werte('fach', 'Fach', 'teils',
                      'Die Anzeige verlangt ' + liste + '. Dein Studiengang steht nicht dabei, ' +
                      'liegt aber im selben Feld (' +
                      gemeinF.map(function (f) { return FELDNAMEN[f]; }).join(', ') +
                      '). Ob das reicht, sagt die Anzeige nicht – frag im Zweifel nach.',
                      GEWICHT.fach, 'verwandtes Fach');
            } else if (offen) {
                werte('fach', 'Fach', 'nein',
                      'Die Anzeige verlangt ' + liste + '. ' + profil.studiengang +
                      ' gehört nicht dazu. Immerhin lässt sie ein vergleichbares Fach zu – ' +
                      'ein Versuch kann sich lohnen, sicher ist er nicht.',
                      GEWICHT.fach);
            } else {
                werte('fach', 'Fach', 'nein',
                      'Die Anzeige verlangt ausdrücklich ' + liste +
                      ' – ohne Zusatz wie „oder vergleichbar". ' + profil.studiengang +
                      ' steht nicht dabei. Das ist hier eine echte Voraussetzung.',
                      GEWICHT.fach);
            }
        } else {
            /*  Bewusst OHNE job.beruf. Die Bundesagentur fuellt dieses Feld
                teils grob falsch - eine IT-Stelle hatte dort
                "Fachkrankenpfleger". Eine falsche Behauptung ist
                schlimmer als gar keine, also lassen wir es weg. */
            var kopf = normal((job.titel || '') + ' ' + (job.kategorie || ''));
            var woertlich = null;

            var woerter = fachwoerter(profil.studiengang);
            for (var i = 0; i < woerter.length; i++) {
                if (stehtDrin(woerter[i], kopf)) { woertlich = woerter[i]; break; }
            }

            var meine  = felderVon(STUDIENFELDER, profil.studiengang);
            var ihre   = felderVon(STELLENFELDER, (job.titel || '') + ' ' + (job.kategorie || ''));
            var gemein = meine.filter(function (f) { return ihre.indexOf(f) >= 0; });

            if (woertlich) {
                werte('fach', 'Fach', 'ja',
                      'Dein Studiengang steht so in der Ausschreibung.',
                      GEWICHT.fach, profil.studiengang + ' steht in der Anzeige');
            } else if (gemein.length) {
                werte('fach', 'Fach', 'ja',
                      'Fachlich verwandt: ' + gemein.map(function (f) { return FELDNAMEN[f]; }).join(' und ') +
                      ' – das deckt sich mit ' + profil.studiengang + '.',
                      GEWICHT.fach, 'fachlich nah dran (' + gemein.map(function (f) { return FELDNAMEN[f]; }).join(', ') + ')');
            } else if (!ihre.length) {
                werte('fach', 'Fach', 'unbekannt',
                      'Aus dem Titel lässt sich kein Fachgebiet ablesen. Lies die Anzeige selbst.',
                      GEWICHT.fach);
            } else {
                werte('fach', 'Fach', 'nein',
                      'Die Stelle liegt in einem anderen Fachgebiet (' +
                      ihre.slice(0, 2).map(function (f) { return FELDNAMEN[f]; }).join(', ') + ').',
                      GEWICHT.fach);
            }
        }

        /* ---------- Semester (seit 10.10.2026) ----------
           Nur wenn die Anzeige selbst ein Mindestsemester nennt
           ("ab dem 3. Semester"). Nennt sie keins, gibt es auch keine
           Einschraenkung - das ist kein offener Punkt.  */
        if (job.semester_ab) {
            var meinSem = Number(profil.semester) || 0;
            if (!meinSem) {
                werte('semester', 'Semester', 'unbekannt', 'Du hast kein Semester angegeben.', GEWICHT.semester);
            } else if (meinSem >= job.semester_ab) {
                werte('semester', 'Semester', 'ja',
                      'Die Anzeige sucht Studierende ab dem ' + job.semester_ab + '. Semester' +
                      (meinSem >= 15 ? ' – das erfüllst du.' : ' – du bist im ' + meinSem + '.'),
                      GEWICHT.semester, 'ab dem ' + job.semester_ab + '. Semester, passt');
            } else {
                werte('semester', 'Semester', 'nein',
                      'Die Anzeige sucht Studierende ab dem ' + job.semester_ab + '. Semester, du bist im ' +
                      meinSem + '. Manche Firmen sehen das locker – rechne aber mit der Frage danach.',
                      GEWICHT.semester);
            }
        }

        /* ---------- Interesse ---------- */
        var interessen = profil.interessen || [];
        if (!interessen.length) {
            werte('interesse', 'Interesse', 'unbekannt', 'Du hast keine Interessen angegeben.', GEWICHT.interesse);
        } else if (!job.kategorie) {
            werte('interesse', 'Interesse', 'unbekannt',
                  'Die Stelle ließ sich keinem Bereich zuordnen.', GEWICHT.interesse);
        } else if (interessen.indexOf(job.kategorie) >= 0) {
            werte('interesse', 'Interesse', 'ja',
                  job.kategorie + ' hast du als Interesse angegeben.',
                  GEWICHT.interesse, job.kategorie);
        } else {
            werte('interesse', 'Interesse', 'nein',
                  job.kategorie + ' steht nicht in deinen Interessen.', GEWICHT.interesse);
        }

        /* ---------- Deine Erfahrung ----------
           Nur wenn ein Lebenslauf da ist. Verglichen wird gegen den
           Beschreibungstext der Anzeige - den haben rund 96 % der
           Stellen, im Gegensatz zur Stundenzahl. */
        var ll = UNTERLAGEN;
        if (!ll || (!(ll.faehigkeiten || []).length && !(ll.erfahrung || []).length)) {
            werte('erfahrung', 'Deine Erfahrung', 'unbekannt',
                  'Du hast noch keinen Lebenslauf hinterlegt. Freiwillig – ohne ihn zählt dieser Punkt einfach nicht mit.',
                  GEWICHT.erfahrung);
        } else {
            var heuhaufen = normal((job.beschreibung || '') + ' ' + (job.titel || '') + ' ' +
                                   ((job.skills || []).join(' ')));
            var meineW = erfahrungsWoerter(ll);
            var treffer = [];

            for (var e = 0; e < meineW.length && treffer.length < 6; e++) {
                if (stehtDrin(meineW[e], heuhaufen)) treffer.push(meineW[e]);
            }

            if (!job.beschreibung) {
                werte('erfahrung', 'Deine Erfahrung', 'unbekannt',
                      'Die Anzeige enthält keinen Beschreibungstext, gegen den wir vergleichen könnten.',
                      GEWICHT.erfahrung);
            } else if (treffer.length >= 2) {
                werte('erfahrung', 'Deine Erfahrung', 'ja',
                      'Aus deinem Lebenslauf kommt in der Anzeige vor: ' + treffer.join(', ') + '.',
                      GEWICHT.erfahrung, treffer.slice(0, 3).join(' · ') + ' aus deinem Lebenslauf');
            } else if (treffer.length === 1) {
                werte('erfahrung', 'Deine Erfahrung', 'ja',
                      '„' + treffer[0] + '“ aus deinem Lebenslauf steht in der Anzeige.',
                      GEWICHT.erfahrung, treffer[0] + ' aus deinem Lebenslauf');
            } else {
                werte('erfahrung', 'Deine Erfahrung', 'nein',
                      'Nichts aus deinem Lebenslauf taucht in dieser Anzeige auf. Das heißt nicht, dass du sie nicht kannst – nur, dass der Text nichts davon nennt.',
                      GEWICHT.erfahrung);
            }
        }

        /* ---------- Arbeitsmodell ---------- */
        var modelle = profil.arbeitsmodell || [];
        if (!modelle.length) {
            werte('modell', 'Arbeitsmodell', 'unbekannt', 'Du hast kein Arbeitsmodell angegeben.', GEWICHT.modell);
        } else if (!job.arbeitsmodell) {
            werte('modell', 'Arbeitsmodell', 'unbekannt', 'Die Anzeige sagt nichts dazu.', GEWICHT.modell);
        } else if (modelle.indexOf(job.arbeitsmodell) >= 0) {
            werte('modell', 'Arbeitsmodell', 'ja', modellName(job.arbeitsmodell) + ' – so willst du arbeiten.',
                  GEWICHT.modell, modellName(job.arbeitsmodell));
        } else {
            werte('modell', 'Arbeitsmodell', 'nein',
                  modellName(job.arbeitsmodell) + ' hast du nicht gewählt.', GEWICHT.modell);
        }

        /*  Prozent nur, wenn genug pruefbar war. Aus einem einzigen
            geprueften Punkt eine Zahl zu machen, waere Zahlenkosmetik. */
        /*  Passung v2: Unklares zaehlt halb. 100 % gibt es nur, wenn
            alles geprueft ist und alles passt. Eine Zahl gibt es erst ab
            50 geprueftem Gewicht - also mindestens zwei der grossen
            Punkte (z. B. Ort und Fach). Der Ort allein ergab sonst
            "65 % passt gut" bei "1 von 5 geprueft".  */
        var basis = moeglich + unklar;
        var prozent = (basis >= 40 && moeglich >= 50)
            ? Math.round((punkte + unklar / 2) / basis * 100)
            : null;

        /*  Eine Deckelung, die wichtiger ist als alle Gewichte:
            Wenn das Fachgebiet erkennbar NICHT passt, darf die Stelle
            nicht "passt gut" heissen - egal wie gut Ort und Stunden
            sind. Eine Pflegestelle um die Ecke ist fuer einen
            Wirtschaftsinformatiker keine gute Stelle, sie ist nur
            eine nahe Stelle. Genau hier wuerde das Versprechen
            "passt zu dir" sonst zur Luege.                         */
        var deckel = null;
        var fachK  = kriterien.filter(function (k) { return k.name === 'fach'; })[0];
        var intK   = kriterien.filter(function (k) { return k.name === 'interesse'; })[0];

        /*  Die Anzeige schreibt ein Fach vor, deines ist nur verwandt
            und ein "oder vergleichbar" fehlt: dann ist 88 % eine
            Uebertreibung. Wir deckeln - aber milder als bei voelliger
            Fachfremdheit, denn verwandt ist nicht fremd. */
        if (fachK && fachK.stand === 'teils'
            && job.studienfach && job.studienfach.length
            && job.studienfach_offen === false) {
            deckel = 60;
            if (prozent !== null && prozent > deckel) prozent = deckel;
        }

        if (fachK && fachK.stand === 'nein') {
            deckel = (intK && intK.stand === 'nein') ? 30 : 45;

            /*  Wenn die Anzeige den Studiengang ausdruecklich
                vorschreibt und kein "oder vergleichbar" danebensteht,
                ist das keine Geschmacksfrage mehr, sondern eine
                Bedingung. Dann darf die Zahl nicht so aussehen, als
                waere es einen Versuch wert. */
            if (job.studienfach && job.studienfach.length && job.studienfach_offen === false) {
                deckel = 20;
            }
            if (prozent !== null && prozent > deckel) prozent = deckel;
        }

        var t = tageSeit(job.veroeffentlicht_am);

        return {
            prozent: prozent,
            gedeckelt: deckel,
            punkte: punkte,
            moeglich: moeglich,
            kriterien: kriterien,
            gruende: gruende,
            /* Fuer die Sortierung: unbekannte Punkte zaehlen als halb
               erfuellt, damit Anzeigen ohne Angaben nicht nach ganz
               unten rutschen - sie sind ja nicht schlechter, nur
               schweigsamer. */
            /*  Alte Anzeigen nach hinten. Eine Ausschreibung, die
                seit einem Jahr online steht, ist meistens laengst
                besetzt - und nichts aergert mehr, als sich auf eine
                Stelle zu bewerben, die es nicht mehr gibt. */
            /*  "passt sehr gut" nur, wenn die drei Dinge, die ueber
                "kann ich das ueberhaupt?" entscheiden, wirklich geprueft
                sind: Ort, Stunden, Fach.  */
            kernGeprueft: ['ort', 'stunden', 'fach'].every(function (n) {
                var k = kriterien.filter(function (x) { return x.name === n; })[0];
                return k && k.stand !== 'unbekannt';
            }),
            geprueft: kriterien.filter(function (k) { return k.stand !== 'unbekannt' && k.gewicht > 0; }).length,
            pruefbar: kriterien.filter(function (k) { return !k.beiDir && k.gewicht > 0; }).length,
            rang: punkte + unklar * 0.5
                  + (moeglich < 50 ? -15 : 0)
                  + (t !== null && t <= 7 ? 4 : 0)
                  + (t !== null && t > 365 ? -25 : t !== null && t > 180 ? -12 : 0)
                  + (deckel !== null ? -40 : 0)
        };
    }

    /*  Der Balken samt Zahl, Wort und Begruendung.
        kurz = true -> fuer die Karte in der Liste
        kurz = false -> mit Hinweis auf das, was nicht pruefbar war */
    function passungBlock(p, kurz) {
        if (!p) return '';

        if (p.prozent === null) {
            var offen = p.kriterien.filter(function (k) { return k.stand === 'unbekannt'; });
            return '<p class="ws-passung-unklar">Für ein Urteil fehlen zu viele Angaben – ' +
                   'in dieser Anzeige steht zu wenig, um sie mit deinem Profil zu vergleichen. ' +
                   'Lies sie am besten selbst.' +
                   (offen.length ? ' <em>Offen: ' + offen.map(function (k) { return text(k.titel); }).join(', ') + '.</em>' : '') +
                   '</p>';
        }

        var stufe = p.prozent >= 65 ? 'stark' : p.prozent >= 40 ? 'mittel' : 'schwach';

        var offen = p.kriterien.filter(function (k) { return k.stand === 'unbekannt' && k.gewicht > 0; });
        var ausAnzeige = offen.filter(function (k) { return !k.beiDir; });
        var ausProfil  = offen.filter(function (k) { return k.beiDir; });
        var offenText = (!kurz && offen.length)
            ? '<p class="ws-passung-offen">' +
              (ausAnzeige.length ? 'Die Anzeige verrät nichts zu: ' +
                 ausAnzeige.map(function (k) { return text(k.titel); }).join(', ') +
                 '. Das zählt halb – weder als Treffer noch als Mangel. ' : '') +
              (ausProfil.length ? 'Nicht in deinem Profil: ' +
                 ausProfil.map(function (k) { return text(k.titel); }).join(', ') +
                 ' – zählt nicht mit.' : '') +
              '</p>'
            : '';

        return '<div class="ws-passung ws-stufe-' + stufe + '">' +
            '<div class="ws-passung-kopf">' +
                '<span class="ws-passung-zahl">' + p.prozent + ' %</span>' +
                '<span class="ws-passung-wort">' + text(passungWort(p.prozent, p)) + '</span>' +
                (p.pruefbar ? '<span class="ws-passung-sicher" title="So viele Punkte konnten wir mit der Anzeige abgleichen">' +
                    p.geprueft + ' von ' + p.pruefbar + ' geprüft</span>' : '') +
            '</div>' +
            '<div class="ws-balken" role="img" aria-label="Passung ' + p.prozent + ' Prozent">' +
                '<span style="width:' + p.prozent + '%"></span>' +
            '</div>' +
            (p.gruende.length
                ? '<p class="ws-passung-gruende">' + p.gruende.slice(0, kurz ? 3 : 6).map(text).join(' · ') + '</p>'
                : '') +
            offenText +
        '</div>';
    }

    /*  Punkt fuer Punkt, was geprueft wurde - fuer die Einzelseite. */
    function pruefliste(p) {
        if (!p || !p.kriterien.length) return '';

        var zeichen = { ja: '✓', teils: '~', nein: '✕', unbekannt: '?' };

        var liste = '<div class="ws-pruefung">' + p.kriterien.map(function (k) {
            return '<div class="ws-pruefpunkt ws-pruef-' + k.stand + '">' +
                '<span class="ws-pruefzeichen">' + zeichen[k.stand] + '</span>' +
                '<span class="ws-pruefname">' + text(k.titel) + '</span>' +
                '<p>' + text(k.text) + '</p>' +
            '</div>';
        }).join('') + '</div>';

        if (p.gedeckelt !== null && p.gedeckelt !== undefined) {
            liste += '<p class="ws-deckel-hinweis"><strong>' +
                (p.gedeckelt <= 20
                    ? 'Diese Anzeige schreibt einen anderen Studiengang vor.'
                    : p.gedeckelt === 60
                        ? 'Die Anzeige verlangt ein bestimmtes Fach – deines ist nur verwandt.'
                        : 'Fachlich passt diese Stelle nicht zu deinem Studium.') +
                '</strong> ' +
                'Deshalb zeigen wir höchstens ' + p.gedeckelt + ' %, auch wenn Ort und Stunden stimmen. ' +
                (p.gedeckelt === 60
                    ? 'Bewirb dich trotzdem, wenn du willst – aber wisse, dass du erklären musst, warum dein Fach passt.'
                    : 'Eine Stelle um die Ecke ist nicht automatisch eine gute Stelle.') +
                '</p>';
        }

        return liste;
    }

    /*  Steht die Anzeige schon auffaellig lange online? Dann sagen
        wir es - lieber ein ehrlicher Hinweis als eine vergebliche
        Bewerbung. */
    function altersHinweis(job) {
        var t = tageSeit(job && job.veroeffentlicht_am);
        if (t === null) return null;
        if (t > 365) {
            return 'Diese Anzeige steht seit über einem Jahr online. Frag vor der Bewerbung ' +
                   'kurz nach, ob die Stelle überhaupt noch frei ist.';
        }
        if (t > 180) {
            return 'Diese Anzeige läuft seit mehr als einem halben Jahr. Das kann eine ' +
                   'Dauerausschreibung sein – oder eine vergessene.';
        }
        return null;
    }

    /*  Wie die Prozentzahl zu lesen ist - in Worten, nicht nur als Balken. */
    function passungWort(prozent, p) {
        if (prozent === null) return 'zu wenig Angaben';
        if (prozent >= 85 && p && p.kernGeprueft === false) return 'passt gut';
        if (prozent >= 85) return 'passt sehr gut';
        if (prozent >= 65) return 'passt gut';
        if (prozent >= 40) return 'passt teilweise';
        return 'passt eher nicht';
    }

    /* ---------- Datenbank ---------- */

    function db() { return window.WS ? window.WS.db() : null; }

    /*  filter = { suche, ort, stunden, bereich, modell }
        Gibt { stellen, gesamt } zurueck. */
    /*  Die Suche laeuft in der Datenbank, nicht im Browser.
        Grund ist der Umkreis: Um zu wissen, welche Stellen im
        Umkreis von 25 km liegen, muss man ueber alle 4.000
        rechnen. Das kann der Browser nicht, ohne sie vorher alle
        herunterzuladen. */
    async function laden(filter, von, bis) {
        var c = db();
        if (!c) throw new Error('Keine Verbindung zur Datenbank.');

        var f = filter || {};
        var anzahl = (bis == null ? 24 : bis) - (von || 0) + 1;

        var res = await c.rpc('stellen_suchen', {
            p_art:     f.art || 'werkstudent',
            p_suche:   f.suche ? f.suche.replace(/[%,()]/g, ' ').trim() : null,
            p_ort:     f.ort ? f.ort.replace(/[%,()]/g, ' ').trim() : null,
            p_umkreis: f.umkreis ? Number(f.umkreis) : null,
            p_bereich: f.bereich || null,
            p_modell:  f.modell || null,
            p_stunden: f.stunden ? Number(f.stunden) : null,
            p_von:     von || 0,
            p_anzahl:  anzahl,
            /*  Die vier Pro-Filter. Ob sie greifen, entscheidet die
                Datenbank anhand des Tarifs - nicht diese Zeilen. */
            p_nur_mit_stunden: !!f.nurStunden,
            p_neu_tage:        f.neuTage ? Number(f.neuTage) : null,
            p_nur_mein_fach:   !!f.meinFach,
            p_ohne_gesehene:   !!f.ohneGesehene
        });

        if (res.error) throw new Error(res.error.message);

        var d = res.data || {};
        return {
            stellen: d.stellen || [],
            gesamt: d.gesamt || 0,
            /*  Sagt der Oberflaeche, ob wirklich im Umkreis gesucht
                wurde. Kennt unser Bestand den Ort nicht, wird nach
                dem Namen gesucht - und das muss man dazusagen. */
            umkreisAktiv: !!d.umkreis_aktiv,
            /*  Die Datenbank sagt uns, ob dieser Nutzer Pro ist.
                Die Oberflaeche muss das nicht selbst herausfinden. */
            pro: !!d.pro
        };
    }

    async function eine(id) {
        var c = db();
        if (!c) throw new Error('Keine Verbindung zur Datenbank.');
        var res = await c.from('job').select('*').eq('id', id).eq('aktiv', true).maybeSingle();
        if (res.error) throw new Error(res.error.message);
        return res.data;
    }

    /* ---------- Zaehlen, was mit einer Stelle passiert ----------
       Drei Zahlen je Stelle und Tag: gezeigt, geoeffnet, weiter zum
       Arbeitgeber. Ohne Nutzer-ID, ohne Sitzung, ohne Verlauf - es
       wird nur mitgeschrieben, wie oft etwas passiert ist, nicht von
       wem. Deshalb braucht das keine Einwilligung.

       Die Datenbank entscheidet, ob ueberhaupt gezaehlt wird: vor dem
       Stichtag laufen diese Aufrufe ins Leere. Und wenn etwas
       schiefgeht, faellt das niemandem auf - Zaehlen darf die Seite
       nie ausbremsen. */

    function melden(name, werte) {
        try {
            var c = db();
            if (!c) return;
            c.rpc(name, werte).then(function () {}, function () {});
        } catch (e) { /* Zaehlen ist nie wichtig genug fuer einen Fehler */ }
    }

    /*  Zusätzlich zählt der Partnerbereich mit (seit 02.11.2026,
        intern/datenbank/partnerbereich.sql) – nur für Stellen, die einer
        Partnerfirma gehören, ebenfalls nur als Tagessumme. Gibt es die
        Funktion noch nicht, fragt die Seite in dieser Sitzung nicht
        weiter nach.  */
    function partnerMelden(art, ids) {
        try {
            if (sessionStorage.getItem('ws-partner-zaehlen') === 'aus') return;
        } catch (e) { /* ohne Speicher eben jedes Mal */ }
        try {
            var c = db();
            if (!c) return;
            c.rpc('partner_zaehlen', { p_art: art, p_ids: ids }).then(function (res) {
                if (res && res.error && (res.error.code === 'PGRST202' || /Could not find the function/i.test(res.error.message || ''))) {
                    try { sessionStorage.setItem('ws-partner-zaehlen', 'aus'); } catch (e) { /* egal */ }
                }
            }, function () {});
        } catch (e) { /* Zaehlen ist nie wichtig genug fuer einen Fehler */ }
    }

    function gesehen(ids) {
        if (!ids || !ids.length) return;
        melden('stellen_gesehen', { p_ids: ids.slice(0, 60) });
        partnerMelden('gezeigt', ids.slice(0, 60));
    }

    function geoeffnet(id) { if (id) { melden('stelle_geoeffnet', { p_id: id }); partnerMelden('geoeffnet', [id]); } }
    function weiter(id)    { if (id) { melden('stelle_weiter',    { p_id: id }); partnerMelden('weiter', [id]); } }

    /* ---------- Merkliste ---------- */

    async function gemerkteIds() {
        var c = db();
        if (!c) return [];
        var res = await c.from('merkliste').select('job_id');
        if (res.error) return [];
        return (res.data || []).map(function (r) { return r.job_id; });
    }

    /*  Free merkt sich bis zu drei Stellen, Pro beliebig viele.
        Die Grenze zieht die Datenbank. Laeuft sie voll, ist das
        kein Fehler - deshalb bekommt der Aufrufer eine Antwort,
        mit der er einen freundlichen Hinweis zeigen kann. */
    async function merken(profilId, jobId) {
        var c = db();
        var res = await c.from('merkliste').insert({ profil_id: profilId, job_id: jobId });

        if (res.error && res.error.code === '23505') return { ok: true };

        if (res.error && /merkliste_voll/.test(res.error.message || '')) {
            var e = new Error('merkliste_voll');
            e.merklisteVoll = true;
            throw e;
        }
        if (res.error) throw new Error(res.error.message);
        return { ok: true };
    }

    /*  Wie viele Stellen sind gemerkt, und wie viele duerfen es sein? */
    async function merkstand() {
        var c = db();
        if (!c) return null;
        var res = await c.rpc('mein_merkstand');
        if (res.error) return null;
        return res.data || null;
    }

    async function entmerken(profilId, jobId) {
        var c = db();
        var res = await c.from('merkliste').delete().eq('profil_id', profilId).eq('job_id', jobId);
        if (res.error) throw new Error(res.error.message);
    }

    /* ---------- Bewerbungen ----------
       Der eigentliche Unterschied zu einer Jobboerse: Wer auf
       "Bewerben" klickt, findet die Stelle spaeter wieder. */

    /*  Ein Klick auf "Zur Bewerbung" heisst nur: der Nutzer war
        beim Arbeitgeber. Ob er dort etwas abgeschickt hat, wissen
        wir nicht - und wir tun auch nicht so. Die Stelle bekommt
        den Status "weiterleitung" und wird im Dashboard genau
        einmal nachgefragt. */
    async function bewerbungMerken(profilId, jobId) {
        var c = db();
        if (!c) return false;
        var res = await c.from('bewerbung')
            .upsert({ profil_id: profilId, job_id: jobId, status: 'weiterleitung' },
                    { onConflict: 'profil_id,job_id', ignoreDuplicates: true });
        return !res.error;
    }

    async function bewerbungen() {
        var c = db();
        if (!c) return [];
        var res = await c.from('bewerbung')
            .select('job_id,status,beworben_am,erinnerung_am,notiz,job(id,titel,arbeitgeber,ort,bewerbungslink)')
            .order('beworben_am', { ascending: false });
        if (res.error) return [];
        return res.data || [];
    }

    /* ---------- Kurzmeldung unten am Rand ---------- */

    var flashEl = null, flashTimer = null;

    function flash(nachricht) {
        if (!flashEl) {
            flashEl = document.createElement('div');
            flashEl.className = 'ws-flash';
            flashEl.setAttribute('role', 'status');
            flashEl.setAttribute('aria-live', 'polite');
            document.body.appendChild(flashEl);
        }
        flashEl.textContent = nachricht;
        requestAnimationFrame(function () { flashEl.classList.add('is-an'); });
        clearTimeout(flashTimer);
        flashTimer = setTimeout(function () { flashEl.classList.remove('is-an'); }, 3200);
    }

    /* ------------------------------------------------------------
       Beschreibung lesbar machen
       ------------------------------------------------------------
       Beim Einlesen der Stellen geht oft die Gliederung verloren:
       Ueberschriften, Aufzaehlungen und Absaetze landen in einem
       einzigen langen Block, dazu Reste wie "&#13;" oder ein
       woertliches "\n". Diese Funktion baut die Gliederung beim
       Anzeigen wieder auf: Zwischenueberschriften, Listen, kurze
       Absaetze. Der gespeicherte Text bleibt unveraendert.
       ------------------------------------------------------------ */

    /* Typische Zwischenueberschriften in Stellenanzeigen. */
    var GLIEDER_KOEPFE = [
        '(?:deine|ihre|eure|unsere|die|dein|ihr) (?:neue )?(?:aufgaben(?:gebiete?)?|tätigkeit(?:en|sbeschreibung)?|rolle|mission|herausforderungen?)',
        '(?:dein|ihr|unser|das) (?:profil|angebot|team|wunschprofil|skillset)',
        '(?:deine|ihre|unsere) (?:vorteile|benefits|qualifikation(?:en)?|kenntnisse|perspektiven?|chancen|fähigkeiten|stärken|kompetenzen|skills)',
        'aufgaben(?:gebiet|bereich)?', 'tätigkeiten', 'tätigkeitsbeschreibung', 'profil', 'anforderungen(?:sprofil)?', 'qualifikation(?:en)?',
        'voraussetzungen', 'kenntnisse', 'fähigkeiten', 'kompetenzen', 'skillset', 'benefits', 'vorteile', 'wir bieten(?: (?:dir|ihnen|euch))?',
        /* Seit 08.11.2026 (Fund 247): weitere Ueberschriften aus dem Bestand */
        'erforderliche (?:kenntnisse|qualifikationen|fähigkeiten)(?: und (?:kenntnisse|qualifikationen|fähigkeiten))?',
        '(?:so|damit) (?:überzeugst du uns|überzeugen sie uns)', 'was uns überzeugt', 'das wird (?:dich|sie) überzeugen', 'ein background, der überzeugt',
        'wofür wir (?:dich|sie) suchen', '(?:wen|was) wir suchen', 'das suchen wir',
        'zu (?:deinen|ihren) aufgaben gehören(?: insbesondere)?', 'hiermit bringst du dich ein', 'hier sorgst du für veränderung',
        'das solltest du mitbringen', 'was du mitbringen solltest', 'was sie mitbringen sollten',
        '(?:das|was) zeichnet (?:dich|sie) aus', 'was (?:dich|sie) auszeichnet', 'das macht dich aus',
        '(?:sie sind|du bist) wie wir\\??', 'das bist du', 'das sind sie', '(?:unsere )?erwartungen', 'must.?haves?', 'nice.?to.?haves?',
        '(?:das|was) erwartet (?:dich|sie) bei uns', 'was (?:dich|sie) bei uns erwartet', 'was wir für dich bereithalten', 'darauf kannst du dich freuen',
        'unternehmensbeschreibung', 'zusätzliche informationen', '(?:dein|ihr) standort',
        'your (?:skills|qualifications|role|responsibilities)', 'skills(?: &| and) (?:attributes|experience|qualifications)',
        '(?:desired|required) skills(?: and qualifications)?', 'what we expect', 'what we(?:\'|’)?re looking for', 'what we are looking for',
        'who you are', 'about you', 'about the role', 'what you(?:\'|’)?ll do', 'what you bring',
        'unser angebot', 'das bieten wir(?: (?:dir|ihnen))?', 'was wir (?:dir |ihnen )?bieten',
        'was (?:dich|sie) erwartet', 'das erwartet (?:dich|sie)', 'das bringst du mit', 'das bringen sie mit',
        'was du mitbringst', 'was sie mitbringen', 'was wir (?:uns wünschen|erwarten)',
        'über uns', 'wer wir sind', 'das sind wir', 'das unternehmen', 'kontakt', 'ansprechpartner(?:in)?',
        'bewerbung', 'interesse geweckt\\??', 'noch fragen\\??',
        'job description', 'qualifications', 'requirements', 'responsibilities', 'your tasks', 'your profile',
        'what we offer', 'we offer', 'about us', 'additional information', 'benefits'
    ].join('|');
    var GLIEDER_KOPF = new RegExp('^(?:' + GLIEDER_KOEPFE + ')\\s*:?$', 'i');
    /* Kopf am Ende einer Zeile, deren Umbruch davor verloren ging:
       "... im Blick Dein Profil" + Umbruch -> eigene Zeile. Gross
       geschrieben und mindestens zwei Woerter (oder Doppelpunkt),
       damit "... freuen uns auf deinen Kontakt" nicht zaehlt.      */
    var GLIEDER_KOPF_ENDE = new RegExp('\\s((?=[A-ZÄÖÜ])(?:' + GLIEDER_KOEPFE + ')\\s*:?)$', 'i');

    /* Abkuerzungen, nach denen kein neuer Satz beginnt. */
    var GLIEDER_ABK = /(?:\b(?:z|u|d|o|v|s|bzw|ca|ggf|inkl|evtl|bspw|zzgl|sog|usw|etc|Dr|Prof|Nr|Str|vgl|max|min|mind|Std|ggü|o\.ä|u\.a|z\.B|d\.h)\.)$/i;

    function gliederVorbereiten(roh) {
        return String(roh)
            /* Reste aus dem Quelltext: Zeilenumbrueche als Zeichen */
            .replace(/\\r\\n|\\n|\\r/g, '\n')
            .replace(/\\t/g, ' ')
            .replace(/&#(?:13|10);|&#x0?[ad];/gi, '\n')
            .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(+n); })
            .replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
            .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
            .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'")
            /* Uebrig gebliebene HTML-Schnipsel */
            .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(?:p|div|li|h[1-6])>/gi, '\n')
            .replace(/<li[^>]*>/gi, '\n• ').replace(/<[^>]+>/g, '')
            .replace(/\r\n?/g, '\n')
            .replace(/[ \t ]+/g, ' ')
            /* Platzhalter aus Bewerbersystemen */
            .replace(/^\s*(?:Einleitungstext|Einleitung|Stellenbeschreibung|Job Title:[^\n]*)\s*$/gim, '')
            /* "Europa bei.Bei uns" - fehlende Luecke nach dem Punkt */
            .replace(/([a-zäöüß]{3}[.!?])([A-ZÄÖÜ][a-zäöüß])/g, '$1 $2')
            /* Aufzaehlungszeichen mitten in der Zeile -> neue Zeile */
            .replace(/\s+([•·▪►✓✔➢➤◦●■])\s*/g, '\n$1 ')
            .replace(/\n /g, '\n');
    }

    /*  "Ausbildung: Du studierst ... Fundament: Idealerweise ..."
        In einem langen Absatz: Stichwort mit Doppelpunkt, danach ein
        Satz. Ab zwei solcher Stellen ist es eine verlorene Liste.     */
    var GLIEDER_STICH = /(^|[\s.;!?)])((?:[A-ZÄÖÜ][\wäöüßÄÖÜ/-]{2,28})(?: (?:&|und|\+) [A-ZÄÖÜ][\wäöüßÄÖÜ/-]{1,28})?):\s+(?=[A-ZÄÖÜ„"])/g;

    function stichwortListe(zeile) {
        var treffer = zeile.match(GLIEDER_STICH);
        if (!treffer || treffer.length < 2) return null;
        var teile = [];
        var rest = zeile.replace(GLIEDER_STICH, function (_, vor, wort) {
            return vor + '\u0000' + wort + '\u0001';
        }).split('\u0000');
        var einleitung = rest.shift().trim();
        rest.forEach(function (t) {
            var p = t.split('\u0001');
            teile.push({ stich: p[0], text: (p[1] || '').trim() });
        });
        return { einleitung: einleitung, punkte: teile };
    }

    /* Langen Fliesstext in Absaetze von ein paar Saetzen teilen. */
    function absaetze(zeile) {
        if (zeile.length < 420) return [zeile];
        var saetze = [], start = 0, re = /[.!?](?=\s+[A-ZÄÖÜ„"])/g, m;
        while ((m = re.exec(zeile))) {
            var bis = m.index + 1;
            if (GLIEDER_ABK.test(zeile.slice(Math.max(0, bis - 6), bis))) continue;
            saetze.push(zeile.slice(start, bis).trim());
            start = bis;
        }
        saetze.push(zeile.slice(start).trim());
        var out = [], akt = '';
        saetze.forEach(function (s) {
            if (!s) return;
            if (akt && akt.length + s.length > 360) { out.push(akt); akt = s; }
            else akt = akt ? akt + ' ' + s : s;
        });
        if (akt) out.push(akt);
        return out;
    }

    function istKopf(zeile, naechste) {
        var z = zeile.replace(/[:\s]+$/, '');
        if (!z || z.length > 60) return false;
        if (GLIEDER_KOPF.test(z)) return true;
        /* kurze Zeile mit Doppelpunkt am Ende, danach geht es weiter */
        if (/:\s*$/.test(zeile) && z.split(' ').length <= 6 && naechste) return true;
        return false;
    }

    function beschreibungHtml(roh) {
        if (!roh) return '';
        var zeilen = [];
        gliederVorbereiten(roh).split('\n').forEach(function (z) {
            z = z.trim();
            var m = z.match(GLIEDER_KOPF_ENDE);
            if (m && m.index > 0 && /^[A-ZÄÖÜ]/.test(m[1]) && (/\s\S/.test(m[1].trim()) || /:$/.test(m[1]))) { zeilen.push(z.slice(0, m.index).trim(), m[1]); }
            else zeilen.push(z);
        });
        var html = [], liste = null;

        function listeZu() { if (liste) { html.push('<ul>' + liste.join('') + '</ul>'); liste = null; } }
        function punkt(inhalt) { (liste = liste || []).push('<li>' + inhalt + '</li>'); }
        function stichHtml(p) {
            return '<b>' + text(p.stich) + ':</b> ' + text(p.text);
        }

        for (var i = 0; i < zeilen.length; i++) {
            var z = zeilen[i];
            if (!z) { listeZu(); continue; }
            var naechste = '';
            for (var j = i + 1; j < zeilen.length && !naechste; j++) naechste = zeilen[j];

            var aufz = z.match(/^(?:[•·▪►✓✔➢➤◦●■*–-]|\d{1,2}[.)])\s+(.*)$/);
            if (aufz) {
                var sl = stichwortListe(aufz[1]);
                if (sl && !sl.einleitung) sl.punkte.forEach(function (p) { punkt(stichHtml(p)); });
                else punkt(text(aufz[1]));
                continue;
            }
            listeZu();

            if (istKopf(z, naechste)) {
                html.push('<h3>' + text(z.replace(/\s*:\s*$/, '')) + '</h3>');
                continue;
            }

            /* Kopf am Zeilenanfang, Inhalt direkt dahinter ("Deine Aufgaben: Du ...") */
            var kopfVorn = z.match(/^([^:]{3,40}):\s+(.+)$/);
            if (kopfVorn && kopfVorn[2].length > 60 && GLIEDER_KOPF.test(kopfVorn[1])) {
                html.push('<h3>' + text(kopfVorn[1]) + '</h3>');
                z = kopfVorn[2];
            }

            var stich = stichwortListe(z);
            if (stich) {
                if (stich.einleitung) absaetze(stich.einleitung).forEach(function (a) { html.push('<p>' + text(a) + '</p>'); });
                stich.punkte.forEach(function (p) { punkt(stichHtml(p)); });
                listeZu();
                continue;
            }
            absaetze(z).forEach(function (a) { html.push('<p>' + text(a) + '</p>'); });
        }
        listeZu();
        return html.join('');
    }

    /* ------------------------------------------------------------
       Die Anzeige auf einen Blick (seit 05.11.2026)
       ------------------------------------------------------------
       Vorbild ist der Prompt "Job Post Decoder" aus der Sammlung
       prompts.chat (frei nutzbar): nur aus der Anzeige arbeiten, fuer
       jede Aussage die Stelle zitieren, nichts erfinden, sagen, was
       fehlt. Hier laeuft KEINE KI - feste Muster auf dem Text, den
       der Nutzer ohnehin sieht. Die gespeicherte Anzeige und der
       Import bleiben unveraendert; gelesen wird beim Anzeigen.

       Ergebnis von anzeigeBlick(job):
         punkte   - sechs Dinge, die Werkstudenten wissen muessen:
                    { id, titel, stand 'ja'|'vage'|'fehlt', wert, zitat, frage }
         verlangt - Anforderungen aus dem Profil-Abschnitt { text, art 'muss'|'genannt'|'gemischt' }
         plus     - was die Anzeige nur als Plus nennt { text }
         aufgaben - der Aufgaben-Abschnitt (fuer Gespraech und Anschreiben)
         fragen   - fertige Fragen zu allem, was fehlt oder vage ist
       Neue Muster: in BLICK_PUNKTE ergaenzen; die Abdeckung wurde am
       05.11.2026 an allen 6.625 aktiven Anzeigen gezaehlt.
       ------------------------------------------------------------ */

    var BLICK_MONATE = 'januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember';
    var BLICK_PUNKTE = [
        { id: 'stunden', titel: 'Stunden',
          aus: function (j) {
              if (j.stunden_pro_woche) {
                  return (j.stunden_min && j.stunden_min < j.stunden_pro_woche ? j.stunden_min + '–' : '') +
                         j.stunden_pro_woche + ' Std. pro Woche';
              }
              return null;
          },
          muster: /\b\d{1,2}(?:\s*(?:-|–|bis)\s*\d{1,2})?\s*(?:std\b\.?|stunden|wochenstunden|h\/woche|h pro woche)/i,
          frage: 'Mit wie vielen Stunden pro Woche planen Sie die Stelle in der Vorlesungszeit – und in den Semesterferien?' },
        { id: 'lohn', titel: 'Lohn',
          aus: function (j) { return j.lohn_text ? String(j.lohn_text) : null; },
          //  Nur ein Betrag in Lohn-Naehe zaehlt - "M-Paket 14,99 €" beim
          //  Fitness-Zuschuss ist kein Stundenlohn (gefunden beim Test 05.11.).
          muster: /(?:stundenlohn|vergütung|gehalt|\blohn|bezahlung|verdienst|brutto)[^.\n]{0,40}?\d{1,3}(?:[.,]\d{1,2})?\s*(?:€|euro\b)|\d{1,3}(?:[.,]\d{1,2})?\s*(?:€|euro)\s*(?:brutto\s*)?(?:pro|je|in der|\/)\s*(?:stunde|std\b|h\b)|\bentgeltgruppe|\btv-?öd\b|\btv-?l\b|\be\s?\d{1,2}\s+tv/i,
          vage: /(?:attraktiv|fair|angemessen|leistungsgerecht|gut|übertariflich|tariflich|wettbewerbsfähig|marktgerecht|überdurchschnittlich)\w* (?:vergütung|bezahlung|entlohnung|gehalt|stundenlohn)/i,
          frage: 'Welcher Stundenlohn ist für die Stelle vorgesehen?' },
        { id: 'studium', titel: 'Flexibilität',
          muster: /flexib\w* (?:arbeitszeit|zeiteinteilung|einteil|gestalt|planbar|arbeitszeitmodell)|prüfungsphase|klausurphase|semesterferien|vorlesungsfrei|(?:mit (?:dem|deinem|ihrem) studium|studienbegleitend) (?:vereinbar|planbar)|(?:nach|um) (?:deinen|deinem|ihren|ihrem) (?:stundenplan|vorlesungen?)/i,
          frage: 'Kann ich die Arbeitstage nach meinem Stundenplan legen – und in der Prüfungsphase weniger arbeiten?' },
        { id: 'homeoffice', titel: 'Homeoffice',
          aus: function (j) { return j.arbeitsmodell ? modellName(j.arbeitsmodell) : null; },
          muster: /home-?office|\bremote\b|mobile[sn]? arbeiten|\bhybrid|von zu hause/i,
          frage: 'Ist Homeoffice möglich, und an wie vielen Tagen?' },
        { id: 'dauer', titel: 'Dauer',
          aus: function (j) { return j.befristet === true ? 'befristet' : (j.befristet === false ? 'unbefristet' : null); },
          muster: /befristet|für (?:mindestens )?(?:\d+|sechs|zwölf) monat\w*|mindestens (?:ein|eine|einem|zwei|drei|vier|fünf|sechs|zwölf|\d+) (?:jahr\w*|semester\w*|monat\w*)|langfristig/i,
          frage: 'Ist die Stelle befristet – und wie lange bleiben Werkstudenten bei Ihnen meistens?' },
        { id: 'start', titel: 'Start',
          aus: function (j) { return j.eintritt_ab ? startText(j.eintritt_ab) : null; },
          muster: new RegExp('ab sofort|nächstmöglich|zum \\d{1,2}\\.\\s?\\d{1,2}\\.|ab (?:' + BLICK_MONATE + ')|zum (?:winter|sommer)semester', 'i'),
          frage: 'Ab wann soll es losgehen?' }
    ];

    var BLICK_PROFIL = /^(?:(?:dein|ihr|euer|unser|das) (?:wunsch)?profil|damit überzeugst du uns|damit überzeugen sie uns|so überzeugst du uns|so überzeugen sie uns|was uns überzeugt|was du mitbringen solltest|was sie mitbringen sollten|darauf freuen wir uns|was wir von dir erwarten|(?:deine|ihre) (?:qualifikation(?:en)?|kenntnisse|skills|erfahrungen?|fähigkeiten|stärken|kompetenzen)|profil|anforderung\w*|qualifikation(?:en)?|voraussetzungen|kenntnisse|fähigkeiten|kompetenzen|erforderliche (?:kenntnisse|qualifikation|fähigkeiten)\w*|(?:das|was) (?:bringst du|du) mit\w*|(?:das|was) (?:bringen sie|sie) mit\w*|was du mitbringst|was sie mitbringen|du bringst mit|sie bringen mit|das solltest du mitbringen|was wir (?:uns wünschen|erwarten)|wir erwarten|(?:unsere )?erwartungen|das wünschen wir uns|(?:das|was) zeichnet (?:dich|sie) aus|was (?:dich|sie) auszeichnet|das macht dich aus|ein background, der überzeugt|das wird (?:dich|sie) überzeugen|(?:sie sind|du bist) wie wir|das bist du|das sind sie|(?:wen|was) wir suchen|das suchen wir|(?:dein|ihr|das) skillset|skillset|must.?haves?|your profile|requirements|qualifications|what you bring|skills(?: &| and) (?:attributes|experience|qualifications)|(?:desired|required) skills|your skills|your qualifications|what we expect|what we(?:'|’)?re looking for|what we are looking for|who you are|about you)/i;
    var BLICK_AUFGABEN = /^(?:(?:deine|ihre|eure|die|das) (?:neue )?(?:aufgaben\w*|tätigkeit\w*|rolle|herausforderungen?|mission)|aufgaben\w*|tätigkeit\w*|wofür wir (?:dich|sie) suchen|zu (?:deinen|ihren) aufgaben gehör\w*|hiermit bringst du dich ein|hier sorgst du für veränderung|das ist (?:dein|ihr) verantwortungsbereich|verantwortungsbereich|was du bei uns bewegst|was (?:dich|sie) erwartet|das erwartet (?:dich|sie)|your tasks|responsibilities|what you.?ll do)/i;
    /* Ueberschriften mitten in einem langen Absatz ("... Branche. Deine Aufgaben Du ...") */
    var BLICK_INLINE = /([.!?:])\s+((?:Deine|Ihre|Eure) (?:Aufgaben|Tätigkeiten|Qualifikationen|Vorteile|Benefits)|(?:Dein|Ihr) (?:Profil|Wunschprofil)|Das bringst du mit|Das bringen Sie mit|Was du mitbringst|Was Sie mitbringen|Das zeichnet dich aus|Wir bieten(?: dir| Ihnen)?|Das bieten wir(?: dir| Ihnen)?|Was wir (?:dir |Ihnen )?bieten|Unser Angebot|Anforderungen|Aufgaben|Qualifikationen|Benefits|Das erwartet (?:dich|Sie)|Was (?:dich|Sie) erwartet|Was uns überzeugt|Was wir bieten|Darauf freuen wir uns|Gute Gründe für \S+|Aufgaben bei \S+|Was (?:du|Du|Sie) bei uns bewegs?t|Was wir zusammen vorhaben):?\s+(?=[A-ZÄÖÜ])/g;

    var BLICK_PLUS = /von vorteil|wünschenswert|idealerweise|ein plus\b|pluspunkt|gern(?:e)? gesehen|nice to have|optional|vorteilhaft|wäre schön|wäre toll|wünschen wir uns|freuen uns über|im besten fall|bestenfalls|is a plus|would be a plus|preferred|ideally|bonus/i;
    var BLICK_MUSS = /zwingend|voraussetzung|setzen\b.{0,30}\bvoraus|erforderlich|notwendig|unbedingt|unabdingbar|\bmuss\b|\bmust\b|required/i;

    function blickKuerzen(s, max) {
        s = String(s || '').replace(/\s+/g, ' ').trim();
        if (s.length <= max) return s;
        var cut = s.slice(0, max);
        var leer = cut.lastIndexOf(' ');
        return (leer > max * 0.6 ? cut.slice(0, leer) : cut).replace(/[,;:–-]\s*$/, '') + ' …';
    }

    /* Der Satz rund um einen Treffer - so zitieren wir die Anzeige. */
    function blickZitat(text, re) {
        var m = re.exec(text);
        if (!m) return null;
        var a = m.index, e = m.index + m[0].length;
        var vorn = 0;
        for (var i = a - 1; i >= 0; i--) {
            var c = text.charAt(i);
            if (c === '\n' || c === '•') { vorn = i + 1; break; }
            if ((c === '.' || c === '!' || c === '?') && /\s/.test(text.charAt(i + 1)) &&
                !GLIEDER_ABK.test(text.slice(Math.max(0, i - 5), i + 1))) { vorn = i + 1; break; }
        }
        var hinten = text.length;
        var r = /[\n•]|[.!?](?=\s+[A-ZÄÖÜ])/g;
        r.lastIndex = e;
        var mm;
        while ((mm = r.exec(text))) {
            if (mm[0] === '.' && GLIEDER_ABK.test(text.slice(Math.max(0, mm.index - 5), mm.index + 1))) continue;
            hinten = mm.index + (mm[0] === '\n' || mm[0] === '•' ? 0 : 1);
            break;
        }
        var satz = text.slice(vorn, hinten).replace(/^[\s•·▪►✓✔➢➤◦●■*–-]+/, '').trim();
        if (satz.length > 150) {
            var von = Math.max(vorn, a - 55), bis = Math.min(hinten, e + 75);
            satz = (von > vorn ? '… ' : '') + text.slice(von, bis).trim() + (bis < hinten ? ' …' : '');
        }
        return satz.replace(/\s+/g, ' ');
    }

    function blickZeilen(roh) {
        var zeilen = [];
        gliederVorbereiten(roh).split('\n').forEach(function (z) {
            z = z.replace(/\*\*|__/g, '').replace(/^#+\s*/, '').trim();
            z = z.replace(/\\\*/g, '').trim();
            if (z.length > 200) z = z.replace(BLICK_INLINE, '$1\n$2:\n');
            z.split('\n').forEach(function (s) {
                s = s.trim();
                var m = s.match(GLIEDER_KOPF_ENDE);
                if (m && m.index > 0 && /^[A-ZÄÖÜ]/.test(m[1]) && (/\s\S/.test(m[1].trim()) || /:$/.test(m[1]))) {
                    zeilen.push(s.slice(0, m.index).trim(), m[1]);
                } else zeilen.push(s);
            });
        });
        return zeilen;
    }

    var BLICK_ABK = /\b(?:insb|insbes|bspw|bzw|ggf|evtl|inkl|zzgl|vgl|ca|mind|max|min|Std|Nr|sog|usw|etc)\.$/i;
    function blickSaetze(z) {
        var raus = [], start = 0, re = /[.!?;](?=\s+[A-ZÄÖÜ„"])/g, m;
        while ((m = re.exec(z))) {
            var bis = m.index + 1;
            if (GLIEDER_ABK.test(z.slice(Math.max(0, bis - 6), bis)) || BLICK_ABK.test(z.slice(Math.max(0, bis - 8), bis))) continue;
            raus.push(z.slice(start, bis).trim());
            start = bis;
        }
        raus.push(z.slice(start).trim());
        return raus.filter(Boolean);
    }

    /* Die Abschnitte "Profil" und "Aufgaben" als Liste einzelner Punkte. */
    function blickAbschnitte(roh) {
        var zeilen = blickZeilen(roh);
        var aus = { profil: [], aufgaben: [], profilGefunden: false };
        var ziel = null;
        for (var i = 0; i < zeilen.length; i++) {
            var z = zeilen[i];
            if (!z) continue;
            var naechste = '';
            for (var j = i + 1; j < zeilen.length && !naechste; j++) naechste = zeilen[j];
            var kopf = null;
            var vorn = z.match(/^([^:]{3,40}):\s+(.+)$/);
            //  Ohne Symbole am Anfang ("💼 Das ist Ihr Verantwortungsbereich:")
            var nackt = z.replace(/^[^A-Za-zÄÖÜäöü0-9•·▪►✓✔➢➤◦●■*–-]+/, '');
            if (istKopf(z, naechste)) { kopf = z.replace(/[:\s]+$/, ''); z = ''; }
            else if (/:\s*$/.test(nackt) && nackt.length <= 70 && (BLICK_PROFIL.test(nackt) || BLICK_AUFGABEN.test(nackt))) {
                kopf = nackt.replace(/[:\s]+$/, ''); z = '';
            }
            //  "Warum wir?", "Neugierig?" - kurze Zeile mit ? oder : beendet den Abschnitt.
            else if (/^[^.!]{3,40}[?:]$/.test(nackt)) { kopf = nackt; z = ''; }
            else if (vorn && GLIEDER_KOPF.test(vorn[1])) { kopf = vorn[1]; z = vorn[2]; }
            if (kopf !== null) kopf = kopf.replace(/^[^A-Za-zÄÖÜäöü]+/, '');
            //  "Wir bieten eine faire Vergütung." ist keine Anforderung mehr.
            if (kopf === null && /^(?:wir bieten|das bieten wir|unser angebot|was wir (?:dir |ihnen )?bieten|bei uns (?:erwartet|bekommst|erhältst)|wir freuen uns|interesse geweckt|haben wir (?:dein|ihr) interesse|jetzt bewerben|bewirb dich|bewerben sie sich)/i.test(nackt)) {
                ziel = null; continue;
            }
            if (kopf !== null) {
                ziel = BLICK_PROFIL.test(kopf) ? 'profil' : (BLICK_AUFGABEN.test(kopf) ? 'aufgaben' : null);
                if (ziel === 'profil') aus.profilGefunden = true;
                if (!z) continue;
            }
            if (!ziel) continue;
            var punkt = z.match(/^(?:[•·▪►✓✔➢➤◦●■*–-]|\d{1,2}[.)])\s+(.*)$/);
            var stuecke = punkt ? [punkt[1]] : blickSaetze(z);
            stuecke.forEach(function (s) {
                s = s.replace(/\s+/g, ' ').trim();
                if (s.length < 8 || /^\(?m\/w\/d\)?$/i.test(s)) return;
                if (aus[ziel].length < 14) aus[ziel].push(s);
            });
        }
        return aus;
    }

    function anzeigeBlick(job) {
        job = job || {};
        var text = job.beschreibung ? gliederVorbereiten(job.beschreibung).replace(/\*\*|__/g, '') : '';
        var suche = (job.titel || '') + '\n' + text + (job.stunden_text ? '\n' + job.stunden_text : '');

        var punkte = BLICK_PUNKTE.map(function (p) {
            var r = { id: p.id, titel: p.titel, stand: 'fehlt', wert: null, zitat: null, frage: p.frage };
            var feld = p.aus ? p.aus(job) : null;
            var zitat = blickZitat(suche, p.muster);
            if (feld || zitat) {
                r.stand = 'ja';
                r.wert = feld;
                r.zitat = zitat;
            } else if (p.vage) {
                var vage = blickZitat(suche, p.vage);
                if (vage) { r.stand = 'vage'; r.zitat = vage; }
            }
            return r;
        });

        var verlangt = [], plus = [], aufgaben = [];
        var abschnitte = { profil: [], aufgaben: [], profilGefunden: false };
        if (job.beschreibung) abschnitte = blickAbschnitte(job.beschreibung);
        abschnitte.profil.forEach(function (s) {
            var kurz = blickKuerzen(s, 170);
            var pm = s.search(BLICK_PLUS);
            if (pm >= 0 && (s.length < 90 || pm <= s.length / 2)) { plus.push({ text: kurz }); return; }
            verlangt.push({ text: kurz, art: BLICK_MUSS.test(s) ? 'muss' : (pm >= 0 ? 'gemischt' : 'genannt') });
        });
        abschnitte.aufgaben.forEach(function (s) { aufgaben.push(blickKuerzen(s, 150)); });

        return {
            punkte: punkte,
            verlangt: verlangt.slice(0, 10),
            plus: plus.slice(0, 8),
            aufgaben: aufgaben.slice(0, 8),
            profilGefunden: abschnitte.profilGefunden && (verlangt.length + plus.length) > 0,
            fragen: punkte.filter(function (p) { return p.stand !== 'ja'; })
                          .map(function (p) { return { id: p.id, frage: p.frage }; })
        };
    }

    return {
        BEREICHE: BEREICHE,
        MODELLE: MODELLE,
        bereichName: bereichName,
        modellName: modellName,
        stundenText: stundenText,
        stundenKurz: stundenKurz,
        maengelListe: maengelListe,
        mangelText: mangelText,
        stundenLang: stundenLang,
        datumText: datumText,
        startText: startText,
        tageSeit: tageSeit,
        text: text,
        beschreibungHtml: beschreibungHtml,
        anzeigeBlick: anzeigeBlick,
        passung: passung,
        passungWort: passungWort,
        altersHinweis: altersHinweis,
        passungBlock: passungBlock,
        pruefliste: pruefliste,
        FELDNAMEN: FELDNAMEN,
        laden: laden,
        eine: eine,
        gemerkteIds: gemerkteIds,
        gesehen: gesehen,
        geoeffnet: geoeffnet,
        weiter: weiter,
        merken: merken,
        merkstand: merkstand,
        entmerken: entmerken,
        bewerbungMerken: bewerbungMerken,
        unterlagenLaden: unterlagenLaden,
        bewerbungen: bewerbungen,
        flash: flash
    };

})();

/*  Ereignisse für funktionen.js (15.11.2026): Stellenseite, Stellenliste und
    Übersicht melden, wenn sie gezeichnet sind. Läuft das schneller, als
    funktionen.js geladen ist, wird es gemerkt und dort nachgeholt.  */
window.WSEreignis = function (name, init) {
    if (!window.WSFunktionen) (window.WSEreignisse = window.WSEreignisse || []).push([name, init]);
    document.dispatchEvent(new CustomEvent(name, init));
};
