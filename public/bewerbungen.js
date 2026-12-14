/* ============================================================
   Werkstudia · Deine Bewerbungen
   ------------------------------------------------------------
   Eine Tabelle mit allem, woran der Nutzer dran ist - gemerkt,
   beworben, im Gespräch. Ein Klick schiebt eine Stelle einen
   Schritt weiter. Genau ein Schritt je Zeile, damit niemand
   zwischen fünf Möglichkeiten hängen bleibt.
   ============================================================ */

(function () {

    var filterEl = document.getElementById('ws-filter');
    var tabEl    = document.getElementById('ws-tabelle');
    var lageEl   = document.getElementById('ws-lage');

    var t = WSKonto.text;
    var alle = [];
    var status = new URLSearchParams(location.search).get('status') || 'alle';

    var FILTER = [
        { wert: 'alle',          text: 'Alle' },
        { wert: 'weiterleitung', text: 'Offene Frage' },
        { wert: 'gemerkt',     text: 'Gemerkt' },
        { wert: 'beworben',    text: 'Beworben' },
        { wert: 'nachgefasst', text: 'Nachgefasst' },
        { wert: 'gespraech',   text: 'Im Gespräch' },
        { wert: 'zusage',      text: 'Zusage' },
        { wert: 'absage',      text: 'Absage' }
    ];

    function zeichneFilter() {
        //  Leer: kein einsamer Knopf „Alle 0“ (Fund 164, 01.11.2026)
        filterEl.hidden = !alle.length;
        filterEl.innerHTML = FILTER.map(function (f) {
            var n = f.wert === 'alle' ? alle.length
                  : alle.filter(function (e) { return e.status === f.wert; }).length;
            if (n === 0 && f.wert !== 'alle' && f.wert !== status) return '';
            return '<button class="ws-artknopf" type="button" data-status="' + t(f.wert) + '"' +
                   ' aria-pressed="' + (status === f.wert ? 'true' : 'false') + '">' +
                   t(f.text) + ' <span style="opacity:.6">' + n + '</span></button>';
        }).join('');
    }

    function gefiltert() {
        return status === 'alle' ? alle : alle.filter(function (e) { return e.status === status; });
    }

    function leerText() {
        if (!alle.length) {
            return '<div class="ws-empty"><div class="ws-empty-icon">🗂️</div>' +
                '<h3>Hier ist noch nichts</h3>' +
                '<p>Merk dir eine Stelle oder bewirb dich – danach verfolgst du hier, ' +
                'wo sie steht, und wirst ans Nachfassen erinnert.</p>' +
                '<div class="ws-hero-actions"><a class="ws-btn ws-btn-primary" href="stellen.html">' +
                'Stellen ansehen</a></div></div>';
        }
        return '<div class="ws-empty"><div class="ws-empty-icon">🔍</div>' +
            '<h3>Nichts mit diesem Status</h3>' +
            '<p>Wähle oben einen anderen Status – oder „Alle".</p></div>';
    }

    function lage() {
        var heute = new Date().toISOString().slice(0, 10);
        var faellig = alle.filter(function (e) {
            return e.status === 'beworben' && e.erinnerung_am && e.erinnerung_am <= heute;
        }).length;
        var laufen = alle.filter(function (e) {
            return ['beworben', 'nachgefasst', 'gespraech'].indexOf(e.status) >= 0;
        }).length;

        var offen = alle.filter(function (e) { return e.status === 'weiterleitung'; }).length;

        //  Leer: die Karte darunter sagt schon „Hier ist noch nichts“ (Fund 164)
        lageEl.hidden = !alle.length;
        if (!alle.length) { lageEl.textContent = ''; return; }

        //  Der Hinweis aufs Nachfassen ist ein Rat und gehoert zu Pro.
        //  Die eigenen Zahlen bleiben fuer alle sichtbar.
        lageEl.textContent = laufen + (laufen === 1 ? ' Bewerbung läuft' : ' Bewerbungen laufen')
            + (offen ? ' · bei ' + offen + ' fehlt uns deine Antwort' : '')
            + (faellig && WSKonto.istPro() ? ' · bei ' + faellig + ' wäre Nachfassen fällig' : '')
            + ' · ' + alle.length + (alle.length === 1 ? ' Eintrag insgesamt' : ' Einträge insgesamt');
    }

    /*  Ab zwei gemerkten Stellen: der Weg zum Vergleich (Pro,
        seit 31.10.2026). Free sieht ihn auch - die Seite sagt dort
        ruhig, was Pro hier tut.  */
    function vergleichHinweis() {
        var n = alle.filter(function (e) { return e.status === 'gemerkt'; }).length;
        var hin = document.getElementById('ws-vgl-hin');
        if (n < 2) { if (hin) hin.remove(); return; }
        if (!hin) {
            hin = document.createElement('a');
            hin.id = 'ws-vgl-hin';
            hin.className = 'd-vgl-link';
            hin.href = 'vergleichen.html';
            tabEl.parentNode.insertBefore(hin, tabEl);
        }
        hin.innerHTML = '<span class="d-vgl-link-bl" aria-hidden="true"><i></i><i></i><i></i></span>' +
            '<span>' + n + ' gemerkte Stellen nebeneinander vergleichen</span>' +
            (WSKonto.istPro() ? '' : ' <span class="ws-pro-mini">Pro</span>');
    }

    async function laden() {
        alle = await WSKonto.aktivitaeten();
        zeichneFilter();
        lage();

        /*  Steht der Filter auf einem Status und wird eine Zeile
            weitergeschoben, faellt sie aus der Ansicht - sie ist
            nicht weg, sie steht nur unter einem anderen Filter.
            Das sagte ihr bisher niemand. Also zeigt der Knopf, unter
            dem sie jetzt zu finden ist, kurz auf sich.
            Gebaut am 10.10.2026.  */
        var wechsel = WSKonto.gerade();
        var verlaesstFilter = !!wechsel && status !== 'alle' && status !== wechsel.status;

        WSKonto.tabelle(tabEl, gefiltert(), leerText());
        vergleichHinweis();

        if (verlaesstFilter) {
            var hin = filterEl.querySelector('[data-status="' + t(wechsel.status) + '"]');
            if (hin) {
                hin.classList.add('ws-artknopf-frisch');
                setTimeout(function () { hin.classList.remove('ws-artknopf-frisch'); }, 2200);
            }
            if (window.WSJobs && wechsel.status !== 'zusage') {
                WSJobs.flash('Jetzt unter \u201e' + WSKonto.statusText(wechsel.status) + '\u201c');
            }
        }

        var heute = new Date().toISOString().slice(0, 10);
        WSKonto.leiste('bewerbungen', alle.filter(function (e) {
            return e.status === 'beworben' && e.erinnerung_am && e.erinnerung_am <= heute;
        }).length);
    }

    filterEl.addEventListener('click', function (e) {
        var k = e.target.closest('[data-status]');
        if (!k) return;
        status = k.getAttribute('data-status');

        var p = new URLSearchParams();
        if (status !== 'alle') p.set('status', status);
        history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));

        zeichneFilter();
        WSKonto.tabelle(tabEl, gefiltert(), leerText());
    });

    WSKonto.tabelleBedienen(tabEl, laden);
    WSKonto.tabelleTastatur(tabEl);

    WS.schuetzen({ profil: true }).then(function (kontext) {
        if (kontext) laden();
    });

})();
