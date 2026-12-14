/* ============================================================
   Werkstudia · Prüfungsphase-Pause (Free, seit 31.10.2026)
   ------------------------------------------------------------
   Wer für Klausuren lernt, soll keine Stellenmails bekommen.
   Für einen Zeitraum (höchstens zehn Wochen) schaltet die Datenbank
   die eigenen Schalter still (Stellenmail, Suchmeldungen, Nachfassen)
   und danach wieder so ein, wie sie waren. Fällige Nachfass-Termine
   rutschen auf den Tag nach der Pause. Selbst eingetragene Fristen
   und beobachtete Arbeitgeber laufen weiter (die Seite sagt das).

   Gespeichert und beachtet wird auf dem Server (pause_setzen,
   meine_pause). Gibt es die Funktion dort noch nicht, bleibt
   alles hier unsichtbar.

   Profil:    #ws-pause-block  (Kasten zum Einstellen)
   Übersicht: #ws-pause-hinweis (schmale Zeile, nur während der Pause)
   ============================================================ */

(function () {

    var STAND = null;   // { bis, heute, hoechstens } oder null = gibt es nicht

    function t(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function tagPlus(iso, n) {
        var d = new Date(iso + 'T12:00:00');
        d.setDate(d.getDate() + n);
        return d.toISOString().slice(0, 10);
    }

    function datumLang(iso) {
        return new Date(iso + 'T12:00:00').toLocaleDateString('de-DE',
            { weekday: 'short', day: 'numeric', month: 'long' });
    }

    function tageBis(iso) {
        return Math.round((new Date(iso + 'T12:00:00') - new Date(STAND.heute + 'T12:00:00')) / 86400000);
    }

    async function laden() {
        var c = window.WS && WS.db();
        if (!c) return null;
        try {
            var res = await c.rpc('meine_pause');
            if (res.error || !res.data || res.data.ok !== true) return null;
            var heute = res.data.heute || new Date().toISOString().slice(0, 10);
            STAND = {
                bis: res.data.bis || null,
                heute: heute,
                hoechstens: res.data.hoechstens || tagPlus(heute, 70)
            };
            return STAND;
        } catch (e) { return null; }
    }

    async function setzen(bis) {
        var res = await WS.db().rpc('pause_setzen', { p_bis: bis });
        if (res.error) throw new Error(res.error.message);
        var d = res.data || {};
        if (d.ok === false) {
            var f = new Error(d.text || 'Das hat nicht geklappt.');
            f.anzeigen = true;
            throw f;
        }
        STAND.bis = d.bis || null;
        return d;
    }

    /* ---------- Profil: der Kasten ---------- */

    var DAUER = [
        { wochen: 2, text: '2 Wochen' },
        { wochen: 4, text: '4 Wochen' },
        { wochen: 6, text: '6 Wochen' }
    ];

    function profilKasten() {
        var block = document.getElementById('ws-pause-block');
        var box = document.getElementById('ws-pause');
        var stat = document.getElementById('ws-pause-status');
        if (!block || !box) return;

        block.hidden = false;
        var gewaehlt = tagPlus(STAND.heute, 28);

        function zeichne() {
            if (STAND.bis) {
                var rest = tageBis(STAND.bis);
                box.innerHTML =
                    '<div class="ws-pause-an">' +
                        '<span class="ws-pause-marke">Pause läuft</span>' +
                        '<p class="ws-pause-satz">Bis einschließlich <b>' + t(datumLang(STAND.bis)) + '</b> ' +
                        'bekommst du keine Mails zu neuen Stellen und gespeicherten Suchen und keine Erinnerung ans Nachfassen. ' +
                        (rest <= 0 ? 'Heute ist der letzte Tag.' : 'Noch ' + rest + (rest === 1 ? ' Tag.' : ' Tage.')) +
                        ' Viel Erfolg!</p>' +
                    '</div>' +
                    '<div class="ws-pause-felder">' +
                        '<label>Pause ändern bis <input type="date" id="ws-pause-datum" min="' + t(STAND.heute) + '" ' +
                            'max="' + t(STAND.hoechstens) + '" value="' + t(STAND.bis) + '"></label>' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-pause-sichern>Speichern</button>' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-pause-ende>Pause jetzt beenden</button>' +
                    '</div>';
            } else {
                box.innerHTML =
                    '<div class="ws-briefchips" id="ws-pause-dauer">' +
                        DAUER.map(function (d) {
                            var wert = tagPlus(STAND.heute, d.wochen * 7);
                            return '<button class="ws-briefchip" type="button" data-bis="' + wert + '" ' +
                                   'aria-pressed="' + (wert === gewaehlt ? 'true' : 'false') + '">' + t(d.text) + '</button>';
                        }).join('') +
                    '</div>' +
                    '<div class="ws-pause-felder">' +
                        '<label>oder bis <input type="date" id="ws-pause-datum" min="' + t(STAND.heute) + '" ' +
                            'max="' + t(STAND.hoechstens) + '" value="' + t(gewaehlt) + '"></label>' +
                        '<button class="ws-btn ws-btn-primary" type="button" data-pause-sichern>Pause starten</button>' +
                    '</div>';
            }
        }

        zeichne();

        box.addEventListener('click', async function (ev) {
            var chip = ev.target.closest('[data-bis]');
            if (chip) {
                gewaehlt = chip.getAttribute('data-bis');
                var feld = document.getElementById('ws-pause-datum');
                if (feld) feld.value = gewaehlt;
                box.querySelectorAll('[data-bis]').forEach(function (x) {
                    x.setAttribute('aria-pressed', x === chip ? 'true' : 'false');
                });
                return;
            }

            var sichern = ev.target.closest('[data-pause-sichern]');
            var ende = ev.target.closest('[data-pause-ende]');
            if (!sichern && !ende) return;

            var bis = null;
            if (sichern) {
                bis = (document.getElementById('ws-pause-datum') || {}).value || '';
                if (!bis || bis < STAND.heute) { WS.melde(stat, 'Bitte ein Datum ab heute wählen.', 'error'); return; }
                if (bis > STAND.hoechstens) { WS.melde(stat, 'Höchstens zehn Wochen – danach kannst du verlängern.', 'error'); return; }
            }

            var knopf = sichern || ende;
            knopf.disabled = true;
            try {
                var d = await setzen(bis);
                zeichne();
                WS.melde(stat, bis
                    ? 'Gespeichert. Bis ' + datumLang(bis) + ' hast du Ruhe von uns' +
                      (d.verschoben ? ' – ' + d.verschoben + (d.verschoben === 1 ? ' Nachfass-Termin' : ' Nachfass-Termine') +
                      ' auf die Zeit danach verschoben.' : '.')
                    : 'Pause beendet. Deine Benachrichtigungen sind wieder so eingestellt wie vorher.', 'success');
            } catch (e) {
                knopf.disabled = false;
                WS.melde(stat, e.anzeigen ? e.message : 'Das hat nicht geklappt. Versuch es später noch einmal.', 'error');
            }
        });

        box.addEventListener('change', function (ev) {
            if (ev.target.id !== 'ws-pause-datum') return;
            gewaehlt = ev.target.value;
            box.querySelectorAll('[data-bis]').forEach(function (x) {
                x.setAttribute('aria-pressed', x.getAttribute('data-bis') === gewaehlt ? 'true' : 'false');
            });
        });
    }

    /* ---------- Übersicht: eine Zeile, solange die Pause läuft ---------- */

    function uebersichtHinweis() {
        var platz = document.getElementById('ws-pause-hinweis');
        if (!platz || !STAND.bis) return;
        platz.innerHTML =
            '<span class="ws-pause-marke">Prüfungsphase</span>' +
            '<span class="ws-pause-satz">Pause bis ' + t(datumLang(STAND.bis)) + ' – bis dahin keine Stellenmails ' +
            'und keine Erinnerung ans Nachfassen. Viel Erfolg!</span>' +
            '<span class="ws-pause-knoepfe">' +
                '<a class="ws-btn ws-btn-quiet" href="profil.html#pause">Ändern</a>' +
                '<button class="ws-btn ws-btn-quiet" type="button" data-pause-ende>Beenden</button>' +
            '</span>';
        platz.hidden = false;
        var ende = platz.querySelector('[data-pause-ende]');
        ende.addEventListener('click', async function () {
            ende.disabled = true;
            try {
                await setzen(null);
                platz.hidden = true;
                if (window.WSJobs) WSJobs.flash('Pause beendet');
            } catch (e) {
                ende.disabled = false;
                if (window.WSJobs) WSJobs.flash('Das hat nicht geklappt.');
            }
        });
    }

    async function start() {
        if (!document.getElementById('ws-pause-block') && !document.getElementById('ws-pause-hinweis')) return;
        if (!window.WS || !WS.nutzer) return;
        try { if (!(await WS.nutzer())) return; } catch (e) { return; }
        if (!(await laden())) return;
        profilKasten();
        uebersichtHinweis();
        if (location.hash === '#pause') {
            var b = document.getElementById('ws-pause-block');
            if (b) b.scrollIntoView({ block: 'start' });
        }
    }

    window.WSPause = { stand: function () { return STAND; } };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
