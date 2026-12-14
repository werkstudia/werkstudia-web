/* ============================================================
   Werkstudia · Übersicht
   ------------------------------------------------------------
   Die erste Seite nach dem Anmelden. Sie beantwortet drei Fragen,
   ohne dass jemand klicken muss:

     Wo stehe ich?        -> Zahlen ganz oben
     Was ist jetzt dran?  -> fällige Nachfassungen
     Was ist neu?         -> die frischesten passenden Stellen

   Alles Erklärende gehört nicht hierher. Das steht auf den
   öffentlichen Seiten.
   ============================================================ */

(function () {

    var kicker   = document.getElementById('ws-kicker');
    var gruss    = document.getElementById('ws-gruss');
    var lage     = document.getElementById('ws-lage');
    var zahlenEl = document.getElementById('ws-zahlen');
    var dranEl   = document.getElementById('ws-dran');
    var dranBox  = document.getElementById('ws-dran-block');
    var tabEl    = document.getElementById('ws-tabelle');
    var neuEl    = document.getElementById('ws-neu');

    var t = WSKonto.text;
    var profil = null;

    function begruessung() {
        var s = new Date().getHours();
        if (s < 5)  return 'Noch wach?';
        if (s < 11) return 'Guten Morgen.';
        if (s < 18) return 'Hallo.';
        return 'Guten Abend.';
    }

    //  Mit Vorname, sobald er bekannt ist (aus dem Lebenslauf) -
    //  "Hallo, Lena." statt "Hallo.". Zweite Zeile schmal (Wochenplan).
    function grussSetzen(vorname) {
        var g = begruessung();
        var name = String(vorname || '').trim().split(/\s+/)[0];
        if (name) g = g.replace(/([.?])$/, ', ' + name + '$1');
        gruss.textContent = g + ' ';
        var zeile2 = document.createElement('span');
        zeile2.textContent = 'Hier ist deine Woche.';
        gruss.appendChild(zeile2);
    }

    /* ---------- Zahlen ---------- */

    //  Was beim letzten Mal in den Kacheln stand. Beim ersten
    //  Zeichnen ist das leer - dann meldet sich keine Zahl, denn
    //  da kommt sie gerade erst aus dem Geruest.
    var ZAHLEN_VORHER = null;

    //  Seit 02.11.2026 (Fund 206) eine Zahlenreihe statt zwei: die
    //  Rueckmeldung aus der Bilanz steht hier, und statt aller Stellen
    //  im Angebot die Stellen in seiner Gegend - mit Weg zur Suche.
    function zahlText(n) {
        return Number(n).toLocaleString('de-DE');
    }

    function zeichneZahlen(z, bil, region) {
        if (!z) { zahlenEl.innerHTML = ''; return; }

        //  Vier Kacheln, nie mehr. "Nachfassen fällig" ist kein
        //  nackter Wert, sondern schon ein Rat - die Kachel steht
        //  deshalb nur bei Pro.
        var gemerkt = { wert: z.gemerkt, text: 'gemerkt', ziel: 'bewerbungen.html?status=gemerkt' };
        var offen   = { wert: z.offen_gefragt,
                        text: z.offen_gefragt === 1 ? 'offene Rückfrage' : 'offene Rückfragen',
                        ziel: 'bewerbungen.html?status=weiterleitung', achtung: true };

        var kacheln = [
            { wert: z.bewerbungen, text: z.bewerbungen === 1 ? 'Bewerbung läuft' : 'Bewerbungen laufen',
              ziel: 'bewerbungen.html' }
        ];

        var antwort = (bil && bil.bewerbungen)
            ? { wert: bil.mit_antwort + ' von ' + bil.bewerbungen, text: 'mit Rückmeldung', ziel: 'bewerbungen.html' }
            : null;

        if (WSKonto.istPro()) {
            kacheln.push({ wert: z.faellig,
                           text: z.faellig === 1 ? 'Nachfassen fällig' : 'Nachfassungen fällig',
                           ziel: 'bewerbungen.html?status=beworben', achtung: z.faellig > 0 });
            kacheln.push(antwort || (z.offen_gefragt > 0 ? offen : gemerkt));
        } else {
            kacheln.push(gemerkt);
            kacheln.push(antwort || (z.offen_gefragt > 0 ? offen
                : { wert: z.zusagen || 0, text: z.zusagen === 1 ? 'Zusage' : 'Zusagen',
                    ziel: 'bewerbungen.html?status=zusage' }));
        }

        //  Seit 03.11.2026 (Jan) zweistufig: gross die Stellen in seiner
        //  Gegend, darunter schmal alle Stellen in Deutschland - so ist
        //  die Gesamtzahl wieder da, ohne fuenfte Kachel. Beide Zahlen
        //  rollen ueber das Zaehlwerk aus design-app.js.
        var gesamt = Number(z.stellen_gesamt) || 0;
        if (region && region.gesamt) {
            kacheln.push({ wert: region.gesamt, zaehl: true, text: 'Stellen in ' + region.ort, ziel: 'stellen.html',
                           gesamt: gesamt > region.gesamt ? gesamt : 0 });
        } else {
            kacheln.push({ wert: gesamt, zaehl: true, text: 'Stellen in ganz Deutschland', ziel: 'stellen.html' });
        }

        zahlenEl.innerHTML = kacheln.map(function (k) {
            var wert = k.zaehl ? zahlText(k.wert) : k.wert;
            return '<a class="ws-zahl' + (k.achtung ? ' ws-achtung' : '') + '" href="' + t(k.ziel) + '">' +
                   '<b>' + t(wert) + '</b>' +
                   '<span>' + t(k.text) + '</span>' +
                   (k.gesamt ? '<small class="ws-zahl-gesamt">von <strong>' +
                               t(zahlText(k.gesamt)) + '</strong> bundesweit</small>' : '') +
                   '</a>';
        }).join('');


        /*  Nach einem Statuswechsel stehen hier andere Zahlen -
            bisher lautlos. Jetzt meldet sich genau die Kachel, die
            sich wirklich geaendert hat. Die anderen bleiben still;
            sonst blinkt die ganze Reihe und man sieht nichts.
            Gebaut am 10.10.2026.  */
        var jetzt = kacheln.map(function (k) { return k.text + '\u2192' + k.wert + (k.gesamt ? '/' + k.gesamt : ''); });
        if (ZAHLEN_VORHER) {
            jetzt.forEach(function (wert, i) {
                if (ZAHLEN_VORHER[i] === wert) return;
                var kachel = zahlenEl.children[i];
                if (!kachel) return;
                kachel.classList.add('ws-zahl-frisch');
                window.setTimeout(function () { kachel.classList.remove('ws-zahl-frisch'); }, 1600);
            });
        }
        ZAHLEN_VORHER = jetzt;
    }

    /* ---------- Deine Woche ----------
       Das Bild der oeffentlichen Seiten, aber mit seinen Daten: sieben
       Spalten Mo-So, je Schritt ein Block an dem Tag, an dem er passiert
       ist (Feld "seit"). Heute ist markiert, kommende Tage bleiben leer.
       Erfunden wird nichts - ohne Schritte diese Woche steht das ehrlich da.
       Gebaut am 31.10.2026 (Design "Wochenplan" fuer den App-Bereich).  */

    var WOCHE_ART = {
        gemerkt: 'gemerkt', weiterleitung: 'offen', beworben: 'beworben', nachgefasst: 'beworben',
        gespraech: 'gespraech', zusage: 'zusage', absage: 'absage', zurueckgezogen: 'absage'
    };

    var WOCHE_TEXT = {
        gemerkt: 'Gemerkt', weiterleitung: 'Offene Frage', beworben: 'Beworben', nachgefasst: 'Nachgefasst',
        gespraech: 'Im Gespräch', zusage: 'Zusage', absage: 'Absage', zurueckgezogen: 'Zurückgezogen'
    };

    function tagSchluessel(d) {
        return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    }

    function zeichneWoche(eintraege) {
        var box = document.getElementById('ws-woche');
        if (!box) return;

        var jetzt = new Date();
        var montag = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
        montag.setDate(montag.getDate() - ((montag.getDay() + 6) % 7));
        var heuteKey = tagSchluessel(jetzt);

        var tage = [], index = {};
        ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach(function (name, i) {
            var d = new Date(montag); d.setDate(montag.getDate() + i);
            var k = tagSchluessel(d);
            index[k] = i;
            tage.push({ name: name, nummer: d.getDate(), key: k, bloecke: [] });
        });

        var anzahl = 0;
        (eintraege || []).forEach(function (e) {
            if (!e.seit) return;
            var d = new Date(e.seit);
            if (isNaN(d)) return;
            var i = index[tagSchluessel(d)];
            if (i === undefined) return;
            tage[i].bloecke.push({ art: WOCHE_ART[e.status] || 'gemerkt',
                                   text: WOCHE_TEXT[e.status] || 'Gemerkt',
                                   titel: e.titel || '' });
            anzahl++;
        });

        //  Pro: Erinnerungen ans Nachfassen, die in diese Woche fallen,
        //  stehen als gruener Rahmen-Block am Tag der Erinnerung.
        var pro = window.WSKonto && WSKonto.istPro && WSKonto.istPro();
        if (pro) (eintraege || []).forEach(function (e) {
            if (e.status !== 'beworben' || !e.erinnerung_am) return;
            var i = index[String(e.erinnerung_am).slice(0, 10)];
            if (i === undefined) return;
            tage[i].bloecke.push({ art: 'erinnerung', text: 'Nachfassen', titel: e.titel || '' });
        });

        var arten = [['beworben', 'Beworben'], ['gespraech', 'Gespräch / Zusage'], ['gemerkt', 'Gemerkt'], ['offen', 'Offene Frage']];
        if (pro) arten.push(['erinnerung', 'Nachfassen (Pro)']);

        box.innerHTML =
            '<figcaption class="ws-woche-kopf"><strong>Deine Woche</strong><span>' +
                (anzahl ? anzahl + (anzahl === 1 ? ' Schritt' : ' Schritte') + ' seit Montag'
                        : 'Seit Montag noch nichts passiert') + '</span></figcaption>' +
            '<ol class="ws-woche-tage">' + tage.map(function (tg) {
                var heute = tg.key === heuteKey;
                var spaeter = tg.key > heuteKey;
                var leer = '';
                for (var n = tg.bloecke.length; n < 4; n++) leer += '<span class="ws-woche-leer"></span>';
                return '<li class="ws-woche-tag' + (heute ? ' ws-woche-heute' : '') + (spaeter ? ' ws-woche-spaeter' : '') + '"' +
                        (heute ? ' aria-current="date"' : '') + '>' +
                    '<span class="ws-woche-name">' + tg.name + ' <b>' + tg.nummer + '</b></span>' +
                    '<span class="ws-woche-spalte">' +
                        tg.bloecke.slice(0, 4).map(function (b) {
                            return '<span class="ws-woche-block ws-woche-' + b.art + '" title="' + t(b.text + ': ' + b.titel) + '"></span>';
                        }).join('') + leer +
                    '</span>' +
                    '<span class="ws-visuell-versteckt">' + (tg.bloecke.length
                        ? tg.bloecke.map(function (b) { return b.text + ': ' + b.titel; }).join('; ')
                        : 'nichts') + '</span>' +
                '</li>';
            }).join('') + '</ol>' +
            '<ul class="ws-woche-legende" aria-hidden="true">' + arten.map(function (a) {
                return '<li><span class="ws-woche-block ws-woche-' + a[0] + '"></span>' + a[1] + '</li>';
            }).join('') + '</ul>';

        box.hidden = false;
    }

    //  Am Computer steht die Woche rechts neben der Begruessung, am
    //  Handy steht sie im Abschnitt mit den Zahlen (02.11.2026, Fund 206).
    function wocheSetzen() {
        var box = document.getElementById('ws-woche');
        var handyPlatz = document.getElementById('ws-woche-platz');
        var kopf = document.querySelector('.ws-app-kopf-raster');
        if (!box || !handyPlatz || !kopf || !window.matchMedia) return;
        var mq = window.matchMedia('(max-width: 900px)');
        function setzen() {
            var ziel = mq.matches ? handyPlatz : kopf;
            if (box.parentNode !== ziel) ziel.appendChild(box);
        }
        setzen();
        if (mq.addEventListener) mq.addEventListener('change', setzen);
        else if (mq.addListener) mq.addListener(setzen);
    }

    /* ---------- Was jetzt dran ist ----------
       Nur, was heute eine Handlung verlangt. Ist nichts fällig,
       verschwindet der ganze Block - statt "0 Aufgaben" zu melden. */

    function zeichneDran(eintraege) {
        //  Zwei verschiedene Dinge stehen hier untereinander:
        //
        //  1. Offene Rueckfragen. Das sind SEINE Daten, die nur er
        //     selbst richtigstellen kann - immer kostenlos.
        //  2. Der Rat, was als Naechstes zu tun ist. Das ist unsere
        //     Arbeit und gehoert zu Pro. Ohne Pro sagen wir ehrlich,
        //     dass etwas ansteht und wie viel - aber nicht was.

        var offen = eintraege.filter(function (e) { return e.status === 'weiterleitung'; });
        var raete = WSKonto.raete(eintraege);

        if (!raete.length && !offen.length) { dranBox.hidden = true; return; }

        dranBox.hidden = false;

        var teile = [];

        if (offen.length) {
            teile.push('<div class="ws-note ws-note-frage" style="display:block">' +
                '<p style="margin:0 0 14px"><strong>Bei ' + offen.length +
                (offen.length === 1 ? ' Stelle' : ' Stellen') +
                ' wissen wir nicht, wie es ausgegangen ist.</strong> Du warst beim Arbeitgeber – ' +
                'ob du die Bewerbung abgeschickt hast, sehen wir nicht. Ein Klick auf die Zeile, ' +
                'dann stimmt deine Übersicht wieder.</p>' +
                '<ul class="ws-minilist">' +
                offen.slice(0, 5).map(function (e) {
                    return '<li>' + t(e.titel) + (e.arbeitgeber ? ' – ' + t(e.arbeitgeber) : '') + '</li>';
                }).join('') +
                '</ul>' +
                '<div style="margin-top:18px"><a class="ws-btn ws-btn-primary" href="bewerbungen.html?status=weiterleitung">' +
                'Jetzt beantworten</a></div>' +
            '</div>');
        }

        if (raete.length) teile.push(ratBlock(raete));

        dranEl.innerHTML = teile.join('');

        var sperre = dranEl.querySelector('[data-pro-rat]');
        if (sperre) sperre.addEventListener('click', function () {
            WSKonto.proHinweis('Der Rat, was als Nächstes dran ist,');
        });
    }

    /*  Der Pro-Block im Design der Stellenanzeige - damit Pro
        ueberall gleich aussieht. */
    function ratBlock(raete) {
        var kopf =
            '<div class="ws-problock-kopf" style="cursor:default">' +
                '<span class="ws-pro-zeichen">Pro</span>' +
                '<span class="ws-problock-titel">Was jetzt dran ist</span>' +
            '</div>';

        if (!WSKonto.istPro()) {
            //  Offen gezeigt (Fund 203): vorher war der Block zugeklappt und
            //  wirkte wie eine leere, kaputte Zeile.
            return '<div class="ws-problock ws-offen ws-problock-free">' + kopf +
                '<div class="ws-problock-inhalt">' +
                    '<p class="ws-ag-gesperrt">Bei <strong>' + raete.length +
                    (raete.length === 1 ? ' Bewerbung</strong>' : ' Bewerbungen</strong>') +
                    ' wäre jetzt ein nächster Schritt sinnvoll. Werkstudia Pro sagt dir, bei welcher, ' +
                    'warum gerade jetzt – und mit welchen Worten du es machst.</p>' +
                    '<button class="ws-btn ws-btn-secondary" type="button" data-pro-rat>Mit Pro sehen</button>' +
                '</div></div>';
        }

        return '<div class="ws-problock ws-offen">' + kopf +
            '<div class="ws-problock-inhalt">' +
                raete.slice(0, 4).map(function (x) {
                    return '<div class="ws-rat' + (x.r.dringend ? ' ws-rat-jetzt' : '') + '">' +
                        '<p class="ws-rat-titel">' + t(x.r.titel) + '</p>' +
                        '<p class="ws-rat-stelle">' + t(x.e.titel) +
                            (x.e.arbeitgeber ? ' · ' + t(x.e.arbeitgeber) : '') + '</p>' +
                        '<p class="ws-rat-text">' + t(x.r.text) + '</p>' +
                        (x.r.wortlaut
                            ? '<p class="ws-rat-wortlaut">„' + t(x.r.wortlaut) + '"</p>'
                            : '') +
                    '</div>';
                }).join('') +
                (raete.length > 4
                    ? '<p class="ws-ag-quelle">Und ' + (raete.length - 4) +
                      ' weitere in deiner Übersicht.</p>' : '') +
                '<div style="margin-top:16px"><a class="ws-btn ws-btn-primary" ' +
                    'href="bewerbungen.html">Zu deinen Bewerbungen</a></div>' +
            '</div></div>';
    }

    /* ---------- Frische Treffer ---------- */

    //  Eine Abfrage fuer zwei Dinge: die Zahl der Stellen in seiner
    //  Gegend (Zahlenreihe) und die frischen Treffer darunter.
    var REGION = null;
    async function regionLaden() {
        if (REGION) return REGION;
        try {
            var res = await WSJobs.laden({
                ort:     profil && profil.suchregion ? profil.suchregion : '',
                umkreis: profil && profil.umkreis_km ? profil.umkreis_km : 25
            }, 0, 23);
            REGION = { res: res, gesamt: profil && profil.suchregion ? res.gesamt : 0,
                       ort: profil && profil.suchregion
                           ? profil.suchregion + (profil.umkreis_km ? ' (+' + profil.umkreis_km + ' km)' : '')
                           : '' };
        } catch (e) { REGION = { res: null, gesamt: 0, ort: '' }; }
        return REGION;
    }

    async function zeichneNeu() {
        try {
            var reg = await regionLaden();
            if (!reg.res) throw new Error('keine Stellen');
            var res = reg.res;
            var stellen = res.stellen;

            // Nichts in seiner Region? Dann eben bundesweit, statt leer zu bleiben.
            if (!stellen.length && profil && profil.suchregion) {
                res = await WSJobs.laden({}, 0, 23);
                stellen = res.stellen;
            }

            /*  "Neu fuer dich" zeigt nichts, was schon in der eigenen
                Liste steht (gemerkt oder beworben), und Stellen, zu denen
                wir eine Passung berechnen koennen, kommen vor solche, ueber
                die die Anzeige zu wenig verraet (Testlauf 10.10.2026).  */
            var bekannt = {};
            try {
                var c = window.WS ? WS.db() : null;
                if (c) {
                    var r1 = await c.from('merkliste').select('job_id');
                    var r2 = await c.from('bewerbung').select('job_id');
                    (r1.data || []).concat(r2.data || []).forEach(function (r) { bekannt[r.job_id] = true; });
                }
            } catch (e) { /* dann eben ohne diesen Filter */ }
            stellen = stellen.filter(function (j) { return !bekannt[j.id]; });

            stellen.forEach(function (j) { j._passung = WSJobs.passung(j, profil); });
            stellen.sort(function (a, b) {
                var ua = a._passung.prozent === null ? 1 : 0, ub = b._passung.prozent === null ? 1 : 0;
                if (ua !== ub) return ua - ub;
                return b._passung.rang - a._passung.rang;
            });
            //  Ausgeblendete Stellen nicht vorschlagen (funktionen.js, 15.11.2026)
            if (window.WSFunktionen) stellen = stellen.filter(WSFunktionen.nichtAusgeblendet);
            stellen = stellen.slice(0, 4);

            if (!stellen.length) {
                neuEl.innerHTML = '<div class="ws-empty"><div class="ws-empty-icon">🌱</div>' +
                    '<h3>Gerade nichts Passendes</h3><p>Wir suchen laufend nach neuen Stellen. ' +
                    'Sobald etwas Passendes dazukommt, steht es hier.</p></div>';
                return;
            }

            neuEl.innerHTML = stellen.map(function (job) {
                var tags = [];
                if (job.ort) tags.push('<li class="ws-tag">📍 ' + t(job.ort) + '</li>');
                var std = WSJobs.stundenText(job);
                tags.push(std
                    ? '<li class="ws-tag">⏱ ' + t(std) + '</li>'
                    : '<li class="ws-tag ws-tag-unklar" title="' + t(WSJobs.stundenLang()) + '">⏱ '
                        + t(WSJobs.stundenKurz()) + '</li>');
                if (job.lohn_text) tags.push('<li class="ws-tag">💶 ' + t(job.lohn_text) + ' pro Stunde</li>');
                if (job.kategorie) tags.push('<li class="ws-tag">' + t(job.kategorie) + '</li>');

                var grund = WSJobs.passungBlock(job._passung, true);

                return '<article class="ws-job">' +
                    '<div><h3><a href="stelle.html?id=' + t(job.id) + '">' + t(job.titel) + '</a></h3>' +
                    '<p class="ws-job-firma">' + t(job.arbeitgeber || 'Arbeitgeber nicht genannt') + '</p>' +
                    '<ul class="ws-job-tags">' + tags.join('') + '</ul>' + grund + '</div>' +
                    '<div class="ws-job-seite"><span class="ws-job-datum">' +
                    t(WSJobs.datumText(job.veroeffentlicht_am) || '') + '</span></div>' +
                '</article>';
            }).join('');
            WSEreignis('ws:stellen', { detail: { stellen: stellen, liste: neuEl } });

        } catch (e) {
            neuEl.innerHTML = '<div class="ws-empty"><div class="ws-empty-icon">⚠️</div>' +
                '<h3>Kurzer Aussetzer</h3><p>Die Stellen sind gerade nicht erreichbar.</p></div>';
        }
    }


    /* ---------- Deine Bilanz ----------
       Die Frage, die sich jeder nach zehn Bewerbungen stellt: Liegt es
       an mir? Werkstudia kann sie beantworten, weil es als einziges
       Portal weiss, was aus einer Bewerbung geworden ist.

       Die eigenen Zahlen sieht jeder - es sind seine. Der Vergleich mit
       dem Durchschnitt ist Pro: den gibt es nur, weil viele Nutzer
       zurueckmelden, und er ist das eigentliche Kunststueck.  */

    async function bilanzLaden() {
        try {
            var res = await WS.db().rpc('meine_antwortquote');
            var d = (res && !res.error) ? res.data : null;
            return (d && d.ok === true && d.bewerbungen) ? d : null;   // ohne Bewerbung keine Bilanz
        } catch (e) { return null; }
    }

    function zeichneBilanz(d) {
        var block = document.getElementById('ws-bilanz-block');
        var kiste = document.getElementById('ws-bilanz');
        if (!block || !kiste) return;
        if (!d) { block.hidden = true; return; }

        //  Seit 02.11.2026 keine eigene Kachelreihe mehr - die Rueckmeldung
        //  steht oben in den Zahlen. Hier nur noch eine ruhige Zeile.
        var zeile = [d.bewerbungen + (d.bewerbungen === 1 ? ' Bewerbung' : ' Bewerbungen') + ' bisher'];
        if (d.gespraeche > 0) zeile.push(d.gespraeche + (d.gespraeche === 1 ? ' Gespräch' : ' Gespräche'));
        if (d.tage != null) zeile.push('im Schnitt ' + (d.tage <= 1 ? '1 Tag' : d.tage + ' Tage') + ' bis zur Antwort');

        /*  Die Handlungsempfehlung.
            Hier laeuft keine KI. Jede Lage, in der ein Nutzer stecken
            kann, braucht deshalb eine eigene, gepruefte Antwort - und
            zwar eine, die zu den Zahlen passt, die daneben stehen.
            Geraten wird nicht: Wenn keine Regel greift, sagen wir das
            Neutrale, statt etwas zu erfinden.

            Reihenfolge = Dringlichkeit. Die erste passende Regel
            gewinnt, damit nie zwei Ratschlaege gleichzeitig gelten.  */

        function mehrzahl(n, eins, viele) { return n === 1 ? eins : n + ' ' + viele; }

        var rat = null;

        //  1. Zusage - alles andere ist jetzt zweitrangig.
        if (d.zusagen > 0) {
            rat = { titel: d.zusagen === 1 ? 'Du hast eine Zusage.' : 'Du hast ' + d.zusagen + ' Zusagen.',
                    text: 'Glückwunsch – das ist der Teil, für den der ganze Aufwand war. '
                        + (d.ohne_antwort + d.gespraeche > 0
                            ? 'Sobald du unterschrieben hast, sag den anderen Stellen ab. Das kostet dich zwei Minuten und die Leute dort planen mit dir.'
                            : 'Trag ein, wenn sich noch etwas ändert.'),
                    ziel: 'bewerbungen.html?status=zusage', knopf: 'Zusage ansehen' };
        }

        //  2. Gespraech steht an - konkret vorbereiten.
        else if (d.gespraeche > 0) {
            rat = { titel: d.gespraeche === 1 ? 'Ein Gespräch steht an.' : d.gespraeche + ' Gespräche stehen an.',
                    text: 'Das schaffen die wenigsten auf Anhieb. Geh die Stellenanzeige nochmal durch '
                        + 'und leg dir zu zwei, drei Anforderungen ein Beispiel aus deinem Studium zurecht. '
                        + 'Und bewirb dich weiter, bis unterschrieben ist.',
                    ziel: 'bewerbungen.html?status=gespraech', knopf: 'Gespräch vorbereiten' };
        }

        //  3. Weitergeklickt, aber nie gesagt, ob es eine Bewerbung wurde.
        //     Ohne diese Angabe kann Werkstudia nicht erinnern.
        else if (d.weiterleitungen > 0) {
            rat = { titel: 'Bei ' + mehrzahl(d.weiterleitungen, 'einer Stelle', 'Stellen') + ' fehlt uns die Antwort.',
                    text: 'Du hast dort auf „Zur Bewerbung" geklickt, aber nicht gesagt, ob du dich '
                        + 'wirklich beworben hast. Solange das offen ist, können wir dich nicht ans '
                        + 'Nachfassen erinnern. Zwei Klicks, dann stimmt deine Übersicht wieder.',
                    ziel: 'bewerbungen.html?status=weiterleitung', knopf: 'Kurz nachtragen' };
        }

        //  4. Nachfassen ist faellig - der haeufigste Grund, warum
        //     Bewerbungen im Sand verlaufen.
        else if (d.faellig > 0) {
            rat = { titel: 'Bei ' + mehrzahl(d.faellig, 'einer Bewerbung', 'Bewerbungen') + ' wäre Nachfassen dran.',
                    //  Seit 10.10.2026: Den Textvorschlag gibt es nur mit Pro -
                    //  Free bekommt hier nicht mehr versprochen, als es bekommt.
                    text: 'Eine kurze Nachfrage nach etwa einer Woche ist normal und wird selten übel '
                        + 'genommen – sie zeigt, dass du es ernst meinst. '
                        + (WSKonto.istPro()
                            ? 'Werkstudia legt dir einen Textvorschlag hin, den du nur noch abschicken musst.'
                            : 'Zwei, drei Sätze reichen: dass du dich beworben hast und ob es schon einen Stand gibt.'),
                    ziel: 'bewerbungen.html?status=beworben', knopf: 'Jetzt nachfassen' };
        }

        //  5. Schon nachgefasst und trotzdem Stille. Irgendwann ist gut.
        else if (d.nachgefasst_still >= 2) {
            rat = { titel: 'Bei ' + d.nachgefasst_still + ' Bewerbungen bleibt es still.',
                    text: 'Du hast dort bereits nachgefasst. Nach der zweiten Nachfrage ohne Antwort '
                        + 'ist es in der Regel vorbei – das liegt fast nie an dir, sondern an internen '
                        + 'Abläufen. Steck die Energie lieber in neue Bewerbungen.',
                    ziel: 'stellen.html', knopf: 'Neue Stellen ansehen' };
        }

        //  6. Alles frisch abgeschickt - hier waere jeder Rat blosser Druck.
        else if (d.ohne_antwort > 0 && d.aelteste_offen < 7) {
            rat = { titel: 'Alles frisch draußen.',
                    text: 'Die meisten Arbeitgeber melden sich nach ein bis zwei Wochen. '
                        + 'Solange musst du nichts tun – '
                        + (WSKonto.istPro() ? 'Werkstudia sagt dir Bescheid, wenn ' : 'hier steht, sobald ')
                        + 'Nachfassen sinnvoll wird.',
                    ziel: 'stellen.html', knopf: 'Weiter suchen' };
        }

        //  7. Zu wenig Bewerbungen fuer eine Aussage. Ehrlich sagen.
        else if (d.bewerbungen < 5) {
            rat = { titel: 'Für ein Urteil ist es noch zu früh.',
                    text: 'Aus ' + mehrzahl(d.bewerbungen, 'einer Bewerbung', 'Bewerbungen') + ' lässt sich '
                        + 'nichts ablesen. Absagequoten von 70 bis 80 Prozent sind bei Werkstudentenstellen '
                        + 'völlig normal – auch für Leute, die alles richtig machen.',
                    ziel: 'stellen.html', knopf: 'Weiter bewerben' };
        }

        //  8. Sie antworten - aber es wird nichts. Dann ist es die Passung.
        else if (d.quote != null && d.quote >= 50 && d.absagen >= 3
                 && (d.ohne_antwort > 0 || d.gemerkt === 0)) {
            rat = { titel: 'Deine Bewerbungen kommen an.',
                    text: d.quote + ' Prozent bekommen eine Rückmeldung – das ist der schwierige Teil, '
                        + 'und der klappt bei dir. Woran es hakt, ist die Passung. Sortier die Stellen '
                        + 'nach Passung und bewirb dich auf weniger, dafür passendere.',
                    ziel: 'stellen.html', knopf: 'Nach Passung sortieren' };
        }

        //  9. Kaum Antworten - dann liegt es meist an Streuung oder Unterlagen.
        else if (d.quote != null && d.quote < 25 && d.bewerbungen >= 6
                 && (d.ohne_antwort > 0 || d.gemerkt === 0)) {
            rat = { titel: 'Auf die meisten kommt keine Antwort.',
                    text: 'Nur ' + d.mit_antwort + ' von ' + d.bewerbungen + ' haben sich gemeldet. '
                        + 'Das spricht meist für zu breites Streuen. Nimm dir weniger Stellen vor, '
                        + 'die wirklich passen – und schau, ob dein Lebenslauf auf einer Seite '
                        + 'das Wichtigste zeigt.',
                    ziel: 'lebenslauf.html', knopf: 'Lebenslauf ansehen' };
        }

        //  10. Es laeuft etwas, nichts ist dringend.
        else if (d.ohne_antwort > 0) {
            rat = { titel: mehrzahl(d.ohne_antwort, 'Eine Bewerbung läuft', 'Bewerbungen laufen') + ' noch.',
                    text: 'Nichts davon ist gerade dringend. '
                        + (WSKonto.istPro() ? 'Werkstudia meldet sich, sobald' : 'Hier steht, sobald')
                        + ' bei einer das Nachfassen ansteht – du musst nicht selbst daran denken.',
                    ziel: 'bewerbungen.html', knopf: 'Übersicht ansehen' };
        }

        //  11. Alles beantwortet, nichts offen.
        else {
            rat = { titel: 'Nichts mehr offen.',
                    text: 'Alle deine Bewerbungen sind abgeschlossen. '
                        + (d.gemerkt > 0
                            ? 'Du hast ' + mehrzahl(d.gemerkt, 'eine Stelle', 'Stellen') + ' gemerkt – '
                              + 'die sind oft schnell wieder weg.'
                            : 'Zeit für die nächste Runde.'),
                    ziel: d.gemerkt > 0 ? 'bewerbungen.html?status=gemerkt' : 'stellen.html',
                    knopf: d.gemerkt > 0 ? 'Gemerkte ansehen' : 'Stellen ansehen' };
        }

        var vergleich;
        if (WSKonto.istPro()) {
            vergleich = (d.schnitt != null && d.quote != null)
                ? '<p class="ws-bilanz-vergleich"><strong>Im Vergleich:</strong> Bei Werkstudia bekommen '
                  + 'im Schnitt <strong>' + t(d.schnitt) + ' %</strong> der Bewerbungen eine Rückmeldung. '
                  + 'Du liegst bei <strong>' + t(d.quote) + ' %</strong>.</p>'
                : '<p class="ws-bilanz-vergleich">Sobald genug Rückmeldungen zusammengekommen sind, '
                  + 'steht hier, wie du im Vergleich zu anderen liegst.</p>';
        } else {
            vergleich = '<p class="ws-bilanz-vergleich ws-bilanz-pro">'
                + 'Mit Pro siehst du hier, wie deine Quote im Vergleich zu allen anderen bei '
                + 'Werkstudia liegt – und ob es an dir liegt oder am Markt. '
                + '<a href="pro.html">Pro ansehen</a></p>';
        }

        kiste.innerHTML =
            '<p class="ws-bilanz-zeile">' + t(zeile.join(' · ')) + '</p>' +
            '<div class="ws-bilanz-rat">' +
                '<strong>' + t(rat.titel) + '</strong>' +
                '<p>' + t(rat.text) + '</p>' +
                '<a class="ws-btn ws-btn-quiet" href="' + t(rat.ziel) + '">' + t(rat.knopf) + '</a>' +
            '</div>' +
            vergleich;

        block.hidden = false;
    }

    /* ---------- Deine Bewerbungen, kurz ----------
       Seit 02.11.2026 (Fund 206) keine volle Tabelle mehr auf der
       Uebersicht - die steht auf /bewerbungen. Hier nur die drei, bei
       denen am ehesten etwas zu tun ist, je mit genau einem Schritt.  */

    function naechsterSchritt(e) {
        var faellig = WSKonto.istPro() && e.status === 'beworben' && e.erinnerung_am
            && String(e.erinnerung_am).slice(0, 10) <= tagSchluessel(new Date());
        switch (e.status) {
            case 'weiterleitung': return { rang: 0, text: 'Beantworten', ziel: 'bewerbungen.html?status=weiterleitung', art: 'primary' };
            case 'gespraech':     return { rang: 1, text: 'Gespräch vorbereiten', ziel: 'bewerbungen.html?status=gespraech', art: 'gruen' };
            case 'zusage':        return { rang: 2, text: 'Ansehen', ziel: 'bewerbungen.html?status=zusage', art: 'secondary' };
            case 'beworben':      return faellig
                ? { rang: 3, text: 'Jetzt nachfassen', ziel: 'bewerbungen.html?status=beworben', art: 'primary' }
                : { rang: 4, text: 'Ansehen', ziel: 'bewerbungen.html?status=beworben', art: 'secondary' };
            case 'nachgefasst':   return { rang: 4, text: 'Ansehen', ziel: 'bewerbungen.html?status=nachgefasst', art: 'secondary' };
            case 'gemerkt':       return { rang: 5, text: 'Jetzt bewerben', ziel: 'stelle.html?id=' + encodeURIComponent(e.job_id), art: 'secondary' };
            default: return null;
        }
    }

    function zeichneBewerbungen(eintraege) {
        var alle = (eintraege || []).slice();
        var liste = alle.map(function (e, i) {
            var s = naechsterSchritt(e);
            return s ? { e: e, s: s, i: i } : null;
        }).filter(Boolean).sort(function (a, b) { return a.s.rang - b.s.rang || a.i - b.i; });

        var link = document.getElementById('ws-alle-bew');
        if (link) link.textContent = alle.length > 3 ? 'Alle ' + alle.length + ' ansehen →' : 'Alle ansehen und bearbeiten →';

        if (!liste.length) {
            tabEl.innerHTML = '<div class="ws-empty"><div class="ws-empty-icon">🗂️</div>' +
                '<h3>Noch nichts verfolgt</h3>' +
                '<p>Sobald du eine Stelle merkst oder dich bewirbst, steht sie hier – ' +
                'mit Status und Erinnerung ans Nachfassen.</p>' +
                '<div class="ws-hero-actions"><a class="ws-btn ws-btn-primary" href="stellen.html">' +
                'Stellen ansehen</a></div></div>';
            return;
        }

        /* 28.11.2026: Rest aus allen Einträgen zählen (auch Absagen), damit
           „Alle 9 ansehen“ und „Und 6 weitere“ zusammenpassen. */
        var rest = alle.length - Math.min(3, liste.length);
        tabEl.innerHTML = '<ul class="ws-kurzliste">' + liste.slice(0, 3).map(function (x) {
            var e = x.e, s = x.s;
            var titel = e.stelle_aktiv === false
                ? '<span class="ws-kurz-titel">' + t(e.titel) + '</span>'
                : '<a class="ws-kurz-titel" href="stelle.html?id=' + t(e.job_id) + '">' + t(e.titel) + '</a>';
            return '<li class="ws-kurz' + (e.status === 'weiterleitung' ? ' ws-kurz-frage' : '') + '">' +
                '<div class="ws-kurz-text">' + titel +
                    '<span class="ws-kurz-firma">' + t(e.arbeitgeber || 'Arbeitgeber nicht genannt') +
                    (e.ort ? ' · ' + t(e.ort) : '') + '</span></div>' +
                '<div class="ws-kurz-status">' + WSKonto.statusPille(e.status) + '</div>' +
                '<a class="ws-btn ws-btn-' + (s.art === 'gruen' ? 'primary ws-btn-gruen' : s.art) + ' ws-kurz-knopf" href="' + t(s.ziel) + '">' +
                    t(s.text) + '</a>' +
            '</li>';
        }).join('') + '</ul>' +
        (rest > 0 ? '<p class="ws-kurz-rest">Und ' + rest + ' weitere unter <a href="bewerbungen.html">Deine Bewerbungen</a>.</p>' : '');
    }

    /* ---------- Laden ---------- */

    async function alles() {
        var teile = await Promise.all([WSKonto.zahlen(), WSKonto.aktivitaeten(), bilanzLaden(), regionLaden()]);
        var z = teile[0], eintraege = teile[1] || [], bil = teile[2], region = teile[3];

        zeichneZahlen(z, bil, region);
        WSKonto.leiste('app', z ? z.faellig : 0);

        zeichneDran(eintraege);
        zeichneWoche(eintraege);
        zeichneBilanz(bil);
        zeichneBewerbungen(eintraege);
    }

    /* ---------- Start ---------- */

    WS.schuetzen({ profil: true }).then(async function (kontext) {
        if (!kontext) return;

        profil = kontext.profil;
        /*  Die Mail steckt in einer eigenen Huelle. Nur so laesst sie
            sich auf schmalen Bildschirmen sauber kuerzen, ohne dass
            der Punkt davor und die Pro-Plakette dahinter wegrutschen.  */
        //  Seit 02.11.2026 steht hier nicht mehr die Mail-Adresse (wirkte
        //  technisch), sondern ruhig "Deine Übersicht" - die Pro-Plakette
        //  haengt weiter dahinter.
        kicker.innerHTML = '<span class="ws-kicker-text"></span>';
        kicker.firstChild.textContent = 'Deine Übersicht';
        grussSetzen('');

        lage.textContent = profil.studiengang + ', ' + profil.semester + '. Semester · sucht in '
            + profil.suchregion
            + (profil.umkreis_km ? ' (+' + profil.umkreis_km + ' km)' : '')
            + ' · bis zu ' + profil.stunden_pro_woche + ' Stunden pro Woche';

        var unterlagen = await WSJobs.unterlagenLaden();
        if (unterlagen && unterlagen.vorname) grussSetzen(unterlagen.vorname);
        wocheSetzen();

        await alles();
        await zeichneNeu();
    });

})();
