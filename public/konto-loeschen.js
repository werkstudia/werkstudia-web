/* ============================================================
   Werkstudia · Konto selbst löschen (Fund 161)
   ------------------------------------------------------------
   Im Profil, Kasten „Konto“. Gelöscht wird auf dem Server
   (Edge Function konto-loeschen): Sie erkennt das Konto allein
   am Anmelde-Token, beendet ein laufendes Abo bei Stripe und
   löscht dann. Vertragsdaten bleiben gesperrt im Archiv
   (Aufbewahrungspflicht).

   Gibt es die Funktion auf dem Server noch nicht – oder ist es
   ein Partner- oder Team-Konto –, bleibt der bisherige Satz
   „Mail an kontakt@werkstudia.de“ stehen und hier ist nichts
   zu sehen.

   Profil: #ws-kl (Platz für den Knopf), #ws-kl-alt (bisheriger Satz)
   ============================================================ */

(function () {

    var cfg = window.WERKSTUDIA_CONFIG || {};

    function t(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function datum(iso) {
        return new Date(iso + 'T12:00:00').toLocaleDateString('de-DE',
            { day: 'numeric', month: 'long', year: 'numeric' });
    }

    async function rufen(body) {
        var c = window.WS && WS.db();
        if (!c || !cfg.supabaseUrl) return null;
        var s = await c.auth.getSession();
        var token = s && s.data && s.data.session && s.data.session.access_token;
        if (!token) return null;
        var antwort = await fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/functions/v1/konto-loeschen', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token,
                'apikey': cfg.supabaseKey
            },
            body: JSON.stringify(body || {})
        });
        var daten = null;
        try { daten = await antwort.json(); } catch (e) { daten = null; }
        return { status: antwort.status, daten: daten };
    }

    function bauen(platz, stand) {
        var vertrag = stand.abo || stand.pass_bis || stand.vertraege > 0;

        var pro = '';
        if (stand.abo) {
            pro = '<p class="ws-kl-pro"><strong>Dein Pro-Abo endet dabei sofort.</strong> ' +
                  'Wir beenden es bei unserem Zahlungsdienst, es wird nichts mehr abgebucht. ' +
                  'Der schon bezahlte Zeitraum verfällt und wird nicht erstattet. ' +
                  'Möchtest du ihn noch nutzen, kündige zuerst und lösche dein Konto danach.</p>';
        } else if (stand.pass_bis) {
            pro = '<p class="ws-kl-pro"><strong>Dein Pro-Pass (bis ' + t(datum(stand.pass_bis)) + ') verfällt dabei.</strong> ' +
                  'Die restliche Zeit wird nicht erstattet.</p>';
        }

        var bestaetigung = stand.hat_passwort
            ? '<label class="ws-kl-feld"><span>Zur Bestätigung: dein Passwort</span>' +
              '<input type="password" id="ws-kl-passwort" autocomplete="current-password" required></label>'
            : '<label class="ws-kl-feld"><span>Zur Bestätigung: tippe das Wort LÖSCHEN</span>' +
              '<input type="text" id="ws-kl-wort" autocomplete="off" autocapitalize="characters" required></label>';

        platz.innerHTML =
            '<p class="ws-kl-zeile">Du kannst dein Konto jederzeit selbst löschen. ' +
                '<button type="button" class="ws-kl-auf" id="ws-kl-auf" aria-expanded="false" aria-controls="ws-kl-feldbereich">Konto löschen</button></p>' +
            '<form class="ws-kl-bereich" id="ws-kl-feldbereich" hidden novalidate>' +
                '<h3>Konto endgültig löschen</h3>' +
                '<p class="ws-kl-vor">Das lässt sich nicht rückgängig machen. Es betrifft nur dieses Konto.</p>' +
                '<div class="ws-kl-spalten">' +
                    '<div><h4><span class="ws-kl-block ws-kl-weg" aria-hidden="true"></span>Das wird gelöscht</h4><ul>' +
                        '<li>Zugang, E-Mail-Adresse und Passwort</li>' +
                        '<li>Profil mit Studium, Ort und Stunden</li>' +
                        '<li>gemerkte Stellen, Bewerbungen und Notizen</li>' +
                        '<li>Lebenslauf und Anschreiben</li>' +
                        '<li>gespeicherte Suchen, beobachtete Arbeitgeber, Fristen, Kalenderadresse</li>' +
                        '<li>Einstellungen für Mails und Meldungen</li>' +
                    '</ul></div>' +
                    '<div><h4><span class="ws-kl-block ws-kl-bleibt" aria-hidden="true"></span>Das bleibt, weil das Gesetz es verlangt</h4>' +
                        (vertrag
                            ? '<ul><li>Vertragsdaten zu Werkstudia Pro: Kauf, Preis, Laufzeit, Kündigung, Widerruf</li>' +
                              '<li>Rechnungsangaben und die Kaufbestätigung mit deiner E-Mail-Adresse</li></ul>' +
                              '<p>Wir müssen sie bis zu zehn Jahre aufbewahren. Sie sind gesperrt und werden für nichts anderes verwendet.</p>'
                            : '<p>Bei dir nichts: Du hast keinen Vertrag über Werkstudia Pro. Es bleibt nichts von dir gespeichert.</p>') +
                    '</div>' +
                '</div>' +
                pro +
                bestaetigung +
                '<div class="ws-kl-knoepfe">' +
                    '<button type="submit" class="ws-kl-los" id="ws-kl-los">Konto endgültig löschen</button>' +
                    '<button type="button" class="ws-btn ws-btn-quiet" id="ws-kl-zu">Abbrechen</button>' +
                '</div>' +
                '<p class="ws-kl-status" id="ws-kl-status" role="status" aria-live="polite"></p>' +
                '<p class="ws-kl-klein">Einzelheiten: <a href="/datenschutz#loeschen">Datenschutz, Abschnitt 16</a></p>' +
            '</form>';

        var auf = platz.querySelector('#ws-kl-auf');
        var bereich = platz.querySelector('#ws-kl-feldbereich');
        var status = platz.querySelector('#ws-kl-status');
        var los = platz.querySelector('#ws-kl-los');
        var feld = platz.querySelector('#ws-kl-passwort') || platz.querySelector('#ws-kl-wort');

        function zeigen(offen) {
            bereich.hidden = !offen;
            auf.setAttribute('aria-expanded', offen ? 'true' : 'false');
            if (offen) { feld.focus({ preventScroll: true }); bereich.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
            else { feld.value = ''; status.textContent = ''; }
        }

        auf.addEventListener('click', function () { zeigen(bereich.hidden); });
        platz.querySelector('#ws-kl-zu').addEventListener('click', function () { zeigen(false); auf.focus(); });

        bereich.addEventListener('submit', async function (e) {
            e.preventDefault();
            if (los.disabled) return;
            var wert = feld.value;
            if (!wert) {
                status.textContent = stand.hat_passwort ? 'Bitte gib dein Passwort ein.' : 'Bitte tippe das Wort LÖSCHEN ein.';
                feld.focus();
                return;
            }
            los.disabled = true;
            los.textContent = 'Wird gelöscht …';
            status.textContent = '';
            var erg = null;
            try {
                erg = await rufen(stand.hat_passwort
                    ? { aktion: 'loeschen', passwort: wert }
                    : { aktion: 'loeschen', wort: wert });
            } catch (f) { erg = null; }

            if (erg && erg.daten && erg.daten.ok === true) {
                fertig(erg.daten.abo_beendet === true);
                return;
            }
            los.disabled = false;
            los.textContent = 'Konto endgültig löschen';
            status.textContent = (erg && erg.daten && erg.daten.text) ||
                'Das hat gerade nicht geklappt. Dein Konto ist unverändert. Versuch es später noch einmal oder schreib uns an kontakt@werkstudia.de.';
            feld.value = '';
            feld.focus();
        });
    }

    /*  Nach dem Löschen: auf diesem Gerät abmelden, eigene Merker
        im Browser entfernen, Bestätigung zeigen. Der Server kennt das
        Konto nicht mehr – deshalb nur lokal abmelden.  */
    async function fertig(aboBeendet) {
        try { await WS.db().auth.signOut({ scope: 'local' }); } catch (e) { /* egal */ }
        try {
            [window.localStorage, window.sessionStorage].forEach(function (speicher) {
                Object.keys(speicher).forEach(function (k) {
                    if (/^(ws-|sb-|werkstudia)/i.test(k)) speicher.removeItem(k);
                });
            });
        } catch (e) { /* egal */ }

        var main = document.querySelector('main') || document.body;
        main.innerHTML =
            '<section class="ws-kl-ende" tabindex="-1">' +
                '<p class="ws-kicker">Erledigt</p>' +
                '<h1>Dein Konto ist gelöscht.</h1>' +
                '<p>Profil, Bewerbungen, Merkliste und Unterlagen sind entfernt.' +
                    (aboBeendet ? ' Dein Pro-Abo ist beendet, es wird nichts mehr abgebucht.' : '') +
                    ' Eine Bestätigung kommt per Mail. Danke, dass du Werkstudia ausprobiert hast.</p>' +
                '<a class="ws-kl-heim" href="/">Zur Startseite</a>' +
            '</section>';
        document.querySelectorAll('.ws-app-nav, .ws-bar, .ws-tabbar, [data-konto-fenster]').forEach(function (n) { n.hidden = true; });
        try { main.querySelector('.ws-kl-ende').focus(); window.scrollTo(0, 0); } catch (e) { /* egal */ }
    }

    async function start() {
        var platz = document.getElementById('ws-kl');
        if (!platz) return;
        var erg = null;
        try { erg = await rufen({ aktion: 'stand' }); } catch (e) { erg = null; }
        // Funktion fehlt, Fehler oder gesperrtes Konto: alter Satz bleibt.
        if (!erg || erg.status !== 200 || !erg.daten || erg.daten.ok !== true || erg.daten.sperre) return;
        bauen(platz, erg.daten);
        platz.hidden = false;
        var alt = document.getElementById('ws-kl-alt');
        if (alt) alt.hidden = true;
    }

    // Für die Prüfung ohne Server (Bildschirmfotos, Tests)
    window.WSKontoLoeschen = { bauen: bauen, fertig: fertig };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
