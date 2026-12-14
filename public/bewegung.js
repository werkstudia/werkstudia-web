/* ======================================================================
   Werkstudia - Bewegung
   ----------------------------------------------------------------------
   Eine Datei fuer alle Seiten. Sie ergaenzt das vorhandene Einblenden
   aus script.js und baut nichts um, was dort schon laeuft.

   Enthalten:
     1  Tiefe im Kopfbereich
     2  Ueberschriften Wort fuer Wort
     3  Saetze, die sich beim Scrollen einfaerben
     4  Zahlen, die hochzaehlen
     7  Linie, die bei Schritten mitlaeuft
     9  Lesefortschritt oben, Knoepfe folgen der Maus
     6  Abschnitte, die stehen bleiben (nur wo im HTML angelegt)

   Wer "Bewegung reduzieren" eingestellt hat, bekommt alles ruhig.
   ====================================================================== */

(function () {
    'use strict';

    var sanft = window.matchMedia
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function liste(wahl, wurzel) {
        return [].slice.call((wurzel || document).querySelectorAll(wahl));
    }

    function klemm(wert, unten, oben) {
        return Math.max(unten, Math.min(oben, wert));
    }

    /* Beobachter: loest einmal aus, wenn etwas in Sicht kommt. */
    function einmal(ziele, los, rand) {
        if (!ziele.length) return;
        if (sanft || !('IntersectionObserver' in window)) {
            ziele.forEach(los);
            return;
        }
        var b = new IntersectionObserver(function (eintraege) {
            eintraege.forEach(function (e) {
                if (!e.isIntersecting) return;
                b.unobserve(e.target);
                los(e.target);
            });
        }, { threshold: 0, rootMargin: rand || '0px 0px -10% 0px' });
        ziele.forEach(function (z) { b.observe(z); });
    }

    /* ==================================================================
       2  Ueberschriften Wort fuer Wort
       ================================================================== */

    var KOPF_WAHL = [
        '.ws-hero-content h1',
        '.student-premium-hero-content h1',
        '.pricing-hero-content h1',
        '.legal-hero h1',
        '.ws-section-head h2',
        '.legal-card > h2',
        '.pricing-plans-heading h2',
        '.pricing-final-content h2',
        '.student-section-heading h2',
        '.student-final-content h2',
        '.ws-final-content h2'
    ].join(', ');

    function worteBauen(el, klasse) {
        if (el.getAttribute('data-worte') === 'fertig') return false;
        var huelle = el.cloneNode(false);

        (function gehe(von, nach) {
            [].slice.call(von.childNodes).forEach(function (k) {
                if (k.nodeType === 3) {
                    k.textContent.split(/(\s+)/).forEach(function (t) {
                        if (!t) return;
                        if (/^\s+$/.test(t)) {
                            nach.appendChild(document.createTextNode(t));
                            return;
                        }
                        var s = document.createElement('span');
                        s.className = klasse;
                        s.textContent = t;
                        nach.appendChild(s);
                    });
                } else if (k.nodeType === 1) {
                    var kl = k.cloneNode(false);
                    nach.appendChild(kl);
                    gehe(k, kl);
                }
            });
        })(el, huelle);

        el.innerHTML = huelle.innerHTML;
        el.setAttribute('data-worte', 'fertig');
        return true;
    }

    if (!sanft) {
        liste(KOPF_WAHL).forEach(function (kopf) {
            /* Nichts anfassen, was in einem Fenster oder im Menue steckt. */
            if (kopf.closest('.side-menu, .ws-app-band, [role="dialog"], [hidden]')) return;
            if (!worteBauen(kopf, 'ws-wort')) return;

            /* Im Kopfbereich uebernimmt das Wort-fuer-Wort die Rolle des
               alten Einblendens - sonst bewegt sich zweierlei gleichzeitig. */
            var inhalt = kopf.closest(
                '.ws-hero-content, .student-premium-hero-content, .pricing-hero-content'
            );
            if (inhalt) inhalt.classList.add('ws-kopf-worte');
        });

        einmal(liste('[data-worte="fertig"]'), function (kopf) {
            var inhalt = kopf.closest('.ws-kopf-worte');
            if (inhalt) inhalt.classList.add('ist-da');
            liste('.ws-wort', kopf).forEach(function (w, i) {
                setTimeout(function () { w.classList.add('ist-da'); }, i * 58);
            });
        }, '0px 0px -4% 0px');
    }

    /* ==================================================================
       3  Saetze, die sich einfaerben
       ================================================================== */

    var malen = [];

    [
        '.ws-section-head > p:not(.ws-eyebrow)',
        '.pricing-plans-heading > p:not(.ws-eyebrow):not(.pricing-plan-label)',
        '.student-section-heading > p:not(.ws-eyebrow)'
    ].forEach(function (wahl) {
        liste(wahl).forEach(function (p) {
            if (p.closest('[role="dialog"], [hidden]')) return;
            p.classList.add('ws-malen');
        });
    });

    if (!sanft) {
        liste('.ws-malen').forEach(function (p) {
            if (worteBauen(p, 'ws-malwort')) {
                malen.push({ el: p, worte: liste('.ws-malwort', p) });
            }
        });
    }

    /* ==================================================================
       4  Zahlen, die hochzaehlen
       ================================================================== */

    function zahlAuslesen(text) {
        var treffer = text.match(/[\d.,]*\d/);
        if (!treffer) return null;
        var roh = treffer[0];
        var wert = parseInt(roh.replace(/[.,]/g, ''), 10);
        if (isNaN(wert)) return null;
        return {
            wert: wert,
            vor: text.slice(0, treffer.index),
            nach: text.slice(treffer.index + roh.length),
            punkte: roh.indexOf('.') > -1
        };
    }

    function hochzaehlen(el) {
        //  Seit 05.12.2026: wenn design.js da ist, rollt die Zahl wie ein
        //  Zaehlwerk (Jans OK, Vorschau Teil 2). Zurueck: diese Zeile loeschen.
        if (window.WSD && window.WSD.zaehlwerk) { window.WSD.zaehlwerk(el, 0); return; }
        var teile = zahlAuslesen((el.textContent || '').trim());
        if (!teile || teile.wert < 10) return;
        el.classList.add('ws-zaehlt');

        var start = null;
        var dauer = 1500;

        function male(jetzt) {
            if (start === null) start = jetzt;
            var t = klemm((jetzt - start) / dauer, 0, 1);
            var e = 1 - Math.pow(1 - t, 3);
            var z = Math.round(teile.wert * e);
            el.textContent = teile.vor
                + (teile.punkte ? z.toLocaleString('de-DE') : String(z))
                + teile.nach;
            if (t < 1) requestAnimationFrame(male);
        }
        requestAnimationFrame(male);
    }

    if (!sanft) {
        einmal(liste('[data-bestand-zahl], .neu-zahl strong, ' +
                     '.ws-beruf-kachel b, [data-hochzaehlen]'),
            function (el) {
                /* kurz warten, damit die echten Zahlen aus der Datenbank
                   schon drinstehen, bevor gezaehlt wird */
                setTimeout(function () { hochzaehlen(el); }, 420);
            }, '0px 0px -5% 0px');
    }

    /* ==================================================================
       7  Linie, die bei Schritten mitlaeuft
       ================================================================== */

    /* Die Schiene kommt in eine Huelle um die Liste herum - in einer
       <ol> selbst haben fremde Elemente nichts verloren. */
    liste('ol.ws-app-schritte').forEach(function (ol) {
        if (ol.parentNode && ol.parentNode.classList.contains('ws-pfad')) return;
        var huelle = document.createElement('div');
        huelle.className = 'ws-pfad';
        ol.parentNode.insertBefore(huelle, ol);
        huelle.appendChild(ol);
    });

    liste('.ws-pfad').forEach(function (el) {
        if (el.querySelector('.ws-pfad-schiene')) return;
        ['ws-pfad-schiene', 'ws-pfad-fuell'].forEach(function (name) {
            var s = document.createElement('span');
            s.className = name;
            s.setAttribute('aria-hidden', 'true');
            el.appendChild(s);
        });
    });

    var pfade = liste('.ws-pfad').map(function (el) {
        var nr = el.querySelector('.ws-app-nr, .ws-step-num, .ws-pfad-nr');
        if (nr) {
            var x = nr.getBoundingClientRect().left
                  - el.getBoundingClientRect().left
                  + nr.offsetWidth / 2 - 1.5;
            el.style.setProperty('--pfad-x', Math.round(x) + 'px');
        }
        return { el: el, fuell: el.querySelector('.ws-pfad-fuell') };
    }).filter(function (p) { return p.fuell; });

    /* ==================================================================
       1  Tiefe im Kopfbereich
       ================================================================== */

    /*  Wie viel vom Kopfbereich durchlaufen sein muss, bevor der
        Inhalt anfaengt, in die Tiefe zu gehen. 0 = sofort wie frueher.  */
    var RUHE = .34;

    var koepfe = [];

    if (!sanft) {
        liste('.ws-hero, .student-premium-hero, .pricing-hero, .legal-hero')
            .forEach(function (kopf) {
                if (getComputedStyle(kopf).position === 'static') {
                    kopf.style.position = 'relative';
                }
                /* Die Lichter liegen hinter allem (z-index: -1 im
                   Stylesheet) - genau wie die schon vorhandenen Lichter
                   des Kopfbereichs. So muss an den Kindern des
                   Kopfbereichs nichts veraendert werden. */

                /* Ans Ende haengen, damit vorhandene Regeln, die sich auf
                   das erste Kind beziehen, weiter greifen. */
                ['a', 'b'].forEach(function (seite) {
                    var k = document.createElement('span');
                    k.className = 'ws-tiefe-kugel ws-tiefe-kugel-' + seite;
                    k.setAttribute('aria-hidden', 'true');
                    kopf.appendChild(k);
                });
                /* Koepfe mit Such- oder Eingabefeldern duerfen nicht
                   verblassen - sonst verschwindet die Bedienung beim
                   Scrollen. Dort bleiben nur die Lichter in Bewegung. */
                var bedienung = kopf.querySelector(
                    'input, select, textarea, [role="search"], .ws-filter'
                );
                var inhalt = bedienung ? null : kopf.querySelector(
                    '.ws-hero-content, .student-premium-hero-content, ' +
                    '.pricing-hero-content, .legal-shell, .ws-shell'
                );
                if (inhalt) inhalt.classList.add('ws-tiefe-inhalt');
                koepfe.push({
                    kopf: kopf,
                    inhalt: inhalt,
                    kugeln: liste('.ws-tiefe-kugel', kopf)
                });
            });
    }

    /* ==================================================================
       6  Abschnitte, die stehen bleiben
       ================================================================== */

    var halte = liste('.ws-halt').map(function (el) {
        return {
            el: el,
            seiten: liste('.ws-halt-seite', el),
            stufen: liste('.ws-halt-stufe', el),
            stand: -1
        };
    });

    /* ==================================================================
       11  Tabellenzeilen laufen nacheinander ein
       ================================================================== */

    if (!sanft) {
        einmal(liste('.ws-tarif-tabelle tbody'), function (koerper) {
            liste('tr', koerper).forEach(function (zeile, i) {
                setTimeout(function () { zeile.classList.add('ist-da'); }, i * 55);
            });
        }, '0px 0px -8% 0px');
    } else {
        liste('.ws-tarif-tabelle tbody tr').forEach(function (z) {
            z.classList.add('ist-da');
        });
    }

    /* ==================================================================
       9  Lesefortschritt und magnetische Knoepfe
       ================================================================== */

    var balken = null;
    if (!sanft) {
        balken = document.createElement('div');
        balken.className = 'ws-lesebalken';
        balken.setAttribute('aria-hidden', 'true');
        document.body.appendChild(balken);
    }

    /*  Hier zogen Knoepfe bis zum 15.10.2026 der Maus hinterher
        ("Magnet"). Jan: der Knopf verrutscht unter dem Zeiger und der
        Schein darunter wandert mit - das sieht nach einem Fehler aus,
        nicht nach Absicht. Ein Knopf darf auffallen, aber er muss
        stehen bleiben, wo er steht. Die Hervorhebung macht jetzt das
        Stylesheet: anheben und den Schein verstaerken, ohne den Knopf
        zu verschieben.  */

    /* ==================================================================
       Ein einziger Durchlauf fuer alles, was am Scrollen haengt
       ================================================================== */

    var offen = false;

    function zeichnen() {
        offen = false;
        var vh = window.innerHeight || document.documentElement.clientHeight;

        if (balken) {
            var ganz = document.documentElement.scrollHeight - vh;
            balken.style.width = (ganz > 24 ? (window.pageYOffset / ganz) * 100 : 0) + '%';
        }

        if (sanft) return;

        /* 1  Tiefe */
        koepfe.forEach(function (k) {
            var r = k.kopf.getBoundingClientRect();
            if (r.bottom < -200 || r.top > vh) return;
            var p = klemm(-r.top / Math.max(r.height, 1), 0, 1);
            k.kugeln.forEach(function (ku, i) {
                ku.style.transform =
                    'translate3d(0,' + (-p * vh * (i ? .26 : .15)) + 'px,0)';
            });
            if (k.inhalt) {
                /*  15.10.2026: Die Tiefe setzt erst ein, wenn der
                    Kopfbereich ein gutes Stueck durchgelaufen ist.
                    Vorher wurde der Inhalt schon beim ersten
                    gescrollten Pixel unscharf - man konnte Preis und
                    Knopf nicht in Ruhe ansehen. Die Bewegung selbst
                    ist unveraendert, sie beginnt nur spaeter.  */
                var ruhe = r.height * RUHE;
                var q = klemm((-r.top - ruhe)
                              / Math.max(r.height - ruhe, 1) * 1.5, 0, 1);
                k.inhalt.style.transform =
                    'translate3d(0,' + (-q * 90) + 'px,0) scale(' + (1 - q * .1) + ')';
                k.inhalt.style.opacity = 1 - q * .95;
                k.inhalt.style.filter = q > .02 ? 'blur(' + (q * 8) + 'px)' : '';
            }
        });

        /* 3  Einfaerben */
        malen.forEach(function (m) {
            var r = m.el.getBoundingClientRect();
            if (r.bottom < -100 || r.top > vh + 100) return;
            var p = klemm((vh * .80 - r.top) / (r.height + vh * .26), 0, 1);
            var bis = Math.round(p * m.worte.length * 1.12);
            m.worte.forEach(function (w, i) {
                w.classList.toggle('ist-da', i < bis);
            });
        });

        /* 7  Linie */
        pfade.forEach(function (p) {
            var r = p.el.getBoundingClientRect();
            if (r.bottom < 0 || r.top > vh) return;
            var t = klemm((vh * .66 - r.top) / Math.max(r.height * .78, 1), 0, 1);
            p.fuell.style.height = (t * Math.max(r.height - 28, 0)) + 'px';
        });

        /* 6  Stehen bleiben */
        halte.forEach(function (h) {
            if (!h.seiten.length) return;
            var r = h.el.getBoundingClientRect();
            var weg = Math.max(h.el.offsetHeight - vh, 1);
            var p = klemm(-r.top / weg, 0, .999);
            var i = Math.min(Math.floor(p * h.seiten.length), h.seiten.length - 1);
            if (i === h.stand) return;
            h.stand = i;
            h.seiten.forEach(function (s, j) { s.classList.toggle('ist-da', j === i); });
            h.stufen.forEach(function (s, j) { s.classList.toggle('ist-da', j === i); });
        });
    }

    function anstossen() {
        if (offen) return;
        offen = true;
        requestAnimationFrame(zeichnen);
    }

    window.addEventListener('scroll', anstossen, { passive: true });
    window.addEventListener('resize', anstossen);
    window.addEventListener('load', anstossen);
    zeichnen();
})();
