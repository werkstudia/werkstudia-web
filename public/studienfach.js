/* ============================================================
   Werkstudia · Studiengang mit Vorschlaegen
   ------------------------------------------------------------
   Wertet jedes Eingabefeld mit  data-studienfach  zu einer
   Vorschlagsliste auf.

   Warum Freitext bleibt und es kein Auswahlmenue ist:
   Die Vorschlaege stammen aus den Fachangaben, die unsere
   Anzeigen wirklich verlangen - 224 Stueck. Wer etwas Duales
   oder Ausgefallenes studiert, steht da nicht drin und soll
   trotzdem nicht in eine falsche Schublade gezwungen werden.
   Die Liste hilft, sie schreibt nichts vor.

   Faellt die Datenbank aus, bleibt ein ganz normales Textfeld
   zurueck. Niemand kann sich dadurch nicht anmelden.
   ============================================================ */

(function () {
    'use strict';

    var cfg = window.WERKSTUDIA_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseKey) return;

    var BASIS   = cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/studienfach_vorschlaege';
    var WARTEN  = 160;   //  Millisekunden, bevor gefragt wird
    var MERKER  = {};    //  einmal gefragte Eingaben nicht erneut fragen

    function fragen(text) {
        var schluessel = (text || '').toLowerCase();
        if (MERKER[schluessel]) return Promise.resolve(MERKER[schluessel]);

        return fetch(BASIS, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': cfg.supabaseKey,
                'Authorization': 'Bearer ' + cfg.supabaseKey
            },
            body: JSON.stringify({ p_text: text || null, p_anzahl: 8 })
        }).then(function (a) {
            if (!a.ok) throw new Error('HTTP ' + a.status);
            return a.json();
        }).then(function (liste) {
            var sauber = Array.isArray(liste) ? liste : [];
            MERKER[schluessel] = sauber;
            return sauber;
        }).catch(function () {
            return [];   //  still bleiben, das Feld funktioniert weiter
        });
    }

    function aufwerten(feld) {
        if (feld.dataset.wsVorschlagBereit) return;
        feld.dataset.wsVorschlagBereit = '1';
        feld.setAttribute('autocomplete', 'off');
        feld.setAttribute('role', 'combobox');
        feld.setAttribute('aria-autocomplete', 'list');
        feld.setAttribute('aria-expanded', 'false');

        var huelle = document.createElement('div');
        huelle.className = 'ws-vorschlag-huelle';
        feld.parentNode.insertBefore(huelle, feld);
        huelle.appendChild(feld);

        var liste = document.createElement('ul');
        liste.className = 'ws-vorschlag-liste';
        liste.setAttribute('role', 'listbox');
        liste.hidden = true;
        huelle.appendChild(liste);

        var eintraege = [];
        var gewaehlt  = -1;
        var uhr       = null;

        function schliessen() {
            liste.hidden = true;
            feld.setAttribute('aria-expanded', 'false');
            gewaehlt = -1;
        }

        function hervorheben() {
            Array.prototype.forEach.call(liste.children, function (li, i) {
                li.classList.toggle('ws-vorschlag-aktiv', i === gewaehlt);
                li.setAttribute('aria-selected', i === gewaehlt ? 'true' : 'false');
            });
        }

        function uebernehmen(i) {
            if (i < 0 || i >= eintraege.length) return;
            feld.value = eintraege[i].name;
            schliessen();
            feld.dispatchEvent(new Event('change', { bubbles: true }));
        }

        function zeigen(daten) {
            eintraege = daten || [];
            liste.innerHTML = '';
            if (!eintraege.length) { schliessen(); return; }

            eintraege.forEach(function (e, i) {
                var li = document.createElement('li');
                li.className = 'ws-vorschlag';
                li.setAttribute('role', 'option');

                var name = document.createElement('span');
                name.className = 'ws-vorschlag-name';
                //  textContent, nie innerHTML: die Namen stammen aus
                //  fremden Anzeigentexten.
                name.textContent = e.name;
                li.appendChild(name);

                if (e.stellen > 0) {
                    var zahl = document.createElement('span');
                    zahl.className = 'ws-vorschlag-zahl';
                    zahl.textContent = e.stellen === 1 ? '1 Stelle' : e.stellen + ' Stellen';
                    li.appendChild(zahl);
                }

                li.addEventListener('mousedown', function (ev) {
                    ev.preventDefault();       //  sonst verliert das Feld vorher den Fokus
                    uebernehmen(i);
                });
                liste.appendChild(li);
            });

            liste.hidden = false;
            feld.setAttribute('aria-expanded', 'true');
            gewaehlt = -1;
            hervorheben();
        }

        function nachfragen() {
            clearTimeout(uhr);
            uhr = setTimeout(function () {
                fragen(feld.value.trim()).then(zeigen);
            }, WARTEN);
        }

        feld.addEventListener('input', nachfragen);
        feld.addEventListener('focus', function () {
            if (feld.value.trim() === '') fragen('').then(zeigen);
            else nachfragen();
        });
        feld.addEventListener('blur', function () { setTimeout(schliessen, 120); });

        feld.addEventListener('keydown', function (e) {
            if (liste.hidden) {
                if (e.key === 'ArrowDown') { nachfragen(); }
                return;
            }
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                gewaehlt = Math.min(gewaehlt + 1, eintraege.length - 1);
                hervorheben();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                gewaehlt = Math.max(gewaehlt - 1, -1);
                hervorheben();
            } else if (e.key === 'Enter') {
                //  Nur abfangen, wenn wirklich ein Vorschlag markiert ist.
                //  Sonst soll das Formular ganz normal abschicken.
                if (gewaehlt >= 0) { e.preventDefault(); uebernehmen(gewaehlt); }
            } else if (e.key === 'Escape') {
                schliessen();
            }
        });
    }

    function start() {
        Array.prototype.forEach.call(
            document.querySelectorAll('input[data-studienfach]'), aufwerten);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
