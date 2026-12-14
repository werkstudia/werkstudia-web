/* ============================================================
   Werkstudia · Partnerbereich für Unternehmen (/partner)
   ------------------------------------------------------------
   Eine Seite, vier Reiter: Übersicht, Stellen, Firma & Team und –
   nur für Werkstudia selbst – Prüfen.

   Rechte prüft immer die Datenbank (intern/datenbank/partnerbereich.sql):
   Jede Abfrage läuft über eine Funktion, die selbst nachsieht, zu
   welcher Firma das angemeldete Konto gehört. Die Seite zeigt nur an.

   Zahlen sind Summen je Stelle und Tag – nie, wer etwas getan hat.
   ============================================================ */

(function () {
    'use strict';

    var START = new Date('2027-02-01T00:00:00+01:00');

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

    var MANGEL = {
        titel:            'Titel der Stelle (5 bis 120 Zeichen)',
        arbeitsmodell:    'Arbeitsmodell wählen (vor Ort, hybrid oder remote)',
        ort:              'Arbeitsort angeben (bei remote nicht nötig)',
        plz:              'Postleitzahl mit fünf Ziffern',
        stunden_max:      'Stunden pro Woche (höchstens 20 im Semester)',
        stunden_min:      'Mindeststunden müssen unter den Höchststunden liegen',
        kategorie:        'Bereich wählen',
        beschreibung:     'Beschreibung mit mindestens 150 Zeichen',
        beschreibung_lang:'Beschreibung kürzen (höchstens 8.000 Zeichen)',
        bewerbungsweg:    'Bewerbungslink (https://…) oder Mailadresse für Bewerbungen',
        lohn:             'Lohn pro Stunde zwischen 5 und 100 €',
        start:            'Startdatum prüfen'
    };

    var KENNZAHLEN = [
        { schl: 'geoeffnet', name: 'Geöffnet',        satz: 'Anzeige angesehen' },
        { schl: 'gemerkt',   name: 'Gemerkt',         satz: 'auf die Merkliste gesetzt' },
        { schl: 'weiter',    name: 'Zur Bewerbung',   satz: 'zu eurem Bewerbungsweg geklickt' },
        { schl: 'gezeigt',   name: 'In Suchen gezeigt', satz: 'in einer Trefferliste erschienen' }
    ];

    var z = {
        ich: null, uebersicht: null, stellen: null, vorschlaege: null, team: null,
        reiter: 'uebersicht', tage: 7, kennzahl: 'geoeffnet',
        bearbeite: null, dirty: false, mindestlohn: null
    };

    /* ---------- Kleinigkeiten ---------- */

    function t(w) {
        return String(w == null ? '' : w)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    //  Nur echte Web-Adressen werden zu Links (10.11.2026, Fund 363) -
    //  die Angaben stammen von Firmen und aus fremden Quellen. Eine
    //  Adresse ohne "https://" (firma.de) bekommt es vorangestellt.
    function webLink(u) {
        u = String(u == null ? '' : u).trim();
        if (/^https?:\/\//i.test(u)) return u;
        if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(u)) return 'https://' + u;
        return '';
    }
    function $(id) { return document.getElementById(id); }
    function zahl(n) { return Number(n || 0).toLocaleString('de-DE'); }
    function vorStart() { return Date.now() < START.getTime(); }
    function datum(d) {
        if (!d) return '';
        var x = new Date(d);
        if (isNaN(x)) return '';
        return x.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    function kurzDatum(d) {
        var x = new Date(d);
        return isNaN(x) ? '' : x.toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
    }
    function wochentag(d) {
        var x = new Date(d + 'T12:00:00');
        return ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][x.getDay()];
    }

    async function rpc(name, args) {
        var c = WS.db();
        if (!c) throw new Error('Keine Verbindung.');
        var res = await c.rpc(name, args || {});
        if (res.error) {
            var e = new Error(res.error.message || 'Fehler');
            e.code = res.error.code;
            throw e;
        }
        return res.data;
    }

    function rueckkehr(pfad) {
        var o = '';
        try { o = window.location.origin || ''; } catch (e) { o = ''; }
        if (/^https:\/\/([a-z0-9-]+\.)*werkstudia\.de$/i.test(o) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(o)) return o + pfad;
        return 'https://werkstudia.de' + pfad;
    }

    function inhalt(html) {
        $('p-laedt').hidden = true;
        $('p-inhalt').innerHTML = html;
    }

    function meldung(text, art) {
        var m = document.createElement('div');
        m.className = 'p-toast' + (art === 'fehler' ? ' p-toast-fehler' : '');
        m.setAttribute('role', 'status');
        m.textContent = text;
        document.body.appendChild(m);
        setTimeout(function () { m.classList.add('p-toast-weg'); }, 3200);
        setTimeout(function () { m.remove(); }, 3800);
    }

    function fehlerText(e) {
        var s = String((e && e.message) || '');
        if (/Failed to fetch|NetworkError|Load failed/i.test(s)) return 'Keine Verbindung. Bitte gleich noch einmal versuchen.';
        if (/function .* does not exist|PGRST202|Could not find the function/i.test(s) || (e && e.code === 'PGRST202'))
            return 'Der Partnerbereich ist noch nicht eingerichtet. Wir melden uns, sobald er bereit ist.';
        return 'Das hat nicht geklappt. Bitte gleich noch einmal versuchen.';
    }

    /* ---------- Start ---------- */

    async function los() {
        var c = WS.db();
        if (!c) { inhalt(karteFehler('Der Partnerbereich ist gerade nicht erreichbar.')); return; }

        $('p-abmelden').addEventListener('click', async function () {
            if (z.dirty && !confirm('Ungespeicherte Änderungen gehen verloren. Trotzdem abmelden?')) return;
            z.dirty = false;
            try { await c.auth.signOut(); } catch (e) { /* trotzdem neu laden */ }
            location.replace('/partner');
        });

        var sitzung = null;
        try { sitzung = (await c.auth.getSession()).data.session; } catch (e) { sitzung = null; }
        if (!sitzung) { zugangZeigen(); return; }

        $('p-abmelden').hidden = false;
        try {
            z.ich = await rpc('partner_ich');
        } catch (e) {
            inhalt(karteFehler(fehlerText(e)));
            return;
        }

        if (!z.ich || (!z.ich.ok && !z.ich.team)) { keinPartnerZeigen(sitzung); return; }

        reiterEinrichten();
        if (z.ich.ok) {
            $('p-kopf-name').textContent = z.ich.firma.name;
            await allesLaden();
            var gewuenscht = (location.hash || '').replace('#', '');
            zeigeReiter(['uebersicht', 'stellen', 'firma', 'pruefen'].indexOf(gewuenscht) >= 0 ? gewuenscht : 'uebersicht');
        } else {
            $('p-kopf-name').textContent = 'Werkstudia-Team';
            document.querySelectorAll('[data-reiter="uebersicht"],[data-reiter="stellen"],[data-reiter="firma"]')
                .forEach(function (b) { b.hidden = true; });
            zeigeReiter('pruefen');
        }

        window.addEventListener('beforeunload', function (ev) {
            if (z.dirty) { ev.preventDefault(); ev.returnValue = ''; }
        });

        try {
            var g = await rpc('verdienst_groessen');
            if (g && g.ok && g.werte && g.werte.mindestlohn) z.mindestlohn = Number(g.werte.mindestlohn);
        } catch (e) { /* ohne Mindestlohn-Hinweis */ }
    }

    async function allesLaden() {
        var tage = z.tage * 2;
        var teile = await Promise.all([
            rpc('partner_uebersicht', { p_tage: tage }).catch(function () { return null; }),
            rpc('partner_stellen').catch(function () { return null; }),
            rpc('partner_vorschlaege').catch(function () { return null; })
        ]);
        z.uebersicht = teile[0];
        z.stellen = (teile[1] && teile[1].stellen) || [];
        z.vorschlaege = (teile[2] && teile[2].stellen) || [];
        punkteSetzen();
    }

    function punkteSetzen() {
        var rueck = (z.stellen || []).filter(function (s) { return s.art === 'eigen' && s.pruefung === 'abgelehnt'; }).length;
        var p = $('p-punkt-stellen');
        if (p) { p.hidden = !rueck; p.textContent = rueck || ''; p.title = rueck ? rueck + ' Rückfrage(n) von Werkstudia' : ''; }
    }

    /* ---------- Reiter ---------- */

    function reiterEinrichten() {
        var nav = $('p-reiter');
        nav.hidden = false;
        if (z.ich && z.ich.team) nav.querySelector('[data-reiter="pruefen"]').hidden = false;
        nav.addEventListener('click', function (ev) {
            var b = ev.target.closest('[data-reiter]');
            if (!b) return;
            if (z.dirty && !confirm('Ungespeicherte Änderungen gehen verloren. Trotzdem wechseln?')) return;
            z.dirty = false;
            z.bearbeite = null;
            zeigeReiter(b.getAttribute('data-reiter'));
        });
        nav.addEventListener('keydown', function (ev) {
            if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
            var alle = Array.prototype.slice.call(nav.querySelectorAll('[data-reiter]:not([hidden])'));
            var i = alle.indexOf(document.activeElement);
            if (i < 0) return;
            var n = alle[(i + (ev.key === 'ArrowRight' ? 1 : alle.length - 1)) % alle.length];
            n.focus(); n.click();
        });
    }

    function zeigeReiter(name) {
        z.reiter = name;
        document.querySelectorAll('#p-reiter [data-reiter]').forEach(function (b) {
            var an = b.getAttribute('data-reiter') === name;
            b.setAttribute('aria-selected', an ? 'true' : 'false');
            b.tabIndex = an ? 0 : -1;
        });
        try { history.replaceState(null, '', '#' + name); } catch (e) { /* egal */ }
        if (name === 'uebersicht') uebersichtZeigen();
        else if (name === 'stellen') stellenZeigen();
        else if (name === 'firma') firmaZeigen();
        else if (name === 'pruefen') pruefenZeigen();
        window.scrollTo(0, 0);
    }

    /* ============================================================
       Zugang (nicht angemeldet)
       ============================================================ */

    function zugangZeigen() {
        $('p-kopf-name').textContent = 'Partnerbereich';
        inhalt(
            '<section class="p-zugang">' +
                '<div class="p-zugang-text">' +
                    '<p class="ws-kicker">Partnerbereich für Unternehmen</p>' +
                    '<h1 class="p-h1">Eure Stellen.<span>Eure Zahlen.</span></h1>' +
                    '<p class="p-lede">Hier legen Gründungspartner ihre Werkstudentenstellen an und sehen, ' +
                    'wie oft Studierende sie öffnen, merken und zur Bewerbung klicken.</p>' +
                    '<ul class="p-zugang-liste">' +
                        '<li>Stellen mit Stunden, Studienrichtung und Lohn anlegen</li>' +
                        '<li>Vor dem Online-Gang schaut Werkstudia jede Stelle einmal an</li>' +
                        '<li>Zahlen je Stelle, ohne dass jemand erkennbar wird</li>' +
                    '</ul>' +
                '</div>' +
                '<form class="p-karte p-zugang-form" id="p-zugang-form" novalidate>' +
                    '<h2>Anmelden</h2>' +
                    '<p>Mit der Firmenadresse, die wir freigeschaltet haben. Ihr bekommt einen Link per Mail – ein Passwort braucht ihr nicht.</p>' +
                    '<label class="p-feld"><span>Firmen-Mailadresse</span>' +
                        '<input type="email" id="p-mail" autocomplete="email" inputmode="email" required placeholder="name@eurefirma.de"></label>' +
                    '<div class="ws-captcha" id="p-captcha" data-zweck="partner" hidden></div>' +
                    '<button class="ws-btn ws-btn-primary p-voll" type="submit" id="p-senden">Anmeldelink schicken</button>' +
                    '<p class="p-form-antwort" id="p-zugang-antwort" role="status" hidden></p>' +
                    '<p class="p-klein">Noch kein Gründungspartner? <a href="/unternehmen#partner">Hier eintragen</a>.</p>' +
                '</form>' +
            '</section>'
        );

        /*  10.11.2026 (Fund 465): Der Mail-Link gilt nur einmal und nur kurz.
            Mail-Programme in Firmen öffnen Links manchmal vorab – dann kommt
            man hier mit einer Fehlermeldung in der Adresse an. Das sagen wir,
            statt kommentarlos wieder das Anmeldefeld zu zeigen.  */
        try {
            var rueck = (location.hash || '') + '&' + (location.search || '').replace(/^\?/, '');
            if (/error(_code|_description)?=/.test(rueck)) {
                var hinweis = $('p-zugang-antwort');
                if (hinweis) {
                    hinweis.textContent = 'Der Link aus der Mail ist abgelaufen oder wurde schon benutzt. ' +
                        'Tragt eure Adresse noch einmal ein, dann kommt ein neuer.';
                    hinweis.hidden = false;
                }
                if (history.replaceState) history.replaceState(null, '', location.pathname);
            }
        } catch (e) { /* Hinweis ist Zugabe */ }


        var pruefung = window.WSCaptcha ? WSCaptcha.anhaengen($('p-captcha')) : null;
        $('p-zugang-form').addEventListener('submit', async function (ev) {
            ev.preventDefault();
            var mail = $('p-mail').value.trim().toLowerCase();
            var antwort = $('p-zugang-antwort');
            antwort.hidden = true;
            if (!WS.istEmail(mail)) {
                antwort.hidden = false; antwort.className = 'p-form-antwort p-fehler';
                antwort.textContent = 'Bitte eine gültige Mailadresse eingeben.';
                $('p-mail').focus();
                return;
            }
            var kennung = pruefung ? WSCaptcha.token(pruefung) : null;
            if (window.WSCaptcha && WSCaptcha.an() && !kennung) {
                antwort.hidden = false; antwort.className = 'p-form-antwort p-fehler';
                antwort.textContent = 'Bitte kurz die Sicherheitsprüfung abwarten.';
                return;
            }
            var knopf = $('p-senden');
            knopf.disabled = true; knopf.textContent = 'Einen Moment …';
            try {
                var frei = await rpc('partner_eingeladen', { p_email: mail });
                if (frei === true) {
                    var res = await WS.db().auth.signInWithOtp({
                        email: mail,
                        options: { emailRedirectTo: rueckkehr('/partner'), shouldCreateUser: true,
                                   captchaToken: kennung || undefined }
                    });
                    if (res.error) throw res.error;
                }
                antwort.hidden = false; antwort.className = 'p-form-antwort p-ok';
                antwort.innerHTML = '<b>Schaut in euer Postfach.</b> Ist diese Adresse freigeschaltet, ist der Anmeldelink jetzt unterwegs. ' +
                    'Kommt nichts an: Spam-Ordner prüfen oder kurz an <a href="mailto:kontakt@werkstudia.de">kontakt@werkstudia.de</a> schreiben.';
            } catch (e) {
                antwort.hidden = false; antwort.className = 'p-form-antwort p-fehler';
                antwort.textContent = /rate|security|seconds/i.test(String(e.message || ''))
                    ? 'Gerade wurden schon Links verschickt. Bitte in einer Minute noch einmal.'
                    : fehlerText(e);
            } finally {
                knopf.disabled = false; knopf.textContent = 'Anmeldelink schicken';
                if (pruefung) WSCaptcha.zuruecksetzen(pruefung);
            }
        });
    }

    function keinPartnerZeigen(sitzung) {
        var mail = (sitzung && sitzung.user && sitzung.user.email) || '';
        inhalt(
            '<section class="p-karte p-schmal">' +
                '<p class="ws-kicker">Partnerbereich</p>' +
                '<h1 class="p-h2">Dieses Konto gehört zu keiner Partnerfirma.</h1>' +
                '<p>Angemeldet als <b>' + t(mail) + '</b>. Der Partnerbereich ist für Firmen, die wir als Gründungspartner freigeschaltet haben.</p>' +
                '<div class="p-knoepfe">' +
                    '<a class="ws-btn ws-btn-primary" href="/unternehmen#partner">Als Gründungspartner eintragen</a>' +
                    '<a class="ws-btn ws-btn-quiet" href="/app">Zum Bereich für Studierende</a>' +
                '</div>' +
            '</section>'
        );
    }

    function karteFehler(text) {
        return '<section class="p-karte p-schmal"><h1 class="p-h2">Kurzer Aussetzer.</h1><p>' + t(text) + '</p>' +
            '<div class="p-knoepfe"><a class="ws-btn ws-btn-primary" href="/partner">Neu laden</a></div></section>';
    }

    /* ============================================================
       Übersicht
       ============================================================ */

    function startHinweis() {
        if (!vorStart()) return '';
        return '<div class="p-hinweis p-hinweis-start">' +
            '<span class="p-hinweis-zeichen" aria-hidden="true"></span>' +
            '<p><b>Werkstudia startet am 1. Februar 2027.</b> Bis dahin suchen hier noch keine Studierenden – die Zahlen bleiben also leer. ' +
            'Was ihr jetzt anlegt und wir freigeben, ist vom ersten Tag an sichtbar.</p></div>';
    }

    function reiheTeilen() {
        var r = (z.uebersicht && z.uebersicht.reihe) || [];
        var n = z.tage;
        return { jetzt: r.slice(-n), vorher: r.slice(-2 * n, -n) };
    }

    function summe(reihe, schl) {
        return reihe.reduce(function (a, x) { return a + Number(x[schl] || 0); }, 0);
    }

    function uebersichtZeigen() {
        var f = z.ich.firma;
        var eigene = z.stellen.filter(function (s) { return s.art === 'eigen'; });
        var online = eigene.filter(function (s) { return s.sichtbar === 'online'; }).length +
                     z.stellen.filter(function (s) { return s.art === 'import' && s.aktiv; }).length;
        var teile = reiheTeilen();

        var kacheln = KENNZAHLEN.map(function (k) {
            var a = summe(teile.jetzt, k.schl), b = summe(teile.vorher, k.schl);
            var diff = '';
            if (!vorStart() && (a || b)) {
                var d = a - b;
                diff = '<span class="p-diff ' + (d > 0 ? 'p-hoch' : d < 0 ? 'p-runter' : '') + '">' +
                    (d > 0 ? '+' : d < 0 ? '−' : '±') + zahl(Math.abs(d)) + ' zur Vorwoche' + (z.tage === 28 ? ' (4 Wochen)' : '') + '</span>';
            }
            return '<button type="button" class="p-kachel' + (z.kennzahl === k.schl ? ' p-an' : '') + '" data-kennzahl="' + k.schl + '" aria-pressed="' + (z.kennzahl === k.schl) + '">' +
                '<span class="p-kachel-name">' + k.name + '</span>' +
                '<span class="p-kachel-zahl">' + zahl(a) + '</span>' +
                '<span class="p-kachel-satz">' + k.satz + '</span>' + diff + '</button>';
        }).join('');

        inhalt(
            '<section class="p-kopfzeile">' +
                '<p class="ws-kicker">' + (f.gruendungspartner ? 'Gründungspartner' : 'Partner') + ' seit ' + t(datum(f.seit)) + '</p>' +
                '<h1 class="p-h1">' + t(f.name) + '<span>' + (online === 1 ? 'eine Stelle online.' : zahl(online) + ' Stellen online.') + '</span></h1>' +
            '</section>' +
            startHinweis() +
            naechsteSchritte() +
            '<section class="p-abschnitt">' +
                '<div class="p-abschnitt-kopf">' +
                    '<h2 class="p-h3">Eure ' + (z.tage === 7 ? 'Woche' : 'letzten vier Wochen') + '</h2>' +
                    '<div class="p-schalter" role="group" aria-label="Zeitraum">' +
                        '<button type="button" data-tage="7" aria-pressed="' + (z.tage === 7) + '">7 Tage</button>' +
                        '<button type="button" data-tage="28" aria-pressed="' + (z.tage === 28) + '">28 Tage</button>' +
                    '</div>' +
                '</div>' +
                '<div class="p-kacheln">' + kacheln + '</div>' +
                '<div class="p-karte p-woche-karte">' + wocheHtml(teile.jetzt) + '</div>' +
                '<p class="p-klein">Gezählt wird nur, wie oft etwas passiert – nicht, wer. Eure eigenen Aufrufe zählen nicht mit.</p>' +
            '</section>' +
            '<section class="p-abschnitt p-zwei">' +
                bewerbungenHtml() +
                besteStellenHtml() +
            '</section>'
        );

        $('p-inhalt').querySelectorAll('[data-kennzahl]').forEach(function (b) {
            b.addEventListener('click', function () { z.kennzahl = b.getAttribute('data-kennzahl'); uebersichtZeigen(); });
        });
        $('p-inhalt').querySelectorAll('[data-tage]').forEach(function (b) {
            b.addEventListener('click', async function () {
                var neu = Number(b.getAttribute('data-tage'));
                if (neu === z.tage) return;
                z.tage = neu;
                try { z.uebersicht = await rpc('partner_uebersicht', { p_tage: neu * 2 }); } catch (e) { meldung(fehlerText(e), 'fehler'); }
                uebersichtZeigen();
            });
        });
        $('p-inhalt').querySelectorAll('[data-geh]').forEach(function (a) {
            a.addEventListener('click', function (ev) {
                ev.preventDefault();
                var ziel = a.getAttribute('data-geh');
                if (ziel.indexOf('stelle:') === 0) { zeigeReiter('stellen'); editorOeffnen(ziel.slice(7)); }
                else zeigeReiter(ziel);
            });
        });
    }

    function wocheHtml(reihe) {
        var k = KENNZAHLEN.filter(function (x) { return x.schl === z.kennzahl; })[0];
        var max = reihe.reduce(function (a, x) { return Math.max(a, Number(x[k.schl] || 0)); }, 0);
        var stufen = 8;
        var proBlock = Math.max(1, Math.ceil(max / stufen));
        var breit = reihe.length > 7;
        var spalten = reihe.map(function (x, i) {
            var n = Number(x[k.schl] || 0);
            var bloecke = n ? Math.max(1, Math.ceil(n / proBlock)) : 0;
            var b = '';
            for (var j = 0; j < stufen; j++) b += '<i class="' + (j < bloecke ? 'p-voll' : '') + '"></i>';
            var heute = i === reihe.length - 1;
            var beschr = breit ? (i % 7 === 0 || heute ? kurzDatum(x.tag) : '') : wochentag(x.tag);
            return '<div class="p-tag' + (heute ? ' p-heute' : '') + '" role="listitem" aria-label="' +
                t(datum(x.tag) + ': ' + n + ' ' + k.name) + '">' +
                (breit ? '' : '<span class="p-tag-zahl">' + zahl(n) + '</span>') +
                '<span class="p-tag-bloecke">' + b + '</span>' +
                '<span class="p-tag-name">' + beschr + '</span></div>';
        }).join('');
        return '<div class="p-woche' + (breit ? ' p-woche-breit' : '') + '" role="list" aria-label="' + t(k.name) + ' je Tag">' + spalten + '</div>' +
            '<p class="p-woche-legende"><span class="p-legende-block" aria-hidden="true"></span> ' +
            (max ? 'ein Block = ' + (proBlock === 1 ? 'einmal' : 'bis zu ' + proBlock + '-mal') : 'noch nichts gezählt') +
            ' · ' + k.name + '</p>';
    }

    function naechsteSchritte() {
        var punkte = [];
        var eigene = z.stellen.filter(function (s) { return s.art === 'eigen' && s.sichtbar !== 'beendet'; });
        var rueck = eigene.filter(function (s) { return s.pruefung === 'abgelehnt'; });
        rueck.forEach(function (s) {
            punkte.push({ art: 'rot', text: 'Rückfrage zu „' + (s.angaben.titel || 'ohne Titel') + '“: ' + (s.hinweis || ''), ziel: 'stelle:' + s.id, knopf: 'Ansehen' });
        });
        var wartet = eigene.filter(function (s) { return s.pruefung === 'eingereicht'; }).length;
        if (wartet) punkte.push({ art: 'blau', text: (wartet === 1 ? 'Eine Stelle wartet' : wartet + ' Stellen warten') + ' auf unsere Prüfung. Meist innerhalb eines Werktags.', ziel: 'stellen', knopf: 'Stellen' });
        var entwuerfe = eigene.filter(function (s) { return s.pruefung === 'entwurf'; }).length;
        if (entwuerfe) punkte.push({ art: '', text: (entwuerfe === 1 ? 'Ein Entwurf ist' : entwuerfe + ' Entwürfe sind') + ' noch nicht eingereicht.', ziel: 'stellen', knopf: 'Weiter bearbeiten' });
        var ohneLohn = eigene.filter(function (s) { return s.sichtbar === 'online' && !(s.online_angaben && s.online_angaben.lohn); }).length;
        if (ohneLohn) punkte.push({ art: '', text: (ohneLohn === 1 ? 'Eine Stelle nennt' : ohneLohn + ' Stellen nennen') + ' keinen Lohn. Studierende sehen auf einen Blick, ob eine Stelle sich lohnt – mit Lohn wird das klar.', ziel: 'stellen', knopf: 'Ergänzen' });
        var offen = z.vorschlaege.filter(function (v) { return !v.anspruch; }).length;
        if (offen) punkte.push({ art: 'gruen', text: (offen === 1 ? 'Eine Anzeige' : offen + ' Anzeigen') + ' mit eurem Namen gibt es schon bei uns – oft ohne Stunden und Studienrichtung.', ziel: 'stellen', knopf: 'Ansehen' });
        if (!eigene.length && !z.stellen.length) punkte.push({ art: 'gruen', text: 'Legt eure erste Stelle an. Das dauert etwa fünf Minuten.', ziel: 'stellen', knopf: 'Stelle anlegen' });
        if (!punkte.length) return '';
        return '<section class="p-abschnitt"><h2 class="p-h3">Als Nächstes</h2><ul class="p-schritte">' +
            punkte.slice(0, 5).map(function (p) {
                return '<li class="p-schritt ' + (p.art ? 'p-' + p.art : '') + '"><p>' + t(p.text) + '</p>' +
                    '<a href="#" class="ws-btn ws-btn-quiet p-klein-knopf" data-geh="' + t(p.ziel) + '">' + t(p.knopf) + '</a></li>';
            }).join('') + '</ul></section>';
    }

    function bewerbungenHtml() {
        var b = z.uebersicht && z.uebersicht.bewerbungen;
        var kopf = '<div class="p-karte"><h2 class="p-h3">Was Studierende eintragen</h2>' +
            '<p class="p-klein">Studierende halten bei Werkstudia fest, wo sie sich beworben haben und was daraus wurde. Hier steht die Summe für eure Stellen.</p>';
        if (!b || b.zu_wenige) {
            return kopf + '<p class="p-leer">Noch zu wenige Einträge. Zahlen zeigen wir ab drei Bewerbungen, damit niemand erkennbar wird.</p></div>';
        }
        var quote = b.alt_genug >= 5 ? Math.round(100 * b.alt_mit_antwort / b.alt_genug) : null;
        return kopf + '<dl class="p-werte">' +
            '<div><dt>Bewerbungen laut Studierenden</dt><dd>' + zahl(b.gesamt) + '</dd></div>' +
            '<div><dt>davon im Gespräch oder zugesagt</dt><dd>' + zahl(b.gespraech) + '</dd></div>' +
            '<div><dt>Antwort innerhalb von 14 Tagen</dt><dd>' + (quote === null ? '<span class="p-leise">ab 5 älteren Bewerbungen</span>' : quote + ' %') + '</dd></div>' +
            '</dl><p class="p-klein">Studierende sehen bei jeder Stelle, wie verlässlich ein Arbeitgeber antwortet. Eine schnelle Antwort – auch eine Absage – zahlt darauf ein.</p></div>';
    }

    function besteStellenHtml() {
        var alle = z.stellen.filter(function (s) { return s.zahlen; });
        var html = '<div class="p-karte"><h2 class="p-h3">Eure Stellen im Vergleich</h2>';
        if (!alle.length) return html + '<p class="p-leer">Sobald eine Stelle online ist, steht sie hier mit ihren Zahlen.</p></div>';
        alle.sort(function (a, b) { return (b.zahlen.geoeffnet || 0) - (a.zahlen.geoeffnet || 0); });
        var max = Math.max(1, alle[0].zahlen.geoeffnet || 0);
        return html + '<ol class="p-rang">' + alle.slice(0, 6).map(function (s) {
            var titel = s.art === 'eigen' ? (s.online_angaben || s.angaben).titel : s.titel;
            var w = Math.round(100 * (s.zahlen.geoeffnet || 0) / max);
            return '<li><div class="p-rang-text"><b>' + t(titel) + '</b><span>' + zahl(s.zahlen.geoeffnet) + ' geöffnet · ' +
                zahl(s.zahlen.gemerkt) + ' gemerkt · ' + zahl(s.zahlen.weiter) + ' zur Bewerbung</span></div>' +
                '<span class="p-rang-balken" aria-hidden="true"><i style="width:' + w + '%"></i></span></li>';
        }).join('') + '</ol><p class="p-klein">Seit Beginn, nach Öffnungen sortiert.</p></div>';
    }

    /* ============================================================
       Stellen
       ============================================================ */

    function statusVon(s) {
        if (s.sichtbar === 'beendet') return { text: 'Beendet', klasse: 'p-st-aus' };
        if (s.pruefung === 'abgelehnt') return { text: 'Rückfrage', klasse: 'p-st-rot' };
        if (s.pruefung === 'eingereicht') return { text: s.job_id ? 'Online · Änderung in Prüfung' : 'In Prüfung', klasse: 'p-st-blau' };
        if (s.sichtbar === 'online') return { text: s.pruefung === 'entwurf' ? 'Online · Änderung nicht eingereicht' : 'Online', klasse: 'p-st-gruen' };
        if (s.sichtbar === 'pausiert') return { text: 'Pausiert', klasse: 'p-st-aus' };
        return { text: 'Entwurf', klasse: '' };
    }

    /*  Sieben Angaben, sieben Tage: Was Studierende bei einer Stelle auf
        einen Blick sehen. Ein Block je Angabe, grün = vorhanden.  */
    function checkListe(a) {
        a = a || {};
        return [
            { n: 'Stunden',          ok: !!a.stunden_max },
            { n: 'Bereich',          ok: !!a.kategorie },
            { n: 'Studienrichtung',  ok: !!(a.studienfach && String(a.studienfach).trim()) },
            { n: 'Lohn',             ok: !!(a.lohn && String(a.lohn).trim()) },
            { n: 'Start',            ok: !!a.start },
            { n: 'Ort & Modell',     ok: !!a.arbeitsmodell && (a.arbeitsmodell === 'remote' || !!(a.ort && String(a.ort).trim())) },
            { n: 'Bewerbungsweg',    ok: !!(a.bewerbungsweg && String(a.bewerbungsweg).trim()) }
        ];
    }

    function checkHtml(a, gross) {
        var l = checkListe(a);
        var ok = l.filter(function (x) { return x.ok; }).length;
        return '<div class="p-check' + (gross ? ' p-check-gross' : '') + '" aria-label="' + ok + ' von 7 Angaben vorhanden">' +
            '<span class="p-check-bloecke">' + l.map(function (x) {
                return '<i class="' + (x.ok ? 'p-voll' : '') + '" title="' + t(x.n + (x.ok ? ' – da' : ' – fehlt')) + '"></i>';
            }).join('') + '</span>' +
            '<span class="p-check-text">' + ok + ' von 7' + (gross ? ' Angaben, die Studierende auf einen Blick sehen' : '') + '</span>' +
            (gross ? '<ul class="p-check-liste">' + l.map(function (x) {
                return '<li class="' + (x.ok ? 'p-da' : '') + '">' + t(x.n) + '</li>';
            }).join('') + '</ul>' : '') + '</div>';
    }

    function stellenZeigen() {
        if (z.bearbeite) { editorZeigen(); return; }
        var eigene = z.stellen.filter(function (s) { return s.art === 'eigen'; });
        var importe = z.stellen.filter(function (s) { return s.art === 'import'; });
        var aktiv = eigene.filter(function (s) { return s.sichtbar !== 'beendet'; });
        var beendet = eigene.filter(function (s) { return s.sichtbar === 'beendet'; });

        var html =
            '<section class="p-kopfzeile p-kopfzeile-knopf">' +
                '<div><p class="ws-kicker">Stellen</p>' +
                '<h1 class="p-h1">Eure Stellen.<span>Vollständig und geprüft.</span></h1></div>' +
                '<button type="button" class="ws-btn ws-btn-primary" id="p-neu">Stelle anlegen</button>' +
            '</section>' + startHinweis();

        if (!aktiv.length && !importe.length) {
            html += '<section class="p-karte p-leer-karte"><h2 class="p-h3">Noch keine Stelle angelegt.</h2>' +
                '<p>Eine Stelle bei Werkstudia nennt, was Studierende wirklich wissen wollen: wie viele Stunden, ab wann, für welche Studienrichtung und zu welchem Lohn. ' +
                'Bevor sie online geht, schauen wir sie einmal an.</p>' +
                '<button type="button" class="ws-btn ws-btn-primary" data-neu>Erste Stelle anlegen</button></section>';
        } else {
            html += '<section class="p-abschnitt"><ul class="p-liste">' +
                aktiv.map(stelleZeile).join('') + importe.map(importZeile).join('') + '</ul></section>';
        }

        html += vorschlaegeHtml();

        if (beendet.length) {
            html += '<details class="p-abschnitt p-beendet"><summary>Beendete Stellen (' + beendet.length + ')</summary><ul class="p-liste">' +
                beendet.map(stelleZeile).join('') + '</ul></details>';
        }
        inhalt(html);

        var neu = function () { z.zeigeMaengel = false; z.bearbeite = { id: null, angaben: { arbeitsmodell: 'hybrid', studienfach_offen: true } }; editorZeigen(); };
        $('p-neu').addEventListener('click', neu);
        $('p-inhalt').querySelectorAll('[data-neu]').forEach(function (b) { b.addEventListener('click', neu); });
        $('p-inhalt').addEventListener('click', stellenKlick);
    }

    function stelleZeile(s) {
        var a = s.sichtbar === 'online' && s.online_angaben && s.pruefung !== 'abgelehnt' ? s.online_angaben : s.angaben;
        var st = statusVon(s);
        var info = [a.ort || (a.arbeitsmodell === 'remote' ? 'Remote' : ''), a.stunden_max ? (a.stunden_min ? a.stunden_min + '–' : 'bis ') + a.stunden_max + ' Std./Woche' : '', a.kategorie]
            .filter(Boolean).join(' · ');
        var zahlen = s.zahlen ? '<span class="p-zeile-zahlen">' + zahl(s.zahlen.geoeffnet) + ' geöffnet · ' + zahl(s.zahlen.gemerkt) + ' gemerkt · ' + zahl(s.zahlen.weiter) + ' zur Bewerbung</span>' : '';
        var knoepfe = [];
        if (s.sichtbar !== 'beendet') knoepfe.push('<button type="button" class="ws-btn ws-btn-quiet p-klein-knopf" data-bearbeiten="' + s.id + '">Bearbeiten</button>');
        if (s.sichtbar === 'online') knoepfe.push('<button type="button" class="ws-btn ws-btn-quiet p-klein-knopf" data-sichtbar="pausiert" data-id="' + s.id + '">Pausieren</button>');
        if (s.sichtbar === 'pausiert') knoepfe.push('<button type="button" class="ws-btn ws-btn-quiet p-klein-knopf" data-sichtbar="online" data-id="' + s.id + '">Wieder zeigen</button>');
        if (s.sichtbar !== 'beendet') knoepfe.push('<button type="button" class="p-text-knopf" data-sichtbar="beendet" data-id="' + s.id + '">' + (s.job_id ? 'Beenden' : 'Entwurf ablegen') + '</button>');
        knoepfe.push('<button type="button" class="p-text-knopf" data-kopieren="' + s.id + '">Als Vorlage nutzen</button>');
        return '<li class="p-zeile">' +
            '<div class="p-zeile-haupt">' +
                '<span class="p-status ' + st.klasse + '">' + t(st.text) + '</span>' +
                '<h3>' + t(a.titel || 'Ohne Titel') + '</h3>' +
                '<p class="p-zeile-info">' + t(info || 'Noch ohne Angaben') + '</p>' +
                (s.pruefung === 'abgelehnt' && s.hinweis ? '<p class="p-rueckfrage"><b>Unsere Rückfrage:</b> ' + t(s.hinweis) + '</p>' : '') +
                zahlen +
            '</div>' +
            '<div class="p-zeile-seite">' + checkHtml(s.angaben) + '<div class="p-zeile-knoepfe">' + knoepfe.join('') + '</div></div>' +
        '</li>';
    }

    function importZeile(s) {
        return '<li class="p-zeile p-zeile-import">' +
            '<div class="p-zeile-haupt">' +
                '<span class="p-status ' + (s.aktiv ? 'p-st-gruen' : 'p-st-aus') + '">' + (s.aktiv ? 'Online · aus ' + t(s.quelle_name || 'dem Bestand') : 'Nicht mehr ausgeschrieben') + '</span>' +
                '<h3>' + t(s.titel) + '</h3>' +
                '<p class="p-zeile-info">' + t([s.ort, s.stunden_pro_woche ? 'bis ' + s.stunden_pro_woche + ' Std./Woche' : 'ohne Stundenangabe', s.kategorie].filter(Boolean).join(' · ')) + '</p>' +
                (s.zahlen ? '<span class="p-zeile-zahlen">' + zahl(s.zahlen.geoeffnet) + ' geöffnet · ' + zahl(s.zahlen.gemerkt) + ' gemerkt · ' + zahl(s.zahlen.weiter) + ' zur Bewerbung</span>' : '') +
            '</div>' +
            '<div class="p-zeile-seite"><p class="p-klein">Diese Anzeige kommt aus ' + t(s.quelle_name || 'einer öffentlichen Quelle') + '. ' +
                'Macht eine vollständige Fassung daraus – sie ersetzt die importierte, sobald wir sie freigeben.</p>' +
                (s.aktiv ? '<div class="p-zeile-knoepfe"><button type="button" class="ws-btn ws-btn-quiet p-klein-knopf" data-aus-import="' + s.job_id + '">Vollständig machen</button></div>' : '') +
            '</div></li>';
    }

    function vorschlaegeHtml() {
        if (!z.vorschlaege.length) return '';
        return '<section class="p-abschnitt"><div class="p-karte p-vorschlaege">' +
            '<h2 class="p-h3">Eure Stelle ist vielleicht schon hier.</h2>' +
            '<p>Diese Anzeigen haben wir aus öffentlichen Quellen – mit eurem Namen als Arbeitgeber. Oft fehlen Stunden und Studienrichtung. ' +
            'Meldet eure: Nach unserer Bestätigung seht ihr ihre Zahlen und könnt sie vollständig machen.</p>' +
            '<ul class="p-vorschlag-liste">' + z.vorschlaege.map(function (v) {
                var rechts = v.anspruch === 'offen' ? '<span class="p-status p-st-blau">Wird bestätigt</span>'
                    : v.anspruch === 'abgelehnt' ? '<span class="p-status p-st-aus">Nicht bestätigt</span>'
                    : '<button type="button" class="ws-btn ws-btn-quiet p-klein-knopf" data-anspruch="' + v.job_id + '">Das ist unsere</button>';
                return '<li><div><b>' + t(v.titel) + '</b><span>' + t([v.arbeitgeber, v.ort, v.stunden_pro_woche ? 'bis ' + v.stunden_pro_woche + ' Std.' : 'ohne Stunden', v.quelle_name].filter(Boolean).join(' · ')) + '</span></div>' + rechts + '</li>';
            }).join('') + '</ul></div></section>';
    }

    async function stellenKlick(ev) {
        var b = ev.target.closest('button');
        if (!b) return;
        try {
            if (b.hasAttribute('data-bearbeiten')) { editorOeffnen(b.getAttribute('data-bearbeiten')); return; }
            if (b.hasAttribute('data-sichtbar')) {
                var ziel = b.getAttribute('data-sichtbar');
                if (ziel === 'beendet' && !confirm('Diese Stelle beenden? Sie verschwindet sofort für Studierende. Als Vorlage bleibt sie erhalten.')) return;
                b.disabled = true;
                var r = await rpc('partner_stelle_sichtbar', { p_id: b.getAttribute('data-id'), p_ziel: ziel });
                if (!r || !r.ok) throw new Error((r && r.grund) || 'Fehler');
                meldung(ziel === 'pausiert' ? 'Pausiert – für Studierende nicht mehr sichtbar.' : ziel === 'online' ? 'Wieder online.' : 'Beendet.');
            } else if (b.hasAttribute('data-kopieren')) {
                b.disabled = true;
                var k = await rpc('partner_stelle_kopieren', { p_id: b.getAttribute('data-kopieren') });
                if (!k || !k.ok) throw new Error('Fehler');
                await allesLaden();
                editorOeffnen(k.id);
                meldung('Kopie angelegt – als Entwurf.');
                return;
            } else if (b.hasAttribute('data-anspruch')) {
                b.disabled = true;
                var a = await rpc('partner_anspruch_melden', { p_job: b.getAttribute('data-anspruch') });
                if (!a || !a.ok) throw new Error('Fehler');
                meldung('Gemeldet. Wir bestätigen das kurz und melden uns.');
            } else if (b.hasAttribute('data-aus-import')) {
                b.disabled = true;
                var i = await rpc('partner_aus_import', { p_job: b.getAttribute('data-aus-import') });
                if (!i || !i.ok) throw new Error('Fehler');
                await allesLaden();
                editorOeffnen(i.id);
                meldung(i.schon_da ? 'Dazu gibt es schon einen Entwurf.' : 'Entwurf aus der Anzeige angelegt. Ergänzt, was fehlt.');
                return;
            } else return;
            await allesLaden();
            stellenZeigen();
        } catch (e) {
            b.disabled = false;
            meldung(fehlerText(e), 'fehler');
        }
    }

    /* ---------- Bearbeiten ---------- */

    function editorOeffnen(id) {
        var s = z.stellen.filter(function (x) { return x.art === 'eigen' && x.id === id; })[0];
        if (!s) { meldung('Diese Stelle gibt es nicht mehr.', 'fehler'); return; }
        z.bearbeite = { id: s.id, angaben: JSON.parse(JSON.stringify(s.angaben || {})), stelle: s };
        z.zeigeMaengel = false;
        if (z.reiter !== 'stellen') zeigeReiter('stellen'); else editorZeigen();
    }

    function feld(name, label, html, hilfe) {
        return '<label class="p-feld" data-feld="' + name + '"><span>' + label + '</span>' + html +
            (hilfe ? '<small>' + hilfe + '</small>' : '') + '</label>';
    }
    function eingabe(name, a, extra) {
        return '<input name="' + name + '" value="' + t(a[name] == null ? '' : a[name]) + '" ' + (extra || '') + '>';
    }

    function editorZeigen() {
        var b = z.bearbeite;
        var a = b.angaben;
        var s = b.stelle;
        var oben = '';
        if (s && s.pruefung === 'abgelehnt' && s.hinweis) {
            oben += '<div class="p-hinweis p-hinweis-rot"><span class="p-hinweis-zeichen" aria-hidden="true"></span><p><b>Unsere Rückfrage:</b> ' + t(s.hinweis) + '<br>Passt die Stelle an und reicht sie neu ein.</p></div>';
        }
        if (s && s.job_id && s.sichtbar !== 'beendet') {
            oben += '<div class="p-hinweis"><span class="p-hinweis-zeichen" aria-hidden="true"></span><p>Diese Stelle ist ' + (s.sichtbar === 'pausiert' ? 'pausiert' : 'online') +
                '. Änderungen prüfen wir, bevor sie sichtbar werden – bis dahin bleibt die bisherige Fassung stehen.</p></div>';
        }
        if (s && s.pruefung === 'eingereicht') {
            oben += '<div class="p-hinweis p-hinweis-blau"><span class="p-hinweis-zeichen" aria-hidden="true"></span><p>Eingereicht am ' + t(datum(s.eingereicht_am)) +
                '. Wenn ihr jetzt noch etwas ändert, holt ihr die Stelle zurück in den Entwurf.</p></div>';
        }
        var bereiche = '<option value="">Bitte wählen</option>' + BEREICHE.map(function (x) {
            return '<option' + (a.kategorie === x ? ' selected' : '') + '>' + t(x) + '</option>';
        }).join('');
        var modelle = Object.keys(MODELLE).map(function (k) {
            return '<label class="p-wahl"><input type="radio" name="arbeitsmodell" value="' + k + '"' + (a.arbeitsmodell === k ? ' checked' : '') + '><span>' + MODELLE[k] + '</span></label>';
        }).join('');

        inhalt(
            '<section class="p-kopfzeile">' +
                '<p class="ws-kicker"><a href="#stellen" id="p-zurueck">Stellen</a> / ' + (b.id ? 'Bearbeiten' : 'Neue Stelle') + '</p>' +
                '<h1 class="p-h1">' + (b.id ? 'Stelle bearbeiten.' : 'Neue Stelle.') + '<span>Was Studierende wissen wollen.</span></h1>' +
            '</section>' + oben +
            '<div class="p-editor">' +
                '<form class="p-editor-form" id="p-form" novalidate>' +
                    '<fieldset class="p-karte"><legend>Die Stelle</legend>' +
                        feld('titel', 'Titel', eingabe('titel', a, 'maxlength="120" placeholder="Werkstudent Datenanalyse (m/w/d)"')) +
                        feld('kategorie', 'Bereich', '<select name="kategorie">' + bereiche + '</select>', 'Danach filtern Studierende ihre Suche.') +
                        feld('beschreibung', 'Beschreibung', '<textarea name="beschreibung" rows="9" maxlength="8000" placeholder="Was macht man bei euch? Mit wem? Was sollte man mitbringen?">' + t(a.beschreibung || '') + '</textarea>',
                            '<span id="p-zeichen">0</span> Zeichen · mindestens 150. Zwischenüberschriften und Aufzählungen mit „-“ werden übernommen.') +
                        feld('faehigkeiten', 'Gesuchte Kenntnisse', eingabe('faehigkeiten', a, 'maxlength="400" placeholder="SQL, Excel, Englisch"'), 'Mit Komma trennen. Pro-Mitglieder gleichen damit ihren Lebenslauf ab.') +
                    '</fieldset>' +
                    '<fieldset class="p-karte"><legend>Zeit</legend>' +
                        '<div class="p-reihe">' +
                            feld('stunden_min', 'Stunden pro Woche – mindestens', eingabe('stunden_min', a, 'type="number" min="1" max="20" inputmode="numeric" placeholder="z. B. 12"')) +
                            feld('stunden_max', 'höchstens', eingabe('stunden_max', a, 'type="number" min="1" max="20" inputmode="numeric" placeholder="20"')) +
                        '</div>' +
                        '<div class="p-stunden" id="p-stunden" aria-hidden="true"></div>' +
                        '<label class="p-haken"><input type="checkbox" name="ferien_mehr"' + (a.ferien_mehr ? ' checked' : '') + '><span>In den Semesterferien sind mehr Stunden möglich</span></label>' +
                        '<div class="p-reihe">' +
                            feld('start', 'Start ab', eingabe('start', a, 'type="date"'), 'Leer lassen heißt: ab sofort.') +
                            feld('befristet', 'Befristung', '<select name="befristet"><option value="">Keine Angabe</option><option value="false"' + (a.befristet === false ? ' selected' : '') + '>Unbefristet</option><option value="true"' + (a.befristet === true ? ' selected' : '') + '>Befristet</option></select>') +
                        '</div>' +
                    '</fieldset>' +
                    '<fieldset class="p-karte"><legend>Ort</legend>' +
                        '<div class="p-wahlen" role="radiogroup" aria-label="Arbeitsmodell">' + modelle + '</div>' +
                        '<div class="p-reihe">' +
                            feld('ort', 'Arbeitsort', eingabe('ort', a, 'maxlength="120" placeholder="Köln" autocomplete="address-level2"')) +
                            feld('plz', 'PLZ', eingabe('plz', a, 'maxlength="5" inputmode="numeric" placeholder="50667" autocomplete="postal-code"'), 'Für die Entfernung, die Studierende sehen.') +
                        '</div>' +
                    '</fieldset>' +
                    '<fieldset class="p-karte"><legend>Wer passt</legend>' +
                        feld('studienfach', 'Studienrichtungen', eingabe('studienfach', a, 'maxlength="300" placeholder="Wirtschaftsinformatik, Informatik"'), 'Mit Komma trennen.') +
                        '<label class="p-haken"><input type="checkbox" name="studienfach_offen"' + (a.studienfach_offen !== false ? ' checked' : '') + '><span>Vergleichbare Studiengänge sind auch willkommen</span></label>' +
                        feld('semester_ab', 'Ab Semester', eingabe('semester_ab', a, 'type="number" min="1" max="12" inputmode="numeric" placeholder="egal"')) +
                    '</fieldset>' +
                    '<fieldset class="p-karte"><legend>Lohn</legend>' +
                        feld('lohn', 'Stundenlohn in Euro', eingabe('lohn', a, 'inputmode="decimal" maxlength="6" placeholder="16,50"'),
                            '<span id="p-lohn-hilfe">Freiwillig – aber Studierende vergleichen genau hier.</span>') +
                    '</fieldset>' +
                    '<fieldset class="p-karte"><legend>Bewerbung</legend>' +
                        feld('bewerbungsweg', 'Bewerbungslink oder Mailadresse', eingabe('bewerbungsweg', a, 'maxlength="500" placeholder="https://eurefirma.de/karriere/123"'),
                            'Hierhin führt der Knopf „Zur Bewerbung“. Wir geben keine Daten von Studierenden weiter.') +
                        feld('ansprechperson', 'Ansprechperson (freiwillig)', eingabe('ansprechperson', a, 'maxlength="120" placeholder="Frau Muster, Personal"')) +
                    '</fieldset>' +
                '</form>' +
                '<aside class="p-editor-seite">' +
                    '<div class="p-vorschau-rahmen">' +
                        '<p class="p-vorschau-titel">So sehen Studierende eure Stelle</p>' +
                        '<div id="p-vorschau"></div>' +
                    '</div>' +
                    '<div class="p-karte p-check-karte" id="p-check"></div>' +
                    '<div class="p-karte p-aktionen">' +
                        '<p class="p-form-antwort" id="p-maengel" role="status" hidden></p>' +
                        '<button type="button" class="ws-btn ws-btn-primary p-voll" id="p-einreichen">Zur Prüfung einreichen</button>' +
                        '<button type="button" class="ws-btn ws-btn-secondary p-voll" id="p-speichern">Als Entwurf speichern</button>' +
                        (s && s.pruefung === 'eingereicht' ? '<button type="button" class="p-text-knopf" id="p-zurueckholen">Einreichen zurücknehmen</button>' : '') +
                        '<p class="p-klein">Wir schauen jede Stelle einmal an, bevor sie online geht – meist innerhalb eines Werktags.</p>' +
                    '</div>' +
                '</aside>' +
            '</div>'
        );

        var form = $('p-form');
        var aktualisieren = function () {
            b.angaben = formLesen(form);
            vorschauZeichnen(b.angaben);
        };
        form.addEventListener('input', function () { z.dirty = true; aktualisieren(); });
        form.addEventListener('change', function () { z.dirty = true; aktualisieren(); });
        aktualisieren();

        $('p-zurueck').addEventListener('click', function (ev) {
            ev.preventDefault();
            if (z.dirty && !confirm('Ungespeicherte Änderungen gehen verloren. Trotzdem zurück?')) return;
            z.dirty = false; z.bearbeite = null; stellenZeigen();
        });
        $('p-speichern').addEventListener('click', function () { speichern(false); });
        $('p-einreichen').addEventListener('click', function () { speichern(true); });
        if ($('p-zurueckholen')) $('p-zurueckholen').addEventListener('click', async function () {
            try { await rpc('partner_stelle_zurueckholen', { p_id: b.id }); await allesLaden(); editorOeffnen(b.id); meldung('Zurück im Entwurf.'); }
            catch (e) { meldung(fehlerText(e), 'fehler'); }
        });
    }

    function formLesen(form) {
        var a = {};
        ['titel', 'kategorie', 'beschreibung', 'faehigkeiten', 'start', 'ort', 'plz', 'studienfach', 'lohn', 'bewerbungsweg', 'ansprechperson'].forEach(function (n) {
            var el = form.elements[n];
            var v = el ? String(el.value || '').trim() : '';
            if (v) a[n] = v;
        });
        ['stunden_min', 'stunden_max', 'semester_ab'].forEach(function (n) {
            var v = parseInt(form.elements[n].value, 10);
            if (!isNaN(v)) a[n] = v;
        });
        var m = form.querySelector('[name="arbeitsmodell"]:checked');
        if (m) a.arbeitsmodell = m.value;
        a.ferien_mehr = form.elements.ferien_mehr.checked;
        a.studienfach_offen = form.elements.studienfach_offen.checked;
        var bf = form.elements.befristet.value;
        if (bf) a.befristet = bf === 'true';
        if (a.plz) a.plz = a.plz.replace(/\s/g, '');
        if (a.bewerbungsweg && /^www\./i.test(a.bewerbungsweg)) a.bewerbungsweg = 'https://' + a.bewerbungsweg;
        if (a.bewerbungsweg && /^http:\/\//i.test(a.bewerbungsweg)) a.bewerbungsweg = a.bewerbungsweg.replace(/^http:/i, 'https:');
        return a;
    }

    /*  Dieselben Regeln wie in der Datenbank (_partner_angaben_maengel),
        damit die Seite schon vor dem Absenden sagt, was fehlt.  */
    function maengel(a) {
        var m = [];
        var titel = (a.titel || '').trim();
        if (titel.length < 5 || titel.length > 120) m.push('titel');
        if (['vor_ort', 'hybrid', 'remote'].indexOf(a.arbeitsmodell) < 0) m.push('arbeitsmodell');
        if (a.arbeitsmodell !== 'remote' && (a.ort || '').trim().length < 2) m.push('ort');
        if (a.plz && !/^\d{5}$/.test(a.plz)) m.push('plz');
        if (!a.stunden_max || a.stunden_max < 1 || a.stunden_max > 20) m.push('stunden_max');
        if (a.stunden_min != null && (a.stunden_min < 1 || a.stunden_min > (a.stunden_max || 20))) m.push('stunden_min');
        if (BEREICHE.indexOf(a.kategorie) < 0) m.push('kategorie');
        var bl = (a.beschreibung || '').trim().length;
        if (bl < 150) m.push('beschreibung');
        if (bl > 8000) m.push('beschreibung_lang');
        var w = a.bewerbungsweg || '';
        if (!(/^https:\/\/\S{4,}$/i.test(w) || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(w))) m.push('bewerbungsweg');
        if (a.lohn) { var l = Number(String(a.lohn).replace(',', '.')); if (isNaN(l) || l < 5 || l > 100) m.push('lohn'); }
        return m;
    }

    function lohnText(l) {
        if (!l) return '';
        var n = Number(String(l).replace(',', '.'));
        if (isNaN(n)) return '';
        return (n % 1 === 0 ? String(n) : n.toFixed(2).replace('.', ',')) + ' € pro Stunde';
    }

    function vorschauZeichnen(a) {
        var zeichen = $('p-zeichen');
        if (zeichen) zeichen.textContent = zahl((a.beschreibung || '').length);

        // Stunden als Wochenplan: 20 Blöcke, die Grenze im Semester.
        var st = $('p-stunden');
        if (st) {
            var max = Math.min(a.stunden_max || 0, 20), min = Math.min(a.stunden_min || 0, max);
            var b = '';
            for (var i = 1; i <= 20; i++) b += '<i class="' + (i <= min ? 'p-fest' : i <= max ? 'p-voll' : '') + '"></i>';
            st.innerHTML = '<span class="p-stunden-bloecke">' + b + '</span><span class="p-stunden-text">' +
                (max ? (min ? min + ' bis ' : 'bis ') + max + ' Stunden · Grenze im Semester: 20' : 'Ein Block = eine Stunde pro Woche · Grenze im Semester: 20') + '</span>';
        }

        var lohnHilfe = $('p-lohn-hilfe');
        if (lohnHilfe) {
            var l = Number(String(a.lohn || '').replace(',', '.'));
            if (a.lohn && z.mindestlohn && !isNaN(l) && l < z.mindestlohn) {
                lohnHilfe.innerHTML = '<b class="p-warn">Liegt unter dem gesetzlichen Mindestlohn von ' + String(z.mindestlohn).replace('.', ',') + ' €.</b> Der gilt auch für Werkstudierende – bitte prüfen.';
            } else {
                lohnHilfe.textContent = 'Freiwillig – aber Studierende vergleichen genau hier.';
            }
        }

        var schilder = [];
        if (a.stunden_max) schilder.push((a.stunden_min ? a.stunden_min + '–' : 'bis ') + a.stunden_max + ' Std./Woche');
        if (a.arbeitsmodell) schilder.push(MODELLE[a.arbeitsmodell]);
        if (a.lohn && lohnText(a.lohn)) schilder.push(lohnText(a.lohn));
        if (a.start) schilder.push('ab ' + datum(a.start));
        if (a.ferien_mehr) schilder.push('Ferien: mehr möglich');
        var firma = z.ich && z.ich.firma ? z.ich.firma.name : '';
        var v = $('p-vorschau');
        if (v) v.innerHTML =
            '<article class="p-vorschau-karte">' +
                '<p class="p-vorschau-firma">' + t(firma) + '</p>' +
                '<h3>' + t(a.titel || 'Titel der Stelle') + '</h3>' +
                '<p class="p-vorschau-ort">' + t([a.ort || (a.arbeitsmodell === 'remote' ? 'Remote' : 'Ort'), a.kategorie].filter(Boolean).join(' · ')) + '</p>' +
                '<div class="p-vorschau-schilder">' + (schilder.length ? schilder.map(function (x) { return '<span class="ws-tag">' + t(x) + '</span>'; }).join('') : '<span class="p-leise">Stunden, Lohn und Start erscheinen hier.</span>') + '</div>' +
                (a.studienfach ? '<p class="p-vorschau-fach"><b>Passt zu:</b> ' + t(a.studienfach) + (a.studienfach_offen !== false ? ' (oder vergleichbar)' : '') + (a.semester_ab ? ' · ab ' + a.semester_ab + '. Semester' : '') + '</p>' : '') +
                (a.beschreibung ? '<p class="p-vorschau-text">' + t(a.beschreibung.slice(0, 220)) + (a.beschreibung.length > 220 ? ' …' : '') + '</p>' : '') +
                '<span class="p-vorschau-knopf">Zur Bewerbung</span>' +
            '</article>';

        var c = $('p-check');
        if (c) c.innerHTML = checkHtml(a, true);

        // Fehlende Pflichtangaben am Feld markieren
        var m = maengel(a);
        document.querySelectorAll('#p-form [data-feld]').forEach(function (f) {
            f.classList.toggle('p-fehlt', z.zeigeMaengel === true && m.indexOf(f.getAttribute('data-feld')) >= 0);
        });
    }

    async function speichern(einreichen) {
        var b = z.bearbeite;
        var a = formLesen($('p-form'));
        var antwort = $('p-maengel');
        antwort.hidden = true;
        if (einreichen) {
            var m = maengel(a);
            if (m.length) {
                z.zeigeMaengel = true;
                vorschauZeichnen(a);
                antwort.hidden = false; antwort.className = 'p-form-antwort p-fehler';
                antwort.innerHTML = '<b>Noch offen:</b><br>' + m.map(function (x) { return '– ' + t(MANGEL[x] || x); }).join('<br>');
                var erstes = document.querySelector('#p-form .p-fehlt input, #p-form .p-fehlt select, #p-form .p-fehlt textarea');
                if (erstes) erstes.focus();
                return;
            }
        }
        var k1 = $('p-speichern'), k2 = $('p-einreichen');
        k1.disabled = k2.disabled = true;
        try {
            var r = await rpc('partner_stelle_speichern', { p_id: b.id, p_angaben: a });
            if (!r || !r.ok) throw new Error((r && r.grund) || 'Fehler');
            b.id = r.id;
            z.dirty = false;
            if (einreichen) {
                var e = await rpc('partner_stelle_einreichen', { p_id: r.id });
                if (!e || !e.ok) {
                    if (e && e.grund === 'unveraendert') { meldung('Diese Fassung ist schon online.'); }
                    else if (e && e.grund === 'maengel') {
                        antwort.hidden = false; antwort.className = 'p-form-antwort p-fehler';
                        antwort.innerHTML = '<b>Noch offen:</b><br>' + (e.maengel || []).map(function (x) { return '– ' + t(MANGEL[x] || x); }).join('<br>');
                        await allesLaden();
                        return;
                    } else throw new Error((e && e.grund) || 'Fehler');
                } else {
                    meldung('Eingereicht. Wir schauen sie uns an und melden uns.');
                }
                await allesLaden();
                z.bearbeite = null;
                stellenZeigen();
                return;
            }
            await allesLaden();
            var s = z.stellen.filter(function (x) { return x.id === r.id; })[0];
            if (s) b.stelle = s;
            meldung('Gespeichert.');
        } catch (e2) {
            meldung(e2.message === 'zu_viele' ? 'Höchstens 60 laufende Stellen. Beendet ältere, um neue anzulegen.' : fehlerText(e2), 'fehler');
        } finally {
            if ($('p-speichern')) { $('p-speichern').disabled = false; $('p-einreichen').disabled = false; }
        }
    }

    /* ============================================================
       Firma & Team
       ============================================================ */

    function firmaZeigen() {
        var f = z.ich.firma;
        var inhaber = z.ich.rolle === 'inhaber';
        var mitglieder = (z.ich.mitglieder || []).map(function (m) {
            return '<li><span>' + t(m.email) + (m.ich ? ' <em>(ihr)</em>' : '') + '</span><span class="p-leise">' + (m.rolle === 'inhaber' ? 'Verantwortlich' : 'Mitglied') + ' · seit ' + t(datum(m.seit)) + '</span></li>';
        }).join('');
        var einladungen = (z.ich.einladungen || []).map(function (e) {
            return '<li><span>' + t(e.email) + '</span><span class="p-leise">eingeladen am ' + t(datum(e.seit)) + '</span>' +
                (inhaber ? '<button type="button" class="p-text-knopf" data-zurueckziehen="' + e.id + '">Zurückziehen</button>' : '') + '</li>';
        }).join('');

        inhalt(
            '<section class="p-kopfzeile"><p class="ws-kicker">Firma &amp; Team</p>' +
            '<h1 class="p-h1">' + t(f.name) + '<span>bei Werkstudia.</span></h1></section>' +
            '<div class="p-zwei">' +
                '<form class="p-karte" id="p-firma-form" novalidate>' +
                    '<h2 class="p-h3">Angaben zur Firma</h2>' +
                    '<dl class="p-werte p-werte-text"><div><dt>Name</dt><dd>' + t(f.name) + '</dd></div>' +
                    '<div><dt>Webseite</dt><dd>' + (f.webseite ? t(f.webseite) : '–') + '</dd></div></dl>' +
                    '<p class="p-klein">Name oder Webseite ändern? Kurze Mail an <a href="mailto:kontakt@werkstudia.de?subject=Firmenangaben">kontakt@werkstudia.de</a> – so kann sich niemand als eure Firma ausgeben.</p>' +
                    feld('ort', 'Hauptsitz', '<input name="ort" maxlength="120" value="' + t(f.ort || '') + '">') +
                    feld('ansprechperson', 'Ansprechperson für Werkstudia', '<input name="ansprechperson" maxlength="120" value="' + t(f.ansprechperson || '') + '">') +
                    '<button class="ws-btn ws-btn-secondary" type="submit">Speichern</button>' +
                '</form>' +
                '<div class="p-karte">' +
                    '<h2 class="p-h3">Team</h2>' +
                    '<ul class="p-team">' + mitglieder + einladungen + '</ul>' +
                    (inhaber ? '<form id="p-einladen" class="p-einladen" novalidate>' +
                        feld('kollege', 'Kollegin oder Kollegen einladen', '<input type="email" name="kollege" autocomplete="off" placeholder="name@' + t(((z.ich.mitglieder || []).filter(function (m) { return m.ich; })[0] || { email: '@eurefirma.de' }).email.split('@')[1]) + '">',
                            'Nur Adressen eurer Firmen-Domain. Eingeladene melden sich unter werkstudia.de/partner mit ihrer Adresse an.') +
                        '<button class="ws-btn ws-btn-secondary" type="submit">Einladen</button></form>'
                        : '<p class="p-klein">Einladen kann, wer bei euch für Werkstudia verantwortlich ist.</p>') +
                '</div>' +
            '</div>' +
            '<section class="p-karte p-konditionen">' +
                '<h2 class="p-h3">Eure Konditionen als Gründungspartner</h2>' +
                '<ul class="p-haken-liste">' +
                    '<li>0 € – keine Laufzeit, keine Unterschrift.</li>' +
                    '<li>Wir pflegen eure Stellen mit: Stunden, Studienrichtung, Ort.</li>' +
                    '<li>Beenden mit einer kurzen Mail.</li>' +
                    '<li>Ändern sich die Konditionen, erfahrt ihr es zuerst und mit Vorlauf.</li>' +
                '</ul>' +
            '</section>'
        );

        $('p-firma-form').addEventListener('submit', async function (ev) {
            ev.preventDefault();
            var fm = ev.target;
            try {
                await rpc('partner_firma_speichern', { p_angaben: { ort: fm.elements.ort.value, ansprechperson: fm.elements.ansprechperson.value } });
                z.ich = await rpc('partner_ich');
                meldung('Gespeichert.');
            } catch (e) { meldung(fehlerText(e), 'fehler'); }
        });
        if ($('p-einladen')) $('p-einladen').addEventListener('submit', async function (ev) {
            ev.preventDefault();
            var mail = ev.target.elements.kollege.value.trim();
            try {
                var r = await rpc('partner_kollege_einladen', { p_email: mail });
                if (!r || !r.ok) {
                    meldung(r && r.grund === 'andere_domain' ? 'Bitte eine Adresse mit @' + r.domain + '.' :
                            r && r.grund === 'adresse' ? 'Bitte eine gültige Mailadresse.' :
                            r && r.grund === 'zu_viele' ? 'Höchstens 15 Einladungen.' : 'Das hat nicht geklappt.', 'fehler');
                    return;
                }
                z.ich = await rpc('partner_ich');
                firmaZeigen();
                meldung('Eingeladen. Sagt kurz Bescheid: Anmelden unter werkstudia.de/partner.');
            } catch (e) { meldung(fehlerText(e), 'fehler'); }
        });
        $('p-inhalt').querySelectorAll('[data-zurueckziehen]').forEach(function (b) {
            b.addEventListener('click', async function () {
                try {
                    await rpc('partner_einladung_zurueckziehen', { p_id: Number(b.getAttribute('data-zurueckziehen')) });
                    z.ich = await rpc('partner_ich');
                    firmaZeigen();
                } catch (e) { meldung(fehlerText(e), 'fehler'); }
            });
        });
    }

    /* ============================================================
       Prüfen (nur Werkstudia)
       ============================================================ */

    var FELDNAMEN = {
        titel: 'Titel', kategorie: 'Bereich', beschreibung: 'Beschreibung', faehigkeiten: 'Kenntnisse',
        stunden_min: 'Stunden min.', stunden_max: 'Stunden max.', ferien_mehr: 'Ferien mehr', start: 'Start',
        befristet: 'Befristet', arbeitsmodell: 'Modell', ort: 'Ort', plz: 'PLZ', studienfach: 'Studienrichtung',
        studienfach_offen: 'Vergleichbare ok', semester_ab: 'Ab Semester', lohn: 'Lohn', bewerbungsweg: 'Bewerbungsweg',
        ansprechperson: 'Ansprechperson'
    };

    function wertText(k, v) {
        if (v === true) return 'ja';
        if (v === false) return 'nein';
        if (v == null || v === '') return '–';
        if (k === 'arbeitsmodell') return MODELLE[v] || v;
        return String(v);
    }

    async function pruefenZeigen() {
        inhalt('<p class="p-laedt">Wird geladen …</p>');
        try { z.team = await rpc('team_uebersicht'); } catch (e) { inhalt(karteFehler(fehlerText(e))); return; }
        if (!z.team || !z.team.ok) { inhalt(karteFehler('Kein Zugang.')); return; }
        var T = z.team;
        var p = $('p-punkt-pruefen');
        var offen = T.einreichungen.length + T.ansprueche.length;
        if (p) { p.hidden = !offen; p.textContent = offen || ''; }

        var einr = T.einreichungen.map(function (s) {
            var a = s.angaben, o = s.online_angaben;
            var zeilen = Object.keys(FELDNAMEN).filter(function (k) { return a[k] != null || (o && o[k] != null); }).map(function (k) {
                var neu = wertText(k, a[k]);
                var alt = o ? wertText(k, o[k]) : null;
                var anders = o && neu !== alt;
                var lang = k === 'beschreibung';
                return '<tr class="' + (anders ? 'p-anders' : '') + '"><th>' + FELDNAMEN[k] + '</th><td>' +
                    (lang ? '<div class="p-lang">' + t(neu) + '</div>' : t(neu)) +
                    (anders ? '<small>vorher: ' + t(lang ? alt.slice(0, 120) + (alt.length > 120 ? ' …' : '') : alt) + '</small>' : '') + '</td></tr>';
            }).join('');
            return '<li class="p-karte p-pruef">' +
                '<div class="p-pruef-kopf"><div><span class="p-status ' + (o ? 'p-st-blau' : '') + '">' + (o ? 'Änderung einer Online-Stelle' : s.ersetzt_job_id ? 'Ersetzt eine Import-Anzeige' : 'Neue Stelle') + '</span>' +
                '<h3>' + t(a.titel) + '</h3><p class="p-leise">' + t(s.firma) + (s.firma_webseite ? (webLink(s.firma_webseite) ? ' · <a href="' + t(webLink(s.firma_webseite)) + '" target="_blank" rel="noopener noreferrer">' + t(s.firma_webseite) + '</a>' : ' · ' + t(s.firma_webseite)) : '') + ' · eingereicht ' + t(datum(s.eingereicht_am)) + '</p></div>' +
                checkHtml(a) + '</div>' +
                '<table class="p-tabelle">' + zeilen + '</table>' +
                (a.bewerbungsweg && /^https:/.test(a.bewerbungsweg) ? '<p class="p-klein"><a href="' + t(a.bewerbungsweg) + '" target="_blank" rel="noopener noreferrer">Bewerbungslink öffnen</a> – passt er zur Firma?</p>' : '') +
                '<div class="p-pruef-knoepfe">' +
                    '<button type="button" class="ws-btn ws-btn-primary p-klein-knopf" data-freigeben="' + s.id + '"' + (s.maengel && s.maengel.length ? ' disabled' : '') + '>Freigeben</button>' +
                    '<details class="p-zurueckgeben"><summary class="ws-btn ws-btn-quiet p-klein-knopf">Zurückgeben</summary>' +
                        '<label class="p-feld"><span>Hinweis an die Firma</span><textarea rows="3" maxlength="600" data-hinweis-fuer="' + s.id + '" placeholder="Was soll geändert werden?"></textarea></label>' +
                        '<button type="button" class="ws-btn ws-btn-secondary p-klein-knopf" data-ablehnen="' + s.id + '">Mit Hinweis zurückgeben</button></details>' +
                '</div></li>';
        }).join('');

        var ansp = T.ansprueche.map(function (a) {
            return '<li class="p-zeile"><div class="p-zeile-haupt"><span class="p-status">' + t(a.firma) + ' sagt: unsere</span><h3>' + t(a.titel) + '</h3>' +
                '<p class="p-zeile-info">In der Anzeige: ' + t(a.arbeitgeber) + ' · ' + t(a.ort || '') + ' · ' + t(a.quelle_name || '') + '</p>' +
                (webLink(a.bewerbungslink) ? '<p class="p-klein"><a href="' + t(webLink(a.bewerbungslink)) + '" target="_blank" rel="noopener noreferrer">Anzeige beim Arbeitgeber</a>' + (a.firma_webseite ? ' · Firmen-Webseite: ' + t(a.firma_webseite) : '') + '</p>' : '') +
                '</div><div class="p-zeile-knoepfe">' +
                '<button type="button" class="ws-btn ws-btn-primary p-klein-knopf" data-anspruch-ok="' + a.firma_id + '|' + a.job_id + '">Bestätigen</button>' +
                '<button type="button" class="p-text-knopf" data-anspruch-nein="' + a.firma_id + '|' + a.job_id + '">Ablehnen</button></div></li>';
        }).join('');

        var wl = T.warteliste.map(function (w) {
            return '<li class="p-zeile"><div class="p-zeile-haupt"><span class="p-status ' + (w.freigeschaltet ? 'p-st-gruen' : '') + '">' + (w.freigeschaltet ? 'Freigeschaltet' : 'Wartet seit ' + t(datum(w.erstellt))) + '</span>' +
                '<h3>' + t(w.firma) + '</h3><p class="p-zeile-info">' + t([w.ansprechperson, w.email, w.ort, w.stunden].filter(Boolean).join(' · ')) + '</p>' +
                (w.webseite ? '<p class="p-klein">' + (webLink(w.webseite) ? '<a href="' + t(webLink(w.webseite)) + '" target="_blank" rel="noopener noreferrer">' + t(w.webseite) + '</a>' : t(w.webseite)) + '</p>' : '') + '</div>' +
                '<div class="p-zeile-knoepfe">' + (w.freigeschaltet ? '<a class="ws-btn ws-btn-quiet p-klein-knopf" href="' + t(einladungsMail(w)) + '">Mail an ' + t(w.email) + '</a>'
                    : '<button type="button" class="ws-btn ws-btn-primary p-klein-knopf" data-freischalten="' + w.id + '">Freischalten</button>') + '</div></li>';
        }).join('');

        var firmen = T.firmen.map(function (f) {
            return '<li class="p-zeile"><div class="p-zeile-haupt"><h3>' + t(f.name) + '</h3><p class="p-zeile-info">' +
                f.mitglieder + ' Konto/Konten · ' + f.eingeladen + ' offene Einladung(en) · ' + f.online + ' Stelle(n) online · seit ' + t(datum(f.seit)) + '</p></div>' +
                '<form class="p-namen" data-namen-fuer="' + f.id + '">' + feld('namen', 'Namen in importierten Anzeigen', '<input name="namen" value="' + t((f.namen_im_import || []).join(', ')) + '" placeholder="z. B. Beispiel Logistik Köln GmbH">', 'Mit Komma trennen. Daraus entsteht „Eure Stelle ist vielleicht schon hier“.') +
                '<button type="submit" class="ws-btn ws-btn-quiet p-klein-knopf">Speichern</button></form></li>';
        }).join('');

        inhalt(
            '<section class="p-kopfzeile"><p class="ws-kicker">Nur für Werkstudia</p>' +
            '<h1 class="p-h1">Prüfen.<span>' + (offen ? offen + ' offen.' : 'Alles erledigt.') + '</span></h1></section>' +
            '<section class="p-abschnitt"><h2 class="p-h3">Eingereichte Stellen (' + T.einreichungen.length + ')</h2>' +
                (einr ? '<ul class="p-liste">' + einr + '</ul>' : '<p class="p-leer">Nichts zu prüfen.</p>') + '</section>' +
            '<section class="p-abschnitt"><h2 class="p-h3">„Das ist unsere“ (' + T.ansprueche.length + ')</h2>' +
                (ansp ? '<ul class="p-liste">' + ansp + '</ul>' : '<p class="p-leer">Keine Meldungen.</p>') + '</section>' +
            '<section class="p-abschnitt"><h2 class="p-h3">Warteliste für Unternehmen (' + T.warteliste.length + ')</h2>' +
                (wl ? '<ul class="p-liste">' + wl + '</ul>' : '<p class="p-leer">Noch keine Einträge.</p>') + '</section>' +
            '<section class="p-abschnitt"><h2 class="p-h3">Partnerfirmen (' + T.firmen.length + ')</h2>' +
                (firmen ? '<ul class="p-liste">' + firmen + '</ul>' : '<p class="p-leer">Noch keine.</p>') +
                '<details class="p-karte p-direkt"><summary>Firma ohne Wartelisten-Eintrag anlegen</summary>' +
                '<form id="p-firma-neu" novalidate><div class="p-reihe">' +
                    feld('name', 'Firma', '<input name="name" maxlength="160">') + feld('email', 'Mailadresse (wird eingeladen)', '<input name="email" type="email">') +
                '</div><div class="p-reihe">' + feld('webseite', 'Webseite', '<input name="webseite" placeholder="https://">') + feld('ort', 'Ort', '<input name="ort">') + '</div>' +
                '<button class="ws-btn ws-btn-secondary" type="submit">Anlegen und einladen</button></form></details>' +
            '</section>'
        );

        var c = $('p-inhalt');
        c.addEventListener('click', pruefKlick);
        c.querySelectorAll('[data-namen-fuer]').forEach(function (f) {
            f.addEventListener('submit', async function (ev) {
                ev.preventDefault();
                var namen = f.elements.namen.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
                try { await rpc('team_import_namen', { p_firma: f.getAttribute('data-namen-fuer'), p_namen: namen }); meldung('Gespeichert.'); }
                catch (e) { meldung(fehlerText(e), 'fehler'); }
            });
        });
        $('p-firma-neu').addEventListener('submit', async function (ev) {
            ev.preventDefault();
            var f = ev.target.elements;
            try {
                var r = await rpc('team_firma_anlegen', { p_name: f.name.value, p_email: f.email.value, p_webseite: f.webseite.value, p_ort: f.ort.value });
                if (!r || !r.ok) { meldung('Name und Mailadresse prüfen.', 'fehler'); return; }
                meldung('Angelegt und eingeladen.');
                location.href = einladungsMail({ email: f.email.value.trim(), ansprechperson: '' });
                pruefenZeigen();
            } catch (e) { meldung(fehlerText(e), 'fehler'); }
        });
    }

    function einladungsMail(w) {
        var gruss = w.ansprechperson ? 'Hallo ' + w.ansprechperson + ',' : 'Hallo,';
        var text = gruss + '\n\n' +
            'ihr seid als Gründungspartner bei Werkstudia freigeschaltet.\n\n' +
            'Unter https://werkstudia.de/partner meldet ihr euch mit dieser Adresse (' + w.email + ') an. ' +
            'Ihr bekommt dann einen Anmeldelink per Mail – ein Passwort braucht ihr nicht.\n\n' +
            'Dort legt ihr eure Werkstudentenstellen an. Bevor eine Stelle online geht, schaue ich sie mir einmal an. ' +
            'Ab dem Start am 1. Februar 2027 seht ihr dort auch, wie oft eure Stellen geöffnet, gemerkt und zur Bewerbung angeklickt werden.\n\n' +
            'Bei Fragen einfach auf diese Mail antworten.\n\nViele Grüße\n[Name des Betreibers]\nWerkstudia';
        return 'mailto:' + encodeURIComponent(w.email) + '?subject=' + encodeURIComponent('Euer Zugang zum Werkstudia-Partnerbereich') + '&body=' + encodeURIComponent(text);
    }

    async function pruefKlick(ev) {
        var b = ev.target.closest('button');
        if (!b) return;
        try {
            if (b.hasAttribute('data-freigeben')) {
                b.disabled = true;
                var r = await rpc('team_entscheiden', { p_id: b.getAttribute('data-freigeben'), p_ok: true, p_hinweis: null });
                if (!r || !r.ok) throw new Error((r && r.grund) || 'Fehler');
                meldung('Freigegeben – die Stelle ist online.');
            } else if (b.hasAttribute('data-ablehnen')) {
                var id = b.getAttribute('data-ablehnen');
                var feldH = document.querySelector('[data-hinweis-fuer="' + id + '"]');
                var h = feldH ? feldH.value.trim() : '';
                if (h.length < 5) { meldung('Bitte kurz schreiben, was geändert werden soll.', 'fehler'); if (feldH) feldH.focus(); return; }
                b.disabled = true;
                var r2 = await rpc('team_entscheiden', { p_id: id, p_ok: false, p_hinweis: h });
                if (!r2 || !r2.ok) throw new Error('Fehler');
                meldung('Zurückgegeben. Die Firma sieht den Hinweis im Partnerbereich.');
            } else if (b.hasAttribute('data-anspruch-ok') || b.hasAttribute('data-anspruch-nein')) {
                var ok = b.hasAttribute('data-anspruch-ok');
                var teile = b.getAttribute(ok ? 'data-anspruch-ok' : 'data-anspruch-nein').split('|');
                b.disabled = true;
                await rpc('team_anspruch_entscheiden', { p_firma: teile[0], p_job: teile[1], p_ok: ok });
                meldung(ok ? 'Bestätigt.' : 'Abgelehnt.');
            } else if (b.hasAttribute('data-freischalten')) {
                b.disabled = true;
                var f = await rpc('team_freischalten', { p_warteliste_id: Number(b.getAttribute('data-freischalten')) });
                if (!f || !f.ok) throw new Error('Fehler');
                meldung('Freigeschaltet. Jetzt die Mail an ' + f.email + ' schicken.');
                location.href = einladungsMail(f);
            } else return;
            pruefenZeigen();
        } catch (e) {
            b.disabled = false;
            meldung(fehlerText(e), 'fehler');
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los);
    else los();
})();
