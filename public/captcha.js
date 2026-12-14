/* ============================================================
   Werkstudia · Sicherheitsprüfung (Cloudflare Turnstile)
   ------------------------------------------------------------
   Schützt Anmeldung, Registrierung und "Passwort vergessen" vor
   Bots. Supabase prüft das Token auf dem Server nach - im
   Browser lässt es sich also nicht umgehen.

   Zwei Dinge, die man dabei falsch machen kann:

   1. Ein Token gilt genau EINMAL. Nach jedem Absenden - egal ob
      es geklappt hat - muss das Rätsel zurückgesetzt werden,
      sonst scheitert der zweite Versuch immer.

   2. Steht kein Sitekey in config.js, verhält sich alles wie
      früher. Dann muss aber auch bei Supabase der Schutz aus
      sein, sonst weist der Server jede Anmeldung ab.
   ============================================================ */

window.WSCaptcha = (function () {

    var cfg     = window.WERKSTUDIA_CONFIG || {};
    var sitekey = cfg.turnstileSitekey || '';
    var kisten  = [];      // { el, id }
    var geladen = false;

    function an() { return !!sitekey; }

    function skriptLaden() {
        if (geladen || !an()) return;
        geladen = true;
        var s = document.createElement('script');
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        s.async = true;
        s.defer = true;
        s.onload = zeichnen;
        document.head.appendChild(s);
    }

    function zeichnen() {
        if (!window.turnstile) return;
        for (var i = 0; i < kisten.length; i++) {
            var k = kisten[i];
            if (k.id !== null) continue;
            k.id = window.turnstile.render(k.el, {
                sitekey: sitekey,
                language: 'de',
                theme: 'light',
                action: k.el.getAttribute('data-zweck') || 'anmeldung',
                /*  Seit 10.10.2026: Klappt die Pruefung nicht (Netzwechsel,
                    App vom Home-Bildschirm), versucht Cloudflare es selbst
                    noch einmal, und ein abgelaufenes Haekchen erneuert
                    sich. Vorher wartete die Seite dann endlos.  */
                retry: 'auto',
                /*  Seit 01.11.2026 (Analyse Punkt 7): Mit data-unauffaellig
                    zeigt sich das Kästchen nur, wenn Cloudflare wirklich
                    nachfragen muss - sonst bleibt keine leere Fläche im
                    Formular. Zurück: Merkmal aus warteliste.html entfernen.  */
                appearance: k.el.hasAttribute('data-unauffaellig') ? 'interaction-only' : 'always',
                'refresh-expired': 'auto',
                'error-callback': (function (kiste) {
                    return function () { hinweis(kiste, true); return true; };
                })(k),
                callback: (function (kiste) {
                    return function () { hinweis(kiste, false); };
                })(k)
            });
        }
    }

    /*  Ein sichtbarer Satz, wenn die Pruefung nicht laedt - statt
        einer leeren Stelle und eines Knopfs, der nichts tut.  */
    function hinweis(k, zeigen) {
        if (!k || !k.el) return;
        var h = k.el.nextElementSibling;
        if (!h || !h.classList || !h.classList.contains('ws-captcha-hinweis')) {
            if (!zeigen) return;
            h = document.createElement('p');
            h.className = 'ws-captcha-hinweis';
            h.setAttribute('role', 'status');
            h.style.cssText = 'margin:8px 0 0;font-size:.85rem;line-height:1.5;color:#9fc4cc;';
            k.el.insertAdjacentElement('afterend', h);
        }
        h.hidden = !zeigen;
        h.textContent = zeigen
            ? 'Die Sicherheitsprüfung von Cloudflare lädt gerade nicht. Wir versuchen es weiter – ' +
              'hilft das nicht, lade die Seite neu oder öffne sie im Browser.'
            : '';
    }

    /*  Nach 8 Sekunden ohne sichtbare Pruefung: Hinweis zeigen und
        einen neuen Versuch anstossen (auch wenn das Skript von
        Cloudflare gar nicht erst geladen wurde).  */
    function wache() {
        setTimeout(function () {
            for (var i = 0; i < kisten.length; i++) {
                var k = kisten[i];
                if (k.el.hidden) continue;
                var leer = !k.el.querySelector('iframe') && !(k.el.shadowRoot) && k.el.children.length === 0;
                var ohneToken = !window.turnstile || k.id === null || !window.turnstile.getResponse(k.id);
                if (leer || (ohneToken && !window.turnstile)) {
                    hinweis(k, true);
                    if (!window.turnstile) { geladen = false; skriptLaden(); }
                    else if (k.id !== null) { try { window.turnstile.reset(k.id); } catch (e) { /* egal */ } }
                }
            }
        }, 8000);
    }

    /*  Hängt eine Prüfbox an die Stelle, wo das Element steht. */
    function anhaengen(el) {
        if (!el) return null;
        if (!an()) { el.hidden = true; return null; }
        el.hidden = false;
        var k = { el: el, id: null };
        kisten.push(k);
        if (window.turnstile) zeichnen(); else skriptLaden();
        wache();
        return k;
    }

    /*  Das Token für den nächsten Absendevorgang. Leer heißt:
        der Besucher muss noch einen Moment warten. */
    function token(k) {
        if (!an()) return '';
        if (!k || k.id === null || !window.turnstile) return '';
        return window.turnstile.getResponse(k.id) || '';
    }

    /*  Nach JEDEM Absenden aufrufen - sonst ist das Token verbraucht
        und der zweite Versuch scheitert grundlos. */
    function zuruecksetzen(k) {
        if (!an() || !k || k.id === null || !window.turnstile) return;
        try { window.turnstile.reset(k.id); } catch (e) { /* egal */ }
    }

    if (an()) skriptLaden();

    return {
        an: an,
        anhaengen: anhaengen,
        token: token,
        zuruecksetzen: zuruecksetzen
    };

})();
