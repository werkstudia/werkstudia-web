/* ============================================================
   Werkstudia · Neuigkeiten nach Thema filtern
   ------------------------------------------------------------
   Seit 10.10.2026. Jeder Beitrag traegt seine Themen (data-themen),
   die Leiste darueber bzw. daneben filtert danach.

   - Am Computer steht die Leiste links und bleibt beim Scrollen
     stehen, auf dem Handy ist sie eine Reihe Blasen zum Wischen,
     die oben mitlaeuft (alles im Stilblatt, hier nur das Verhalten).
   - Die Auswahl steht in der Adresse (?thema=pro), damit man einen
     gefilterten Stand teilen oder als Lesezeichen ablegen kann.
   - Ohne Skript bleibt die Leiste versteckt und man sieht alles.
   ============================================================ */

(function () {
    var leiste = document.querySelector('.neu-filter');
    var feed   = document.querySelector('.neu-feed');
    if (!leiste || !feed) return;

    var blasen   = [].slice.call(leiste.querySelectorAll('.neu-blase'));
    var eintraege = [].slice.call(feed.querySelectorAll('.neu-eintrag'));
    var monate   = [].slice.call(feed.querySelectorAll('.neu-monat'));
    var lage     = leiste.querySelector('.neu-filter-lage');
    var leer     = feed.querySelector('.neu-leer');
    var reihe    = leiste.querySelector('.neu-filter-reihe');

    leiste.hidden = false;

    function namen(thema) {
        var b = blasen.filter(function (x) { return x.getAttribute('data-thema') === thema; })[0];
        return b ? b.firstChild.textContent.trim() : '';
    }

    function zeigen(thema, scrollen) {
        var sichtbar = 0;

        eintraege.forEach(function (e) {
            var passt = !thema || (' ' + e.getAttribute('data-themen') + ' ').indexOf(' ' + thema + ' ') >= 0;
            e.hidden = !passt;
            if (passt) sichtbar++;
        });

        //  Eine Monatsueberschrift ohne sichtbaren Beitrag darunter faellt weg.
        monate.forEach(function (m) {
            var n = m.nextElementSibling, irgendwas = false;
            while (n && !n.classList.contains('neu-monat')) {
                if (n.classList.contains('neu-eintrag') && !n.hidden) { irgendwas = true; break; }
                n = n.nextElementSibling;
            }
            m.hidden = !irgendwas;
        });

        blasen.forEach(function (b) {
            b.setAttribute('aria-pressed', b.getAttribute('data-thema') === thema ? 'true' : 'false');
        });

        if (leer) leer.hidden = sichtbar > 0;
        if (lage) lage.textContent = thema
            ? sichtbar + (sichtbar === 1 ? ' Beitrag' : ' Beiträge') + ' zu „' + namen(thema) + '“'
            : '';

        //  Die gewaehlte Blase auf dem Handy in den Blick ruecken.
        var aktiv = blasen.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0];
        if (aktiv && reihe && reihe.scrollWidth > reihe.clientWidth) {
            var ziel = reihe.scrollLeft + aktiv.getBoundingClientRect().left
                     - reihe.getBoundingClientRect().left - 18;
            reihe.scrollTo({ left: Math.max(0, ziel), behavior: scrollen ? 'smooth' : 'auto' });
        }

        try {
            var url = new URL(location.href);
            if (thema) url.searchParams.set('thema', thema); else url.searchParams.delete('thema');
            history.replaceState(null, '', url.pathname + url.search + url.hash);
        } catch (e) { /* alte Browser: dann eben ohne Adresse */ }

        //  Nach dem Wechsel an den Anfang des Verlaufs, sonst steht man
        //  mitten in einer Liste, die es so nicht mehr gibt.
        if (scrollen) {
            var oben = feed.getBoundingClientRect().top + window.scrollY - 150;
            if (window.scrollY > oben) window.scrollTo({ top: oben, behavior: 'smooth' });
        }
    }

    leiste.addEventListener('click', function (ev) {
        var b = ev.target.closest('.neu-blase');
        if (b) zeigen(b.getAttribute('data-thema'), true);
    });

    //  Die kleinen Themen-Knoepfe in einem Beitrag filtern ebenfalls.
    feed.addEventListener('click', function (ev) {
        var t = ev.target.closest('.neu-thema');
        if (t) zeigen(t.getAttribute('data-thema'), true);
    });

    //  Auf dem Handy laeuft die Leiste oben mit. Taucht die feste
    //  Kopfzeile auf, rutscht sie darunter statt dahinter.
    var kopf = document.querySelector('.sticky-header');
    if (kopf && 'MutationObserver' in window) {
        var setzen = function () {
            document.body.classList.toggle('neu-kopf-da', kopf.classList.contains('active'));
        };
        new MutationObserver(setzen).observe(kopf, { attributes: true, attributeFilter: ['class'] });
        setzen();
    }

    var start = '';
    try { start = new URL(location.href).searchParams.get('thema') || ''; } catch (e) { /* egal */ }
    if (start && !blasen.some(function (b) { return b.getAttribute('data-thema') === start; })) start = '';
    zeigen(start, false);
})();
