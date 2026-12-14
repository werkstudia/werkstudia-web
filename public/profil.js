/* ============================================================
   Werkstudia · Profil bearbeiten
   ------------------------------------------------------------
   Dieselben Felder wie beim ersten Einrichten, nur ohne
   Fortschrittsbalken und ohne Weiterleitung danach.
   ============================================================ */

(function () {

    var ARBEITSMODELL = [
        { wert: 'vor_ort', text: 'Vor Ort' },
        { wert: 'hybrid',  text: 'Hybrid' },
        { wert: 'remote',  text: 'Remote' }
    ];

    /*  Dieselbe Liste wie in jobs.js und im Import. Wird sie hier
        geaendert, muss sie dort mitgeaendert werden - sonst findet
        die Passung nichts mehr. */
    var INTERESSEN = [
        'Softwareentwicklung', 'IT und Systeme', 'Daten und Analyse',
        'Marketing', 'Social Media', 'Vertrieb',
        'Handel und Verkauf', 'Gastronomie und Service', 'Bildung und Soziales',
        'Finanzen und Controlling', 'Personal', 'Einkauf und Logistik',
        'Projektmanagement', 'Design und Medien', 'Ingenieurwesen',
        'Produktion und Technik', 'Recht', 'Forschung',
        'Nachhaltigkeit', 'Beratung', 'Kundenbetreuung'
    ];

    var form   = document.getElementById('ws-form');
    var status = document.getElementById('ws-status');
    var knopf  = document.getElementById('ws-absenden');

    var semester = form.semester;
    for (var i = 1; i <= 14; i++) semester.add(new Option(i + '. Semester', String(i)));
    semester.add(new Option('Höher', '15'));

    var stunden = form.stunden_pro_woche;
    [8, 10, 12, 15, 16, 18, 20].forEach(function (s) {
        stunden.add(new Option(s + ' Stunden', String(s)));
    });

    function chips(behaelter, liste, name) {
        behaelter.innerHTML = liste.map(function (e) {
            var wert = e.wert || e;
            var text = e.text || e;
            return '<label class="ws-chip"><input type="checkbox" name="' + name + '" value="'
                 + String(wert).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;') + '"><span>' + text + '</span></label>';
        }).join('');
    }

    chips(document.getElementById('ws-arbeitsmodell'), ARBEITSMODELL, 'arbeitsmodell');
    chips(document.getElementById('ws-interessen'), INTERESSEN, 'interessen');

    function gewaehlt(name) {
        return [].slice.call(form.querySelectorAll('input[name="' + name + '"]:checked'))
                 .map(function (i) { return i.value; });
    }

    function einsetzen(p) {
        if (!p) return;
        if (p.studiengang)       form.studiengang.value = p.studiengang;
        if (p.semester)          form.semester.value = String(p.semester);
        if (p.suchregion)        form.suchregion.value = p.suchregion;
        if (p.umkreis_km != null) form.umkreis_km.value = String(p.umkreis_km);
        if (p.stunden_pro_woche) form.stunden_pro_woche.value = String(p.stunden_pro_woche);
        if (p.hochschule)        form.hochschule.value = p.hochschule;
        (p.arbeitsmodell || []).concat(p.interessen || []).forEach(function (w) {
            var el = form.querySelector('input[value="' + CSS.escape(w) + '"]');
            if (el) el.checked = true;
        });
    }

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        var daten = {
            studiengang:       form.studiengang.value.trim(),
            semester:          parseInt(form.semester.value, 10) || null,
            suchregion:        form.suchregion.value.trim(),
            umkreis_km:        Number(form.umkreis_km.value || 25),
            stunden_pro_woche: parseInt(form.stunden_pro_woche.value, 10) || null,
            hochschule:        form.hochschule.value.trim() || null,
            arbeitsmodell:     gewaehlt('arbeitsmodell'),
            interessen:        gewaehlt('interessen'),
            onboarding_fertig: true
        };

        var fehlt = null;
        if (daten.studiengang.length < 2)     fehlt = ['Wie heißt dein Studiengang?', form.studiengang];
        else if (!daten.semester)             fehlt = ['In welchem Semester bist du?', form.semester];
        else if (daten.suchregion.length < 2) fehlt = ['Wo suchst du eine Stelle?', form.suchregion];
        else if (!daten.stunden_pro_woche)    fehlt = ['Wie viele Stunden pro Woche hast du?', form.stunden_pro_woche];
        else if (!daten.interessen.length)    fehlt = ['Wähle mindestens einen Bereich, der dich interessiert.', null];

        if (fehlt) {
            if (fehlt[1]) { fehlt[1].setAttribute('aria-invalid', 'true'); fehlt[1].focus(); }
            WS.melde(status, fehlt[0], 'error');
            return;
        }

        WS.laedt(knopf, true, 'Wird gespeichert …', 'Änderungen speichern');
        WS.melde(status, '', 'info');

        try {
            await WS.profilSpeichern(daten);
            WS.melde(status, 'Gespeichert. Deine Stellen werden ab sofort danach sortiert.', 'success');
        } catch (err) {
            WS.melde(status, err.message, 'error');
        }
        WS.laedt(knopf, false, 'Wird gespeichert …', 'Änderungen speichern');
    });

    [].slice.call(form.querySelectorAll('.ws-input, .ws-select')).forEach(function (el) {
        el.addEventListener('input',  function () { el.removeAttribute('aria-invalid'); });
        el.addEventListener('change', function () { el.removeAttribute('aria-invalid'); });
    });

    /* ---------- Benachrichtigungen ----------
       Drei Stufen, eine davon Pro. Wer Free ist, sieht die dritte
       trotzdem - verstecken waere unehrlich. Der Klick darauf
       erklaert Pro, statt still nichts zu tun. */

    var STUFEN = [
        {
            wert: 'aus',
            titel: 'Aus',
            text:  'Wir schreiben dir nichts. Neue Stellen findest du weiterhin in deinem Dashboard.'
        },
        {
            wert: 'taeglich',
            titel: 'Einmal am Tag',
            text:  'Morgens um 7 Uhr eine Mail – aber nur, wenn wirklich etwas Neues dabei ist. ' +
                   'Keine leeren Mails.'
        },
        {
            wert: 'sofort',
            titel: 'Sobald etwas kommt',
            pro:   true,
            text:  'Du erfährst als Erster von einer neuen Stelle, höchstens einmal pro Stunde ' +
                   'und nur zwischen 7 und 21 Uhr. Bei begehrten Stellen entscheidet oft, wer früh dran ist.'
        }
    ];

    async function benachrichtigung() {
        var box  = document.getElementById('ws-benachrichtigung');
        var stat = document.getElementById('ws-benachrichtigung-status');
        if (!box) return;

        var c = WS.db();
        if (!c) return;

        var jetzt = 'aus';
        var pro   = false;

        function zeichne() {
            box.innerHTML = STUFEN.map(function (s) {
                var an = s.wert === jetzt;
                var gesperrt = s.pro && !pro;
                return '<button type="button" class="ws-einst' + (an ? ' ws-einst-an' : '') +
                            (gesperrt ? ' ws-einst-zu' : '') + '" ' +
                            'data-wert="' + s.wert + '" aria-pressed="' + (an ? 'true' : 'false') + '">' +
                        '<span class="ws-einst-punkt" aria-hidden="true"></span>' +
                        '<span class="ws-einst-inhalt">' +
                            '<span class="ws-einst-titel">' + s.titel +
                                (s.pro ? ' <span class="ws-pro-zeichen">Pro</span>' : '') + '</span>' +
                            '<span class="ws-einst-text">' + s.text + '</span>' +
                        '</span>' +
                    '</button>';
            }).join('');
        }

        try {
            var res = await c.rpc('meine_benachrichtigung');
            if (!res.error && res.data) {
                jetzt = res.data.einstellung || 'aus';
                pro   = !!res.data.pro;
            }
        } catch (e) { /* Voreinstellung bleibt aus */ }

        zeichne();

        box.addEventListener('click', async function (ev) {
            var knopf = ev.target.closest('.ws-einst');
            if (!knopf) return;

            var wert = knopf.getAttribute('data-wert');
            if (wert === jetzt) return;

            var vorher = jetzt;
            jetzt = wert;
            zeichne();
            WS.melde(stat, '', 'info');

            try {
                var a = await c.rpc('benachrichtigung_setzen', { p_wert: wert });
                if (a.error) throw new Error(a.error.message);

                if (a.data && a.data.ok === false) {
                    jetzt = vorher;
                    zeichne();
                    if (a.data.grund === 'pro') WSKonto.proHinweis('Die sofortige Benachrichtigung');
                    else WS.melde(stat, 'Das hat nicht geklappt. Versuch es später noch einmal.', 'error');
                    return;
                }

                WS.melde(stat,
                    wert === 'aus'      ? 'Gespeichert. Wir schreiben dir nichts mehr.' :
                    wert === 'taeglich' ? 'Gespeichert. Ab morgen früh bekommst du neue Treffer per Mail.'
                                        : 'Gespeichert. Du erfährst neue Stellen ab jetzt sofort.',
                    'success');
            } catch (err) {
                jetzt = vorher;
                zeichne();
                WS.melde(stat, 'Das hat nicht geklappt. Versuch es später noch einmal.', 'error');
            }
        });
    }

    /* ---------- Erinnerung ans Nachfassen ----------
       Eigener Schalter, bewusst getrennt von der Stellenmail. Die
       Stellenmail ist ein Angebot - dafuer ist Opt-in richtig. Die
       Erinnerung ist die bezahlte Leistung: Wer Pro hat und eine
       Bewerbung eintraegt, hat sie bestellt. Deshalb steht sie von
       sich aus an, und der Abmeldelink in jeder Mail schaltet sie
       zusammen mit allem anderen ab. */

    var NACHFASS = [
        { wert: true,  titel: 'Ja, erinnere mich',
          text: 'Eine Mail am Morgen, wenn bei einer Bewerbung eine Woche vergangen ist – '
              + 'mit Firma, Stelle und einem Text, den du übernehmen kannst. Und am Abend vor '
              + 'jeder Frist, die du eingetragen hast.' },
        { wert: false, titel: 'Nein, danke',
          text: 'Fällige Nachfassungen und Fristen stehen weiterhin in deiner Übersicht – '
              + 'nur eine Erinnerung bekommst du dann nicht.' }
    ];

    async function nachfassSchalter() {
        var box  = document.getElementById('ws-nachfass');
        var stat = document.getElementById('ws-nachfass-status');
        if (!box) return;

        var c = WS.db();
        if (!c) return;

        var jetzt = true;
        var pro   = WSKonto.istPro();

        function zeichne() {
            box.innerHTML = NACHFASS.map(function (s) {
                /* 28.11.2026: Free bekommt keine Erinnerung – dann auch
                   „Ja, erinnere mich“ nicht als gewählt zeigen. */
                var an = pro ? s.wert === jetzt : !s.wert;
                return '<button type="button" class="ws-einst' + (an ? ' ws-einst-an' : '') +
                            (pro || !s.wert ? '' : ' ws-einst-zu') + '" ' +
                            'data-nachfass="' + (s.wert ? 'an' : 'aus') + '" ' +
                            'aria-pressed="' + (an ? 'true' : 'false') + '">' +
                        '<span class="ws-einst-punkt" aria-hidden="true"></span>' +
                        '<span class="ws-einst-inhalt">' +
                            '<span class="ws-einst-titel">' + s.titel +
                                (s.wert ? ' <span class="ws-pro-zeichen">Pro</span>' : '') + '</span>' +
                            '<span class="ws-einst-text">' + s.text + '</span>' +
                        '</span>' +
                    '</button>';
            }).join('');
        }

        try {
            var res = await c.rpc('meine_nachfass_mail');
            if (!res.error && typeof res.data === 'boolean') jetzt = res.data;
        } catch (e) { /* Voreinstellung bleibt an */ }

        zeichne();

        box.addEventListener('click', async function (ev) {
            var knopf = ev.target.closest('.ws-einst');
            if (!knopf) return;

            if (!pro) {
                if (knopf.getAttribute('data-nachfass') === 'an') WSKonto.proHinweis('Die Erinnerung ans Nachfassen');
                return;
            }

            var wert = knopf.getAttribute('data-nachfass') === 'an';
            if (wert === jetzt) return;

            var vorher = jetzt;
            jetzt = wert;
            zeichne();

            try {
                var a = await c.rpc('nachfass_mail_setzen', { p_an: wert });
                if (a.error) throw new Error(a.error.message);
                WS.melde(stat, wert
                    ? 'Gespeichert. Wir erinnern dich ans Nachfassen und am Abend vor deinen Fristen.'
                    : 'Gespeichert. Wir schicken dir dazu keine Erinnerung mehr.', 'success');
            } catch (err) {
                jetzt = vorher;
                zeichne();
                WS.melde(stat, 'Das hat nicht geklappt. Versuch es später noch einmal.', 'error');
            }
        });
    }

    WS.schuetzen().then(async function (kontext) {
        if (!kontext) return;

        document.getElementById('ws-kicker').textContent = kontext.nutzer.email || 'Dein Profil';
        document.getElementById('ws-mail').textContent = kontext.nutzer.email || '—';

        /*  Der Kündigungsknopf bekommt die Adresse gleich mit - wer
            kündigen will, soll sie nicht abtippen müssen. */
        var kuend = document.getElementById('ws-kuendigen-link');
        if (kuend && kontext.nutzer.email) {
            kuend.href = 'kuendigen.html?mail=' + encodeURIComponent(kontext.nutzer.email);
        }

        try { einsetzen(await WS.profilLaden()); } catch (e) { /* leeres Formular ist ok */ }

        var z = await WSKonto.zahlen();
        WSKonto.leiste('profil', z ? z.faellig : 0);

        await WSKonto.stufeLaden();

    /*  Beobachtete Arbeitgeber anzeigen und einzeln abschalten.
        Eingeschaltet wird in der Stellenansicht - hier nur die Uebersicht,
        damit niemand die Stelle wiederfinden muss, um Ruhe zu bekommen.  */
    async function wachListe() {
        var kiste = document.getElementById('ws-wachliste');
        var lage  = document.getElementById('ws-wachliste-status');
        if (!kiste) return;

        function melde(text, art) {
            if (lage) { lage.textContent = text || ''; lage.className = 'ws-form-status is-' + (art || 'info'); }
        }

        function saubere(s) {
            var d = document.createElement('div'); d.textContent = s == null ? '' : String(s);
            return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');   // auch in Attributen sicher (Fund 367)
        }

        var res;
        try { res = await WS.db().rpc('meine_arbeitgeber_wache'); }
        catch (e) { kiste.innerHTML = ''; melde('Die Liste ist gerade nicht erreichbar.', 'error'); return; }

        var zeilen = (res && res.data) || [];
        if (res && res.error) { kiste.innerHTML = ''; melde('Die Liste ist gerade nicht erreichbar.', 'error'); return; }

        if (!zeilen.length) {
            kiste.innerHTML = '<p class="ws-einst-leer">Du beobachtest noch keinen Arbeitgeber. ' +
                'Auf jeder Stelle findest du dafür den Knopf „Neue Stellen melden".</p>';
            melde('');
            return;
        }

        kiste.innerHTML = zeilen.map(function (z) {
            var offen = Number(z.offene_stellen || 0);
            return '<div class="ws-einst-zeile" data-firma="' + saubere(z.firma_schluessel) + '">' +
                     '<span><strong>' + saubere(z.firma_name) + '</strong>' +
                     '<small>' + (offen === 1 ? '1 offene Stelle' : offen + ' offene Stellen') + '</small></span>' +
                     '<button class="ws-btn ws-btn-quiet" type="button" data-weg="' +
                       saubere(z.firma_schluessel) + '">Nicht mehr beobachten</button>' +
                   '</div>';
        }).join('');
        melde('');

        Array.prototype.forEach.call(kiste.querySelectorAll('[data-weg]'), function (knopf) {
            knopf.addEventListener('click', async function () {
                knopf.disabled = true;
                try {
                    var weg = await WS.db().from('arbeitgeber_wache')
                        .delete().eq('firma_schluessel', knopf.getAttribute('data-weg'));
                    if (weg && weg.error) throw weg.error;
                    melde('Beobachtung beendet.', 'success');
                    wachListe();
                } catch (e) {
                    knopf.disabled = false;
                    melde('Das hat gerade nicht geklappt.', 'error');
                }
            });
        });
    }


    /*  Gespeicherte Suchen. Angelegt werden sie auf der Stellenseite;
        hier stehen sie zum Wiederaufrufen, Stummschalten und Loeschen.
        Free hat genau eine und bekommt keine Mail - das steht dabei,
        damit niemand auf eine Meldung wartet, die nicht kommt.  */
    async function suchListe() {
        var kiste = document.getElementById('ws-suchen');
        var lage  = document.getElementById('ws-suchen-status');
        var vor   = document.getElementById('ws-suchen-vor');
        if (!kiste) return;

        function melde(text, art) {
            if (lage) { lage.textContent = text || ''; lage.className = 'ws-form-status is-' + (art || 'info'); }
        }

        function saubere(x) {
            var d = document.createElement('div'); d.textContent = x == null ? '' : String(x);
            return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');   // auch in Attributen sicher (Fund 367)
        }

        var res;
        try { res = await WS.db().rpc('meine_suche_wachen'); }
        catch (e) { kiste.innerHTML = ''; melde('Die Liste ist gerade nicht erreichbar.', 'error'); return; }
        if (res && res.error) { kiste.innerHTML = ''; melde('Die Liste ist gerade nicht erreichbar.', 'error'); return; }

        var daten  = (res && res.data) || {};
        var zeilen = daten.suchen || [];
        var alarm  = !!daten.alarm;

        if (vor) {
            vor.textContent = alarm
                ? 'Deine gespeicherten Suchen. Ein Klick bringt dich mit allen Einstellungen zurück in die Stellenliste. Solange eine Suche angeschaltet ist, melden wir dir täglich, was Neues dazugekommen ist.'
                : 'Deine gespeicherte Suche. Ein Klick bringt dich mit allen Einstellungen zurück in die Stellenliste. Die tägliche Meldung bei neuen Treffern gehört zu Pro.';
        }

        if (!zeilen.length) {
            kiste.innerHTML = '<p class="ws-einst-leer">Du hast noch keine Suche gespeichert. ' +
                'Auf der Stellenseite findest du dafür den Knopf „Diese Suche speichern".</p>';
            melde('');
            return;
        }

        /*  Aus den gespeicherten Feldern wieder eine Adresse bauen -
            dieselben Namen, die die Stellenseite liest.  */
        function adresse(z) {
            var p = new URLSearchParams();
            if (z.art && z.art !== 'werkstudent') p.set('art', z.art);
            if (z.suche)   p.set('suche', z.suche);
            if (z.ort)     p.set('ort', z.ort);
            if (z.umkreis != null) p.set('umkreis', String(z.umkreis));
            if (z.stunden != null) p.set('stunden', String(z.stunden));
            if (z.bereich) p.set('bereich', z.bereich);
            if (z.nur_mit_stunden) p.set('nurStunden', '1');
            if (z.nur_mein_fach)   p.set('meinFach', '1');
            return 'stellen.html' + (p.toString() ? '?' + p : '');
        }

        /*  Eine Zeile Klartext, damit man ohne Klick sieht, was
            eingestellt ist.  */
        function beschreibung(z) {
            var t = [];
            t.push(z.art === 'hilfskraft' ? 'Studentische Hilfskraft' : 'Werkstudentenstellen');
            if (z.suche)   t.push('„' + z.suche + '"');
            if (z.bereich) t.push(z.bereich);
            if (z.ort)     t.push(z.ort + (z.umkreis ? ' +' + z.umkreis + ' km' : ''));
            if (z.stunden) t.push('bis ' + z.stunden + ' h');
            if (z.nur_mit_stunden) t.push('nur mit Stundenzahl');
            if (z.nur_mein_fach)   t.push('passend zum Fach');
            return t.join(' · ');
        }

        kiste.innerHTML = zeilen.map(function (z) {
            var schalter = alarm
                ? '<label class="ws-suchmerk-mail">' +
                    '<input type="checkbox" data-alarm="' + saubere(z.id) + '"' +
                    (z.aktiv ? ' checked' : '') + '>' +
                    '<span>Tägliche Meldung</span></label>'
                : '';
            return '<div class="ws-einst-zeile">' +
                     '<span><strong>' + saubere(z.name) + '</strong>' +
                     '<small>' + saubere(beschreibung(z)) + '</small></span>' +
                     '<span class="ws-suchmerk-tat">' + schalter +
                       '<a class="ws-btn ws-btn-quiet" href="' + saubere(adresse(z)) + '">Öffnen</a>' +
                       '<button class="ws-btn ws-btn-quiet" type="button" data-weg="' +
                         saubere(z.id) + '">Löschen</button>' +
                     '</span>' +
                   '</div>';
        }).join('');
        melde('');

        Array.prototype.forEach.call(kiste.querySelectorAll('[data-weg]'), function (knopf) {
            knopf.addEventListener('click', async function () {
                knopf.disabled = true;
                try {
                    var weg = await WS.db().rpc('suche_wache_loeschen', { p_id: knopf.getAttribute('data-weg') });
                    if (weg && weg.error) throw weg.error;
                    melde('Suche gelöscht.', 'success');
                    suchListe();
                } catch (e) {
                    knopf.disabled = false;
                    melde('Das hat gerade nicht geklappt.', 'error');
                }
            });
        });

        Array.prototype.forEach.call(kiste.querySelectorAll('[data-alarm]'), function (kasten) {
            kasten.addEventListener('change', async function () {
                var an = kasten.checked;
                kasten.disabled = true;
                try {
                    var um = await WS.db().rpc('suche_wache_umschalten', {
                        p_id: kasten.getAttribute('data-alarm'), p_aktiv: an });
                    if (um && um.error) throw um.error;
                    melde(an ? 'Meldung angeschaltet.' : 'Meldung ausgeschaltet.', 'success');
                } catch (e) {
                    kasten.checked = !an;
                    melde('Das hat gerade nicht geklappt.', 'error');
                } finally {
                    kasten.disabled = false;
                }
            });
        });
    }

        benachrichtigung();
        nachfassSchalter();
        wachListe();
        suchListe();
    });

})();
