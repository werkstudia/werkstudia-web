/* ============================================================
   Werkstudia · Monatlich oder einmalig
   ------------------------------------------------------------
   Pro gibt es in zwei Zahlweisen: als Abo für 9,99 € im Monat
   und als Pass für einmalig 24,99 €, der vier Monate läuft und
   dann von selbst endet. Innerhalb der 50 Gründerplätze kosten
   beide weniger; diese Preise nennt der Zähler über dem Knopf,
   sie kommen aus der Datenbank.

   Beide Preise stehen fest im HTML. Dieses Skript setzt nur ein
   Merkmal an der Seite; welcher der beiden gerade sichtbar ist,
   entscheidet das Stylesheet. Läuft das Skript nicht, bleibt die
   Seite beim Monatspreis stehen - vollständig und lesbar, nur
   ohne Schalter.

   Die Wahl gilt für die ganze Seite: Kopfbereich, Vergleich und
   Abschluss zeigen immer dasselbe. Sie wird im Browser gemerkt,
   damit die Preisseite nicht wieder umspringt.
   Gebaut am 14.10.2026.
   ============================================================ */

(function () {

    var gruppen = document.querySelectorAll('.ws-preiswahl');
    if (!gruppen.length) return;

    var ERLAUBT = { monat: true, pass: true };

    function gemerkt() {
        try {
            var w = window.localStorage.getItem('ws-zahlweise');
            return ERLAUBT[w] ? w : 'monat';
        } catch (e) { return 'monat'; }
    }

    function setzen(wahl, merken) {
        if (!ERLAUBT[wahl]) wahl = 'monat';
        document.documentElement.setAttribute('data-preis', wahl);

        gruppen.forEach(function (gruppe) {
            gruppe.querySelectorAll('[data-zahlweise]').forEach(function (knopf) {
                knopf.setAttribute('aria-pressed',
                    knopf.getAttribute('data-zahlweise') === wahl ? 'true' : 'false');
            });
        });

        if (merken) {
            try { window.localStorage.setItem('ws-zahlweise', wahl); } catch (e) {}
        }

        //  15.10.2026: Der Kaufknopf hoert mit. Vorher schaltete der
        //  Regler nur Texte um, waehrend der Knopf unveraendert ein
        //  Abo verkaufte.
        try {
            document.dispatchEvent(new CustomEvent('ws-zahlweise',
                { detail: { wahl: wahl } }));
        } catch (e) {}
    }

    gruppen.forEach(function (gruppe) {
        gruppe.hidden = false;
        gruppe.addEventListener('click', function (ev) {
            var knopf = ev.target.closest('[data-zahlweise]');
            if (!knopf) return;
            setzen(knopf.getAttribute('data-zahlweise'), true);
        });
    });

    setzen(gemerkt(), false);

})();
