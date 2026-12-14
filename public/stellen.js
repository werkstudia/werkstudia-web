/* ============================================================
   Werkstudia · Stellenseite
   ------------------------------------------------------------
   Wer angemeldet ist, sieht die echten Stellen - gefiltert und
   nach seinem Profil sortiert, mit Begruendung an jeder Karte.

   Wer NICHT angemeldet ist, sieht bewusst keine echte Stelle,
   sondern einen Vorgeschmack: klar als Beispiel gekennzeichnet,
   damit niemand glaubt, das sei eine echte Ausschreibung.
   Die Datenbank gibt Nicht-Angemeldeten ohnehin nichts heraus -
   diese Seite ist nur die freundliche Seite derselben Regel.
   ============================================================ */

(function () {

    var PRO_SEITE = 20;

    var form     = document.getElementById('ws-filter');
    var leiste   = document.querySelector('.ws-filter');
    var liste    = document.getElementById('ws-liste');
    var anzahlEl = document.getElementById('ws-anzahl');
    var umkreisAktiv = false;
    var t = WSJobs.text;
    var metaBox  = document.querySelector('.ws-jobs-meta');
    var mehrBox  = document.getElementById('ws-mehr');
    var mehrKnpf = document.getElementById('ws-mehr-knopf');
    var resetKn  = document.getElementById('ws-reset');
    var hinweis  = document.getElementById('ws-hinweis');
    var hinwText = document.getElementById('ws-hinweis-text');
    var hinwKnpf = document.getElementById('ws-hinweis-knopf');
    var artwahl  = document.getElementById('ws-artwahl');
    var artHinw  = document.getElementById('ws-arthinweis');
    var kopfLage = document.getElementById('ws-kopf-lage');

    var proBox     = document.getElementById('ws-profilter');
    var proLage    = document.getElementById('ws-profilter-lage');
    var proSperre  = document.getElementById('ws-profilter-sperre');
    var fStunden   = document.getElementById('f-nurstunden');
    var fFach      = document.getElementById('f-meinfach');
    var fFachText  = document.getElementById('f-meinfach-text');
    var fGesehen   = document.getElementById('f-ohnegesehene');
    var fNeuTage   = document.getElementById('f-neutage');

    var istPro = false;

    var art = new URLSearchParams(location.search).get('art') === 'hilfskraft'
        ? 'hilfskraft' : 'werkstudent';

    if (!form || !liste) return;

    var profil     = null;
    var nutzerId   = null;
    var gemerkt    = {};
    var geladen    = [];
    var gesamt     = 0;
    var hinweisEl  = document.getElementById('ws-stunden-hinweis');
    var laeuft     = false;

    /* ---------- Bereichsliste fuellen ---------- */

    var bereichEl = document.getElementById('f-bereich');
    WSJobs.BEREICHE.forEach(function (name) {
        var o = document.createElement('option');
        o.value = name;
        o.textContent = name;
        bereichEl.appendChild(o);
    });

    /* ---------- Filter <-> Adresszeile ----------
       Damit ein Student seine Suche verschicken oder als
       Lesezeichen speichern kann. */

    function filterLesen() {
        return {
            suche:   form.suche.value.trim(),
            ort:     form.ort.value.trim(),
            umkreis: form.umkreis.value,
            stunden: form.stunden.value,
            bereich: form.bereich.value,
            art:     art,
            //  Die vier Pro-Filter. Ohne Pro schickt die Seite sie
            //  gar nicht erst mit - und die Datenbank ignoriert sie
            //  ohnehin, falls doch.
            nurStunden:   istPro && fStunden.checked,
            meinFach:     istPro && fFach.checked,
            ohneGesehene: istPro && fGesehen.checked,
            neuTage:      istPro ? fNeuTage.value : ''
        };
    }

    function filterAusAdresse() {
        var p = new URLSearchParams(location.search);
        form.suche.value   = p.get('suche')   || '';
        form.ort.value     = p.get('ort')     || '';
        form.umkreis.value = p.get('umkreis') !== null ? p.get('umkreis') : '25';
        form.stunden.value = p.get('stunden') || '';
        form.bereich.value = p.get('bereich') || '';
        fStunden.checked   = p.get('nurStunden') === '1';
        fFach.checked      = p.get('meinFach') === '1';
        fGesehen.checked   = p.get('ohneGesehene') === '1';
        fNeuTage.value     = p.get('neuTage') || '';
    }

    /*  Der Ort aus dem Profil ist der Ausgangspunkt der Liste.
        Vorher blieb das Ortsfeld leer: Die Liste zeigte ganz
        Deutschland, die Ueberschrift behauptete aber "in Heilbronn",
        und Stellen hunderte Kilometer entfernt bekamen 100 %, weil
        ohne Ort keine Entfernung berechnet wird (Testlauf 10.10.2026).
        Ein Ort in der Adresszeile - auch ein leerer - hat Vorrang.  */
    function ortAusProfil() {
        if (!profil || !profil.suchregion) return;
        form.ort.value = profil.suchregion;
        var km = Number(profil.umkreis_km);
        if (!isNaN(km)) {
            var wert = km > 0 ? String(km) : '';
            if ([].some.call(form.umkreis.options, function (o) { return o.value === wert; })) {
                form.umkreis.value = wert;
            }
        }
    }

    function adresseSchreiben(f) {
        var p = new URLSearchParams();
        Object.keys(f).forEach(function (k) {
            if (k === 'art' && f[k] === 'werkstudent') return;   // Standard nicht anhaengen
            if (f[k] === true) { p.set(k, '1'); return; }
            //  Ort bewusst leer = "ganz Deutschland": in der Adresse festhalten,
            //  sonst setzt das Profil den Ort beim Neuladen wieder ein.
            if (k === 'ort' && f[k] === '' && profil && profil.suchregion) { p.set('ort', ''); return; }
            if (f[k] === false || f[k] === '' || f[k] == null) return;
            p.set(k, f[k]);
        });
        var neu = location.pathname + (p.toString() ? '?' + p : '');
        history.replaceState(null, '', neu);
        resetKn.hidden = !p.toString();
        ortUmschalterZeichnen();
    }

    /*  Ort leeren oder wieder einsetzen mit einem Klick (Jan, 06.11.2026):
        Vorher kam man nur mit Loeschen von Hand zu "ganz Deutschland",
        und "Filter zuruecksetzen" setzte den Profil-Ort sofort wieder ein.  */
    var ortKnopf = document.getElementById('ws-ort-umschalter');
    function ortUmschalterZeichnen() {
        if (!ortKnopf) return;
        var hat = !!form.ort.value.trim();
        var eigener = profil && profil.suchregion ? String(profil.suchregion) : '';
        form.umkreis.disabled = !hat;
        if (hat) {
            ortKnopf.textContent = 'Ort entfernen – ganz Deutschland';
            ortKnopf.hidden = false;
        } else if (eigener) {
            ortKnopf.textContent = 'Wieder nur ' + eigener + ' und Umgebung';
            ortKnopf.hidden = false;
        } else {
            ortKnopf.hidden = true;
        }
    }
    if (ortKnopf) {
        ortKnopf.addEventListener('click', function () {
            if (form.ort.value.trim()) form.ort.value = '';
            else ortAusProfil();
            ortUmschalterZeichnen();
            laden(false);
        });
    }

    /* ---------- Eine Karte ---------- */

    function karte(job) {
        var t = WSJobs.text;
        var tags = [];

        if (job.ort) tags.push('<li class="ws-tag">📍 ' + t(job.ort) + '</li>');

        var std = WSJobs.stundenText(job);
        if (std) {
            tags.push('<li class="ws-tag">⏱ ' + t(std) + '</li>');
        } else {
            //  Nicht "keine Angabe" stehen lassen, sondern sagen, was gilt.
            tags.push('<li class="ws-tag ws-tag-unklar" title="' + t(WSJobs.stundenLang()) + '">⏱ '
                + t(WSJobs.stundenKurz()) + '</li>');
        }

        var modell = WSJobs.modellName(job.arbeitsmodell);
        if (modell) tags.push('<li class="ws-tag">🏢 ' + t(modell) + '</li>');
        //  Seit 10.10.2026: Stundenlohn, wenn die Anzeige ihn nennt.
        if (job.lohn_text) tags.push('<li class="ws-tag">💶 ' + t(job.lohn_text) + ' pro Stunde</li>');
        if (job.kategorie) tags.push('<li class="ws-tag">' + t(WSJobs.bereichName(job.kategorie)) + '</li>');

        var alter = WSJobs.tageSeit(job.veroeffentlicht_am);
        if (alter !== null && alter <= 3) tags.push('<li class="ws-tag ws-tag-neu">neu</li>');

        /*  Hat die Anzeige einen bekannten Mangel, steht das dran.
            In der Liste reicht der folgenreichste; die uebrigen
            stehen auf der Stellenseite.  */
        var maengel = WSJobs.maengelListe(job);
        if (maengel.length) {
            tags.push('<li class="ws-tag ws-tag-unklar" title="'
                + t(WSJobs.mangelText(maengel[0])) + '">⚠ ' + t(maengel[0])
                + (maengel.length > 1 ? ' +' + (maengel.length - 1) : '') + '</li>');
        }

        var passungHtml = profil ? WSJobs.passungBlock(job._passung, true) : '';

        var merkHtml = '';
        if (nutzerId) {
            var an = !!gemerkt[job.id];
            merkHtml = '<button class="ws-merk" type="button" data-merk="' + t(job.id) + '"' +
                       ' aria-pressed="' + (an ? 'true' : 'false') + '"' +
                       ' aria-label="' + (an ? 'Nicht mehr merken' : 'Stelle merken') + '"' +
                       ' title="' + (an ? 'Nicht mehr merken' : 'Stelle merken') + '">' +
                       (an ? '★' : '☆') + '</button>';
        }

        var datum = WSJobs.datumText(job.veroeffentlicht_am);

        return '<article class="ws-job">' +
            '<div>' +
                '<h3><a href="stelle.html?id=' + t(job.id) + '">' + t(job.titel) + '</a></h3>' +
                '<p class="ws-job-firma">' +
                    (job.arbeitgeber ? '<strong>' + t(job.arbeitgeber) + '</strong>' : 'Arbeitgeber nicht genannt') +
                '</p>' +
                '<ul class="ws-job-tags">' + tags.join('') + '</ul>' +
                passungHtml +
            '</div>' +
            '<div class="ws-job-seite">' +
                merkHtml +
                (datum ? '<span class="ws-job-datum">' + t(datum) + '</span>' : '') +
            '</div>' +
        '</article>';
    }

    /* ---------- Vorgeschmack fuer Nicht-Angemeldete ----------

       Wichtig: Das sind erfundene Beispiele, keine echten Stellen.
       Sie sind deshalb an jeder Karte als Beispiel gekennzeichnet
       und nennen keine echten Arbeitgeber. Alles andere waere
       unfair gegenueber jemandem, der gerade Arbeit sucht. */

    var BEISPIELE = [
        {
            titel: 'Werkstudent Softwareentwicklung',
            firma: 'Ein mittelständisches IT-Unternehmen',
            tags: ['📍 Heilbronn', '⏱ 15 h/Woche', '🏢 Hybrid', 'Softwareentwicklung'],
            prozent: 100, wort: 'passt sehr gut',
            passung: 'Heilbronn · 15 h passen in deine Woche · Softwareentwicklung'
        },
        {
            titel: 'Werkstudent Online-Marketing',
            firma: 'Eine Agentur aus der Region',
            tags: ['📍 Stuttgart', '⏱ 12 h/Woche', '🏢 Remote', 'Marketing'],
            prozent: 72, wort: 'passt gut',
            passung: '12 h passen in deine Woche · Marketing · Remote'
        },
        {
            titel: 'Werkstudent Controlling',
            firma: 'Ein Industrieunternehmen',
            tags: ['📍 Heilbronn', '⏱ ohne Angabe · beim Bewerben erfragen', '🏢 Vor Ort', 'Finanzen und Controlling'],
            prozent: 55, wort: 'passt teilweise',
            passung: 'Heilbronn · Finanzen und Controlling'
        }
    ];

    function beispielKarte(b) {
        var t = WSJobs.text;
        return '<article class="ws-job ws-job-beispiel">' +
            '<div>' +
                '<span class="ws-beispiel-marke">Beispiel</span>' +
                '<h3>' + t(b.titel) + '</h3>' +
                '<p class="ws-job-firma">' + t(b.firma) + '</p>' +
                '<ul class="ws-job-tags">' +
                    b.tags.map(function (x) { return '<li class="ws-tag">' + t(x) + '</li>'; }).join('') +
                '</ul>' +
                '<div class="ws-passung"><div class="ws-passung-kopf">' +
                    '<span class="ws-passung-zahl">' + t(b.prozent) + ' %</span>' +
                    '<span class="ws-passung-wort">' + t(b.wort) + '</span></div>' +
                    '<div class="ws-balken"><span style="width:' + t(b.prozent) + '%"></span></div>' +
                    '<p class="ws-passung-gruende">' + t(b.passung) + '</p></div>' +
            '</div>' +
            '<div class="ws-job-seite">' +
                '<span class="ws-merk" aria-hidden="true">☆</span>' +
            '</div>' +
        '</article>';
    }

    function vorgeschmack(angemeldet) {
        if (leiste) leiste.hidden = true;
        if (metaBox) metaBox.hidden = true;
        mehrBox.hidden = true;
        hinweis.hidden = true;

        liste.innerHTML =
            '<div class="ws-vorschau">' +
                '<p class="ws-eyebrow">So sieht es drinnen aus</p>' +
                '<h2>Die Stellen liegen hinter der Anmeldung.</h2>' +
                '<p class="ws-vorschau-text">' +
                    'Werkstudia zeigt dir nicht einfach eine Liste. Es sortiert sie nach deinem ' +
                    'Studiengang, deinen Stunden und deinem Ort – und schreibt bei jeder Stelle dazu, ' +
                    'warum sie oben steht. Damit du nicht raten musst, ob sich das Lesen lohnt.' +
                '</p>' +
                '<div class="ws-hero-actions">' +
                    (angemeldet
                        ? '<a class="ws-btn ws-btn-primary" href="stellen.html">Zu deinen echten Stellen</a>' +
                          '<a class="ws-btn ws-btn-quiet" href="app.html">Zu deinem Bereich</a>'
                        : '<a class="ws-btn ws-btn-primary" href="/warteliste">Auf die Warteliste</a>' +
                          '<a class="ws-btn ws-btn-quiet" href="login.html?weiter=stellen.html">Ich habe schon einen Zugang</a>') +
                '</div>' +
                '<p class="ws-vorschau-fuss">' +
                    (angemeldet
                        ? 'Du bist angemeldet – das hier ist die Ansicht, die ein Besucher ohne Zugang sieht.'
                        : (window.WSStart && WSStart.phase() === 'einlass'
                            ? 'Werkstudia startet am 1. Februar 2027 für alle. Die Warteliste ist schon drin: eintragen, Adresse bestätigen, gleich Zugang anlegen.'
                            : 'Werkstudia startet am 1. Februar 2027. Auf der Warteliste bist du ab dem 25. Januar drin und bekommst genau eine Nachricht: wenn es losgeht.')) +
                '</p>' +
            '</div>' +

            '<p class="ws-beispiel-hinweis">' +
                'Die folgenden drei Karten sind <strong>erfundene Beispiele</strong>, keine echten ' +
                'Ausschreibungen. Sie zeigen nur, wie eine Stelle bei Werkstudia aussieht.' +
            '</p>' +

            '<div class="ws-beispiel-stapel">' +
                BEISPIELE.map(beispielKarte).join('') +
            '</div>';
    }

    /* ---------- Leere Zustaende ----------
       Eine weiße Seite erklaert nichts. Diese hier schon. */

    function leer(gefiltert) {
        if (gefiltert) {
            return '<div class="ws-empty">' +
                '<div class="ws-empty-icon">🔍</div>' +
                '<h3>Dazu haben wir gerade nichts</h3>' +
                '<p>Deine Filter sind zusammen ziemlich eng. Nimm einen davon heraus – ' +
                'am ehesten den Ort, dort ist der Unterschied meistens am größten.</p>' +
                '<div class="ws-hero-actions">' +
                    '<button class="ws-btn ws-btn-primary" type="button" data-reset>Filter zurücksetzen</button>' +
                '</div></div>';
        }
        return '<div class="ws-empty">' +
            '<div class="ws-empty-icon">🌱</div>' +
            '<h3>Hier ist noch nichts</h3>' +
            '<p>Werkstudia füllt seine Stellenliste gerade zum ersten Mal. ' +
            'Sobald die ersten Stellen drin sind, stehen sie hier – sortiert nach dir.</p>' +
            '<div class="ws-hero-actions">' +
                '<a class="ws-btn ws-btn-primary" href="app.html">Zu deinem Bereich</a>' +
                '<a class="ws-btn ws-btn-quiet" href="onboarding.html">Profil bearbeiten</a>' +
            '</div></div>';
    }

    function fehler(text) {
        return '<div class="ws-empty">' +
            '<div class="ws-empty-icon">⚠️</div>' +
            '<h3>Kurzer Aussetzer</h3>' +
            '<p>' + WSJobs.text(text) + ' Lade die Seite in einem Moment noch einmal.</p>' +
        '</div>';
    }

    /* ---------- Zeichnen ---------- */

    function zeichnen(gefiltert) {
        if (!geladen.length) {
            liste.innerHTML = leer(gefiltert);
            var fl = filterLesen();
            anzahlEl.innerHTML = 'Keine Stellen gefunden' +
                (fl.ort && fl.umkreis && !umkreisAktiv
                    ? ' <span>· „' + t(fl.ort) + '“ kennen wir noch nicht, deshalb ohne Umkreis gesucht</span>'
                    : '');
            mehrBox.hidden = true;
            return;
        }

        liste.innerHTML = geladen.map(karte).join('');
        //  Ausblenden und „neu für dich“ (funktionen.js, 15.11.2026)
        WSEreignis('ws:stellen', { detail: { stellen: geladen, liste: liste } });

        //  Diese Stellen standen gerade vor jemandem.
        WSJobs.gesehen(geladen.map(function (x) { return x.id; }));

        var sortiert = profil && geladen.some(function (j) { return j._passung && j._passung.prozent !== null; });
        var f = filterLesen();
        anzahlEl.innerHTML = '<b>' + gesamt + '</b> ' + (gesamt === 1 ? 'Stelle' : 'Stellen') +
            (umkreisAktiv && f.ort && f.umkreis
                ? ' <span>· im Umkreis von ' + t(f.umkreis) + ' km um ' + t(f.ort) + '</span>'
                : '') +
            (sortiert ? ' <span>· für dich sortiert</span>' : '');

        /*  Zwei Filter zeigen bewusst mehr, als ihr Name verspricht -
            weil sonst lautlos ein grosser Teil des Bestands wegfiele.
            Beides gehoert dazugesagt, sonst wirkt die Liste willkuerlich
            und der Nutzer haelt uns fuer schlechter bestueckt, als wir
            sind.  */
        if (hinweisEl) {
            var hinweise = [];

            //  Stundenbudget: Wo der Arbeitgeber keine Stundenzahl
            //  nennt, gilt in der Vorlesungszeit ohnehin die
            //  gesetzliche Grenze. Solche Stellen auszublenden waere
            //  sachlich falsch.
            if (f.stunden && !f.nurStunden) {
                hinweise.push('Enthält auch Stellen, bei denen der Arbeitgeber keine '
                    + 'Stundenzahl nennt. Für die gilt in der Vorlesungszeit ohnehin die '
                    + 'gesetzliche Grenze von 20 Stunden pro Woche.');
            }

            //  Fachfilter: Die meisten Anzeigen schreiben gar keinen
            //  Studiengang vor. Sie wegzulassen hiesse, dem Nutzer den
            //  groessten Teil des Bestands vorzuenthalten - und zwar
            //  ausgerechnet dann, wenn er fuer den Filter bezahlt hat.
            if (f.meinFach) {
                hinweise.push('Enthält auch Stellen, bei denen der Arbeitgeber keinen '
                    + 'Studiengang nennt. Ausgeblendet ist nur, was ausdrücklich ein '
                    + 'anderes Fach verlangt.');
            }

            if (hinweise.length) {
                hinweisEl.innerHTML = hinweise.map(function (h) {
                    return '<span>' + h + '</span>';
                }).join('');
                hinweisEl.hidden = false;
            } else {
                hinweisEl.innerHTML = '';
                hinweisEl.hidden = true;
            }
        }

        if (kopfLage && profil) {
            kopfLage.textContent = gesamt + (gesamt === 1 ? ' Stelle' : ' Stellen')
                + (art === 'hilfskraft' ? ' als studentische Hilfskraft' : '')
                + ' · sortiert nach ' + profil.studiengang
                + (filterLesen().ort ? ' in ' + filterLesen().ort : ' · ganz Deutschland');
        }

        mehrBox.hidden = geladen.length >= gesamt;
    }

    /* ---------- Laden ---------- */

    async function laden(anhaengen) {
        if (laeuft || !nutzerId) return;
        laeuft = true;

        var f = filterLesen();
        adresseSchreiben(f);

        var von = anhaengen ? geladen.length : 0;
        if (!anhaengen) {
            liste.innerHTML = '<div class="ws-skel"></div><div class="ws-skel"></div><div class="ws-skel"></div>';
            anzahlEl.textContent = 'Stellen werden geladen …';
            mehrBox.hidden = true;
        } else {
            mehrKnpf.disabled = true;
            mehrKnpf.textContent = 'Wird geladen …';
        }

        try {
            var res = await WSJobs.laden(f, von, von + PRO_SEITE - 1);
            if (res.pro !== istPro) { istPro = res.pro; proLeisteZeichnen(); proLageSchreiben(); suchmerkZeichnen(); }

            res.stellen.forEach(function (j) { j._passung = WSJobs.passung(j, profil); });

            geladen = anhaengen ? geladen.concat(res.stellen) : res.stellen;
            gesamt  = res.gesamt;
            umkreisAktiv = res.umkreisAktiv;

            // Die passendsten nach oben, der Rest bleibt nach Datum
            if (profil) {
                geladen.sort(function (a, b) {
                    var d = b._passung.rang - a._passung.rang;
                    if (d !== 0) return d;
                    return String(b.veroeffentlicht_am || '').localeCompare(String(a.veroeffentlicht_am || ''));
                });
            }

            zeichnen(!!(f.suche || f.ort || f.stunden || f.bereich));

        } catch (e) {
            liste.innerHTML = fehler(e.message || 'Die Stellen sind gerade nicht erreichbar.');
            anzahlEl.textContent = '';
        } finally {
            mehrKnpf.disabled = false;
            mehrKnpf.textContent = 'Weitere Stellen laden';
            laeuft = false;
        }
    }

    /* ---------- Merken ---------- */

    liste.addEventListener('click', async function (e) {
        var reset = e.target.closest('[data-reset]');
        if (reset) { form.reset(); laden(false); return; }

        var knopf = e.target.closest('[data-merk]');
        if (!knopf || !nutzerId) return;

        e.preventDefault();
        var id = knopf.getAttribute('data-merk');
        var an = knopf.getAttribute('aria-pressed') === 'true';

        // Sofort umschalten, damit sich der Klick nicht traege anfuehlt
        knopf.setAttribute('aria-pressed', an ? 'false' : 'true');
        knopf.textContent = an ? '☆' : '★';

        try {
            if (an) {
                await WSJobs.entmerken(nutzerId, id);
                delete gemerkt[id];
                WSJobs.flash('Aus deiner Merkliste entfernt');
            } else {
                await WSJobs.merken(nutzerId, id);
                gemerkt[id] = true;

                /*  Ohne Pro sagen wir gleich dazu, wie viel Platz noch
                    ist. Besser jetzt als beim vierten Klick ueberrascht
                    zu werden. */
                if (istPro) {
                    WSJobs.flash('Gemerkt – du findest die Stelle in deinem Bereich wieder');
                } else {
                    var frei = 3 - Object.keys(gemerkt).length;
                    WSJobs.flash(frei > 0
                        ? 'Gemerkt – noch ' + frei + ' von 3 frei'
                        : 'Gemerkt – deine drei Plätze sind belegt. Mit Pro sind es beliebig viele.');
                }
            }
        } catch (err) {
            knopf.setAttribute('aria-pressed', an ? 'true' : 'false');
            knopf.textContent = an ? '★' : '☆';

            /*  Volle Merkliste ist kein Fehler. Wir sagen, was los ist,
                und was man tun kann - ohne den Nutzer zu beschimpfen. */
            if (err && err.merklisteVoll) {
                if (window.WSKonto && WSKonto.proHinweis) {
                    //  Seit 02.11.2026 eine eigene Karte (hinweise.js), sonst wie bisher.
                    if (window.WSHinweise && WSHinweise.merklisteVoll) WSHinweise.merklisteVoll();
                    else WSKonto.proHinweis('Mehr als drei Stellen zu merken');
                } else {
                    WSJobs.flash('Free merkt sich drei Stellen. Mit Pro sind es beliebig viele.');
                }
                return;
            }
            WSJobs.flash('Das hat nicht geklappt. Versuch es nochmal.');
        }
    });

    /* ---------- Bedienung ---------- */

    var tippTimer = null;

    form.addEventListener('submit', function (e) { e.preventDefault(); laden(false); });

    form.addEventListener('input', function (e) {
        if (e.target === form.ort) ortUmschalterZeichnen();
        if (e.target.tagName === 'SELECT') { laden(false); return; }
        clearTimeout(tippTimer);
        tippTimer = setTimeout(function () { laden(false); }, 420);
    });

    resetKn.addEventListener('click', function () { form.reset(); ortAusProfil(); ortUmschalterZeichnen(); laden(false); });
    mehrKnpf.addEventListener('click', function () { laden(true); });

    if (artwahl) {
        artwahl.addEventListener('click', function (e) {
            var k = e.target.closest('[data-art]');
            if (!k) return;
            art = k.getAttribute('data-art');
            artZeichnen();
            laden(false);
        });
    }

    function artZeichnen() {
        if (!artwahl) return;
        artwahl.querySelectorAll('[data-art]').forEach(function (k) {
            k.setAttribute('aria-pressed', k.getAttribute('data-art') === art ? 'true' : 'false');
        });
        if (artHinw) artHinw.hidden = (art !== 'hilfskraft');
    }

    /* ---------- Start ---------- */

    /* ---------- Die Pro-Filter ----------
       Sie stehen auch fuer Free-Nutzer da, nur verschlossen. Wer
       nicht sieht, was er verpasst, kann sich auch nicht dafuer
       entscheiden - und verstecken waere unehrlich. */

    function proLeisteZeichnen() {
        if (!proBox) return;
        proBox.hidden = false;
        proBox.classList.toggle('ws-gesperrt', !istPro);

        if (profil && profil.studiengang) {
            fFachText.textContent = 'Passt zu ' + profil.studiengang;
        }

        [fStunden, fFach, fGesehen, fNeuTage].forEach(function (el) {
            el.disabled = !istPro;
        });

        proSperre.hidden = istPro;
        if (!istPro) proLage.textContent = 'Vier Filter speziell für Werkstudenten';
    }

    /*  Wie viele Filter sind gerade an? Das steht neben "Pro", damit
        man auf einen Blick sieht, dass die Liste eingeengt ist. */
    function proLageSchreiben() {
        if (!istPro || !proLage) return;
        var n = (fStunden.checked ? 1 : 0) + (fFach.checked ? 1 : 0)
              + (fGesehen.checked ? 1 : 0) + (fNeuTage.value ? 1 : 0);
        proLage.textContent = n === 0 ? 'aus'
            : (n === 1 ? '1 Filter aktiv' : n + ' Filter aktiv');
    }

    if (proBox) {
        proBox.addEventListener('change', function () {
            if (!istPro) return;
            proLageSchreiben();
            laden(false);
        });
    }

    if (proSperre) {
        proSperre.addEventListener('click', function () {
            if (window.WSKonto && WSKonto.proHinweis) {
                WSKonto.proHinweis('Diese vier Filter');
            } else {
                location.href = 'pro.html';
            }
        });
    }

    /* ---------- Diese Suche speichern ----------
       Free darf genau eine Suche behalten und mit einem Klick wieder
       aufrufen. Pro darf beliebig viele behalten und bekommt zusaetzlich
       taeglich Bescheid, sobald neue Stellen dazu passen. Der Knopf steht
       fuer beide da - was Pro zusaetzlich kann, sagen wir offen, statt es
       zu verstecken. */

    var merkBox   = document.getElementById('ws-suchmerk');
    var merkKnopf = document.getElementById('ws-suchmerk-knopf');
    var merkVor   = document.getElementById('ws-suchmerk-vor');
    var merkForm  = document.getElementById('ws-suchmerk-form');
    var merkName  = document.getElementById('ws-suchmerk-name');
    var merkOk    = document.getElementById('ws-suchmerk-ok');
    var merkAb    = document.getElementById('ws-suchmerk-ab');
    var merkErsetzen = null;   // id der einen Free-Suche, wenn ersetzt werden soll

    /*  Ein Vorschlag fuer den Namen, damit niemand vor einem leeren
        Feld sitzt. Er beschreibt genau das, was gerade eingestellt ist. */
    function merkVorschlag() {
        var f = filterLesen();
        var teile = [];

        if (f.suche)   teile.push(f.suche);
        if (f.bereich) teile.push(f.bereich);
        if (!teile.length) {
            teile.push(f.art === 'hilfskraft' ? 'Studentische Hilfskraft' : 'Werkstudentenstellen');
        }

        var name = teile.join(' · ');
        if (f.ort) {
            name += ' in ' + f.ort;
            if (f.umkreis) name += ' +' + f.umkreis + ' km';
        }
        if (f.stunden) name += ', ' + f.stunden + ' h';

        return name.length > 60 ? name.slice(0, 60).trim() : name;
    }

    function saubereSchrift(x) {
        var d = document.createElement('div');
        d.textContent = x == null ? '' : String(x);
        return d.innerHTML;
    }

    function suchmerkZeichnen() {
        if (!merkBox) return;
        if (!nutzerId) { merkBox.hidden = true; return; }
        merkBox.hidden = false;
        merkVor.textContent = istPro
            ? 'Wir melden dir täglich, wenn etwas Neues dazu passt.'
            : 'Free behält eine Suche. Mit Pro sind es beliebig viele – mit täglicher Meldung.';
    }

    function merkFormZeigen(an) {
        if (!merkForm) return;
        merkForm.hidden = !an;
        merkKnopf.hidden = an;
        merkErsetzen = null;
        merkOk.textContent = 'Speichern';
        if (an) {
            merkName.value = merkVorschlag();
            merkName.focus();
            merkName.select();
        } else {
            suchmerkZeichnen();
        }
    }

    if (merkKnopf) {
        merkKnopf.addEventListener('click', function () { merkFormZeigen(true); });
    }
    if (merkAb) {
        merkAb.addEventListener('click', function () { merkFormZeigen(false); });
    }
    if (merkName) {
        merkName.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') { e.preventDefault(); merkFormZeigen(false); }
        });
    }

    if (merkForm) {
        merkForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            var name = merkName.value.trim();
            if (!name) { merkName.focus(); return; }

            merkOk.disabled = true;
            merkOk.textContent = 'Wird gespeichert …';

            try {
                var f = filterLesen();
                var res = await WS.db().rpc('suche_wache_speichern', {
                    p_name:            name,
                    p_art:             f.art,
                    p_suche:           f.suche || null,
                    p_ort:             f.ort || null,
                    p_umkreis:         f.umkreis ? Number(f.umkreis) : null,
                    p_bereich:         f.bereich || null,
                    p_stunden:         f.stunden ? Number(f.stunden) : null,
                    p_nur_mit_stunden: !!f.nurStunden,
                    p_nur_mein_fach:   !!f.meinFach,
                    p_id:              merkErsetzen
                });
                if (res && res.error) throw res.error;

                var a = res && res.data ? res.data : {};

                if (a.ok) {
                    merkFormZeigen(false);
                    WSJobs.flash(a.alarm
                        ? 'Suche gespeichert – du bekommst täglich Bescheid, sobald etwas Neues passt.'
                        : 'Suche gespeichert – du findest sie in deinem Profil wieder.');
                    return;
                }

                /*  Die volle Free-Grenze ist kein Fehler, sondern ein
                    Angebot. Deshalb der ruhige Pro-Hinweis statt einer
                    roten Meldung. */
                if (a.grund === 'free_grenze') {
                    /*  Sackgasse vermeiden: Wer schon eine Suche hat, will
                        sie meistens einfach durch die neue ersetzen. Das
                        bieten wir hier an - der Weg zu Pro steht daneben,
                        nicht davor. */
                    var alte = null;
                    try {
                        var liste = await WS.db().rpc('meine_suche_wachen');
                        var wachen = liste && liste.data ? (liste.data.suchen || []) : [];
                        alte = wachen.length ? wachen[0] : null;
                    } catch (e2) { alte = null; }

                    if (alte) {
                        merkErsetzen = alte.id;
                        merkOk.textContent = 'Ersetzen';
                        merkVor.innerHTML =
                            'Du hast schon <strong>' + saubereSchrift(alte.name) + '</strong> gespeichert. ' +
                            'Free behält eine Suche – soll die neue sie ersetzen? ' +
                            '<a href="pro.html">Mit Pro sind es beliebig viele.</a>';
                        merkName.focus();
                        return;
                    }

                    merkFormZeigen(false);
                    if (window.WSKonto && WSKonto.proHinweis) {
                        WSKonto.proHinweis('Mehr als eine Suche zu speichern');
                    } else {
                        WSJobs.flash(a.text || 'Free behält eine gespeicherte Suche.');
                    }
                    return;
                }

                WSJobs.flash(a.grund || 'Das hat gerade nicht geklappt.');

            } catch (err) {
                WSJobs.flash('Das hat gerade nicht geklappt. Versuch es nochmal.');
            } finally {
                merkOk.disabled = false;
                //  Die Beschriftung richtet sich danach, was der naechste
                //  Klick tut - nicht danach, was er vorher tat.
                merkOk.textContent = merkErsetzen ? 'Ersetzen' : 'Speichern';
            }
        });
    }

    //  Gastansicht oder Besuchersicht? Dann bleibt die Seite die
    //  Besucher-Fassung, auch fuer Angemeldete (siehe unten).
    function vorabGast() {
        try {
            if (new URLSearchParams(location.search).get('ansicht') === 'gast') return true;
        } catch (e) { /* weiter */ }
        return !!(window.WS && WS.besuchersicht && WS.besuchersicht());
    }

    (async function start() {
        filterAusAdresse();

        try {
            var u = window.WS ? await WS.nutzer() : null;
            if (u) {
                nutzerId = u.id;
                //  Sofort in den Arbeitsbereich umschalten, nicht erst nach
                //  Profil, Unterlagen und Merkliste - sonst sieht man kurz
                //  die Besucher-Fassung (Jan, 04.11.2026, vorab-app.js).
                if (!vorabGast()) {
                    document.body.classList.add('ws-angemeldet');
                    if (window.WSKonto) WSKonto.leiste('stellen', 0);
                }
                profil = await WS.profilLaden();
                await WSJobs.unterlagenLaden();
                var ids = await WSJobs.gemerkteIds();
                ids.forEach(function (id) { gemerkt[id] = true; });
            }
        } catch (e) { /* nicht angemeldet ist kein Fehler */ }

        /*  Gastansicht: Wer aus dem oeffentlichen Menue auf "Stellen"
            geht, soll die Seite sehen, die auch ein Fremder sieht -
            selbst wenn er angemeldet ist. Sonst landet man beim
            Herzeigen der Seite sofort im eigenen Arbeitsbereich.
            Der Weg zur echten Liste steht als Zeile darunter.  */
        var gast = false;
        try { gast = new URLSearchParams(location.search).get('ansicht') === 'gast'; }
        catch (e) { gast = false; }

        //  Besuchersicht der Startseite (19.10.2026): dann ganz ohne
        //  den Hinweis "Du bist angemeldet" - so, wie ein Fremder die
        //  Seite sieht.
        var besucher = !!(window.WS && WS.besuchersicht && WS.besuchersicht());

        if (!nutzerId || gast || besucher) {
            document.documentElement.classList.remove('ws-vorab-app');
            document.body.classList.remove('ws-angemeldet');
            if (artwahl) artwahl.hidden = true;
            vorgeschmack(nutzerId && gast && !besucher);
            return;
        }

        // Angemeldet ist die Seite Teil des Arbeitsbereichs
        document.body.classList.add('ws-angemeldet');
        if (window.WSKonto) {
            var z = await WSKonto.zahlen();
            WSKonto.leiste('stellen', z ? z.faellig : 0);
            WSKonto.erklaerung('#ws-hilfe-art, [data-hilfe-art]', 'ws-dialog-art');
        }
        artZeichnen();
        proLeisteZeichnen();
        suchmerkZeichnen();

        if (!profil || !profil.onboarding_fertig) {
            hinwText.textContent =
                'Beantworte kurz drei Fragen zu deinem Studium – danach sortiert Werkstudia diese Liste nach dir.';
            hinwKnpf.textContent = 'Profil vervollständigen';
            hinwKnpf.href = 'onboarding.html';
            hinweis.hidden = false;
        }

        /*  Ob jemand Pro hat, muss VOR dem ersten Laden feststehen.
            Sonst schickt die Seite die Pro-Filter aus der Adresszeile
            beim ersten Mal nicht mit, schreibt die Adresse ohne sie
            neu - und die Haekchen stehen da, ohne zu wirken.  */
        try {
            var proRes = await WS.db().rpc('ist_pro');
            if (!proRes.error && proRes.data === true) {
                istPro = true;
                proLeisteZeichnen(); proLageSchreiben(); suchmerkZeichnen();
            }
        } catch (e) { /* dann klaert es die erste Antwort der Datenbank */ }

        if (!new URLSearchParams(location.search).has('ort')) ortAusProfil();
        ortUmschalterZeichnen();

        laden(false);
    })();

})();
