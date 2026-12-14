/* ============================================================
   Werkstudia · Career Atlas, ein Berufsbild
   ------------------------------------------------------------
   Was man tut, was man koennen sollte, wie man einsteigt - und
   der Kasten mit den echten Zahlen aus unserem Bestand. Darunter
   der Knopf, der genau diese Stellen zeigt. Das ist der Sinn
   der Sache: lesen, verstehen, einen Klick spaeter bewerben.
   ============================================================ */

(function () {

    var kicker = document.getElementById('ws-kicker');
    var titel  = document.getElementById('ws-titel');
    var lage   = document.getElementById('ws-lage');
    var ziel   = document.getElementById('ws-inhalt');
    if (!ziel) return;

    var t = WSKonto.text;

    function liste(werte) {
        return '<ul class="ws-atlas-liste">' +
            (werte || []).map(function (w) { return '<li>' + t(w) + '</li>'; }).join('') +
        '</ul>';
    }

    function marken(werte) {
        return '<ul class="ws-job-tags">' +
            (werte || []).map(function (w) { return '<li class="ws-tag">' + t(w) + '</li>'; }).join('') +
        '</ul>';
    }

    /*  Aus einem Suchbegriff wird ein Wort, das man auch in das
        Suchfeld tippen koennte. Die Begriffe in der Datenbank sind
        Suchmuster - Zeichen wie \m gehoeren nicht in ein Textfeld. */
    function suchwort(b) {
        var roh = (b.suchbegriffe && b.suchbegriffe[0]) || b.name;
        return String(roh).replace(/\\m|\\M|[\\^$.*+?()\[\]{}|]/g, '').trim();
    }

    function zahlenKasten(z, b) {
        if (!z || !z.stellen) {
            return '<div class="ws-atlas-zahlen ws-atlas-zahlen-leer">' +
                '<p><strong>Gerade keine offene Stelle</strong> in diesem Berufsbild. ' +
                'Das wechselt oft innerhalb weniger Tage – Werkstudentenstellen sind ' +
                'schnell weg und kommen genauso schnell nach.</p>' +
                '<a class="ws-btn ws-btn-quiet" href="stellen.html">Alle Stellen ansehen</a>' +
            '</div>';
        }

        var orte = (z.orte || []).map(function (o) {
            return '<li class="ws-tag">' + t(o.ort) + ' <span>' + o.anzahl + '</span></li>';
        }).join('');

        return '<div class="ws-atlas-zahlen">' +
            '<p class="ws-eyebrow">Bei uns gerade im Bestand</p>' +
            '<div class="ws-atlas-kacheln">' +
                '<div class="ws-atlas-kachel"><strong>' + z.stellen + '</strong><span>offene Stellen</span></div>' +
                '<div class="ws-atlas-kachel"><strong>' + (z.arbeitgeber || 0) + '</strong><span>Arbeitgeber</span></div>' +
                '<div class="ws-atlas-kachel"><strong>' + (z.remote || 0) + '</strong><span>remote oder hybrid</span></div>' +
                '<div class="ws-atlas-kachel"><strong>' +
                    (z.stunden_median ? Math.round(z.stunden_median) + ' h' : '–') +
                    '</strong><span>Stunden typisch</span></div>' +
            '</div>' +
            (orte ? '<p class="ws-atlas-orte-titel">Wo es diese Stellen gibt</p>' +
                    '<ul class="ws-job-tags ws-atlas-orte">' + orte + '</ul>' : '') +
            (z.mit_stunden < z.stellen
                ? '<p class="ws-atlas-fussnote">Nur ' + z.mit_stunden + ' von ' + z.stellen +
                  ' Anzeigen nennen überhaupt eine Stundenzahl. Der Wert oben ist der ' +
                  'Mittelwert aus denen, die es tun.</p>'
                : '') +
            '<a class="ws-btn ws-btn-primary ws-atlas-knopf" href="stellen.html?suche=' +
                encodeURIComponent(suchwort(b)) + '">Diese Stellen ansehen</a>' +
        '</div>';
    }

    /*  Schaubild zum Berufsbild: /bilder/atlas/<slug>.svg (seit 05.11.2026,
        gebaut von intern/werkzeuge/atlas-bilder-bauen.py). Gibt es die
        Datei nicht, bleibt der Kasten unsichtbar - die Seite funktioniert
        ohne Bild genauso. */
    function bild(slug) {
        var f = document.getElementById('ws-bild');
        if (!f || !/^[a-z0-9-]+$/.test(slug || '')) return;
        var img = f.querySelector('img');
        img.onload  = function () { f.hidden = false; };
        img.onerror = function () { f.hidden = true; };
        img.src = '/bilder/atlas/' + slug + '.svg';
    }

    function zeichnen(b, z) {
        kicker.textContent = b.bereich || 'Career Atlas';
        titel.textContent = WSKonto.trennen ? WSKonto.trennen(b.name) : b.name;
        lage.textContent = b.kurz;
        document.title = b.name + ' | Career Atlas | Werkstudia';
        bild(b.slug);

        ziel.innerHTML =
            '<div class="ws-detail">' +
                '<div class="ws-detail-main">' +

                    '<h2>Was du dort tust</h2>' + liste(b.aufgaben) +

                    '<h2>Wer dafür gesucht wird</h2>' +
                    '<p class="ws-detail-text">Diese Studiengänge tauchen in solchen Anzeigen am häufigsten auf. ' +
                    'Sie sind keine Bedingung – nur das, was Arbeitgeber üblicherweise erwarten.</p>' +
                    marken(b.studiengaenge) +

                    '<h2>Was du können solltest</h2>' + liste(b.faehigkeiten) +

                    '<h2>Wie man reinkommt</h2>' +
                    '<p class="ws-detail-text">' + t(b.einstieg) + '</p>' +

                    '<h2>Was daraus werden kann</h2>' +
                    '<p class="ws-detail-text">' + t(b.danach) + '</p>' +

                    (b.ehrlich
                        ? '<div class="ws-atlas-ehrlich">' +
                            '<p class="ws-eyebrow">Ehrlich gesagt</p>' +
                            '<p>' + t(b.ehrlich) + '</p>' +
                          '</div>'
                        : '') +

                '</div>' +
                '<aside class="ws-detail-seite">' +
                    zahlenKasten(z, b) +
                    '<p class="ws-detail-quelle"><a href="atlas.html">← Alle Berufsbilder</a></p>' +
                '</aside>' +
            '</div>';
    }

    (async function start() {

        var slug = new URLSearchParams(location.search).get('beruf') || '';

        var u = null;
        try { u = window.WS ? await WS.nutzer() : null; } catch (e) { u = null; }

        if (!u) {
            location.replace('login.html?weiter=' +
                encodeURIComponent('atlas-beruf.html?beruf=' + slug));
            return;
        }

        var z0 = await WSKonto.zahlen();
        WSKonto.leiste('atlas', z0 ? z0.faellig : 0);

        if (!slug) { location.replace('atlas.html'); return; }

        var c = WS.db();
        var res = await c.from('atlas_beruf').select('*').eq('slug', slug).maybeSingle();

        if (res.error || !res.data) {
            titel.textContent = 'Diesen Eintrag gibt es nicht.';
            lage.textContent = 'Vielleicht heißt er bei uns anders.';
            ziel.innerHTML = '<div class="ws-empty">' +
                '<div class="ws-empty-icon">🧭</div>' +
                '<h3>Zurück zum Atlas</h3>' +
                '<p>Dort stehen alle Berufsbilder, die wir bisher beschrieben haben.</p>' +
                '<div class="ws-hero-actions">' +
                    '<a class="ws-btn ws-btn-primary" href="atlas.html">Alle Berufsbilder</a>' +
                '</div></div>';
            return;
        }

        var zahlen = null;
        var zres = await c.rpc('atlas_zahlen', { p_slug: slug });
        if (!zres.error) zahlen = zres.data;

        zeichnen(res.data, zahlen);
    })();

})();
