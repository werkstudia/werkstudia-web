/* ============================================================
   Werkstudia · Pro kaufen
   ------------------------------------------------------------
   Ab dem Klick auf den Kaufknopf kommt keine Werkstudia-Maske
   mehr - dann übernimmt Stripe. Diese Datei besorgt nur die
   Sitzung und schickt den Browser dorthin.

   Wer kaufen darf, entscheidet die Datenbank, nicht diese Seite:
   vor dem Stichtag nur Konten auf der Freigabeliste, danach alle.
   Wer den Knopf im Browser sichtbar macht, kommt trotzdem nicht
   durch - die Prüfung sitzt hinten. Auch der Preis kommt aus der
   Datenbank; aus dem Browser kommt nur, welche Zahlweise gemeint
   ist.

   15.10.2026: Der Regler "Monatlich / Einmalig" gilt jetzt auch
   für den Knopf. Vorher schaltete er nur Texte um, während der
   Knopf unverändert ein Abo verkaufte - oben stand der Passpreis
   und unten "Pro abonnieren". Beides gehört zusammen.
   ============================================================ */

(function () {

    var knopf = document.getElementById('ws-kaufen');
    if (!knopf) return;

    //  Der zweite Knopf weiter unten auf der Seite tut dasselbe.
    var zwilling = document.getElementById('ws-kaufen-unten');

    var lage  = document.getElementById('ws-kaufen-lage');
    var cfg   = window.WERKSTUDIA_CONFIG || {};

    var zustand = null;   // was darf_kaufen() sagt
    var preise  = null;   // was pro_preise() sagt

    function sagen(text, art) {
        if (!lage) return;
        lage.textContent = text || '';
        lage.className = 'ws-kaufen-lage' + (art ? ' is-' + art : '');
        lage.hidden = !text;
    }

    function preisText(cent) {
        return (cent / 100).toFixed(2).replace('.', ',') + ' €';
    }

    /*  Welche Zahlweise gerade gewählt ist, steht am Seitenanfang -
        gesetzt von preiswahl.js. Läuft das Skript nicht, bleibt es
        beim Abo, und der Knopf verkauft ein Abo. Nichts bricht.  */
    function istPass() {
        return document.documentElement.getAttribute('data-preis') === 'pass';
    }

    async function stand() {
        var c = WS.db();
        if (!c) return null;
        //  Besuchersicht (19.10.2026): Die Seite zeigt sich wie für
        //  Besucher. Der Knopf führt zur Anmeldeseite, dort geht es mit
        //  dem echten Konto weiter - erst dann zeigt die Seite den
        //  echten Stand (etwa "Du hast Pro"). Doppelt kaufen geht so
        //  nicht aus Versehen.
        if (WS.besuchersicht && WS.besuchersicht()) return { angemeldet: false };
        var nutzer = await WS.nutzer();
        if (!nutzer) return { angemeldet: false };
        var res = await c.rpc('darf_kaufen');
        if (res.error) return { angemeldet: true, darf: false };
        var d = res.data || {};
        d.angemeldet = true;
        return d;
    }

    function spiegeln() {
        if (!zwilling) return;
        zwilling.textContent = knopf.textContent;
        zwilling.disabled = knopf.disabled;
    }

    /* ---------- Der Gründerzähler ----------
       Vorgabe von Jan: dezent, echt, und er verschwindet von selbst.

         Plätze frei      ->  "Noch 37 von 50 Gründerplätzen frei"
         alle vergeben    ->  sieben Tage lang "Alle 50 vergeben",
                              damit niemand denkt, wir hätten die
                              Zahl heimlich hochgesetzt
         danach           ->  weg, ohne Rest

       Die Zahl kommt bei jedem Seitenaufruf frisch aus der Datenbank
       und ist nachprüfbar: sie zählt die vergebenen Plätze, nicht
       eine Zahl, die wir uns ausgedacht haben. Deshalb steht sie
       auch ohne Anmeldung da - sie soll ja gerade den überzeugen,
       der noch kein Konto hat.

       15.10.2026: Der Pass zählt in dieselben 50 Plätze. Steht der
       Regler auf "Einmalig", nennt der Zähler auch den Passpreis -
       vorher sprach er dort weiter vom Monatspreis.  */

    function zaehlerZeigen() {
        var plaetze = [document.getElementById('ws-gruenderzaehler'),
                       document.getElementById('ws-gruenderzaehler-unten')];
        var z = preise;

        var text = '';
        var klasse = 'ws-gruenderzaehler';

        //  Nur die Zahl wird hervorgehoben - der Rest bleibt ruhig.
        //  Eingesetzt werden ausschliesslich eigene Zahlen, deshalb
        //  ist innerHTML hier unbedenklich.
        if (z && z.anzeigen && z.lage === 'frei') {
            //  15.10.2026: Den Preis nennt jetzt der große Preis
            //  darunter. Hier steht nur noch, wie viele Plätze es
            //  noch gibt - zweimal dieselbe Zahl auf einem Bildschirm
            //  liest sich wie ein Fehler.
            //  02.11.2026: Gründerwoche - nennt das Ende (gruender_bis).
            text = (z.frei === 1
                ? '<b>Noch ein Gründerplatz</b> von ' + z.plaetze_gesamt + ' frei'
                : '<b>Noch ' + z.frei + ' von ' + z.plaetze_gesamt + ' Gründerplätzen</b> frei')
                + (z.gruender_bis ? ' – nur bis ' + z.gruender_bis : '');
        } else if (z && z.anzeigen && z.lage === 'gerade_voll') {
            text = '<b>Alle ' + z.plaetze_gesamt + ' Gründerplätze vergeben</b>';
            klasse += ' ws-gruenderzaehler-voll';
        }

        plaetze.forEach(function (el) {
            if (!el) return;
            if (!text) { el.hidden = true; return; }
            el.className = klasse;
            el.innerHTML = text;
            el.hidden = false;
        });
    }

    async function zaehler() {
        try {
            //  preis-anzeige.js fragt die Preise ohnehin schon ab und
            //  reicht die Antwort weiter. Nur falls die Datei fehlt,
            //  fragen wir selbst.
            if (window.WS_PREISE_LADEN) {
                preise = await window.WS_PREISE_LADEN;
            } else {
                var c = WS.db();
                if (!c) return;
                var res = await c.rpc('pro_preise');
                if (!res.error) preise = res.data;
            }
            if (preise) neuzeichnen();
        } catch (e) { /* ohne Zaehler ist die Seite auch vollstaendig */ }
    }

    /* ---------- Der Knopf ---------- */

    function zeichnen() {
        var s = zustand;
        var pass = istPass();

        if (!s || !s.angemeldet) {
            //  Nicht angemeldet: der Knopf führt zur Anmeldung.
            knopf.textContent = pass ? 'Anmelden und Pro-Pass holen' : 'Anmelden und Pro holen';
            knopf.disabled = false;
            knopf.dataset.weg = 'login';
            return;
        }

        if (s.hat_schon) {
            //  Ein laufender Pass schließt einen weiteren Pass nicht
            //  aus - die Zeit wird dann angehängt. Ein laufendes Abo
            //  schließt beides aus.
            if (s.vertrag_art === 'pass' && pass && s.darf) {
                knopf.textContent = 'Pro-Pass verlängern – '
                    + preisText(s.pass_preis_cent) + ' einmalig';
                knopf.disabled = false;
                knopf.dataset.weg = 'kaufen';
                sagen('Dein Pass läuft' + (s.laeuft_bis ? ' bis ' + s.laeuft_bis : '')
                    + '. Ein weiterer Pass wird hinten angehängt, es geht nichts verloren.', 'info');
                return;
            }
            if (s.vertrag_art === 'pass') {
                knopf.textContent = 'Dein Pro-Pass läuft';
                knopf.disabled = true;
                sagen('Dein Pro-Pass läuft' + (s.laeuft_bis ? ' bis ' + s.laeuft_bis : '')
                    + '. Ein Abo kannst du abschließen, sobald er ausgelaufen ist.', 'gut');
                return;
            }
            knopf.textContent = 'Du hast Pro';
            knopf.disabled = true;
            sagen(s.startet_am
                ? 'Dein Abo ist abgeschlossen. Pro startet am ' + s.startet_am + ', nach Ablauf deiner Widerrufsfrist.'
                : 'Dein Abo läuft. Kündigen kannst du jederzeit online über „Verträge hier kündigen“.', 'gut');
            return;
        }

        if (!s.darf) {
            knopf.textContent = 'Bald verfügbar';
            knopf.disabled = true;
            sagen('Pro kann ab dem ' + (s.ab || '01.02.2027') + ' gebucht werden.', 'info');
            return;
        }

        knopf.textContent = pass
            ? 'Pro-Pass holen – ' + preisText(s.pass_preis_cent) + ' einmalig'
            : 'Pro abonnieren – ' + preisText(s.preis_cent) + ' im Monat';
        knopf.disabled = false;
        knopf.dataset.weg = 'kaufen';

        if (!s.offen_fuer_alle) {
            sagen('Testmodus: Dieser Zugang ist für die Kaufstrecke freigeschaltet. '
                + 'Für alle anderen öffnet sie am ' + (s.ab || '01.02.2027') + '.', 'info');
        } else if (preise && preise.gruenderpreis_aktiv === false
                   && (pass ? s.pass_preis_cent < preise.pass.standard_cent
                            : s.preis_cent < preise.monat.standard_cent)) {
            //  Die Plätze sind weg, dieses Konto hat aber einen. Ohne
            //  diesen Satz stuende oben der reguläre Preis und im Knopf
            //  ein niedrigerer, ohne dass jemand erklärt, warum.
            sagen('Du hast einen Gründerplatz – für dich gilt weiter der Gründerpreis.', 'gut');
        } else {
            sagen('');
        }
        //  Den Gründerpreis nennt der Zähler über dem Knopf - zweimal
        //  dieselbe Zahl auf einem Bildschirm liest sich wie ein Fehler.
    }

    function neuzeichnen() {
        zeichnen();
        spiegeln();
        zaehlerZeigen();
    }

    //  Der Regler meldet sich, wenn jemand umschaltet.
    document.addEventListener('ws-zahlweise', neuzeichnen);

    zaehler();

    /*  Vor dem Bezahlen: Pflicht-Haekchen fuer den sofortigen Beginn.
        Seit 02.11.2026 (Jan): Pro gilt immer sofort, einen Weg "erst
        nach der Widerrufsfrist" gibt es nicht mehr (der zeigte bei
        Stripe "14 Tage kostenlos", Fund 214). Das Haekchen ist bewusst
        NICHT vorausgewaehlt - das Verlangen muss ausdruecklich sein.
        Ohne Haekchen bleibt "Weiter zur Bezahlung" gesperrt.
        Liefert true (bestaetigt) oder null (abgebrochen).  */
    function startFragen(pass) {
        return new Promise(function (fertig) {
            var dlg = document.getElementById('ws-dialog-start');
            if (!dlg) {
                dlg = document.createElement('dialog');
                dlg.className = 'ws-erklaer ws-frage';
                dlg.id = 'ws-dialog-start';
                document.body.appendChild(dlg);
            }

            //  Gruenderwoche: Abo-Kaeufe vor dem Start werden erst am
            //  01.02.2027 zum ersten Mal abgebucht.
            var vorStart = Date.now() < Date.parse('2027-01-31T23:00:00Z');
            var info = pass
                ? 'Der Betrag wird mit dem Kauf einmal abgebucht. Kein Abo, keine weitere Abbuchung.'
                : (vorStart
                    ? 'Pro gilt sofort nach dem Bezahlen. Die erste Abbuchung ist zum Start am 01.02.2027, danach monatlich. Monatlich kündbar.'
                    : 'Pro gilt sofort nach dem Bezahlen, die erste Abbuchung folgt gleich. Monatlich kündbar.');

            dlg.innerHTML =
                '<p class="ws-eyebrow">Vor dem Bezahlen</p>' +
                '<h3>Pro startet sofort</h3>' +
                '<p class="ws-brief-hinweis">' + info + '</p>' +
                '<label class="ws-start-haken">' +
                    '<input type="checkbox" id="ws-start-sofort" required> ' +
                    '<span>Ich verlange ausdrücklich, dass Werkstudia schon jetzt – vor Ablauf der ' +
                    '14-tägigen Widerrufsfrist – mit Pro beginnt. Mir ist bekannt: Widerrufe ich ' +
                    'innerhalb der Frist, zahle ich für die bis dahin genutzte Zeit einen anteiligen ' +
                    'Betrag; ist die Leistung bis dahin vollständig erbracht' +
                    (pass ? ' (beim Pro-Pass nach 4 Monaten)' : '') +
                    ', erlischt mein Widerrufsrecht.</span>' +
                '</label>' +
                '<label class="ws-start-haken">' +
                    '<input type="checkbox" id="ws-start-volljaehrig" required> ' +
                    '<span>Ich bin volljährig (mindestens 18 Jahre alt).</span>' +
                '</label>' +
                //  Technische Voraussetzungen vor dem Kauf (Fund 412, 10.11.2026).
                '<p class="ws-brief-hinweis">Was du brauchst: ein Gerät mit aktuellem Browser und Internet. ' +
                'Für Meldungen auf dem Sperrbildschirm liegt Werkstudia als App auf dem Startbildschirm, ' +
                'Mitteilungen sind erlaubt.</p>' +
                '<p class="ws-brief-hinweis">Es gelten unsere <a href="/agb" target="_blank" rel="noopener">Nutzungsbedingungen</a> ' +
                'und die <a href="/widerruf" target="_blank" rel="noopener">Widerrufsbelehrung</a>.</p>' +
                '<div class="ws-frage-knoepfe">' +
                    '<button class="ws-btn ws-btn-primary" type="button" data-weiter disabled>Weiter zur Bezahlung</button>' +
                    '<button class="ws-btn ws-btn-quiet" type="button" data-zu>Abbrechen</button>' +
                '</div>';

            //  Zwei Pflicht-Haekchen: sofortiger Beginn und Volljaehrigkeit
            //  (Pro nur ab 18, AGB Abschnitt 2; Gutachten 04.11., 1.1).
            var haken = dlg.querySelector('#ws-start-sofort');
            var alt18 = dlg.querySelector('#ws-start-volljaehrig');
            var weiter = dlg.querySelector('[data-weiter]');
            function pruefen() { weiter.disabled = !(haken.checked && alt18.checked); }
            haken.addEventListener('change', pruefen);
            alt18.addEventListener('change', pruefen);

            var erledigt = false;
            function ende(wert) {
                if (erledigt) return;
                erledigt = true;
                if (dlg.open) dlg.close();
                fertig(wert);
            }
            weiter.addEventListener('click', function () { if (haken.checked && alt18.checked) ende(true); });
            dlg.querySelector('[data-zu]').addEventListener('click', function () { ende(null); });
            dlg.addEventListener('close', function () { ende(null); }, { once: true });
            dlg.addEventListener('click', function (e) { if (e.target === dlg) ende(null); });

            if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
        });
    }

    if (zwilling) {
        zwilling.addEventListener('click', function () { knopf.click(); });
    }

    knopf.addEventListener('click', async function () {
        if (knopf.dataset.weg === 'login') {
            location.href = 'login.html?weiter=pro.html';
            return;
        }
        if (knopf.dataset.weg !== 'kaufen') return;

        var pass = istPass();

        //  Pflicht-Haekchen fuer den sofortigen Beginn (seit 02.11.2026
        //  der einzige Weg).
        var sofort = await startFragen(pass);
        if (sofort !== true) return;

        var alt = knopf.textContent;
        knopf.disabled = true;
        knopf.textContent = 'Einen Moment …';
        sagen('');

        try {
            var c = WS.db();
            var sitzung = await c.auth.getSession();
            var jwt = sitzung.data.session && sitzung.data.session.access_token;
            if (!jwt) { location.href = 'login.html?weiter=pro.html'; return; }

            var antwort = await fetch(
                cfg.supabaseUrl.replace(/\/+$/, '') + '/functions/v1/zahlung-start',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + jwt,
                        'apikey': cfg.supabaseKey
                    },
                    body: JSON.stringify({
                        sofort: sofort === true,
                        //  Weiter geht es nur mit beiden Haekchen, also
                        //  ist mit "sofort" auch "volljaehrig" bestaetigt.
                        volljaehrig: sofort === true,
                        zahlweise: pass ? 'pass' : 'monat'
                    })
                });

            var daten = await antwort.json();

            if (!antwort.ok || !daten.url) {
                sagen(daten.fehler || 'Das hat gerade nicht geklappt. Versuch es später noch einmal.', 'fehler');
                knopf.disabled = false;
                knopf.textContent = alt;
                return;
            }

            //  Ab hier übernimmt Stripe.
            location.href = daten.url;

        } catch (e) {
            sagen('Keine Verbindung zur Zahlung. Prüf kurz dein Internet.', 'fehler');
            knopf.disabled = false;
            knopf.textContent = alt;
        }
    });

    //  Rückkehr aus der Stripe-Maske.
    var p = new URLSearchParams(location.search);
    if (p.get('abgebrochen') === '1') {
        sagen('Du hast den Kauf abgebrochen. Es ist nichts abgebucht worden.', 'info');
    }

    //  Beide Knöpfe zeigen am Ende dasselbe, egal welcher Zweig lief.
    stand().then(function (s) { zustand = s; neuzeichnen(); },
                 function ()  { zustand = null; neuzeichnen(); });

})();
