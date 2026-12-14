/* ============================================================
   Werkstudia · Eingang für Kündigen und Widerrufen (15.11.2026)
   ------------------------------------------------------------
   Gemeinsamer Teil von kuendigen.js und widerrufen.js. Schickt
   das Formular an die Edge Function "formular-eingang" (Rätsel,
   Mengenbremse, Funde 353/355) statt direkt in die Datenbank.

   - Das Rätsel (Cloudflare Turnstile, captcha.js) ist meist
     unsichtbar. Lädt es nicht, wird trotzdem abgeschickt - der
     Kündigungsknopf darf nie an einem Rätsel scheitern (§ 312k BGB).
   - Ist jemand in diesem Browser angemeldet, geht das Anmelde-
     Token mit. Die Funktion prüft selbst, ob es zur eingetragenen
     Adresse gehört; nur dann wirkt eine Kündigung sofort.
   ============================================================ */

window.WSFormular = (function () {

    var cfg = window.WERKSTUDIA_CONFIG || {};
    var adresse = (cfg.supabaseUrl || '').replace(/\/+$/, '') + '/functions/v1/formular-eingang';

    /*  Anmeldung aus dem Speicher von supabase-js lesen (ohne die
        Bibliothek zu laden). Abgelaufen oder kaputt: wie abgemeldet.  */
    function anmeldung() {
        try {
            var ref = (/^https:\/\/([^.]+)\./.exec(cfg.supabaseUrl || '') || [])[1];
            if (!ref) return null;
            var roh = window.localStorage.getItem('sb-' + ref + '-auth-token');
            if (!roh) return null;
            var s = JSON.parse(roh);
            if (s && s.currentSession) s = s.currentSession;
            if (!s || !s.access_token) return null;
            if (s.expires_at && s.expires_at * 1000 < Date.now()) return null;
            return { token: s.access_token, email: (s.user && s.user.email) || '' };
        } catch (e) {
            return null;
        }
    }

    /*  Kurz auf das (unsichtbare) Rätsel warten, höchstens ms. */
    function raetselToken(kiste, ms) {
        var C = window.WSCaptcha;
        if (!C || !C.an() || !kiste) return Promise.resolve('');
        var bis = Date.now() + (ms || 4000);
        return new Promise(function (fertig) {
            (function warte() {
                var t = C.token(kiste);
                if (t || Date.now() > bis) return fertig(t || '');
                setTimeout(warte, 250);
            })();
        });
    }

    function senden(daten, kiste) {
        return raetselToken(kiste, daten.aktion && daten.aktion.indexOf('klick') > 0 ? 0 : 4000)
            .then(function (t) {
                if (t) daten.raetsel = t;
                var a = anmeldung();
                return fetch(adresse, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'apikey': cfg.supabaseKey,
                        'Authorization': 'Bearer ' + (a ? a.token : cfg.supabaseKey)
                    },
                    body: JSON.stringify(daten)
                });
            })
            .then(function (antwort) {
                return antwort.json().catch(function () { return {}; }).then(function (j) {
                    return { status: antwort.status, body: j || {} };
                });
            })
            .finally(function () {
                if (window.WSCaptcha && kiste) window.WSCaptcha.zuruecksetzen(kiste);
            });
    }

    /*  ?b=... aus der Bestätigungsmail (nur eine gültige Kennung). */
    function klickKennung() {
        try {
            var b = new URLSearchParams(window.location.search).get('b') || '';
            return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b) ? b : '';
        } catch (e) {
            return '';
        }
    }

    return { senden: senden, anmeldung: anmeldung, klickKennung: klickKennung };

})();
