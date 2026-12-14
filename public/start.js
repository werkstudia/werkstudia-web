/* ============================================================
   Werkstudia · Der Startschalter
   ------------------------------------------------------------
   Drei Phasen, umgelegt von den Daten in der DATENBANK
   (Tabelle funktion_schalter - das ist der eine Schalter):

     vorher   bis 24.01.2027   Warteliste
     einlass  25.-31.01.2027   Wer auf der Warteliste steht, legt
                               sich einen Zugang an (Schalter
                               "anmeldung_warteliste")
     offen    ab 01.02.2027    Start fuer alle (Schalter "anmeldung")

   Vorziehen oder zuruecknehmen: in funktion_schalter das Datum
   ("ab") aendern oder "erzwingen" setzen - die Website folgt von
   selbst, ohne neuen Upload.

   So wird ausgezeichnet:

       <a data-start="vorher">Auf die Warteliste</a>     bis 31.01.
       <a data-start="offen" hidden>Zugang anlegen</a>   ab 01.02.
       <p data-start="bis-einlass">…</p>                 bis 24.01.
       <p data-start="einlass" hidden>…</p>              25.-31.01.
       <p data-start="ab-einlass" hidden>…</p>           ab 25.01.

   Knopf-Paare (28.11.2026, Fund 862): In der Einlass-Woche wird
   aus "Auf die Warteliste" schon "Zugang anlegen". Dafuer braucht
   keine Seite eine Aenderung: Ein Knopf a[data-start=vorher],
   der zur Warteliste fuehrt und direkt vor seinem
   a[data-start=offen]-Gegenstueck steht, tauscht in der Einlass-
   Woche mit ihm. Ausnahmen von Hand:
       data-start-einlass="bleibt"      nie tauschen
       data-start-einlass="zeigen"      in der Einlass-Woche zeigen
       data-start-einlass="verstecken"  in der Einlass-Woche verstecken

   Der Vorstart-Zustand steht im Quelltext, alles andere ist mit
   "hidden" versteckt. Antwortet die Datenbank nicht, bleibt alles
   so, wie es im Quelltext steht. Der Schalter kann sich also nur
   in eine Richtung irren - und das ist die sichere.

   Gefragt wird nach der Uhr der DATENBANK, nicht nach der des
   Besuchers. Sonst sieht jemand mit falsch gestelltem Rechner
   die Anmeldung zu frueh, und jemand im Ausland zu spaet.

   Pruefen ohne Datenbank: ?startphase=einlass (oder vorher/offen)
   an die Adresse haengen - wirkt nur in diesem Browserfenster.
   ============================================================ */

window.WSStart = (function () {

    var cfg     = window.WERKSTUDIA_CONFIG || {};
    var gemerkt = null;   // Antwort dieser Seitenladung
    var PHASEN  = { vorher: 1, einlass: 1, offen: 1 };

    function probePhase() {
        var m = /[?&]startphase=(vorher|einlass|offen)(?:&|$)/.exec(location.search);
        return m ? m[1] : null;
    }

    function phaseAus(stand) {
        if (stand && PHASEN[stand.phase]) return stand.phase;
        if (stand && stand.offen) return 'offen';
        if (stand && stand.warteliste) return 'einlass';
        return 'vorher';
    }

    function zeigen(liste, an) {
        for (var i = 0; i < liste.length; i++) liste[i].hidden = !an;
    }

    function auszeichnung(phase) {
        var offen = phase === 'offen', einlass = phase === 'einlass';
        var html = document.documentElement;
        //  data-anmeldung bleibt wie bisher vorher|offen (hinweise.js
        //  und andere fragen auf 'offen'); die Phase steht daneben.
        html.setAttribute('data-anmeldung', offen ? 'offen' : 'vorher');
        html.setAttribute('data-startphase', phase);

        zeigen(document.querySelectorAll('[data-start="vorher"]'), !offen);
        zeigen(document.querySelectorAll('[data-start="offen"]'), offen);
        zeigen(document.querySelectorAll('[data-start="bis-einlass"]'), phase === 'vorher');
        zeigen(document.querySelectorAll('[data-start="einlass"]'), einlass);
        zeigen(document.querySelectorAll('[data-start="ab-einlass"]'), phase !== 'vorher');

        if (!einlass) return;

        //  Einlass-Woche: Knopf-Paare tauschen
        var paare = document.querySelectorAll('a[data-start="vorher"]');
        for (var i = 0; i < paare.length; i++) {
            var a = paare[i], b = a.nextElementSibling;
            if (a.hasAttribute('data-start-einlass')) continue;
            if (!/warteliste/.test(a.getAttribute('href') || '')) continue;
            if (!b || b.tagName !== 'A' || b.getAttribute('data-start') !== 'offen') continue;
            if (b.hasAttribute('data-start-einlass')) continue;
            a.hidden = true;
            b.hidden = false;
        }
        zeigen(document.querySelectorAll('[data-start-einlass="zeigen"]'), true);
        zeigen(document.querySelectorAll('[data-start-einlass="verstecken"]'), false);
    }

    /*  Eine schlanke Anfrage, ohne supabase-js - damit auch Seiten
        umschalten, die sonst keine Anmeldung brauchen.  */
    function holen() {
        if (gemerkt) return Promise.resolve(gemerkt);

        var probe = probePhase();
        if (probe) {
            gemerkt = { offen: probe === 'offen', warteliste: probe !== 'vorher', phase: probe, probe: true };
            return Promise.resolve(gemerkt);
        }

        if (!cfg.supabaseUrl || !cfg.supabaseKey) {
            return Promise.resolve({ offen: false, warteliste: false, phase: 'vorher' });
        }

        return fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/anmeldung_stand', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': cfg.supabaseKey,
                'Authorization': 'Bearer ' + cfg.supabaseKey
            },
            body: '{}'
        }).then(function (antwort) {
            if (!antwort.ok) throw new Error('nicht erreichbar');
            return antwort.json();
        }).then(function (daten) {
            gemerkt = daten || { offen: false, warteliste: false };
            gemerkt.phase = phaseAus(gemerkt);
            return gemerkt;
        }).catch(function () {
            //  Keine Antwort heisst: es bleibt beim Vorstart.
            return { offen: false, warteliste: false, phase: 'vorher' };
        });
    }

    function anwenden() {
        return holen().then(function (stand) {
            auszeichnung(phaseAus(stand));
            try {
                document.dispatchEvent(new CustomEvent('ws-startphase', { detail: phaseAus(stand) }));
            } catch (e) { /* alte Browser: dann eben ohne Meldung */ }
            return stand;
        });
    }

    /*  Fuer Skripte, die Texte selbst schreiben (hinweise.js,
        stellen.js, stelle.js, design-warteliste.js): die Phase, die
        start.js zuletzt gesetzt hat - sonst 'vorher'.  */
    function phase() {
        var p = document.documentElement.getAttribute('data-startphase');
        return PHASEN[p] ? p : 'vorher';
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', anwenden);
    } else {
        anwenden();
    }

    return { holen: holen, anwenden: anwenden, phase: phase };

})();
