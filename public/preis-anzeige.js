/* ============================================================
   Werkstudia · Die Preise auf der Seite
   ------------------------------------------------------------
   Solange Gründerplätze frei sind, steht groß der Gründerpreis
   da - also das, was ein neuer Kunde in diesem Moment wirklich
   zahlt. Darunter eine ruhige Zeile, die sagt, woran das hängt
   und was es danach kostet.

   Warum so herum: Ein Preis, der groß auf der Seite steht, muss
   der Preis sein, den man beim Klick auch bezahlt. Vorher stand
   dort 9,99 € und im Knopf 4,99 € - das war genau andersherum.

   Bewusst KEIN durchgestrichener Preis und kein "statt". Die
   9,99 € wurden nie verlangt; sie sind der reguläre Preis ab dem
   51. Konto, nicht ein alter Preis, von dem etwas abgezogen wird.
   Deshalb steht da "danach", nicht "statt".

   Die Zahlen kommen aus der Datenbank, nicht aus dieser Datei.
   Antwortet die Datenbank nicht, bleibt im HTML der reguläre
   Preis stehen und die Zusatzzeile bleibt leer - dann wird eben
   nichts versprochen, was nicht geprüft ist.
   Gebaut am 15.10.2026.
   ============================================================ */

(function () {

    /*  Jedes Mal frisch suchen statt einmal merken: bewegung.js baut
        manche Ueberschriften noch einmal neu auf (Wort fuer Wort zum
        Einblenden). Dabei entsteht ein neues Element mit denselben
        Merkmalen - wer sich das alte gemerkt hat, beschriftet danach
        etwas, das gar nicht mehr auf der Seite steht. Genau das ist
        beim Abschlusskasten passiert.  */
    function frisch(wahl) {
        return Array.prototype.slice.call(document.querySelectorAll(wahl));
    }

    if (!frisch('[data-preis-wert]').length && !frisch('[data-preis-danach]').length && !frisch('[data-nur-gruender]').length) return;

    var cfg = window.WERKSTUDIA_CONFIG || {};
    var daten = null;

    function preisText(cent) {
        //  /waitlist (englisch, 04.11.2026): €4.99 statt 4,99 €
        if ((document.documentElement.lang || '').indexOf('en') === 0) return '€' + (cent / 100).toFixed(2);
        return (cent / 100).toFixed(2).replace('.', ',') + ' €';
    }

    function istPass() {
        return document.documentElement.getAttribute('data-preis') === 'pass';
    }

    /*  Ein einziger Abruf, ganz ohne Anmeldung - die Preise sind
        öffentlich. kaufen.js wartet auf dieselbe Antwort, damit die
        Seite nicht zweimal dasselbe fragt.  */
    function holen() {
        if (!cfg.supabaseUrl || !cfg.supabaseKey) return Promise.resolve(null);
        return fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/pro_preise', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': cfg.supabaseKey,
                'Authorization': 'Bearer ' + cfg.supabaseKey
            },
            body: '{}'
        }).then(function (a) {
            return a.ok ? a.json() : null;
        }).catch(function () { return null; });
    }

    function zeichnen() {
        if (!daten) return;

        var pass    = istPass();
        var monate  = daten.pass_monate || 4;
        var gruender = daten.gruenderpreis_aktiv === true;

        var monatJetzt = daten.monat && daten.monat.jetzt_cent;
        var passJetzt  = daten.pass && daten.pass.jetzt_cent;
        if (!monatJetzt || !passJetzt) return;

        frisch('[data-preis-wert]').forEach(function (el) {
            var art = el.getAttribute('data-preis-wert');
            if (art === 'monat')            el.textContent = preisText(monatJetzt);
            else if (art === 'pass')        el.textContent = preisText(passJetzt);
            else if (art === 'monat-tarif') el.textContent = preisText(monatJetzt) + '/Monat';
            else if (art === 'pass-tarif')  el.textContent = preisText(passJetzt) + ' / ' + monate + ' Monate';
            //  Fund 63/64 (02.11.2026): regulärer Preis ohne Gründerrabatt
            else if (art === 'monat-standard' && daten.monat.standard_cent) el.textContent = preisText(daten.monat.standard_cent);
            else if (art === 'pass-standard'  && daten.pass.standard_cent)  el.textContent = preisText(daten.pass.standard_cent);
        });

        //  Die Zusatzzeile steht nur, solange es den Gründerpreis
        //  wirklich gibt. Danach verschwindet sie rückstandslos.
        var text = '';
        if (gruender) {
            //  02.11.2026: Gründerwoche - der Preis endet am gruender_bis.
            //  30.11.2026 (Fund 931): "danach 9,99 €" las sich, als zahlten
            //  auch Gründer ab Februar mehr. Jetzt steht da, dass der Preis
            //  dauerhaft bleibt und nur für Spätere 9,99 € gilt (AGB "Preis").
            text = 'Das ist der Gründerpreis: Die ersten ' + daten.plaetze_gesamt + ' Konten'
                 + (daten.gruender_bis ? ', die bis ' + daten.gruender_bis + ' dabei sind,' : '')
                 + (pass
                    ? ' zahlen ihn. Wer später dazukommt, zahlt '
                      + preisText(daten.pass.standard_cent) + ' für ' + monate + ' Monate.'
                    : ' behalten ihn dauerhaft. Wer später dazukommt, zahlt '
                      + preisText(daten.monat.standard_cent) + ' im Monat.');
        }
        frisch('[data-preis-danach]').forEach(function (el) {
            el.textContent = text;
            el.hidden = !text;
        });

        //  30.11.2026 (Fund 931): Kästen, die nur in der Gründerzeit
        //  stimmen (FAQ "Was ist der Gründerpreis?"). Ohne Antwort der
        //  Datenbank oder nach dem 31.01. bleiben sie verborgen.
        frisch('[data-nur-gruender]').forEach(function (el) {
            el.hidden = !gruender;
        });
    }

    //  Die Antwort steht auch kaufen.js zur Verfügung.
    window.WS_PREISE_LADEN = holen().then(function (d) {
        daten = d;
        zeichnen();
        return d;
    });

    //  Der Regler schaltet um, die Preise gehen mit.
    document.addEventListener('ws-zahlweise', zeichnen);

    //  Und noch einmal, wenn alle anderen Skripte durch sind - falls
    //  die Antwort schneller da war als der Seitenaufbau.
    window.addEventListener('load', function () { setTimeout(zeichnen, 0); });

})();
