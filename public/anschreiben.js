/* ============================================================
   Werkstudia · Anschreiben erstellen
   ------------------------------------------------------------
   Fuenf Fragen, daraus ein Brief nach DIN 5008. Wichtig: der Text
   besteht aus SEINEN Saetzen. Wir bauen nur den Rahmen - Absender,
   Empfaenger, Datum, Betreff, Anrede, Gruss. Bausteintexte merkt
   jeder Personaler beim dritten Anschreiben.

   Danach kann er den fertigen Text noch einmal von Hand aendern.
   Ab dann gilt seine Fassung, nicht unsere.
   ============================================================ */

(function () {

    var form    = document.getElementById('ws-form');
    var vorEl   = document.getElementById('ws-vorschau');
    var lageEl  = document.getElementById('ws-lage');
    var standEl = document.getElementById('ws-gespeichert');
    var listeEl = document.getElementById('ws-liste');
    if (!form) return;

    var t = WSKonto.text;

    var FRAGEN = ['warum_stelle', 'was_gemacht', 'was_kannst', 'warum_firma', 'ab_wann'];

    var brief = null;      // der gerade offene Brief
    var alle  = [];        // alle Briefe des Nutzers
    var lebenslauf = null; // fuer den Absenderblock
    var speicherUhr = null;

    function leer() {
        return {
            id: null, job_id: null, stelle_titel: '', firma: '', ansprechpartner: '',
            firma_strasse: '', firma_ort: '', antworten: {}, inhalt: null,
            vorlage: 'klassisch'
        };
    }

    /* ---------- Der Brief ---------- */

    function absender() {
        var l = lebenslauf || {};
        var name = [l.vorname, l.nachname].filter(Boolean).join(' ');
        return {
            name: name,
            zeilen: [
                l.strasse,
                [l.plz, l.ort].filter(Boolean).join(' '),
                l.email,
                l.telefon
            ].filter(Boolean)
        };
    }

    function anrede() {
        var p = (brief.ansprechpartner || '').trim();
        if (!p) return 'Sehr geehrte Damen und Herren,';
        if (/^frau\b/i.test(p))  return 'Sehr geehrte ' + p + ',';
        if (/^herr\b/i.test(p))  return 'Sehr geehrter ' + p + ',';
        return 'Sehr geehrte(r) ' + p + ',';
    }

    function betreff() {
        return brief.stelle_titel
            ? 'Bewerbung als ' + brief.stelle_titel
            : 'Bewerbung als Werkstudent';
    }

    /*  Der Textkoerper. Jeder Absatz ist eine Antwort des Nutzers -
        unveraendert. Zusammengefasst werden nur die beiden Fragen,
        die inhaltlich zusammengehoeren. */
    function absaetze() {
        var a = brief.antworten || {};
        var teile = [];

        if (a.warum_stelle) teile.push(a.warum_stelle.trim());

        var mitte = [a.was_gemacht, a.was_kannst]
            .map(function (x) { return (x || '').trim(); })
            .filter(Boolean);
        if (mitte.length) teile.push(mitte.join(' '));

        if (a.warum_firma) teile.push(a.warum_firma.trim());
        if (a.ab_wann)     teile.push(a.ab_wann.trim());

        return teile;
    }

    /*  Der reine Text - das, was der Nutzer spaeter bearbeiten
        kann, und was beim Kopieren herauskommt. */
    function textFassung() {
        return absaetze().join('\n\n');
    }

    function heuteDe() {
        return new Date().toLocaleDateString('de-DE',
            { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    function vorschau() {
        //  Die Vorlage bei jedem Zeichnen mitziehen: der Brief kann
        //  ueber die Liste gewechselt worden sein, und dann muss die
        //  Auswahl oben zum Blatt darunter passen.
        if (brief && typeof vorlageSetzen === 'function') vorlageSetzen(brief.vorlage, false);

        var abs = absender();
        var inhalt = (brief.inhalt !== null && brief.inhalt !== undefined)
            ? brief.inhalt
            : textFassung();

        if (!abs.name && !brief.firma && !inhalt) {
            vorEl.innerHTML = '<div class="ws-blatt-leer">' +
                '<p><strong>Hier entsteht dein Anschreiben.</strong></p>' +
                '<p>Wähle links die Stelle und beantworte die fünf Fragen. ' +
                'Was du schreibst, steht sofort hier.</p>' +
                (!abs.name
                    ? '<p class="ws-blatt-warnung">Dein Absender ist noch leer. ' +
                      'Er kommt aus deinem <a href="lebenslauf.html">Lebenslauf</a> – ' +
                      'trag ihn dort einmal ein, dann steht er in jedem Anschreiben.</p>'
                    : '') +
                '</div>';
            return;
        }

        var empfaenger = [
            brief.firma,
            brief.ansprechpartner,
            brief.firma_strasse,
            brief.firma_ort
        ].filter(Boolean);

        vorEl.innerHTML =
            '<div class="ws-brief-absender">' +
                (abs.name ? '<strong>' + t(abs.name) + '</strong>' : '') +
                abs.zeilen.map(function (z) { return '<span>' + t(z) + '</span>'; }).join('') +
            '</div>' +

            '<div class="ws-brief-empfaenger">' +
                (empfaenger.length
                    ? empfaenger.map(function (z) { return '<span>' + t(z) + '</span>'; }).join('')
                    : '<span class="ws-blatt-weg">Empfänger noch offen</span>') +
            '</div>' +

            '<p class="ws-brief-datum">' + t([lebenslauf && lebenslauf.ort, heuteDe()]
                .filter(Boolean).join(', ')) + '</p>' +

            '<p class="ws-brief-betreff">' + t(betreff()) + '</p>' +

            '<p class="ws-brief-anrede">' + t(anrede()) + '</p>' +

            (inhalt
                ? '<div class="ws-brief-text">' +
                    inhalt.split(/\n{2,}/).map(function (p) {
                        return '<p>' + t(p).replace(/\n/g, '<br>') + '</p>';
                    }).join('') +
                  '</div>'
                : '<p class="ws-blatt-weg">Sobald du die Fragen beantwortest, steht der Text hier.</p>') +

            '<p class="ws-brief-gruss">Mit freundlichen Grüßen</p>' +
            '<p class="ws-brief-name">' + t(abs.name || 'Dein Name') + '</p>' +

            '<div class="ws-brief-anlage">Anlagen: Lebenslauf</div>';
    }

    /* ---------- Bearbeiten ---------- */

    function bearbeitenAn() {
        var inhalt = (brief.inhalt !== null && brief.inhalt !== undefined)
            ? brief.inhalt : textFassung();

        vorEl.innerHTML = '<div class="ws-brief-bearbeiten">' +
            '<p class="ws-eyebrow">Deine Fassung</p>' +
            '<p class="ws-brief-hinweis">Ab jetzt gilt, was hier steht. Absätze trennst du ' +
            'mit einer Leerzeile. Absender, Betreff, Anrede und Gruß bleiben automatisch.</p>' +
            '<textarea id="ws-brieftext" rows="18">' + t(inhalt) + '</textarea>' +
            '<div class="ws-brief-knoepfe">' +
                '<button class="ws-btn ws-btn-primary" type="button" data-fertig>Übernehmen</button>' +
                '<button class="ws-btn ws-btn-quiet" type="button" data-zurueck>Automatischen Text wiederherstellen</button>' +
            '</div>' +
        '</div>';

        document.getElementById('ws-brieftext').focus();
    }

    vorEl.addEventListener('click', function (ev) {
        if (ev.target.closest('[data-fertig]')) {
            brief.inhalt = document.getElementById('ws-brieftext').value;
            vorschau();
            merken();
            return;
        }
        if (ev.target.closest('[data-zurueck]')) {
            brief.inhalt = null;
            vorschau();
            merken();
        }
    });

    /* ---------- Speichern ---------- */

    function stand(text, art) {
        standEl.textContent = text;
        standEl.className = 'ws-gespeichert' + (art ? ' ws-gespeichert-' + art : '');
    }

    async function speichern() {
        var c = WS.db();
        var u = await WS.nutzer();
        if (!c || !u) return;

        var zeile = {
            profil_id: u.id,
            job_id: brief.job_id || null,
            stelle_titel: brief.stelle_titel || null,
            firma: brief.firma || null,
            ansprechpartner: brief.ansprechpartner || null,
            firma_strasse: brief.firma_strasse || null,
            firma_ort: brief.firma_ort || null,
            antworten: brief.antworten || {},
            inhalt: brief.inhalt,
            vorlage: brief.vorlage || 'klassisch'
        };
        if (brief.id) zeile.id = brief.id;

        var res = await c.from('anschreiben').upsert(zeile).select('id').maybeSingle();

        if (res.error) { stand('Nicht gespeichert – wir versuchen es weiter', 'fehler'); return; }
        if (res.data && res.data.id) brief.id = res.data.id;

        stand('Gespeichert um ' + new Date().toLocaleTimeString('de-DE',
              { hour: '2-digit', minute: '2-digit' }), 'ok');
    }

    function merken() {
        stand('Wird gespeichert …');
        clearTimeout(speicherUhr);
        speicherUhr = setTimeout(async function () {
            await speichern();
            await listeLaden();
        }, 1000);
    }

    /* ---------- Liste der Briefe ---------- */

    function listeZeichnen() {
        var chips = alle.map(function (b) {
            var name = b.stelle_titel || b.firma || 'Ohne Titel';
            return '<button class="ws-briefchip" type="button" data-brief="' + t(b.id) + '"' +
                (brief && brief.id === b.id ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' +
                t(name) + (b.firma && b.stelle_titel ? ' <span>' + t(b.firma) + '</span>' : '') +
                '</button>';
        }).join('');

        listeEl.innerHTML =
            '<div class="ws-briefchips">' + chips +
                '<button class="ws-briefchip ws-briefchip-neu" type="button" data-neu>+ Neues Anschreiben</button>' +
            '</div>' +
            '<button class="ws-btn ws-btn-quiet ws-stellenwahl" type="button" data-stelle>' +
                'Stelle aus deiner Liste wählen</button>';
    }

    async function listeLaden() {
        var c = WS.db();
        var res = await c.from('anschreiben')
            .select('id,stelle_titel,firma,aktualisiert_am')
            .order('aktualisiert_am', { ascending: false });
        alle = res.error ? [] : (res.data || []);
        listeZeichnen();
    }

    function felderFuellen() {
        form.querySelectorAll('[data-feld]').forEach(function (el) {
            el.value = brief[el.getAttribute('data-feld')] || '';
        });
        form.querySelectorAll('[data-antwort]').forEach(function (el) {
            el.value = (brief.antworten || {})[el.getAttribute('data-antwort')] || '';
        });
        vorschau();
        if (typeof vorschlagZeichnen === 'function') vorschlagZeichnen();
        if (typeof anzeigeHilfe === 'function') anzeigeHilfe();
    }

    listeEl.addEventListener('click', async function (ev) {
        if (ev.target.closest('[data-neu]')) {
            brief = leer();
            felderFuellen();
            listeZeichnen();
            return;
        }
        if (ev.target.closest('[data-stelle]')) { stellenwahl(); return; }

        var chip = ev.target.closest('[data-brief]');
        if (!chip) return;
        var id = chip.getAttribute('data-brief');
        var c = WS.db();
        var res = await c.from('anschreiben').select('*').eq('id', id).maybeSingle();
        if (res.data) { brief = res.data; felderFuellen(); listeZeichnen(); }
    });

    /* ---------- Stelle auswaehlen ----------
       Aus dem, was der Nutzer ohnehin schon verfolgt. Wer eine
       Stelle gemerkt hat, will meistens genau dafuer schreiben. */

    async function stellenwahl() {
        var dlg = document.getElementById('ws-dialog-stelle');
        if (!dlg) {
            dlg = document.createElement('dialog');
            dlg.className = 'ws-erklaer ws-frage ws-stellendialog';
            dlg.id = 'ws-dialog-stelle';
            document.body.appendChild(dlg);
            dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
        }

        dlg.innerHTML = '<p class="ws-eyebrow">Wofür schreibst du?</p>' +
            '<h3>Stelle auswählen</h3><p>Wird geladen …</p>';
        if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');

        var eintraege = await WSKonto.aktivitaeten();

        if (!eintraege.length) {
            dlg.innerHTML = '<p class="ws-eyebrow">Wofür schreibst du?</p>' +
                '<h3>Noch keine Stelle in deiner Liste</h3>' +
                '<p>Merk dir zuerst eine Stelle oder klick dich zu einem Arbeitgeber durch – ' +
                'danach kannst du hier direkt auswählen. Oder trag Stelle und Firma links ' +
                'einfach von Hand ein.</p>' +
                '<div class="ws-frage-knoepfe">' +
                    '<a class="ws-btn ws-btn-primary" href="stellen.html">Stellen ansehen</a>' +
                    '<button class="ws-btn ws-btn-quiet" type="button" data-zu>Von Hand eintragen</button>' +
                '</div>';
        } else {
            dlg.innerHTML = '<p class="ws-eyebrow">Wofür schreibst du?</p>' +
                '<h3>Stelle auswählen</h3>' +
                '<p>Alles, was in deiner Liste steht. Wir übernehmen Titel und Arbeitgeber – ' +
                'die Adresse trägst du aus der Anzeige nach.</p>' +
                '<div class="ws-stellenwahl-liste">' +
                eintraege.map(function (e) {
                    return '<button class="ws-stellenwahl-zeile" type="button" data-job="' + t(e.job_id) + '">' +
                        '<span class="ws-stellenwahl-titel">' + t(e.titel) + '</span>' +
                        '<span class="ws-stellenwahl-firma">' +
                            t(e.arbeitgeber || 'Arbeitgeber nicht genannt') +
                            (e.ort ? ' · ' + t(e.ort) : '') + '</span>' +
                        WSKonto.statusPille(e.status) +
                    '</button>';
                }).join('') +
                '</div>' +
                '<button class="ws-frage-spaeter" type="button" data-zu>Abbrechen</button>';
        }

        dlg.onclick = function (ev) {
            if (ev.target === dlg) { dlg.close(); return; }
            if (ev.target.closest('[data-zu]')) { dlg.close(); return; }

            var zeile = ev.target.closest('[data-job]');
            if (!zeile) return;

            var jobId = zeile.getAttribute('data-job');
            var e = eintraege.filter(function (x) { return x.job_id === jobId; })[0];
            if (!e) return;

            brief = leer();
            brief.job_id = e.job_id;
            brief.stelle_titel = e.titel || '';
            brief.firma = e.arbeitgeber || '';
            brief.firma_ort = e.ort || '';
            felderFuellen();
            listeZeichnen();
            merken();
            dlg.close();
        };
    }

    /* ---------- Eingaben ---------- */

    form.addEventListener('input', function (ev) {
        var el = ev.target;
        var feld = el.getAttribute('data-feld');
        if (feld) { brief[feld] = el.value; vorschau(); merken(); return; }

        var antwort = el.getAttribute('data-antwort');
        if (antwort) {
            brief.antworten = brief.antworten || {};
            brief.antworten[antwort] = el.value;

            //  Solange er den Text nicht selbst angefasst hat,
            //  bleibt die Vorschau automatisch.
            vorschau();
            merken();
        }
    });

    document.getElementById('ws-bearbeiten').addEventListener('click', function () {
        bearbeitenAn();
    });

    /* ---------- Vorlage ----------
       Die Norm bleibt in allen drei Vorlagen gleich: Raender,
       Anschriftfeld und Reihenfolge stehen fest. Geaendert wird nur
       die Schrift und der Akzent - sonst waere es keine Wahl mehr
       zwischen drei Briefen, sondern zwischen einem richtigen und
       zwei falschen. */

    function vorlageSetzen(name, speichern_auch) {
        var gueltig = ['klassisch', 'modern', 'serif'];
        if (gueltig.indexOf(name) < 0) name = 'klassisch';

        brief.vorlage = name;
        vorEl.className = 'ws-blatt ws-blatt-brief ws-brief-' + name;

        document.querySelectorAll('#ws-vorlagen [data-vorlage]').forEach(function (k) {
            k.setAttribute('aria-pressed',
                k.getAttribute('data-vorlage') === name ? 'true' : 'false');
        });

        if (speichern_auch) merken();
    }

    document.getElementById('ws-vorlagen').addEventListener('click', function (ev) {
        var k = ev.target.closest('[data-vorlage]');
        if (!k) return;
        vorlageSetzen(k.getAttribute('data-vorlage'), true);
    });

    /*  Ohne das hiesse die Datei "Anschreiben | Werkstudia.pdf" -
        der Browser schlaegt den Seitentitel vor. In einer Bewerbung
        soll der Name des Bewerbers und die Firma darinstehen. */
    function dateiname() {
        function rein(x) {
            return String(x || '').replace(/[äÄöÖüÜß]/g, function (z) {
                return { 'ä':'ae','Ä':'Ae','ö':'oe','Ö':'Oe','ü':'ue','Ü':'Ue','ß':'ss' }[z];
            }).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        }
        var l = lebenslauf || {};
        var teile = ['Anschreiben',
                     rein([l.vorname, l.nachname].filter(Boolean).join(' ')),
                     rein(brief && brief.firma)].filter(Boolean);
        return teile.join('_');
    }

    /* ---------- Datei (seit 10.10.2026) ----------
       Genau das, was auf dem Blatt steht: Absender aus dem Lebenslauf,
       Empfaenger, Ort und Datum, Betreff, Anrede, Text, Gruss, Anlagen. */
    function briefFuerDatei() {
        var abs = absender();
        var inhalt = (brief.inhalt !== null && brief.inhalt !== undefined) ? brief.inhalt : textFassung();
        return {
            vorlage: brief.vorlage || 'klassisch',
            absender: abs,
            empfaenger: [brief.firma, brief.ansprechpartner, brief.firma_strasse, brief.firma_ort]
                .map(function (x) { return (x || '').trim(); }).filter(Boolean),
            ortDatum: [lebenslauf && lebenslauf.ort, heuteDe()].filter(Boolean).join(', '),
            betreff: betreff(),
            anrede: anrede(),
            absaetze: String(inhalt || '').split(/\n{2,}/).map(function (p) { return p.trim(); }).filter(Boolean),
            gruss: 'Mit freundlichen Grüßen',
            name: abs.name || '',
            anlagen: 'Anlagen: Lebenslauf'
        };
    }

    function dateiKnopf(id, wie, endung) {
        var knopf = document.getElementById(id);
        if (!knopf) return;
        knopf.addEventListener('click', async function () {
            var b = briefFuerDatei();
            if (!b.name) { WSJobs.flash('Dein Name fehlt – trag ihn im Lebenslauf ein'); return; }
            if (!b.absaetze.length) { WSJobs.flash('Noch kein Text – beantworte zuerst die Fragen'); return; }
            var alt = knopf.textContent;
            knopf.disabled = true;
            knopf.textContent = 'Wird erstellt …';
            try {
                await WSDokument[wie](b, dateiname());
                WSJobs.flash('Gespeichert: ' + dateiname() + endung);
            } catch (e) {
                WSJobs.flash('Das hat nicht geklappt. Versuch es noch einmal.');
            }
            knopf.disabled = false;
            knopf.textContent = alt;
        });
    }
    dateiKnopf('ws-pdf', 'briefPdf', '.pdf');
    dateiKnopf('ws-word', 'briefWord', '.docx');

    document.getElementById('ws-drucken').addEventListener('click', function () {
        var alterTitel = document.title;
        document.title = dateiname();
        document.body.classList.add('ws-druckt');
        window.print();
        setTimeout(function () {
            document.body.classList.remove('ws-druckt');
            document.title = alterTitel;
        }, 500);
    });

    /* ---------- Pro: Vorschlag zu dieser Stelle ----------
       Seit 10.10.2026. Aus Anzeige, Profil und Lebenslauf entsteht
       ein Entwurf fuer jede der fuenf Fragen. Er fuellt NUR leere
       Felder - was der Nutzer geschrieben hat, wird nie ersetzt.
       Und er laesst bewusst Luecken in [eckigen Klammern]: das
       konkrete Beispiel kann nur er selbst liefern. Ein Brief, der
       ohne eigene Saetze auskommt, waere genau der Baustein, den
       jeder Personaler erkennt.  */

    var PROFIL = null;
    var vorschlagBox = document.getElementById('ws-vorschlag-box');

    function vorschlagZeichnen(meldung) {
        if (!vorschlagBox || !brief) return;
        var pro = WSKonto.istPro();
        if (!brief.job_id) {
            vorschlagBox.innerHTML = '<p class="ws-vorschlag-text">Wähl oben eine Stelle aus deiner Liste. ' +
                'Mit Pro bekommst du dann einen Entwurf, der zu genau dieser Anzeige passt.</p>';
            return;
        }
        vorschlagBox.innerHTML =
            '<button class="ws-btn ws-btn-quiet" type="button" data-vorschlag>✦ Vorschlag zu dieser Stelle' +
                (pro ? '' : ' <span class="ws-pro-mini">Pro</span>') + '</button>' +
            '<p class="ws-vorschlag-text">' + (meldung ? t(meldung) :
                'Füllt nur leere Felder. Was in [eckigen Klammern] steht, ersetzt du durch dein eigenes Beispiel.') +
            '</p>';
    }

    function vorschlagBauen(job) {
        var pr = PROFIL || {};
        var ll = lebenslauf || {};
        var firma = job.arbeitgeber || brief.firma || 'Ihrem Unternehmen';
        var bereich = job.kategorie ? WSJobs.bereichName(job.kategorie) : '';
        var skills = (job.skills || []).slice(0, 6);
        //  Was aus dem Lebenslauf auch in der Anzeige steht - in der
        //  Schreibweise der Anzeige, nicht kleingeschrieben.
        var meine = [].concat(ll.faehigkeiten || [], (ll.erfahrung || []).map(function (e) { return (e && e.titel) || ''; }))
            .join(' ').toLowerCase();
        var treffer = skills.filter(function (s) { return s && meine.indexOf(String(s).toLowerCase()) >= 0; })
            .slice(0, 3).join(', ');
        var station = (ll.erfahrung || []).filter(function (e) { return e && e.titel; })[0];

        var studium = pr.studiengang
            ? 'Ich studiere ' + pr.studiengang + (pr.semester ? ' im ' + pr.semester + '. Semester' : '')
            : 'Ich studiere [Studiengang] im [Semester]. Semester';

        var v = {};
        v.warum_stelle = 'Ihre Ausschreibung als ' + (job.titel || 'Werkstudent') + ' hat mich angesprochen, weil ' +
            (skills.length ? 'Sie jemanden suchen, der sich mit ' + skills.slice(0, 2).join(' und ') + ' einbringt'
                           : (bereich ? 'ich im Bereich ' + bereich + ' praktisch arbeiten möchte' : '[was dich an den Aufgaben reizt]')) +
            '. ' + studium + ' und möchte [was du in dieser Stelle lernen oder anwenden willst].';

        v.was_gemacht = (station
                ? 'Als ' + station.titel + (station.ort ? ' bei ' + station.ort.split(',')[0] : '') +
                  ' habe ich [eine konkrete Aufgabe, die du dort übernommen hast].'
                : 'Im Studium habe ich [ein Projekt, eine Hausarbeit oder eine Aufgabe] übernommen.') +
            (treffer ? ' Dabei habe ich mit ' + treffer + ' gearbeitet – genau das, was Sie in der Anzeige nennen.'
                     : ' Dabei habe ich [was du dabei gelernt oder erreicht hast].');

        v.was_kannst = skills.length
            ? 'Aus Ihrer Anzeige bringe ich besonders ' + skills.slice(0, 3).join(', ') +
              ' mit. [Ein kurzes Beispiel, wo du das gezeigt hast.]'
            : 'Ich arbeite [zwei Eigenschaften, die du belegen kannst] – zuletzt habe ich das gezeigt, als [Beispiel].';

        v.warum_firma = 'An ' + firma + ' reizt mich [was dich an genau diesem Unternehmen interessiert – ' +
            'Produkt, Branche, Werte oder etwas, das du über das Team gelesen hast].';

        var start = WSJobs.startText(job.eintritt_ab);
        v.ab_wann = 'Ich kann ' + (start && !/sofort/i.test(start) ? 'zum ' + start.replace(/^ab\s+/, '') : 'ab sofort') +
            ' einsteigen' + (pr.stunden_pro_woche ? ', mit ' + pr.stunden_pro_woche + ' Stunden pro Woche in der Vorlesungszeit' : '') +
            ' – in den Semesterferien gern auch mehr. Über ein persönliches Gespräch freue ich mich.';
        return v;
    }

    if (vorschlagBox) vorschlagBox.addEventListener('click', async function (ev) {
        if (!ev.target.closest('[data-vorschlag]')) return;
        if (!WSKonto.istPro()) { WSKonto.proHinweis('Der Vorschlag zu dieser Stelle'); return; }

        vorschlagZeichnen('Wird vorbereitet …');
        try {
            //  Gegenprobe auf dem Server - der Knopf allein ist keine Sperre.
            var pro = await WS.db().rpc('ist_pro');
            if (pro.error || pro.data !== true) { WSKonto.proHinweis('Der Vorschlag zu dieser Stelle'); vorschlagZeichnen(); return; }

            var job = await WSJobs.eine(brief.job_id);
            if (!job) { vorschlagZeichnen('Diese Stelle ist nicht mehr ausgeschrieben – dafür gibt es keinen Vorschlag mehr.'); return; }

            var v = vorschlagBauen(job);
            brief.antworten = brief.antworten || {};
            var gefuellt = 0;
            Object.keys(v).forEach(function (k) {
                if (!(brief.antworten[k] || '').trim()) { brief.antworten[k] = v[k]; gefuellt++; }
            });
            felderFuellen();
            merken();
            vorschlagZeichnen(gefuellt
                ? gefuellt + (gefuellt === 1 ? ' Feld' : ' Felder') + ' vorausgefüllt. Ersetze alles in [eckigen Klammern] durch dein eigenes Beispiel – erst dann ist es dein Anschreiben.'
                : 'Alle Felder sind schon ausgefüllt. Leere eines, wenn du dafür einen Vorschlag möchtest.');
        } catch (e) {
            vorschlagZeichnen('Das hat gerade nicht geklappt. Versuch es gleich noch einmal.');
        }
    });

    /* ---------- Aus der Anzeige (Free, seit 05.11.2026) ----------
       Vorbild: Prompt "Dynamic Cover Letter Generator" (prompts.chat):
       das Anschreiben an der Anzeige ausrichten. Bei uns schreibt der
       Nutzer die Saetze weiter selbst - wir legen nur daneben, was die
       Anzeige als Aufgaben und Anforderungen nennt (WSJobs.anzeigeBlick,
       ohne KI). So weiss er bei Frage 1 bis 3, worauf er eingehen kann.  */
    var hilfeFuer = null;
    var hilfeBox = null;
    function anzeigeHilfe() {
        if (!vorschlagBox || !window.WSJobs || !WSJobs.anzeigeBlick) return;
        if (!hilfeBox) {
            hilfeBox = document.createElement('div');
            hilfeBox.className = 'ws-anzeige-hilfe';
            hilfeBox.hidden = true;
            vorschlagBox.parentNode.insertBefore(hilfeBox, vorschlagBox.nextSibling);
        }
        var id = brief && brief.job_id;
        if (!id) { hilfeBox.hidden = true; hilfeFuer = null; return; }
        if (hilfeFuer === id) return;
        hilfeFuer = id;
        WSJobs.eine(id).then(function (job) {
            if (hilfeFuer !== id) return;
            var b = job ? WSJobs.anzeigeBlick(job) : null;
            if (!b || (!b.aufgaben.length && !b.verlangt.length)) { hilfeBox.hidden = true; return; }
            function liste(titel, nr, punkte) {
                if (!punkte.length) return '';
                return '<div><p class="ws-ah-titel"><span>' + nr + '</span>' + t(titel) + '</p><ul>' +
                    punkte.map(function (p) { return '<li>' + t(p) + '</li>'; }).join('') + '</ul></div>';
            }
            hilfeBox.innerHTML = '<p class="ws-ah-kopf">Aus der Anzeige</p>' +
                '<div class="ws-ah-spalten">' +
                    liste('Aufgaben – such dir eine aus, die dich reizt', '1 · 2', b.aufgaben.slice(0, 4)) +
                    liste('Verlangt – was davon kannst du belegen?', '3', b.verlangt.slice(0, 5).map(function (v) { return v.text; })) +
                '</div>' +
                '<p class="ws-ah-fuss">Schreib es mit deinen eigenen Worten und einem Beispiel – nicht abschreiben.</p>';
            hilfeBox.hidden = false;
        }, function () { hilfeBox.hidden = true; });
    }

    /* ---------- Start ---------- */

    WS.schuetzen({ profil: true }).then(async function (kontext) {
        if (!kontext) return;

        var c = WS.db();
        PROFIL = kontext.profil || null;
        await WSKonto.stufeLaden();

        var ll = await c.from('lebenslauf').select('*')
            .eq('profil_id', kontext.nutzer.id).maybeSingle();
        lebenslauf = ll.data || null;

        brief = leer();
        await listeLaden();

        var jobId = new URLSearchParams(location.search).get('job');

        if (jobId && /^[0-9a-f-]{36}$/i.test(jobId)) {
            //  Schon ein Anschreiben zu dieser Stelle? Dann das
            //  oeffnen statt ein zweites anzulegen.
            var da = await c.from('anschreiben').select('*').eq('job_id', jobId).maybeSingle();
            if (da.data) {
                brief = da.data;
            } else {
                var job = await WSJobs.eine(jobId);
                if (job) {
                    brief.job_id = job.id;
                    brief.stelle_titel = job.titel || '';
                    brief.firma = job.arbeitgeber || '';
                    brief.firma_ort = [job.plz, job.ort].filter(Boolean).join(' ');
                }
            }
        } else if (alle.length) {
            var zuletzt = await c.from('anschreiben').select('*')
                .eq('id', alle[0].id).maybeSingle();
            if (zuletzt.data) brief = zuletzt.data;
        }

        felderFuellen();
        listeZeichnen();

        lageEl.textContent = alle.length
            ? alle.length + (alle.length === 1 ? ' Anschreiben gespeichert' : ' Anschreiben gespeichert')
              + ' · alles wird beim Tippen gesichert'
            : 'Noch kein Anschreiben. Wähle eine Stelle und beantworte fünf Fragen – den Rest setzen wir.';

        if (!lebenslauf || !lebenslauf.vorname) {
            lageEl.textContent += ' · Absender fehlt noch im Lebenslauf';
        }

        var z = await WSKonto.zahlen();
        WSKonto.leiste('anschreiben', z ? z.faellig : 0);

        //  Aus der Bewerbungsmappe (Pro, 15.11.2026): ?job=…&vorschlag=1
        //  holt den Vorschlag gleich – er füllt wie immer nur leere Felder.
        if (/[?&]vorschlag=1/.test(location.search) && brief && brief.job_id && WSKonto.istPro()) {
            var vk = vorschlagBox && vorschlagBox.querySelector('[data-vorschlag]');
            if (vk) vk.click();
        }
    });

})();
