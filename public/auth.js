/* ============================================================
   Werkstudia · Anmeldung
   ------------------------------------------------------------
   Kümmert sich um alles rund um Konten: anmelden, abmelden,
   prüfen ob jemand eingeloggt ist, und geschützte Seiten
   absichern.

   Braucht supabase-js (wird in den Seiten per <script> geladen)
   und config.js mit den öffentlichen Zugangsdaten.
   ============================================================ */

window.WS = (function () {

    var cfg = window.WERKSTUDIA_CONFIG || {};
    var client = null;

    /* ---------- Verbindung ---------- */

    function db() {
        if (client) return client;
        if (!window.supabase || !cfg.supabaseUrl || !cfg.supabaseKey) return null;
        client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
            auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        });
        return client;
    }

    /* ---------- Rueckkehradresse fuer E-Mail-Links ----------
       Bestaetigungs- und Passwortmails muessen immer auf die
       echte Seite zeigen. Wird die Seite ausnahmsweise woanders
       geoeffnet (lokale Datei, Testserver), waere window.location
       der Rechner des Entwicklers - deshalb faellt es dann fest
       auf werkstudia.de zurueck.  */

    var STARTADRESSE = 'https://werkstudia.de';

    function rueckkehr(pfad) {
        var o = '';
        try { o = window.location.origin || ''; } catch (e) { o = ''; }
        if (/^https:\/\/([a-z0-9-]+\.)*werkstudia\.de$/i.test(o)) return o + pfad;
        return STARTADRESSE + pfad;
    }

    /* ---------- Fehlermeldungen auf Deutsch ---------- */

    var MELDUNGEN = {
        'Invalid login credentials':
            'E-Mail oder Passwort stimmt nicht.',
        'Email not confirmed':
            'Bestätige zuerst die E-Mail, die wir dir geschickt haben.',
        'User already registered':
            'Für diese Adresse gibt es schon ein Konto. Melde dich einfach an.',
        'Password should be at least 6 characters':
            'Das Passwort braucht mindestens 6 Zeichen.',
        'Signups not allowed for this instance':
            'Die Anmeldung ist noch nicht geöffnet.',
        'Database error saving new user':
            'Die Anmeldung ist noch nicht geöffnet.',
        'Email rate limit exceeded':
            'Zu viele Versuche. Warte ein paar Minuten.',
        'For security purposes, you can only request this after':
            'Zu viele Versuche kurz hintereinander. Warte einen Moment.',
        'New password should be different from the old password':
            'Das neue Passwort muss sich vom alten unterscheiden.',
        'captcha protection: request disallowed':
            'Die Sicherheitsprüfung fehlt oder ist abgelaufen. Lade die Seite neu.',
        'captcha verification process failed':
            'Die Sicherheitsprüfung ist fehlgeschlagen. Lade die Seite neu und versuch es noch einmal.',
        'Auth session missing':
            'Der Link ist abgelaufen. Fordere unten einen neuen an.',
        'Token has expired or is invalid':
            'Der Link ist abgelaufen oder wurde schon benutzt. Fordere unten einen neuen an.'
    };

    function uebersetze(fehler) {
        if (!fehler) return 'Etwas ist schiefgelaufen. Versuch es nochmal.';
        var text = fehler.message || String(fehler);
        for (var schluessel in MELDUNGEN) {
            if (text.indexOf(schluessel) === 0) return MELDUNGEN[schluessel];
        }
        if (/fetch|network/i.test(text)) return 'Keine Verbindung. Prüf kurz dein Internet.';
        return text;
    }

    /* ---------- Wann oeffnet die Anmeldung? ---------- */

    /*  Der Starttermin steht in der Datenbank, nicht hier im Code.
        Die Seite fragt nur nach - und zwar nach der Uhr der Datenbank,
        damit ein falsch gestellter Rechner nichts zu frueh sieht.

        Ab dem 25.01.2027 duerfen nur Adressen von der Warteliste ein
        Konto anlegen, ab dem 01.02.2027 alle. Die harte Sperre sitzt ohnehin in
        der Datenbank; das hier sorgt nur fuer eine verstaendliche
        Meldung statt einer technischen.  */

    var standGemerkt = null;

    async function anmeldungStand() {
        if (standGemerkt) return standGemerkt;
        var c = db();
        if (!c) return { offen: false, warteliste: false };
        try {
            var res = await c.rpc('anmeldung_stand');
            if (res.error || !res.data) return { offen: false, warteliste: false };
            standGemerkt = res.data;
            return standGemerkt;
        } catch (e) {
            return { offen: false, warteliste: false };
        }
    }

    /* ---------- Konto ---------- */

    async function anmelden(email, passwort, captcha) {
        var c = db();
        if (!c) throw new Error('Die Anmeldung ist gerade nicht erreichbar.');
        var res = await c.auth.signInWithPassword({
            email: email, password: passwort,
            options: captcha ? { captchaToken: captcha } : undefined
        });
        if (res.error) throw new Error(uebersetze(res.error));
        return res.data.user;
    }

    /*  Ein Testzugang reist als Zusatzangabe mit der Anmeldung mit.
        Der Waechter in der Datenbank prueft ihn dort - hier wird er nur
        durchgereicht, damit niemand ihn im Browser umgehen kann.  */
    async function registrieren(email, passwort, testzugang, captcha) {
        var c = db();
        if (!c) throw new Error('Die Registrierung ist gerade nicht erreichbar.');
        var zusatz = { emailRedirectTo: rueckkehr('/login.html') };
        if (testzugang) zusatz.data = { testzugang: testzugang };
        if (captcha) zusatz.captchaToken = captcha;
        var res = await c.auth.signUp({
            email: email,
            password: passwort,
            options: zusatz
        });
        if (res.error) throw new Error(uebersetze(res.error));
        return res.data;
    }

    /*  Neue Bestaetigungsmail anfordern.
        Faelle: der Link aus der ersten Mail ist abgelaufen (24 Stunden),
        wurde schon benutzt, oder die Mail ist nie angekommen.
        Die Rueckkehradresse ist dieselbe wie bei der Registrierung,
        damit der Weg danach identisch ist.  */
    async function bestaetigungNeu(email, captcha) {
        var c = db();
        if (!c) throw new Error('Gerade nicht erreichbar.');
        var res = await c.auth.resend({
            type: 'signup',
            email: email,
            options: {
                emailRedirectTo: rueckkehr('/login.html'),
                captchaToken: captcha || undefined
            }
        });
        if (res.error) throw new Error(uebersetze(res.error));
    }

    /*  Aus Sekunden wird eine Angabe, die man vorlesen kann. */
    function wartezeit(sekunden) {
        var m = Math.ceil((sekunden || 0) / 60);
        if (m <= 1)  return 'einer Minute';
        if (m < 60)  return m + ' Minuten';
        var s = Math.round(m / 60);
        return s === 1 ? 'einer Stunde' : s + ' Stunden';
    }

    /*  Jede Zurücksetz-Mail kostet Kontingent. Bevor wir eine
        auslösen, fragen wir das System, ob das gerade sinnvoll ist.
        Die Antwort fällt für bestehende und nicht bestehende
        Adressen gleich aus – hier soll niemand ausprobieren können,
        wer bei uns ein Konto hat.  */
    async function passwortVergessen(email, captcha) {
        var c = db();
        if (!c) throw new Error('Gerade nicht erreichbar.');

        var pruefung = await c.rpc('passwort_hilfe_pruefen', { p_email: email });
        var a = pruefung && pruefung.data;

        if (a && a.ok === false) {
            if (a.grund === 'adresse') {
                throw new Error('Bitte gib eine gültige E-Mail-Adresse ein.');
            }
            if (a.grund === 'gerade_geaendert') {
                throw new Error('Für diese Adresse wurde das Passwort gerade erst geändert. '
                    + 'Melde dich damit an – oder versuch es in ' + wartezeit(a.warten) + ' noch einmal.');
            }
            if (a.grund === 'tageslimit') {
                throw new Error('Für diese Adresse haben wir heute schon mehrfach einen Link '
                    + 'geschickt. Schau bitte auch im Spam-Ordner nach. In ' + wartezeit(a.warten)
                    + ' geht wieder einer raus.');
            }
            throw new Error('Wir haben gerade eben schon einen Link geschickt. '
                + 'Schau kurz in dein Postfach – in ' + wartezeit(a.warten) + ' können wir einen neuen senden.');
        }

        var res = await c.auth.resetPasswordForEmail(email, {
            redirectTo: rueckkehr('/passwort-neu.html'),
            captchaToken: captcha || undefined
        });
        if (res.error) throw new Error(uebersetze(res.error));
    }

    /*  Kommt jemand aus der Passwort-Mail?
        Der Link bringt die Anmeldung entweder hinter dem Rautezeichen
        mit (so macht es supabase-js von allein) oder als token_hash im
        Adressfeld - dann muessen wir sie selbst einloesen. Beides wird
        hier abgefangen, damit die Seite in jedem Fall funktioniert.  */
    async function wiederherstellung() {
        var c = db();
        if (!c) return false;

        var such  = new URLSearchParams(window.location.search);
        var raute = new URLSearchParams((window.location.hash || '').replace(/^#/, ''));

        if (such.get('error') || raute.get('error')) return false;

        var tokenHash = such.get('token_hash') || raute.get('token_hash');
        if (tokenHash) {
            var res = await c.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' });
            if (res.error) return false;
            return !!(res.data && res.data.session);
        }

        //  supabase-js liest die Raute selbst aus - das braucht einen Moment.
        for (var i = 0; i < 20; i++) {
            var s = await c.auth.getSession();
            if (s.data && s.data.session) return true;
            if (!raute.get('access_token')) break;
            await new Promise(function (f) { setTimeout(f, 150); });
        }

        var letzte = await c.auth.getSession();
        return !!(letzte.data && letzte.data.session);
    }

    /*  Neues Passwort setzen und danach ueberall abmelden - wer das
        Passwort vergessen hatte, soll sich einmal frisch anmelden. */
    async function passwortNeuSetzen(passwort) {
        var c = db();
        if (!c) throw new Error('Gerade nicht erreichbar.');
        var res = await c.auth.updateUser({ password: passwort });
        if (res.error) throw new Error(uebersetze(res.error));
        try { await c.auth.signOut(); } catch (e) { /* egal */ }
        return true;
    }

    /*  Was sich der Browser nur fuer diesen Nutzer gemerkt hat, geht beim
        Abmelden mit (10.11.2026, Fund 365, Jans Entscheidung): Startadresse
        fuer den Arbeitsweg, Pruefungsplan und die Haekchen der
        Gespraechsvorbereitung. Sonst wird nichts angefasst.  */
    function merkerLoeschen() {
        try {
            var ls = window.localStorage, weg = [];
            for (var i = 0; i < ls.length; i++) {
                var k = ls.key(i);
                if (k === 'ws-arbeitsweg-start' || k === 'ws-pruefplan' || (k && k.indexOf('ws-gespraech-') === 0)) weg.push(k);
            }
            weg.forEach(function (k) { ls.removeItem(k); });
        } catch (e) { /* Speicher gesperrt - dann liegt dort auch nichts */ }
    }

    async function abmelden() {
        var c = db();
        try { if (c) await c.auth.signOut(); }
        finally { merkerLoeschen(); }
        window.location.href = 'index.html';
    }

    async function nutzer() {
        var c = db();
        if (!c) return null;
        var res = await c.auth.getSession();
        return res.data.session ? res.data.session.user : null;
    }

    /* ---------- Profil ---------- */

    async function profilLaden() {
        var c = db();
        var u = await nutzer();
        if (!c || !u) return null;
        var res = await c.from('profil').select('*').eq('id', u.id).maybeSingle();
        if (res.error) throw new Error(uebersetze(res.error));
        return res.data;
    }

    async function profilSpeichern(daten) {
        var c = db();
        var u = await nutzer();
        if (!c || !u) throw new Error('Du bist nicht angemeldet.');
        daten.id = u.id;
        var res = await c.from('profil').upsert(daten, { onConflict: 'id' }).select().maybeSingle();
        if (res.error) throw new Error(uebersetze(res.error));
        return res.data;
    }

    /* ---------- Besuchersicht ----------
       Entscheidung Jan, 19.10.2026: Wer im Browser auf die Startseite
       geht, sieht von dort aus alles so wie ein Besucher - auch wenn er
       im Hintergrund noch angemeldet ist. Abgemeldet wird dabei nicht:
       Die oeffentlichen Seiten tun nur so, als waere niemand da.

         gesetzt   von der Startseite (index.html, en.html)
         beendet   sobald man bewusst in den eigenen Bereich geht:
                   "Weiter" auf der Anmeldeseite, jede geschuetzte
                   Seite, die Leiste des Arbeitsbereichs
         nie       in der installierten App - sie startet auf der
                   Startseite, und dort soll man direkt weiterkommen

       Gemerkt wird nur fuer diesen Tab (sessionStorage), kein Cookie,
       keine personenbezogenen Daten.  */

    var BESUCHER = 'ws-besuchersicht';

    function alsApp() {
        try {
            return window.navigator.standalone === true
                || !!(window.matchMedia
                      && (window.matchMedia('(display-mode: standalone)').matches
                       || window.matchMedia('(display-mode: fullscreen)').matches));
        } catch (e) { return false; }
    }

    function besuchersicht() {
        if (alsApp()) return false;
        try { return window.sessionStorage.getItem(BESUCHER) === 'ja'; }
        catch (e) { return false; }
    }

    function besucherAus() {
        try { window.sessionStorage.removeItem(BESUCHER); } catch (e) { /* egal */ }
    }

    /* ---------- Seitenschutz ---------- */

    /*
       Auf geschützte Seiten legen:
       WS.schuetzen()             → nur angemeldet
       WS.schuetzen({profil:true}) → zusätzlich Onboarding abgeschlossen
    */
    async function schuetzen(optionen) {
        optionen = optionen || {};
        var u = await nutzer();

        if (!u) {
            var ziel = encodeURIComponent(window.location.pathname.replace(/^\//, '') + window.location.search);
            window.location.replace('login.html?weiter=' + ziel);
            return null;
        }

        //  Wer eine geschuetzte Seite oeffnet, ist bewusst im eigenen
        //  Bereich - die Besuchersicht endet hier.
        besucherAus();

        if (optionen.profil) {
            var p = null;
            try { p = await profilLaden(); } catch (e) { /* unten abgefangen */ }
            if (!p || !p.onboarding_fertig) {
                window.location.replace('onboarding.html');
                return null;
            }
            return { nutzer: u, profil: p };
        }

        return { nutzer: u, profil: null };
    }

    /* Auf öffentlichen Anmeldeseiten: wer schon drin ist, wird weitergeleitet */
    async function schonAngemeldetWeiterleiten() {
        var u = await nutzer();
        if (!u) return false;
        var params = new URLSearchParams(window.location.search);
        var weiter = params.get('weiter');
        var ziel = weiter && /^[a-z0-9_-][a-z0-9._-]*(\.html)?(?=$|[?#])/i.test(weiter) ? weiter : 'app.html';
        window.location.replace(ziel);
        return true;
    }

    /* ---------- Kleine Helfer für Formulare ---------- */

    function melde(el, text, art) {
        if (!el) return;
        el.textContent = text;
        el.className = 'ws-form-status is-' + (art || 'info');
    }

    function laedt(knopf, an, textAn, textAus) {
        if (!knopf) return;
        knopf.disabled = an;
        knopf.setAttribute('data-laedt', an ? 'true' : 'false');
        knopf.textContent = an ? textAn : textAus;
    }


    /* ============================================================
       Passwortstärke
       ------------------------------------------------------------
       Was ein Passwort sicher macht, ist vor allem seine Länge -
       nicht, ob ein Ausrufezeichen drin steht. "Sommer2026!" erfüllt
       jede klassische Regel und steht trotzdem auf jeder Angriffs-
       liste; "mein hund heisst bruno" erfüllt keine und ist um ein
       Vielfaches schwerer zu knacken.

       Deshalb prüfen wir: lang genug, nicht schon bekannt, nicht aus
       dem eigenen Namen gebaut, keine Tastaturreihe. Groß- und
       Kleinschreibung, Ziffern und Sonderzeichen sind willkommen und
       heben den Regler - Pflicht sind sie nicht.
       ============================================================ */

    var PW_MINDESTENS = 10;

    //  Die Passwörter, die in Listen geleakter Zugangsdaten ganz oben
    //  stehen. Nicht vollständig - das ist auch nicht der Anspruch.
    //  Sie fangen die Fälle ab, die sonst als Erstes probiert werden.
    var PW_SPERRLISTE = ('passwort,password,passwort123,password123,qwertz,qwerty,qwertzuiop,'
        + 'asdfghjkl,123456,1234567,12345678,123456789,1234567890,111111,000000,abc123,'
        + 'iloveyou,admin,willkommen,welcome,monkey,dragon,sonnenschein,sunshine,fussball,'
        + 'football,hallo,hallo123,schatz,liebe,sommer,winter,fruehling,herbst,'
        + 'geheim,test,test123,starwars,superman,batman,pokemon,letmein,'
        + 'master,shadow,michael,daniel,thomas,andreas,stefan,markus,'
        + 'berlin,hamburg,muenchen,deutschland,bayern,schalke,dortmund,'
        + 'arschloch,ficken,scheisse,internet,computer,samsung,google,'
        + 'zaq12wsx,1q2w3e4r,qazwsx,trustno1,princess,flower,hottie,loveme,'
        + 'whatever,freedom,ninja,azerty,solo,passw0rt,p4ssword,hallowelt'
        ).split(',');

    var PW_REIHEN = ['qwertzuiopü', 'qwertyuiop', 'asdfghjklöä', 'yxcvbnm', 'zxcvbnm',
                     '1234567890', 'abcdefghijklmnopqrstuvwxyz'];

    //  Zahlen und Sonderzeichen, die nur angehängt wurden, zählen nicht
    //  als Einfall: aus "Passwort2026!" wird zum Vergleich "passwort".
    function pwKern(wert) {
        var v = (wert || '').toLowerCase();
        v = v.replace(/[^a-zäöüß]+$/g, '');
        v = v.replace(/^[^a-zäöüß]+/g, '');
        return v.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e')
                .replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't')
                .replace(/@/g, 'a').replace(/\$/g, 's');
    }

    function pwReiheDrin(wert) {
        var v = (wert || '').toLowerCase();
        for (var i = 0; i < PW_REIHEN.length; i++) {
            var reihe = PW_REIHEN[i];
            for (var s = 0; s + 5 <= reihe.length; s++) {
                var stueck = reihe.slice(s, s + 5);
                if (v.indexOf(stueck) >= 0) return true;
                if (v.indexOf(stueck.split('').reverse().join('')) >= 0) return true;
            }
        }
        return false;
    }

    /*  Gibt zurück:
        { erlaubt, stufe 0-4, wort, hinweis, tipps[] }  */
    function passwortStaerke(passwort, email) {
        var pw    = passwort || '';
        var laenge = pw.length;
        var tipps = [];

        var klassen = 0;
        if (/[a-zäöüß]/.test(pw)) klassen++;
        if (/[A-ZÄÖÜ]/.test(pw))  klassen++;
        if (/[0-9]/.test(pw))     klassen++;
        if (/[^A-Za-z0-9ÄÖÜäöüß]/.test(pw)) klassen++;

        var woerter = pw.trim().split(/\s+/).filter(function (w) { return w.length > 1; }).length;

        //  --- Ausschlussgründe ---

        if (laenge === 0) {
            return { erlaubt: false, stufe: 0, wort: '', hinweis: '', tipps: [] };
        }

        if (laenge < PW_MINDESTENS) {
            return { erlaubt: false, stufe: 0, wort: 'Zu kurz',
                     hinweis: 'Noch ' + (PW_MINDESTENS - laenge) + ' Zeichen, dann reicht die Länge.',
                     tipps: ['Drei, vier Wörter hintereinander sind lang, sicher und leicht zu merken.'] };
        }

        var kern = pwKern(pw);
        if (PW_SPERRLISTE.indexOf(pw.toLowerCase()) >= 0 || (kern.length >= 4 && PW_SPERRLISTE.indexOf(kern) >= 0)) {
            return { erlaubt: false, stufe: 0, wort: 'Zu bekannt',
                     hinweis: 'Dieses Passwort steht auf den Listen, die Angreifer zuerst durchprobieren.',
                     tipps: ['Auch mit angehängter Zahl bleibt es das erste, was probiert wird.'] };
        }

        if (/^(.)\1+$/.test(pw)) {
            return { erlaubt: false, stufe: 0, wort: 'Zu einfach',
                     hinweis: 'Ein einzelnes wiederholtes Zeichen ist in Sekunden geraten.', tipps: [] };
        }

        if (pwReiheDrin(pw)) {
            return { erlaubt: false, stufe: 0, wort: 'Zu vorhersehbar',
                     hinweis: 'Darin steckt eine Tastatur- oder Zahlenreihe wie qwertz oder 12345.', tipps: [] };
        }

        if (pw.toLowerCase().indexOf('werkstudia') >= 0 || pw.toLowerCase().indexOf('werkstudent') >= 0) {
            return { erlaubt: false, stufe: 0, wort: 'Zu naheliegend',
                     hinweis: 'Der Name der Seite ist das Erste, was jemand ausprobiert.', tipps: [] };
        }

        var vorne = (email || '').split('@')[0].toLowerCase().replace(/[._-]/g, '');
        if (vorne.length >= 4 && pw.toLowerCase().replace(/[._-]/g, '').indexOf(vorne) >= 0) {
            return { erlaubt: false, stufe: 0, wort: 'Zu persönlich',
                     hinweis: 'Deine eigene Adresse steckt darin – die kennt jeder, der dir schreiben kann.',
                     tipps: [] };
        }

        //  --- Ab hier ist es erlaubt, jetzt geht es um die Güte ---

        var punkte = 0;
        if (laenge >= 10) punkte += 1;
        if (laenge >= 13) punkte += 1;
        if (laenge >= 16) punkte += 1;
        if (laenge >= 20) punkte += 1;

        if (woerter >= 3) punkte += 1;          // Merksatz statt Einzelwort
        if (klassen >= 2) punkte += 1;
        if (klassen >= 3 && laenge >= 12) punkte += 1;

        //  Nur Ziffern bleibt schwach, egal wie lang.
        if (/^[0-9]+$/.test(pw)) punkte = Math.min(punkte, 1);
        //  Ein einzelnes Wort mit angehängter Zahl ist das häufigste Muster überhaupt.
        if (woerter <= 1 && /^[A-Za-zÄÖÜäöüß]+[0-9]{0,4}[!?.]?$/.test(pw)) punkte = Math.min(punkte, 2);

        var stufe = Math.max(1, Math.min(4, Math.round(punkte * 4 / 7)));

        var WORTE = ['', 'Schwach', 'Geht so', 'Gut', 'Sehr gut'];
        var HINWEISE = ['',
            'Erlaubt, aber leicht zu erraten. Ein paar Zeichen mehr helfen sehr.',
            'Brauchbar. Länger wäre deutlich besser als komplizierter.',
            'Solide. Damit bist du gut aufgestellt.',
            'Ausgezeichnet. Merk es dir gut.'];

        if (stufe <= 2) {
            if (laenge < 16) tipps.push('Jedes zusätzliche Zeichen bringt mehr als jedes Sonderzeichen.');
            if (woerter <= 1) tipps.push('Nimm einen kleinen Satz – vier Wörter, die nur für dich Sinn ergeben.');
        }

        return { erlaubt: true, stufe: stufe, wort: WORTE[stufe],
                 hinweis: HINWEISE[stufe], tipps: tipps };
    }

    /*  Hängt einen Regler unter ein Passwortfeld. Der Aufrufer sagt,
        wo er hin soll und woher die E-Mail-Adresse kommt.  */
    function passwortMesser(feld, ziel, emailHolen) {
        if (!feld || !ziel) return { pruefen: function () { return passwortStaerke('', ''); } };

        ziel.innerHTML =
            '<div class="ws-pwmesser" hidden>' +
                '<div class="ws-pwbalken"><span></span></div>' +
                '<p class="ws-pwwort"></p>' +
                '<p class="ws-pwhinweis"></p>' +
                '<ul class="ws-pwtipps"></ul>' +
            '</div>';

        var box     = ziel.querySelector('.ws-pwmesser');
        var balken  = ziel.querySelector('.ws-pwbalken span');
        var wortEl  = ziel.querySelector('.ws-pwwort');
        var hinwEl  = ziel.querySelector('.ws-pwhinweis');
        var tippsEl = ziel.querySelector('.ws-pwtipps');

        function zeichnen() {
            var mail = typeof emailHolen === 'function' ? emailHolen() : (emailHolen || '');
            var e = passwortStaerke(feld.value, mail);

            if (!feld.value) { box.hidden = true; return e; }
            box.hidden = false;

            box.setAttribute('data-stufe', String(e.stufe));
            balken.style.width = (e.stufe * 25) + '%';
            wortEl.textContent = e.wort;
            hinwEl.textContent = e.hinweis;
            tippsEl.innerHTML = (e.tipps || []).map(function (t) {
                return '<li>' + t.replace(/[<>&]/g, '') + '</li>';
            }).join('');
            return e;
        }

        feld.addEventListener('input', zeichnen);
        feld.addEventListener('blur', zeichnen);
        return { pruefen: zeichnen, mindestens: PW_MINDESTENS };
    }

    function istEmail(wert) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((wert || '').trim());
    }

    return {
        db: db,
        anmelden: anmelden,
        registrieren: registrieren,
        passwortVergessen: passwortVergessen,
        bestaetigungNeu: bestaetigungNeu,
        anmeldungStand: anmeldungStand,
        wiederherstellung: wiederherstellung,
        passwortNeuSetzen: passwortNeuSetzen,
        abmelden: abmelden,
        nutzer: nutzer,
        profilLaden: profilLaden,
        profilSpeichern: profilSpeichern,
        schuetzen: schuetzen,
        schonAngemeldetWeiterleiten: schonAngemeldetWeiterleiten,
        besuchersicht: besuchersicht,
        besucherAus: besucherAus,
        melde: melde,
        laedt: laedt,
        istEmail: istEmail,
        passwortStaerke: passwortStaerke,
        passwortMesser: passwortMesser,
        PW_MINDESTENS: PW_MINDESTENS
    };

})();
