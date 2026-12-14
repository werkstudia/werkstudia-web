/* ======================================================================
   Werkstudia · Push-Benachrichtigungen im Browser
   ----------------------------------------------------------------------
   Drei Dinge passieren hier:
     1. nachsehen, ob dieses Geraet ueberhaupt Meldungen kann
     2. auf Knopfdruck die Erlaubnis holen
     3. das Geraet bei Werkstudia eintragen

   Gefragt wird NUR auf Knopfdruck. Wer ungefragt fragt, bekommt ein
   Nein - und ein Nein nimmt kaum jemand zurueck.
   ====================================================================== */

window.WSPush = (function () {
    'use strict';

    function istApp() {
        try {
            return window.matchMedia('(display-mode: standalone)').matches
                || window.navigator.standalone === true;
        } catch (e) { return false; }
    }

    function istApple() {
        var u = navigator.userAgent || '';
        return /iPad|iPhone|iPod/.test(u)
            || (/Macintosh/.test(u) && 'ontouchend' in document);
    }

    function kann() {
        return ('serviceWorker' in navigator)
            && ('PushManager' in window)
            && ('Notification' in window);
    }

    /*  Was ist gerade los? Daraus baut die Seite ihren Text.  */
    function stand() {
        if (!kann()) return 'unmoeglich';
        if (istApple() && !istApp()) return 'braucht-app';
        var e = Notification.permission;
        if (e === 'granted') return 'erlaubt';
        if (e === 'denied') return 'abgelehnt';
        return 'offen';
    }

    function ausB64u(s) {
        var p = (s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
        var roh = atob(p);
        var aus = new Uint8Array(roh.length);
        for (var i = 0; i < roh.length; i++) aus[i] = roh.charCodeAt(i);
        return aus;
    }

    function nachB64u(puffer) {
        var v = new Uint8Array(puffer), s = '';
        for (var i = 0; i < v.length; i++) s += String.fromCharCode(v[i]);
        return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    /*  Eine kurze, verstaendliche Bezeichnung, damit man im Konto
        erkennt, welches Geraet gemeint ist.  */
    function geraetename() {
        var u = navigator.userAgent || '';
        if (/iPhone/.test(u)) return 'iPhone';
        if (/iPad/.test(u)) return 'iPad';
        if (/Android/.test(u)) return 'Android-Handy';
        if (/Macintosh/.test(u)) return 'Mac';
        if (/Windows/.test(u)) return 'Windows-Rechner';
        return 'Gerät';
    }

    async function dienst() {
        var r = await navigator.serviceWorker.getRegistration();
        if (r) return r;
        return navigator.serviceWorker.register('/sw.js');
    }

    async function oeffentlicherSchluessel(db) {
        var a = await db.from('push_schluessel').select('oeffentlich').eq('id', 1).maybeSingle();
        if (a.error || !a.data) throw new Error('Der Schlüssel für Benachrichtigungen fehlt.');
        return a.data.oeffentlich;
    }

    /*  Der eigentliche Vorgang. Gibt zurueck, was der Nutzer lesen soll. */
    async function erlauben() {
        if (!kann()) return { ok: false, grund: 'Dieses Gerät kann keine Benachrichtigungen anzeigen.' };
        if (istApple() && !istApp()) {
            return { ok: false, grund: 'Auf dem iPhone geht das erst, wenn Werkstudia als App auf dem Home-Bildschirm liegt.' };
        }

        var db = window.WS && window.WS.db ? window.WS.db() : null;
        if (!db) return { ok: false, grund: 'Keine Verbindung. Lade die Seite neu.' };

        var sitzung = await db.auth.getUser();
        var nutzer = sitzung && sitzung.data ? sitzung.data.user : null;
        if (!nutzer) return { ok: false, grund: 'Dafür musst du angemeldet sein.' };

        //  Die Frage muss direkt aus dem Klick kommen, sonst
        //  verweigern manche Browser sie stillschweigend.
        var erlaubnis = await Notification.requestPermission();
        if (erlaubnis !== 'granted') {
            return { ok: false, grund: erlaubnis === 'denied'
                ? 'Du hast abgelehnt. Ändern lässt sich das nur in den Einstellungen deines Geräts.'
                : 'Keine Erlaubnis erteilt.' };
        }

        var reg = await dienst();
        await navigator.serviceWorker.ready;

        var vorhanden = await reg.pushManager.getSubscription();
        if (vorhanden) {
            //  Ein alter Eintrag kann zu einem alten Schluessel gehoeren -
            //  dann kommt nie etwas an. Lieber neu anmelden.
            try { await vorhanden.unsubscribe(); } catch (e) {}
        }

        var abo = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: ausB64u(await oeffentlicherSchluessel(db))
        });

        var roh = abo.toJSON();
        var eintrag = {
            nutzer_id: nutzer.id,
            endpunkt: abo.endpoint,
            p256dh: roh.keys.p256dh,
            geheim: roh.keys.auth,
            beschreibung: geraetename(),
            aktiv: true,
            fehler: 0
        };

        var a = await db.from('push_geraet').upsert(eintrag, { onConflict: 'endpunkt' }).select('id').maybeSingle();
        if (a.error) return { ok: false, grund: 'Das Gerät ließ sich nicht eintragen: ' + a.error.message };

        return { ok: true, geraet: eintrag.beschreibung };
    }

    /*  Dieses Geraet wieder abmelden.  */
    async function abmelden() {
        var db = window.WS && window.WS.db ? window.WS.db() : null;
        try {
            var reg = await navigator.serviceWorker.getRegistration();
            var abo = reg ? await reg.pushManager.getSubscription() : null;
            if (abo) {
                if (db) await db.from('push_geraet').delete().eq('endpunkt', abo.endpoint);
                await abo.unsubscribe();
            }
            return { ok: true };
        } catch (e) {
            return { ok: false, grund: 'Das Abmelden hat nicht geklappt.' };
        }
    }

    /*  Ist dieses Geraet schon eingetragen?  */
    async function eingetragen() {
        if (!kann()) return false;
        try {
            var reg = await navigator.serviceWorker.getRegistration();
            var abo = reg ? await reg.pushManager.getSubscription() : null;
            return !!abo && Notification.permission === 'granted';
        } catch (e) { return false; }
    }

    /* ==================================================================
       Die Frage selbst - zweistufig
       ------------------------------------------------------------------
       Erst fragen WIR, in unserer eigenen Gestaltung. Erst wer dort "Ja"
       tippt, bekommt die Systemabfrage von Apple oder Google zu sehen.

       Der Grund ist nuechtern: Ein "Spaeter" bei uns kostet nichts, wir
       duerfen in zwei Wochen wieder fragen. Ein "Nicht erlauben" beim
       Betriebssystem ist endgueltig und laesst sich nur noch in den
       Geraeteeinstellungen zuruecknehmen. Das macht fast niemand.

       Regeln:
         - nur mit Pro
         - hoechstens zweimal von selbst
         - nach einem "Spaeter" fruehestens in 14 Tagen wieder
         - nach einem echten Nein nie wieder
         - gemerkt wird das am Konto, nicht am Geraet
       ================================================================== */

    var ABSTAND_TAGE = 14;
    var HOECHSTENS   = 2;

    async function fragelage() {
        var db = window.WS && window.WS.db ? window.WS.db() : null;
        if (!db) return null;
        var sitzung = await db.auth.getUser();
        var nutzer = sitzung && sitzung.data ? sitzung.data.user : null;
        if (!nutzer) return null;
        var a = await db.from('profil')
            .select('stufe, push_gefragt_am, push_gefragt_anzahl, push_nie_mehr')
            .eq('id', nutzer.id).maybeSingle();
        if (a.error || !a.data) return null;
        return { db: db, nutzer: nutzer, profil: a.data };
    }

    async function merken(db, nutzer, aenderung) {
        try { await db.from('profil').update(aenderung).eq('id', nutzer.id); } catch (e) {}
    }

    /*  Darf an dieser Stelle gefragt werden?  */
    async function darfFragen() {
        if (!kann()) return false;
        if (Notification.permission === 'denied') return false;
        if (await eingetragen()) return false;

        var l = await fragelage();
        if (!l) return false;
        if (l.profil.stufe !== 'pro') return false;
        if (l.profil.push_nie_mehr) return false;
        if ((l.profil.push_gefragt_anzahl || 0) >= HOECHSTENS) return false;

        if (l.profil.push_gefragt_am) {
            var her = (Date.now() - new Date(l.profil.push_gefragt_am).getTime()) / 86400000;
            if (her < ABSTAND_TAGE) return false;
        }
        return l;
    }

    var TEXTE = {
        pro: {
            titel: 'Sollen neue Stellen sich bei dir melden?',
            text: 'Du hast Pro. Werkstudia kann dir jetzt Bescheid geben, sobald eine passende '
                + 'Stelle reinkommt \u2013 auf dem Sperrbildschirm, statt im vollen Postfach. '
                + 'Wir melden uns nur, wenn wirklich etwas f\u00fcr dich dabei ist.',
            ja: 'Ja, Bescheid geben',
            nein: 'Sp\u00e4ter'
        },
        bewerbung: {
            titel: 'Sollen wir dich in einer Woche ans Nachfassen erinnern?',
            text: 'Daf\u00fcr brauchen wir einmal deine Erlaubnis f\u00fcr Meldungen. Du bekommst dann '
                + 'eine Nachricht, wenn bei dieser Bewerbung eine Nachfrage sinnvoll wird \u2013 '
                + 'mit fertigem Textvorschlag.',
            ja: 'Ja, erinnere mich',
            nein: 'Nein danke'
        }
    };

    /*  Baut die Frage in das uebergebene Element. Passt die Lage nicht,
        passiert gar nichts - das Element bleibt leer.  */
    async function frageAnbieten(ziel, anlass) {
        if (typeof ziel === 'string') ziel = document.getElementById(ziel);
        if (!ziel) return false;

        var lage = await darfFragen();
        if (!lage) return false;

        var t = TEXTE[anlass] || TEXTE.pro;

        //  Auf dem iPhone ohne App gibt es keinen toten Knopf, sondern
        //  den ehrlichen Weg dorthin.
        if (istApple() && !istApp()) {
            ziel.innerHTML =
                '<div class="ws-pushfrage">' +
                '<p class="ws-pushfrage-titel">' + t.titel + '</p>' +
                '<p class="ws-pushfrage-text">Das geht auf dem iPhone nur, wenn Werkstudia auf deinem ' +
                'Home-Bildschirm liegt. Dauert 20 Sekunden.</p>' +
                '<a class="ws-btn ws-btn-primary" href="/handy">So geht das</a>' +
                '</div>';
            ziel.hidden = false;
            return true;
        }

        ziel.innerHTML =
            '<div class="ws-pushfrage">' +
            '<p class="ws-pushfrage-titel">' + t.titel + '</p>' +
            '<p class="ws-pushfrage-text">' + t.text + '</p>' +
            '<div class="ws-pushfrage-knoepfe">' +
            '<button type="button" class="ws-btn ws-btn-primary" id="ws-pushfrage-ja">' + t.ja + '</button>' +
            '<button type="button" class="ws-btn ws-btn-secondary" id="ws-pushfrage-nein">' + t.nein + '</button>' +
            '</div></div>';
        ziel.hidden = false;

        function wegraeumen(schluss) {
            ziel.innerHTML = schluss
                ? '<div class="ws-pushfrage ist-fertig"><p class="ws-pushfrage-text">' + schluss + '</p></div>'
                : '';
            if (!schluss) ziel.hidden = true;
        }

        document.getElementById('ws-pushfrage-nein').addEventListener('click', function () {
            merken(lage.db, lage.nutzer, {
                push_gefragt_am: new Date().toISOString(),
                push_gefragt_anzahl: (lage.profil.push_gefragt_anzahl || 0) + 1
            });
            wegraeumen('');
        });

        document.getElementById('ws-pushfrage-ja').addEventListener('click', function () {
            var k = document.getElementById('ws-pushfrage-ja');
            k.disabled = true;
            k.textContent = 'Einen Moment \u2026';
            erlauben().then(function (r) {
                var aenderung = {
                    push_gefragt_am: new Date().toISOString(),
                    push_gefragt_anzahl: (lage.profil.push_gefragt_anzahl || 0) + 1
                };
                //  Ein echtes Nein beim Betriebssystem ist endgueltig.
                if (!r.ok && Notification.permission === 'denied') aenderung.push_nie_mehr = true;
                merken(lage.db, lage.nutzer, aenderung);
                wegraeumen(r.ok
                    ? 'Fertig. Dein ' + r.geraet + ' bekommt ab jetzt Bescheid.'
                    : r.grund);
            });
        });

        return true;
    }

    /*  Dieselbe Frage, aber freischwebend am unteren Rand - fuer
        Momente, an denen es keinen festen Platz auf der Seite gibt
        (zum Beispiel direkt nach dem Eintragen einer Bewerbung).  */
    async function frageEinblenden(anlass) {
        if (document.getElementById('ws-pushfrage-schwebend')) return false;

        var huelle = document.createElement('div');
        huelle.id = 'ws-pushfrage-schwebend';
        huelle.className = 'ws-pushfrage-schwebend';
        huelle.hidden = true;
        document.body.appendChild(huelle);

        var ok = await frageAnbieten(huelle, anlass);
        if (!ok) {
            if (huelle.parentNode) huelle.parentNode.removeChild(huelle);
            return false;
        }

        //  Wer weiterscrollt, ohne zu antworten, soll das auch
        //  wieder loswerden koennen.
        var zu = document.createElement('button');
        zu.type = 'button';
        zu.className = 'ws-pushfrage-zu';
        zu.setAttribute('aria-label', 'Schließen');
        zu.innerHTML = '&times;';
        zu.addEventListener('click', function () {
            if (huelle.parentNode) huelle.parentNode.removeChild(huelle);
        });
        huelle.firstChild.appendChild(zu);
        return true;
    }

    return {
        kann: kann,
        stand: stand,
        istApp: istApp,
        erlauben: erlauben,
        abmelden: abmelden,
        eingetragen: eingetragen,
        geraetename: geraetename,
        darfFragen: darfFragen,
        frageAnbieten: frageAnbieten,
        frageEinblenden: frageEinblenden
    };
})();


/* ======================================================================
   Die Oberflaeche dazu
   ----------------------------------------------------------------------
   Sucht den Block im Profil und fuellt ihn. Gibt es ihn auf einer Seite
   nicht, passiert hier gar nichts.
   ====================================================================== */

(function () {
    'use strict';

    var kasten = null;

    function zeichnen(nachricht, artDerNachricht) {
        kasten = kasten || document.getElementById('ws-push');
        if (!kasten) return;

        WSPush.eingetragen().then(function (an) {
            var zustand = WSPush.stand();
            var h = '';

            if (zustand === 'unmoeglich') {
                h = '<p class="ws-push-text">Dieser Browser kann keine Benachrichtigungen anzeigen. ' +
                    'Auf dem Handy klappt es.</p>';
            } else if (zustand === 'braucht-app') {
                h = '<p class="ws-push-text">Auf dem iPhone erlaubt Apple Benachrichtigungen nur für Apps, ' +
                    'die auf dem Home-Bildschirm liegen. ' +
                    '<a href="/handy">So legst du Werkstudia dorthin</a> – danach steht hier ein Knopf.</p>';
            } else if (zustand === 'abgelehnt') {
                h = '<p class="ws-push-text">Du hast Benachrichtigungen für Werkstudia abgelehnt. ' +
                    'Rückgängig machen lässt sich das nur in den Einstellungen deines Geräts.</p>';
            } else if (an) {
                h = '<p class="ws-push-text"><strong>' + WSPush.geraetename() + ' ist angemeldet.</strong> ' +
                    'Neue passende Stellen melden sich hier auf dem Sperrbildschirm.</p>' +
                    '<button type="button" class="ws-btn ws-btn-secondary" id="ws-push-aus">Auf diesem Gerät abschalten</button>';
            } else {
                h = '<p class="ws-push-text">Neue passende Stellen können sich direkt auf deinem ' +
                    'Sperrbildschirm melden, statt im Postfach unterzugehen.</p>' +
                    '<button type="button" class="ws-btn ws-btn-primary" id="ws-push-an">Benachrichtigungen erlauben</button>';
            }

            if (nachricht) {
                h += '<p class="ws-form-status' + (artDerNachricht === 'fehler' ? ' ist-fehler' : '') +
                     '" role="status">' + nachricht + '</p>';
            }

            kasten.innerHTML = h;

            var an1 = document.getElementById('ws-push-an');
            if (an1) an1.addEventListener('click', function () {
                an1.disabled = true;
                an1.textContent = 'Einen Moment …';
                WSPush.erlauben().then(function (r) {
                    zeichnen(r.ok ? 'Fertig. Dein ' + r.geraet + ' bekommt ab jetzt Bescheid.' : r.grund,
                             r.ok ? 'gut' : 'fehler');
                });
            });

            var aus = document.getElementById('ws-push-aus');
            if (aus) aus.addEventListener('click', function () {
                aus.disabled = true;
                WSPush.abmelden().then(function (r) {
                    zeichnen(r.ok ? 'Abgeschaltet. Auf diesem Gerät kommt nichts mehr an.' : r.grund,
                             r.ok ? 'gut' : 'fehler');
                });
            });
        });
    }

    /*  Auf Seiten mit festem Platz (heute: der eigene Bereich) wird die
        Frage dort eingesetzt - direkt nach dem Pro-Abschluss landet man
        hier, und das ist der Moment mit der groessten Zustimmung.  */
    function frageAufSeite() {
        var platz = document.getElementById('ws-pushfrage-platz');
        if (!platz || !window.WSPush) return;
        WSPush.frageAnbieten(platz, 'pro');
    }

    function los() { zeichnen(); frageAufSeite(); }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', los);
    } else {
        los();
    }
})();
