/* ============================================================
   Werkstudia · Lebenslauf erstellen
   ------------------------------------------------------------
   Ein Formular links, das fertige Blatt rechts. Gespeichert wird
   waehrend des Tippens, damit niemand seine Arbeit verliert.

   Die PDF-Datei entsteht ueber die Druckfunktion des Browsers.
   Das ist Absicht: keine zusaetzliche Bibliothek, keine Kosten,
   und die Daten verlassen fuer die Erzeugung das Geraet nicht.
   ============================================================ */

(function () {

    var form   = document.getElementById('ws-form');
    var vorEl  = document.getElementById('ws-vorschau');
    var lageEl = document.getElementById('ws-lage');
    var standEl = document.getElementById('ws-gespeichert');
    if (!form) return;

    var t = WSKonto.text;

    /*  Welche Felder eine Listenzeile hat. "zeit" steht links auf
        dem Blatt, der Rest rechts. */
    var LISTEN = {
        ausbildung: {
            felder: [
                { name: 'von',   text: 'Von',              platz: 'MM/JJJJ', klein: true },
                { name: 'bis',   text: 'Bis',              platz: 'MM/JJJJ oder heute', klein: true },
                { name: 'titel', text: 'Abschluss oder Studiengang', platz: 'B. Sc. Wirtschaftsinformatik' },
                { name: 'ort',   text: 'Hochschule oder Schule',     platz: 'Hochschule Heilbronn' },
                { name: 'text',  text: 'Schwerpunkte, Note, Besonderheiten', lang: true }
            ]
        },
        erfahrung: {
            felder: [
                { name: 'von',   text: 'Von',   platz: 'MM/JJJJ', klein: true },
                { name: 'bis',   text: 'Bis',   platz: 'MM/JJJJ oder heute', klein: true },
                { name: 'titel', text: 'Tätigkeit', platz: 'Werkstudent IT-Support' },
                { name: 'ort',   text: 'Arbeitgeber und Ort', platz: 'Bechtle GmbH, Heilbronn' },
                { name: 'text',  text: 'Was du dort gemacht hast', lang: true }
            ]
        },
        engagement: {
            felder: [
                { name: 'von',   text: 'Von',   platz: 'MM/JJJJ', klein: true },
                { name: 'bis',   text: 'Bis',   platz: 'MM/JJJJ oder heute', klein: true },
                { name: 'titel', text: 'Was',   platz: 'Fachschaft Informatik' },
                { name: 'ort',   text: 'Wo',    platz: 'Hochschule Heilbronn' },
                { name: 'text',  text: 'Kurz beschreiben', lang: true }
            ]
        },
        sprachen: {
            felder: [
                { name: 'titel', text: 'Sprache', platz: 'Englisch' },
                { name: 'text',  text: 'Niveau',  platz: 'verhandlungssicher (C1)' }
            ]
        }
    };

    var daten = {
        vorname: '', nachname: '', email: '', telefon: '',
        strasse: '', plz: '', ort: '', geburtsdatum: '', geburtsort: '',
        kurzprofil: '', vorlage: 'klassisch',
        ausbildung: [], erfahrung: [], engagement: [], sprachen: [],
        faehigkeiten: []
    };

    var speicherUhr = null;
    var lager = 'ws-lebenslauf-entwurf';

    /* ---------- Listenzeilen ---------- */

    function zeileHtml(art, e, i) {
        var f = LISTEN[art].felder;
        return '<div class="ws-eintrag" data-i="' + i + '">' +
            '<div class="ws-eintrag-felder">' +
            f.map(function (feld) {
                var wert = t(e[feld.name] || '');
                if (feld.lang) {
                    return '<label class="ws-voll">' + t(feld.text) +
                        '<textarea rows="2" data-teil="' + feld.name + '"' +
                        (feld.platz ? ' placeholder="' + t(feld.platz) + '"' : '') + '>' + wert + '</textarea></label>';
                }
                return '<label' + (feld.klein ? ' class="ws-klein"' : '') + '>' + t(feld.text) +
                    '<input type="text" data-teil="' + feld.name + '" value="' + wert + '"' +
                    (feld.platz ? ' placeholder="' + t(feld.platz) + '"' : '') + '></label>';
            }).join('') +
            '</div>' +
            '<button class="ws-eintrag-weg" type="button" data-weg title="Diesen Eintrag entfernen" ' +
            'aria-label="Eintrag entfernen">✕</button>' +
        '</div>';
    }

    function listeZeichnen(art) {
        var box = form.querySelector('[data-liste="' + art + '"] .ws-eintraege');
        if (!box) return;
        if (!daten[art].length) {
            box.innerHTML = '<p class="ws-eintraege-leer">Noch kein Eintrag.</p>';
            return;
        }
        box.innerHTML = daten[art].map(function (e, i) { return zeileHtml(art, e, i); }).join('');
    }

    /* ---------- Das Blatt ---------- */

    function zeitText(e) {
        if (!e.von && !e.bis) return '';
        return t(e.von || '') + (e.von && e.bis ? ' – ' : '') + t(e.bis || '');
    }

    /*  Deutsche Lebenslaeufe sind antichronologisch: der neueste
        Eintrag steht oben. Das ist keine Geschmacksfrage - ein
        Personaler liest die erste Zeile und will dort wissen, wo
        du GERADE bist.

        Sortiert wird nur fuer die Anzeige, nicht in den Daten:
        beim Tippen soll nichts unter den Haenden wegspringen.

        "heute", "laufend" oder ein leeres Bis heisst: laeuft noch,
        gehoert also ganz nach oben.  */
    function monat(wert) {
        var w = String(wert || '').trim().toLowerCase();
        if (!w) return 999999;                       // leer = laeuft noch
        if (/^(heute|jetzt|laufend|aktuell|bis heute)$/.test(w)) return 999999;

        var m = w.match(/^(\d{1,2})\s*[\/.\-]\s*(\d{4})$/);   // MM/JJJJ
        if (m) return parseInt(m[2], 10) * 12 + parseInt(m[1], 10);

        m = w.match(/^(\d{4})$/);                     // nur JJJJ
        if (m) return parseInt(m[1], 10) * 12 + 6;

        return 0;                                     // unlesbar = nach unten
    }

    function nachDatum(a, b) {
        var ab = monat(b.bis) - monat(a.bis);
        if (ab !== 0) return ab;
        return monat(b.von) - monat(a.von);
    }

    function blockHtml(titel, art) {
        var liste = daten[art].filter(function (e) { return e.titel || e.ort || e.text; })
                              .slice().sort(nachDatum);
        if (!liste.length) return '';

        return '<section class="ws-blatt-block"><h3>' + t(titel) + '</h3>' +
            liste.map(function (e) {
                return '<div class="ws-blatt-zeile">' +
                    '<div class="ws-blatt-zeit">' + zeitText(e) + '</div>' +
                    '<div class="ws-blatt-inhalt">' +
                        (e.titel ? '<strong>' + t(e.titel) + '</strong>' : '') +
                        (e.ort ? '<span class="ws-blatt-ort">' + t(e.ort) + '</span>' : '') +
                        (e.text ? '<p>' + t(e.text).replace(/\n/g, '<br>') + '</p>' : '') +
                    '</div>' +
                '</div>';
            }).join('') +
        '</section>';
    }

    function sprachenHtml() {
        var liste = daten.sprachen.filter(function (e) { return e.titel; });
        if (!liste.length) return '';
        return '<section class="ws-blatt-block"><h3>Sprachen</h3>' +
            liste.map(function (e) {
                return '<div class="ws-blatt-zeile">' +
                    '<div class="ws-blatt-zeit">' + t(e.titel) + '</div>' +
                    '<div class="ws-blatt-inhalt"><span class="ws-blatt-ort">' +
                        t(e.text || '') + '</span></div></div>';
            }).join('') +
        '</section>';
    }

    function faehigkeitenHtml() {
        if (!daten.faehigkeiten.length) return '';
        return '<section class="ws-blatt-block"><h3>Kenntnisse</h3>' +
            '<div class="ws-blatt-zeile ws-blatt-zeile-voll">' +
            '<div class="ws-blatt-inhalt"><p>' +
            daten.faehigkeiten.map(function (f) { return t(f); }).join(' · ') +
            '</p></div></div></section>';
    }

    function datumDe(wert) {
        if (!wert) return '';
        var d = new Date(wert + 'T00:00:00');
        if (isNaN(d)) return '';
        return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    function vorlageSetzen(name) {
        daten.vorlage = name || 'klassisch';
        vorEl.className = 'ws-blatt ws-blatt-' + daten.vorlage;
        document.querySelectorAll('#ws-vorlagen [data-vorlage]').forEach(function (k) {
            k.setAttribute('aria-pressed', k.getAttribute('data-vorlage') === daten.vorlage ? 'true' : 'false');
        });
    }

    document.getElementById('ws-vorlagen').addEventListener('click', function (ev) {
        var k = ev.target.closest('[data-vorlage]');
        if (!k) return;
        vorlageSetzen(k.getAttribute('data-vorlage'));
        merken();
    });

    function vorschau() {
        var name = [daten.vorname, daten.nachname].filter(Boolean).join(' ');
        var kontakt = [
            [daten.strasse, [daten.plz, daten.ort].filter(Boolean).join(' ')].filter(Boolean).join(', '),
            daten.email,
            daten.telefon
        ].filter(Boolean);

        var geburt = [];
        if (daten.geburtsdatum) geburt.push('geboren am ' + datumDe(daten.geburtsdatum));
        if (daten.geburtsort) geburt.push('in ' + daten.geburtsort);

        var leer = !name && !daten.kurzprofil && !daten.ausbildung.length && !daten.erfahrung.length;

        if (leer) {
            vorEl.innerHTML = '<div class="ws-blatt-leer">' +
                '<p><strong>Hier entsteht dein Lebenslauf.</strong></p>' +
                '<p>Fang links oben an. Alles, was du eintippst, erscheint sofort hier – ' +
                'und wird automatisch gespeichert.</p></div>';
            return;
        }

        vorEl.innerHTML =
            '<header class="ws-blatt-kopf">' +
                '<h2>' + (name ? t(name) : 'Dein Name') + '</h2>' +
                (kontakt.length ? '<p class="ws-blatt-kontakt">' + kontakt.map(t).join(' · ') + '</p>' : '') +
                (geburt.length ? '<p class="ws-blatt-kontakt">' + t(geburt.join(' ')) + '</p>' : '') +
            '</header>' +
            (daten.kurzprofil
                ? '<section class="ws-blatt-block"><h3>Kurzprofil</h3>' +
                  '<div class="ws-blatt-zeile ws-blatt-zeile-voll">' +
                  '<div class="ws-blatt-inhalt"><p>' + t(daten.kurzprofil).replace(/\n/g, '<br>') + '</p></div></div></section>'
                : '') +
            blockHtml('Ausbildung', 'ausbildung') +
            blockHtml('Praktische Erfahrung', 'erfahrung') +
            blockHtml('Engagement', 'engagement') +
            sprachenHtml() +
            faehigkeitenHtml() +
            /*  Unter einen deutschen Lebenslauf gehoeren Ort, Datum
                und die Unterschrift. Die Linie steht auch im PDF -
                wer digital verschickt, unterschreibt entweder mit
                einem eingefuegten Bild oder druckt, unterschreibt
                und scannt. Ohne Linie fehlt beides.  */
            '<footer class="ws-blatt-fuss">' +
                '<p class="ws-blatt-ortdatum">' +
                    t([daten.ort, new Date().toLocaleDateString('de-DE', {
                        day: '2-digit', month: '2-digit', year: 'numeric'
                    })].filter(Boolean).join(', ')) +
                '</p>' +
                '<p class="ws-blatt-unterschrift">' +
                    '<span class="ws-blatt-linie"></span>' +
                    (name ? t(name) : 'Unterschrift') +
                '</p>' +
            '</footer>';
    }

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
            vorname: daten.vorname || null, nachname: daten.nachname || null,
            email: daten.email || null, telefon: daten.telefon || null,
            strasse: daten.strasse || null, plz: daten.plz || null, ort: daten.ort || null,
            geburtsdatum: daten.geburtsdatum || null, geburtsort: daten.geburtsort || null,
            kurzprofil: daten.kurzprofil || null,
            ausbildung: daten.ausbildung, erfahrung: daten.erfahrung,
            engagement: daten.engagement, sprachen: daten.sprachen,
            faehigkeiten: daten.faehigkeiten,
            vorlage: daten.vorlage || 'klassisch'
        };

        var res = await c.from('lebenslauf').upsert(zeile, { onConflict: 'profil_id' });

        if (res.error) {
            stand('Nicht gespeichert – wir versuchen es weiter', 'fehler');
            //  Mit Konto-Nummer ablegen (10.11.2026, Fund 364): Am geteilten
            //  Rechner darf der Entwurf nie im Konto eines anderen landen.
            try { localStorage.setItem(lager, JSON.stringify({ konto: u.id, daten: daten })); } catch (e) { /* egal */ }
            return;
        }

        stand('Gespeichert um ' + new Date().toLocaleTimeString('de-DE',
              { hour: '2-digit', minute: '2-digit' }), 'ok');
        try { localStorage.removeItem(lager); } catch (e) { /* egal */ }
    }

    function merken() {
        stand('Wird gespeichert …');
        clearTimeout(speicherUhr);
        speicherUhr = setTimeout(speichern, 900);
    }

    function geaendert() {
        vorschau();
        merken();
    }

    /* ---------- Eingaben einsammeln ---------- */

    form.addEventListener('input', function (ev) {
        var el = ev.target;

        var feld = el.getAttribute('data-feld');
        if (feld) { daten[feld] = el.value; geaendert(); return; }

        if (el.id === 'ws-faehigkeiten') {
            daten.faehigkeiten = el.value.split('\n')
                .map(function (z) { return z.trim(); })
                .filter(Boolean);
            geaendert();
            return;
        }

        var teil = el.getAttribute('data-teil');
        if (teil) {
            var eintrag = el.closest('.ws-eintrag');
            var art = el.closest('[data-liste]').getAttribute('data-liste');
            var i = Number(eintrag.getAttribute('data-i'));
            daten[art][i][teil] = el.value;
            geaendert();
        }
    });

    form.addEventListener('click', function (ev) {
        var plus = ev.target.closest('[data-plus]');
        if (plus) {
            var art = plus.closest('[data-liste]').getAttribute('data-liste');
            daten[art].push({});
            listeZeichnen(art);
            var neu = form.querySelector('[data-liste="' + art + '"] .ws-eintrag:last-child input');
            if (neu) neu.focus();
            geaendert();
            return;
        }

        var weg = ev.target.closest('[data-weg]');
        if (weg) {
            var art2 = weg.closest('[data-liste]').getAttribute('data-liste');
            var i = Number(weg.closest('.ws-eintrag').getAttribute('data-i'));
            daten[art2].splice(i, 1);
            listeZeichnen(art2);
            geaendert();
        }
    });

    /*  Der Browser schlaegt als Dateinamen den Seitentitel vor. Ohne
        Zutun heisst die Bewerbungsdatei also "Lebenslauf | Werkstudia
        .pdf" - das schickt niemand an einen Arbeitgeber. Deshalb wird
        der Titel fuer die Dauer des Drucks auf den richtigen Namen
        gesetzt und danach zurueckgestellt.  */
    function dateiname() {
        var n = [daten.vorname, daten.nachname].filter(Boolean).join(' ').trim();
        var rein = n.replace(/[äÄöÖüÜß]/g, function (z) {
            return { 'ä':'ae','Ä':'Ae','ö':'oe','Ö':'Oe','ü':'ue','Ü':'Ue','ß':'ss' }[z];
        }).replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        return rein ? 'Lebenslauf_' + rein : 'Lebenslauf';
    }

    /* ---------- Datei (seit 10.10.2026) ----------
       Dieselben Inhalte wie auf dem Blatt, in derselben Reihenfolge
       (neueste Station oben). Leere Eintraege fallen weg.  */
    function datenFuerDatei() {
        function liste(art) {
            return daten[art].filter(function (e) { return e && (e.titel || e.ort || e.text); })
                .slice().sort(nachDatum)
                .map(function (e) {
                    return {
                        zeit: [e.von, e.bis].filter(Boolean).join(' – '),
                        titel: (e.titel || '').trim(), ort: (e.ort || '').trim(), text: (e.text || '').trim()
                    };
                });
        }
        var geburt = [];
        if (daten.geburtsdatum) geburt.push('geboren am ' + datumDe(daten.geburtsdatum));
        if (daten.geburtsort) geburt.push('in ' + daten.geburtsort);
        return {
            vorlage: daten.vorlage || 'klassisch',
            name: [daten.vorname, daten.nachname].filter(Boolean).join(' ').trim(),
            kontakt: [
                [daten.strasse, [daten.plz, daten.ort].filter(Boolean).join(' ')].filter(Boolean).join(', '),
                daten.email, daten.telefon
            ].filter(Boolean),
            geburt: geburt.join(' '),
            kurzprofil: (daten.kurzprofil || '').trim(),
            bloecke: [
                { titel: 'Ausbildung', eintraege: liste('ausbildung') },
                { titel: 'Praktische Erfahrung', eintraege: liste('erfahrung') },
                { titel: 'Engagement', eintraege: liste('engagement') }
            ],
            sprachen: daten.sprachen.filter(function (e) { return e && e.titel; })
                .map(function (e) { return { titel: e.titel.trim(), text: (e.text || '').trim() }; }),
            faehigkeiten: (daten.faehigkeiten || []).filter(Boolean),
            ortDatum: [daten.ort, new Date().toLocaleDateString('de-DE',
                { day: '2-digit', month: '2-digit', year: 'numeric' })].filter(Boolean).join(', ')
        };
    }

    function dateiKnopf(id, wie) {
        var knopf = document.getElementById(id);
        if (!knopf) return;
        knopf.addEventListener('click', async function () {
            var d = datenFuerDatei();
            if (!d.name) { WSJobs.flash('Trag zuerst deinen Namen ein'); return; }
            var alt = knopf.textContent;
            knopf.disabled = true;
            knopf.textContent = 'Wird erstellt …';
            try {
                await WSDokument[wie](d, dateiname());
                WSJobs.flash('Gespeichert: ' + dateiname() + (wie === 'lebenslaufPdf' ? '.pdf' : '.docx'));
            } catch (e) {
                WSJobs.flash('Das hat nicht geklappt. Versuch es noch einmal.');
            }
            knopf.disabled = false;
            knopf.textContent = alt;
        });
    }
    dateiKnopf('ws-pdf', 'lebenslaufPdf');
    dateiKnopf('ws-word', 'lebenslaufWord');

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

    document.getElementById('ws-loeschen').addEventListener('click', async function () {
        if (!confirm('Lebenslauf und alle Anschreiben endgültig löschen?')) return;
        var c = WS.db();
        var res = await c.rpc('meine_bewerbungsunterlagen_loeschen');
        if (res.error) { WSJobs.flash('Das hat nicht geklappt.'); return; }
        location.reload();
    });

    /* ---------- Start ---------- */

    WS.schuetzen({ profil: true }).then(async function (kontext) {
        if (!kontext) return;

        var c = WS.db();
        var res = await c.from('lebenslauf').select('*')
            .eq('profil_id', kontext.nutzer.id).maybeSingle();

        if (res.data) {
            Object.keys(daten).forEach(function (k) {
                if (res.data[k] !== null && res.data[k] !== undefined) daten[k] = res.data[k];
            });
        } else {
            // Noch nichts da: was wir schon wissen, tragen wir ein.
            daten.email = kontext.nutzer.email || '';
            if (kontext.profil) {
                daten.ort = kontext.profil.suchregion || '';
                if (kontext.profil.studiengang) {
                    daten.ausbildung = [{
                        von: '', bis: 'heute',
                        titel: kontext.profil.studiengang,
                        ort: kontext.profil.hochschule || '',
                        text: kontext.profil.semester ? kontext.profil.semester + '. Semester' : ''
                    }];
                }
                if (kontext.profil.skills && kontext.profil.skills.length) {
                    daten.faehigkeiten = kontext.profil.skills.slice();
                }
            }
        }

        //  Konnte beim letzten Mal nicht gespeichert werden, liegt der
        //  Stand im Browser. Vorher wurde er dort abgelegt, aber nie
        //  wieder hervorgeholt (bis 10.10.2026) - jetzt schon.
        var entwurf = null;
        try { entwurf = JSON.parse(localStorage.getItem(lager) || 'null'); } catch (e) { entwurf = null; }
        //  Nur der eigene Entwurf zaehlt. Alte Entwuerfe ohne Konto-Nummer
        //  und Entwuerfe anderer Konten werden entfernt (Fund 364).
        if (entwurf && typeof entwurf === 'object'
            && entwurf.konto && entwurf.konto === kontext.nutzer.id && entwurf.daten) {
            entwurf = entwurf.daten;
        } else {
            if (entwurf) { try { localStorage.removeItem(lager); } catch (e) { /* egal */ } }
            entwurf = null;
        }
        if (entwurf && typeof entwurf === 'object') {
            Object.keys(daten).forEach(function (k) {
                if (entwurf[k] !== undefined && entwurf[k] !== null) daten[k] = entwurf[k];
            });
        }

        // Felder fuellen
        Object.keys(daten).forEach(function (k) {
            var el = form.querySelector('[data-feld="' + k + '"]');
            if (el) el.value = daten[k] || '';
        });
        document.getElementById('ws-faehigkeiten').value = (daten.faehigkeiten || []).join('\n');
        ['ausbildung', 'erfahrung', 'engagement', 'sprachen'].forEach(listeZeichnen);

        vorlageSetzen(daten.vorlage);
        vorschau();

        lageEl.textContent = res.data
            ? 'Zuletzt geändert am ' + WSKonto.datumKurz(res.data.aktualisiert_am) +
              ' · alles wird beim Tippen gespeichert'
            : 'Noch kein Lebenslauf angelegt. Fang oben an – gespeichert wird automatisch.';
        if (entwurf) { lageEl.textContent = 'Nicht gespeicherte Änderungen wiederhergestellt – wird jetzt gesichert.'; merken(); }

        var z = await WSKonto.zahlen();
        WSKonto.leiste('lebenslauf', z ? z.faellig : 0);
    });

})();
