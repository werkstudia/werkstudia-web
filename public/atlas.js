/* ============================================================
   Werkstudia · Career Atlas, Übersicht
   ------------------------------------------------------------
   Alle Berufsbilder nach Bereich sortiert, mit der Zahl der
   Stellen, die wir gerade dazu im Bestand haben. Die Zahl kommt
   aus unserer eigenen Datenbank - nichts davon ist geschätzt.
   ============================================================ */

(function () {

    var lage   = document.getElementById('ws-lage');
    var suche  = document.getElementById('ws-suche');
    var ziel   = document.getElementById('ws-atlas');
    if (!ziel) return;

    var t = WSKonto.text;
    var alle = [];

    function karte(b) {
        //  Schaubild je Berufsbild (seit 05.11.2026): /bilder/atlas/<slug>.svg.
        //  Fehlt eine Datei, nimmt sich die Karte den Platz einfach zurueck.
        var sicher = /^[a-z0-9-]+$/.test(b.slug || '') ? b.slug : '';
        return '<a class="ws-atlas-karte' + (sicher ? ' hat-bild' : '') + '" href="atlas-beruf.html?beruf=' + encodeURIComponent(b.slug) + '">' +
            (sicher
                ? '<span class="ws-atlas-karte-bild"><img src="/bilder/atlas/' + sicher + '.svg" alt="" loading="lazy" ' +
                  'onerror="this.parentNode.parentNode.classList.remove(\'hat-bild\');this.parentNode.remove()"></span>'
                : '') +
            '<span class="ws-atlas-name">' + (WSKonto.trennen ? WSKonto.trennen(t(b.name), 21) : t(b.name)) + '</span>' +
            '<span class="ws-atlas-kurz">' + t(b.kurz) + '</span>' +
            '<span class="ws-atlas-zahl">' +
                (b.stellen > 0
                    ? b.stellen + (b.stellen === 1 ? ' offene Stelle' : ' offene Stellen')
                    : 'gerade keine offene Stelle') +
            '</span>' +
        '</a>';
    }

    function zeichnen(liste) {
        if (!liste.length) {
            ziel.innerHTML = '<div class="ws-empty">' +
                '<div class="ws-empty-icon">🧭</div>' +
                '<h3>Dazu haben wir noch keinen Eintrag</h3>' +
                '<p>Der Atlas wächst mit. Schreib uns, was fehlt – wir nehmen es auf.</p>' +
                '<div class="ws-hero-actions">' +
                    '<a class="ws-btn ws-btn-quiet" href="kontakt.html">Eintrag vorschlagen</a>' +
                '</div></div>';
            return;
        }

        // Nach Bereich gruppieren, Reihenfolge bleibt wie geliefert
        var gruppen = [];
        var index = {};
        liste.forEach(function (b) {
            var name = b.bereich || 'Weitere';
            if (index[name] === undefined) {
                index[name] = gruppen.length;
                gruppen.push({ name: name, eintraege: [] });
            }
            gruppen[index[name]].eintraege.push(b);
        });

        ziel.innerHTML = gruppen.map(function (g) {
            var summe = g.eintraege.reduce(function (a, b) { return a + (b.stellen || 0); }, 0);
            return '<section class="ws-atlas-gruppe">' +
                '<h2>' + t(g.name) +
                    '<span class="ws-atlas-gruppe-zahl">' + summe + '</span></h2>' +
                '<div class="ws-atlas-gitter">' + g.eintraege.map(karte).join('') + '</div>' +
            '</section>';
        }).join('');
    }

    function filtern() {
        var s = (suche.value || '').trim().toLowerCase();
        if (!s) { zeichnen(alle); return; }
        zeichnen(alle.filter(function (b) {
            return (b.name + ' ' + b.kurz + ' ' + b.bereich).toLowerCase().indexOf(s) >= 0;
        }));
    }

    (async function start() {

        var u = null;
        try { u = window.WS ? await WS.nutzer() : null; } catch (e) { u = null; }

        if (!u) {
            location.replace('login.html?weiter=' + encodeURIComponent('atlas.html'));
            return;
        }

        var z = await WSKonto.zahlen();
        WSKonto.leiste('atlas', z ? z.faellig : 0);

        var c = WS.db();
        var res = await c.rpc('atlas_uebersicht');

        if (res.error) {
            lage.textContent = 'Der Atlas ist gerade nicht erreichbar. Versuch es in einem Moment noch einmal.';
            return;
        }

        alle = res.data || [];
        var summe = alle.reduce(function (a, b) { return a + (b.stellen || 0); }, 0);

        lage.textContent = alle.length + ' Berufsbilder, ' + summe +
            ' passende Stellen gerade offen. Such dir aus, was du nicht kennst.';

        zeichnen(alle);
        suche.addEventListener('input', filtern);
    })();

})();
