/* ============================================================
   Werkstudia · Preise ungefähr in einer anderen Währung
   ------------------------------------------------------------
   Für internationale Studenten: Unter den Preisen lässt sich
   eine Währung wählen, dann stehen die Euro-Preise ungefähr in
   dieser Währung daneben. Bezahlt wird immer in Euro.

   Die Kurse kommen von /kurse - das ist unser eigener kleiner
   Server (worker/index.js), der die Referenzkurse der
   Europäischen Zentralbank einmal in ein paar Stunden abholt.
   Besucher sprechen dabei nur mit werkstudia.de.

   Verlässlichkeit:
     - Antwortet /kurse nicht, erscheint die Umrechnung gar nicht.
     - Ist der Kurs älter als 10 Tage, erscheint sie auch nicht.
       (Die EZB veröffentlicht nur an Werktagen; über Feiertage
       können ein paar Tage dazwischen liegen.)
     - Das Datum des Kurses steht immer dabei.

   Neue Währung: unten in WAEHRUNGEN eintragen. Es gehen nur
   Währungen, für die die EZB einen Kurs veröffentlicht.
   Gebaut am 30.10.2026.
   ============================================================ */

(function () {

    var plaetze = document.querySelectorAll('[data-waehrung]');
    if (!plaetze.length || !window.fetch) return;

    var WAEHRUNGEN = [
        ['USD', 'US-Dollar'],
        ['GBP', 'Britisches Pfund'],
        ['CHF', 'Schweizer Franken'],
        ['INR', 'Indische Rupie'],
        ['CNY', 'Chinesischer Yuan'],
        ['TRY', 'Türkische Lira']
    ];
    var HOECHSTENS_TAGE = 10;
    var MERKER = 'ws-waehrung';

    function datumText(iso) {
        var t = iso.split('-');
        return t[2] + '.' + t[1] + '.' + t[0];
    }

    function zuAlt(iso) {
        var d = Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
        return (Date.now() - d) / 86400000 > HOECHSTENS_TAGE;
    }

    //  Großzügig gerundet: Es ist ein ungefährer Wert, und ein
    //  „≈ 453,47 ₹“ täuscht eine Genauigkeit vor, die es nicht gibt.
    function betrag(wert, code) {
        var stellen = wert >= 100 ? 0 : 2;
        try {
            return new Intl.NumberFormat('de-DE', {
                style: 'currency', currency: code,
                minimumFractionDigits: stellen, maximumFractionDigits: stellen
            }).format(wert);
        } catch (e) {
            return wert.toFixed(stellen).replace('.', ',') + ' ' + code;
        }
    }

    //  Die Euro-Preise, die gerade auf der Seite stehen. Zuerst aus
    //  der Datenbank (preis-anzeige.js), sonst aus dem Text.
    function ausText(art) {
        var el = document.querySelector('[data-preis-wert="' + art + '"]');
        if (!el) return null;
        var z = parseFloat(el.textContent.replace(/[^0-9,]/g, '').replace(',', '.'));
        return isFinite(z) && z > 0 ? Math.round(z * 100) : null;
    }

    function gemerkt() {
        try { return window.localStorage.getItem(MERKER) || ''; } catch (e) { return ''; }
    }
    function merken(code) {
        try { window.localStorage.setItem(MERKER, code); } catch (e) {}
    }

    var kursDaten = null, preise = { monat: null, pass: null, monate: 4 };

    function bauen(platz, nr) {
        var id = 'ws-waehrung-' + nr;
        platz.innerHTML =
            '<div class="d-wae-zeile">' +
                '<label for="' + id + '">Preise ungefähr in deiner Währung</label>' +
                '<select id="' + id + '"><option value="">Währung wählen</option>' +
                    WAEHRUNGEN.map(function (w) {
                        return '<option value="' + w[0] + '">' + w[1] + ' (' + w[0] + ')</option>';
                    }).join('') +
                '</select>' +
            '</div>' +
            '<p class="d-wae-ergebnis" aria-live="polite"></p>' +
            '<p class="d-wae-fein"></p>';
        var wahl = platz.querySelector('select');
        wahl.value = gemerkt();
        wahl.addEventListener('change', function () {
            merken(wahl.value);
            //  Alle Umrechner auf der Seite zeigen dieselbe Währung
            Array.prototype.forEach.call(document.querySelectorAll('[data-waehrung] select'), function (s) { s.value = wahl.value; });
            zeichnen();
        });
    }

    function zeichnen() {
        Array.prototype.forEach.call(plaetze, function (platz) {
            var wahl = platz.querySelector('select');
            var aus = platz.querySelector('.d-wae-ergebnis');
            var fein = platz.querySelector('.d-wae-fein');
            if (!wahl || !aus) return;
            var code = wahl.value;
            var kurs = code && kursDaten.kurse[code];
            if (!kurs) { aus.textContent = ''; aus.hidden = true; fein.hidden = true; return; }
            var teile = [];
            if (preise.monat) teile.push('Pro-Abo ≈ ' + betrag(preise.monat / 100 * kurs, code) + ' im Monat');
            if (preise.pass)  teile.push('Pro-Pass ≈ ' + betrag(preise.pass / 100 * kurs, code) + ' für ' + preise.monate + ' Monate');
            aus.innerHTML = teile.map(function (t) { return '<span>' + t.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>'; }).join('<i aria-hidden="true"> · </i>');
            aus.hidden = !teile.length;
            fein.textContent = 'Ungefähr, nach dem Referenzkurs der Europäischen Zentralbank vom ' +
                datumText(kursDaten.stand) + '. Bezahlt wird immer in Euro – den genauen Betrag ' +
                'in deiner Währung legt deine Bank fest.';
            fein.hidden = false;
        });
    }

    var kurseLaden = fetch('/kurse', { headers: { 'Accept': 'application/json' } })
        .then(function (a) { return a.ok ? a.json() : null; })
        .catch(function () { return null; });

    var preiseLaden = (window.WS_PREISE_LADEN || Promise.resolve(null)).catch(function () { return null; });

    Promise.all([kurseLaden, preiseLaden]).then(function (antw) {
        var k = antw[0], p = antw[1];
        if (!k || !k.kurse || !k.stand || zuAlt(k.stand)) return;   // lieber nichts als ein alter Kurs
        kursDaten = k;
        if (p && p.monat && p.pass && p.monat.jetzt_cent && p.pass.jetzt_cent) {
            preise.monat = p.monat.jetzt_cent; preise.pass = p.pass.jetzt_cent; preise.monate = p.pass_monate || 4;
        } else {
            preise.monat = ausText('monat'); preise.pass = ausText('pass');
        }
        if (!preise.monat && !preise.pass) return;
        Array.prototype.forEach.call(plaetze, function (platz, i) { bauen(platz, i); platz.hidden = false; });
        zeichnen();
    });

})();
