/* ============================================================
   Werkstudia · Fristen im eigenen Kalender (Pro, seit 31.10.2026)
   ------------------------------------------------------------
   Zwei Wege, beide nur für Pro:
     1. Kalender-Abo: eine geheime Adresse, die Google, Apple oder
        Outlook regelmäßig abrufen. Neue Fristen tauchen von selbst
        auf. Braucht die Datenbank-Funktionen mein_kalender und
        kalender_erstellen - fehlen sie, bleibt nur Weg 2.
     2. Einmal als Datei (.ics) laden: der heutige Stand, gebaut
        hier im Browser aus den eigenen Bewerbungen.
   Was im Kalender steht: Fristen (Bewerbungsschluss, Gespräch,
   anderer Termin) und Nachfass-Termine offener Bewerbungen.
   Der eigentliche Kalendertext entsteht in kalender-ics.js.
   ============================================================ */

(function () {

    var ADRESSE = 'https://werkstudia.de/kalender/';

    function t(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function termineAusListe(liste) {
        var aus = [];
        (liste || []).forEach(function (e) {
            if (e.frist && e.frist.datum) {
                aus.push({ uid: 'frist-' + e.job_id, art: e.frist.art, datum: e.frist.datum,
                           uhrzeit: e.frist.uhrzeit, text: e.frist.text,
                           titel: e.titel, arbeitgeber: e.arbeitgeber, job_id: e.job_id });
            }
            if (e.status === 'beworben' && e.erinnerung_am) {
                aus.push({ uid: 'nachfassen-' + e.job_id, art: 'nachfassen', datum: String(e.erinnerung_am).slice(0, 10),
                           titel: e.titel, arbeitgeber: e.arbeitgeber, job_id: e.job_id });
            }
        });
        return aus;
    }

    async function dateiLaden(stat) {
        var liste = await WSKonto.aktivitaeten();
        var termine = termineAusListe(liste);
        if (!termine.length) {
            WS.melde(stat, 'Gerade stehen keine Fristen oder Nachfass-Termine an. ' +
                'Trag eine Frist bei einer Bewerbung ein (Kalender-Knopf in der Liste).', 'info');
            return;
        }
        var text = WSIcs.bauen(termine);
        var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'werkstudia-fristen.ics';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        WS.melde(stat, termine.length + (termine.length === 1 ? ' Termin' : ' Termine') +
            ' als Datei geladen. Öffne sie, dann fragt dein Kalender, ob er sie übernehmen soll. ' +
            'Spätere Änderungen kommen so nicht nach – dafür ist das Abo da.', 'success');
    }

    async function start() {
        var block = document.getElementById('ws-kalender-block');
        var box = document.getElementById('ws-kalender');
        var stat = document.getElementById('ws-kalender-status');
        if (!block || !box || !window.WS || !window.WSKonto || !window.WSIcs) return;
        try { if (!(await WS.nutzer())) return; } catch (e) { return; }

        await WSKonto.stufeLaden();
        var pro = WSKonto.istPro();
        var abo = null;          // null = gibt es (noch) nicht auf dem Server
        var schluessel = null;

        if (pro) {
            try {
                var r = await WS.db().rpc('mein_kalender');
                if (!r.error && r.data && r.data.ok === true) { abo = true; schluessel = r.data.schluessel || null; }
            } catch (e) { abo = null; }
        }

        function zeichne() {
            if (!pro) {
                box.innerHTML =
                    '<p class="ws-ag-gesperrt">Deine Fristen und Nachfass-Termine direkt in Google Kalender, ' +
                    'Apple Kalender oder Outlook – neben Vorlesungen und Klausuren, wo du sowieso nachsiehst.</p>' +
                    '<button class="ws-btn ws-btn-primary" type="button" data-kal-pro>Gehört zu Pro</button>';
                return;
            }

            var html = '';
            if (abo && schluessel) {
                var https = ADRESSE + encodeURIComponent(schluessel) + '.ics';
                var webcal = https.replace(/^https:/, 'webcal:');
                var google = 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(webcal);
                html +=
                    '<span class="ws-pause-marke">Abo eingerichtet</span>' +
                    '<div class="ws-kal-knoepfe">' +
                        '<a class="ws-btn ws-btn-primary" href="' + t(google) + '" target="_blank" rel="noopener">In Google Kalender</a>' +
                        '<a class="ws-btn ws-btn-quiet" href="' + t(webcal) + '">In Apple Kalender oder Outlook</a>' +
                    '</div>' +
                    '<label class="ws-kal-link">Deine Kalender-Adresse' +
                        '<span><input type="text" readonly id="ws-kal-adresse" value="' + t(https) + '">' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-kal-kopieren>Kopieren</button></span>' +
                    '</label>' +
                    '<p class="ws-brief-hinweis">Diese Adresse ist wie ein Schlüssel: Wer sie kennt, sieht deine ' +
                        'Termine (Datum, Stelle, Firma). Teile sie mit niemandem. Kalender holen Änderungen meist ' +
                        'alle paar Stunden, Google manchmal seltener.</p>' +
                    '<div class="ws-kal-knoepfe">' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-kal-neu>Neue Adresse erzeugen</button>' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-kal-weg>Abo beenden</button>' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-kal-datei>Als Datei laden</button>' +
                    '</div>';
            } else if (abo) {
                html +=
                    '<div class="ws-kal-knoepfe">' +
                        '<button class="ws-btn ws-btn-primary" type="button" data-kal-an>Kalender verbinden</button>' +
                        '<button class="ws-btn ws-btn-quiet" type="button" data-kal-datei>Einmal als Datei laden</button>' +
                    '</div>';
            } else {
                html +=
                    '<div class="ws-kal-knoepfe">' +
                        '<button class="ws-btn ws-btn-primary" type="button" data-kal-datei>Als Kalenderdatei laden (.ics)</button>' +
                    '</div>' +
                    '<p class="ws-brief-hinweis">Die Datei enthält den heutigen Stand. Ein Abo, das sich von selbst ' +
                        'auffrischt, folgt.</p>';
            }
            box.innerHTML = html;
        }

        zeichne();
        block.hidden = false;

        box.addEventListener('click', async function (ev) {
            var k = ev.target.closest('button');
            if (!k) return;

            if (k.hasAttribute('data-kal-pro')) { WSKonto.proHinweis('Fristen im eigenen Kalender'); return; }

            if (k.hasAttribute('data-kal-datei')) {
                k.disabled = true;
                try { await dateiLaden(stat); }
                catch (e) { WS.melde(stat, 'Das hat nicht geklappt. Versuch es später noch einmal.', 'error'); }
                k.disabled = false;
                return;
            }

            if (k.hasAttribute('data-kal-kopieren')) {
                var feld = document.getElementById('ws-kal-adresse');
                try { await navigator.clipboard.writeText(feld.value); WS.melde(stat, 'Adresse kopiert.', 'success'); }
                catch (e) { feld.select(); WS.melde(stat, 'Markiert – jetzt kopieren.', 'info'); }
                return;
            }

            var neu = k.hasAttribute('data-kal-neu');
            var an = k.hasAttribute('data-kal-an');
            var weg = k.hasAttribute('data-kal-weg');
            if (!neu && !an && !weg) return;

            if (neu && !window.confirm('Die alte Adresse funktioniert danach nicht mehr. In deinem Kalender musst du die neue einmal hinzufügen. Weiter?')) return;
            if (weg && !window.confirm('Abo beenden? Dein Kalender bekommt danach keine Termine mehr von Werkstudia.')) return;

            k.disabled = true;
            try {
                var res = weg
                    ? await WS.db().rpc('kalender_loeschen')
                    : await WS.db().rpc('kalender_erstellen', { p_neu: neu });
                var d = res.data || {};
                if (res.error || d.ok === false) {
                    k.disabled = false;
                    if (d.grund === 'pro') { WSKonto.proHinweis('Fristen im eigenen Kalender'); return; }
                    WS.melde(stat, 'Das hat nicht geklappt. Versuch es später noch einmal.', 'error');
                    return;
                }
                schluessel = weg ? null : (d.schluessel || null);
                zeichne();
                WS.melde(stat, weg ? 'Abo beendet. Den Kalender kannst du in deiner Kalender-App jetzt entfernen.'
                    : neu ? 'Neue Adresse erzeugt. Die alte ist ab sofort wertlos.'
                          : 'Fertig. Wähle jetzt deinen Kalender.', 'success');
            } catch (e) {
                k.disabled = false;
                WS.melde(stat, 'Das hat nicht geklappt. Versuch es später noch einmal.', 'error');
            }
        });
    }

    window.WSKalender = { termineAusListe: termineAusListe };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
