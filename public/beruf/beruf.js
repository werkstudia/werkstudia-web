/* ============================================================
   Werkstudia · Berufsseiten
   ------------------------------------------------------------
   Der gesamte Text dieser Seiten steht fest in der Seite -
   damit Google ihn sofort findet. Nur die Stellenzahlen sind
   tagesaktuell und werden hier nachgeladen.

   Geholt wird ausschliesslich die Zusammenfassung
   (atlas_zahlen): Anzahl, Arbeitgeber, Orte, uebliche Stunden.
   Einzelne Stellen bleiben wie bisher hinter der Anmeldung.
   ============================================================ */

(function () {

    var kasten = document.getElementById('ws-beruf-zahlen');
    if (!kasten) return;

    var slug     = kasten.getAttribute('data-slug') || '';
    var suchwort = kasten.getAttribute('data-suchwort') || '';

    function t(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function mehrzahl(n, eins, viele) {
        return n === 1 ? '1 ' + eins : grob(n) + ' ' + viele;
    }

    /*  Oeffentlich abrunden wie bei den Staedten (Jan, 15.11.2026,
        Entscheidung 14): aus 242 wird "200+". Gleiche Stufen wie
        bestand.js und atlas-seiten-bauen.py. Unter 20 bleibt die Zahl
        genau. Die Ortszahlen bleiben genau (Balken in design-atlas.js).  */
    function grob(n) {
        n = Number(n) || 0;
        if (n < 20) return String(n);
        var stufe = n >= 10000 ? 500 : n >= 1000 ? 100 : n >= 200 ? 50 : 10;
        var w = Math.floor(n / stufe) * stufe;
        return w.toLocaleString('de-DE') + (n > w ? '+' : '');
    }

    function prozent(teil, ganz) {
        return Math.max(1, Math.floor(100 * teil / ganz));
    }

    function stellenLink() {
        return '/stellen?suche=' + encodeURIComponent(suchwort);
    }

    function leer(grund) {
        return '<p>' + grund + '</p>' +
            '<div class="ws-hero-actions">' +
                '<a class="ws-btn ws-btn-primary" href="/stellen?ansicht=gast">Alle Stellen ansehen</a>' +
            '</div>';
    }

    function zeichnen(z) {
        if (!z || !z.stellen) {
            kasten.innerHTML = leer(
                'Gerade ist in diesem Berufsbild keine Stelle offen. Das wechselt oft ' +
                'innerhalb weniger Tage – Werkstudentenstellen sind schnell weg und ' +
                'kommen genauso schnell nach.');
            return;
        }

        var orte = (z.orte || []).map(function (o) {
            return '<li class="ws-tag">' + t(o.ort) + ' <span>' + o.anzahl + '</span></li>';
        }).join('');

        kasten.innerHTML =
            '<div class="ws-beruf-kacheln">' +
                '<div class="ws-beruf-kachel"><b>' + grob(z.stellen) + '</b><span>offene Stellen</span></div>' +
                '<div class="ws-beruf-kachel"><b>' + grob(z.arbeitgeber || 0) + '</b><span>Arbeitgeber</span></div>' +
                '<div class="ws-beruf-kachel"><b>' + (z.remote || 0) + '</b><span>remote oder hybrid</span></div>' +
                '<div class="ws-beruf-kachel"><b>' +
                    (z.stunden_median ? Math.round(z.stunden_median) + ' h' : '–') +
                '</b><span>Stunden typisch</span></div>' +
            '</div>' +
            (orte
                ? '<p class="ws-beruf-ortetitel">Wo es diese Stellen gerade gibt</p>' +
                  '<ul class="ws-job-tags ws-beruf-orte">' + orte + '</ul>'
                : '') +
            (z.mit_stunden < z.stellen
                ? '<p class="ws-beruf-fussnote">' + (z.stellen < 20
                      ? 'Nur ' + z.mit_stunden + ' von ' + z.stellen + ' Anzeigen nennen'
                      : 'Nur ' + prozent(z.mit_stunden, z.stellen) + ' % der Anzeigen nennen') +
                  ' überhaupt eine Stundenzahl. Der Wert oben ist der ' +
                  'Mittelwert aus denen, die es tun.</p>'
                : '') +
            '<div class="ws-hero-actions">' +
                '<a class="ws-btn ws-btn-primary" href="' + stellenLink() + '">' +
                    'Diese ' + mehrzahl(z.stellen, 'Stelle', 'Stellen') + ' ansehen</a>' +
            '</div>' +
            '<p class="ws-beruf-fussnote">Die einzelnen Anzeigen siehst du nach einer ' +
            'kostenlosen Anmeldung – sortiert nach deinem Studiengang, deinen Stunden ' +
            'und deinem Ort.</p>';
    }

    (async function start() {
        /*  Wenn die Zahlen nicht kommen, wird NICHTS ueberschrieben.
            In der Seite steht bereits ein vollstaendiger Absatz mit
            einem Knopf zur Stellenliste - der ist ohne Skript
            richtig und bleibt einfach stehen. Eine Fehlermeldung
            waere hier schlechter als der Text, der schon da ist:
            der Besucher kann trotzdem weiter, und Google sieht
            keinen Fehlersatz.                                     */
        var k = window.WERKSTUDIA_CONFIG;
        if (!k || !window.supabase) return;
        try {
            var c = window.supabase.createClient(k.supabaseUrl, k.supabaseKey, {
                auth: { persistSession: false, autoRefreshToken: false }
            });
            var res = await c.rpc('atlas_zahlen', { p_slug: slug });
            if (res.error) throw res.error;
            zeichnen(res.data);
        } catch (e) { /* der Text in der Seite bleibt stehen */ }
    })();

})();
