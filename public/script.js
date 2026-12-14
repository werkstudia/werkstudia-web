/* ========================================
   EINBLENDEN BEIM SCROLLEN

   Frueher gab es hier zwei Verfahren nebeneinander: ".reveal" wurde
   bei jedem Scrollereignis geprueft (150 px vor der Unterkante, 60 px
   Weg, 1 Sekunde), ".reveal-flow" ueber einen eigenen Beobachter mit
   20 Prozent Schwelle. Das sah auf derselben Seite unterschiedlich aus -
   mal schob sich etwas herein, mal stand es ploetzlich da.

   Beides laeuft jetzt ueber denselben Beobachter weiter unten in dieser
   Datei, mit derselben Schwelle und demselben Weg. Hier bleibt nur die
   Zuordnung: welche Klasse ein Baustein bekommt, wenn er dran ist.
   ======================================== */

/* ========================================
   STICKY HEADER
======================================== */


const stickyHeader =
    document.querySelector(".sticky-header");



let lastScrollPosition = 0;





window.addEventListener(
    "scroll",
    () => {



        //  30.10.2026: Seiten ohne zweiten Kopf (z. B. /warteliste) warfen
        //  hier bei jedem Scrollen einen Fehler.
        if (!stickyHeader) return;

        const currentScrollPosition =
            window.scrollY;





        /*
            Beim Runterscrollen:
            Sticky Header zeigen
        */


        if(
            currentScrollPosition > 250 &&
            currentScrollPosition > lastScrollPosition
        ){


            stickyHeader.classList.add(
                "active"
            );


        }






        /*
            Beim Hochscrollen:
            Sticky Header verstecken
        */


        if(
            currentScrollPosition <
            lastScrollPosition
        ){


            stickyHeader.classList.remove(
                "active"
            );


        }






        /*
            Ganz oben:
            immer verstecken
        */


        if(
            currentScrollPosition <= 50
        ){


            stickyHeader.classList.remove(
                "active"
            );


        }





        lastScrollPosition =
            currentScrollPosition;



    }

);








/* ========================================
   LOGO = HOME BUTTON
======================================== */



const logoLinks =
    document.querySelectorAll(
        ".logo-link"
    );




logoLinks.forEach(
    (logo) => {



        logo.addEventListener(
"click",
(event)=>{

if(
window.location.pathname.endsWith("index.html") ||
window.location.pathname === "/"
){

event.preventDefault();

window.scrollTo({

top:0,

behavior:"smooth"

});

}

});



    }

);




/* ========================================
   INFO MODAL SEKTION 4
======================================== */


const infoData = {


    "Profil erstellen":

    `
    Erstelle dein persönliches Werkstudia-Profil in wenigen Schritten.

    Basierend auf deinen Fähigkeiten, Interessen und Zielen erhältst du passende Möglichkeiten, die wirklich zu dir passen.
    `,


    "Chancen entdecken":

    `
    Durch dein Nutzerprofil erkennt Werkstudia passende Möglichkeiten für dich.

    Du erhältst individuelle Jobangebote und findest schneller eine Position, die zu deinen Vorstellungen und deiner Zukunft passt.
    `,


    "Direkt verbinden":

    `
    Verknüpfe deine Bewerbungen und behalte deine Möglichkeiten im Blick.

    Werkstudia unterstützt dich mit intelligenten Empfehlungen und zeigt dir sinnvolle nächste Schritte – du entscheidest, wann du handelst.
    `

};





const infoButtons = document.querySelectorAll(".info-button");


const overlay =
document.querySelector(".info-overlay");


const modalTitle =
document.querySelector(".modal-title");


const modalText =
document.querySelector(".modal-text");


const closeButton =
document.querySelector(".modal-close");





infoButtons.forEach(button => {


    button.addEventListener("click",()=>{


        const title =
        button.closest(".step")
        .querySelector("h3")
        .innerText;



        modalTitle.innerText = title;


        modalText.innerText =
        infoData[title];



        overlay.classList.add("active");


        document.body.style.overflow="hidden";


    });


});





function closeModal(){


    overlay.classList.remove("active");


    document.body.style.overflow="";


}




if(closeButton && overlay){

    closeButton.addEventListener(
        "click",
        closeModal
    );


    overlay.addEventListener(
        "click",
        (event)=>{

            if(event.target === overlay){

                closeModal();

            }

        }
    );

}




if(overlay){

    overlay.addEventListener(
    "click",
    (event)=>{


        if(event.target === overlay){

            closeModal();

        }


    });

}


/* ========================================
   PRICING SWITCH
======================================== */


const switchButtons =
document.querySelectorAll(".switch-btn");


const pricingPlans =
document.querySelectorAll(".pricing-plans");



switchButtons.forEach(button=>{


    button.addEventListener(
        "click",
        ()=>{


            switchButtons.forEach(btn=>
                btn.classList.remove("active")
            );


            button.classList.add("active");



            pricingPlans.forEach(plan=>
                plan.classList.remove("active")
            );



            document
            .getElementById(
                button.dataset.target
            )
            .classList.add("active");


        }
    );


});




document.querySelectorAll(".faq-question")
.forEach(button => {

button.addEventListener("click",()=>{


const item = button.parentElement;


document.querySelectorAll(".faq-item")
.forEach(other=>{

if(other !== item){

other.classList.remove("active");

}

});


item.classList.toggle("active");


});


});






// ========================================
// HAMBURGER MENU
// ========================================


const menuButtons =
document.querySelectorAll(".menu-button");


const menu =
document.querySelector(".side-menu");


const menuOverlay =
document.querySelector(".menu-overlay");


const close =
document.querySelector(".menu-close");



if(menuButtons.length > 0 && menu && menuOverlay && close){



    menuButtons.forEach(button => {


        button.addEventListener("click",()=>{


            menu.classList.add("active");

            menuOverlay.classList.add("active");


        });


    });



    close.addEventListener("click",()=>{


        menu.classList.remove("active");

        menuOverlay.classList.remove("active");


    });





    menuOverlay.addEventListener("click",()=>{


        menu.classList.remove("active");

        menuOverlay.classList.remove("active");


    });


}

/* ============================================================
   WARTELISTE
   ------------------------------------------------------------
   Der Eintrag geht NICHT mehr direkt in die Datenbank, sondern
   ueber eine Pruefstelle (Edge Function "warteliste-eintragen").

   Warum: Am 23./24.09.2026 hat jemand achtmal dieselbe fremde
   Adresse eingetragen - jedes Mal ging eine Bestaetigungsmail
   raus. Ein Raetsel im Browser allein haette das nicht
   verhindert, weil niemand nachgeprueft haette, ob es wirklich
   geloest wurde. Die Pruefstelle fragt bei Cloudflare nach und
   traegt erst danach ein.
   ============================================================ */

(function () {

    var form = document.querySelector('.ws-waitlist-form');
    if (!form) return;

    var cfg       = window.WERKSTUDIA_CONFIG || {};
    var emailEl   = form.querySelector('input[name="email"]');
    var studiumEl = form.querySelector('input[name="studiengang"]');
    var stadtEl   = form.querySelector('input[name="stadt"]');   // nur /warteliste (Idee 4, 28.11.2026)
    var trapEl    = form.querySelector('input[name="website"]');
    var consentEl = form.querySelector('input[name="einwilligung"]');
    var consentLb = form.querySelector('.ws-consent');
    var submitEl  = form.querySelector('.ws-waitlist-submit');
    var statusEl  = form.querySelector('.ws-waitlist-status');
    var labelEl   = form.querySelector('.ws-submit-label');

    /*  Die Startseite gibt es auch auf Englisch (/en). Welche Sprache
        gilt, steht im lang-Merkmal der Seite - daran haengen hier die
        Meldungen UND die Sprache der Bestaetigungsmail, die wir
        mitschicken.  */
    var SPRACHE = (document.documentElement.lang || 'de')
                      .toLowerCase().indexOf('en') === 0 ? 'en' : 'de';

    var MELDUNG = {
        de: {
            einwilligung: 'Ich möchte zum Start von Werkstudia per E-Mail benachrichtigt werden – mit Infos zu Werkstudia und zu Werkstudia Pro samt Gründerangebot. '
                        + 'Ich kann das jederzeit widerrufen.',
            knopf:     'Auf die Warteliste',
            sendet:    'Wird gesendet',
            mailFalsch:'Diese E-Mail-Adresse sieht nicht ganz richtig aus. Schau nochmal drüber.',
            vertippt:  function (d) { return 'Meintest du @' + d + '? Wenn die Adresse so stimmt, klick nochmal auf den Knopf.'; },
            ohneHaken: 'Ohne dein Einverständnis dürfen wir dir leider nicht schreiben.',
            offline:   'Die Anmeldung ist gerade nicht erreichbar. Schreib uns einfach an kontakt@werkstudia.de.',
            raetsel:   'Die Sicherheitsprüfung läuft noch. Einen Moment, bitte.',
            moment:    'Einen Moment …',
            fertig:    'Fast geschafft: Wir haben dir eine Mail geschickt. Klick den Link darin, '
                     + 'dann ist dein Platz sicher. Schau notfalls im Spam nach.',
            schonDa:   'Diese Adresse steht schon bei uns. Falls du den Bestätigungslink noch nicht '
                     + 'geklickt hast, findest du die Mail in deinem Postfach.',
            abgelaufen:'Die Sicherheitsprüfung ist abgelaufen. Klick bitte noch einmal auf den Knopf.',
            andrang:   'Gerade tragen sich sehr viele auf einmal ein. Versuch es in ein paar Minuten nochmal.',
            abgelehnt: 'Diese E-Mail-Adresse können wir leider nicht annehmen. Nimm bitte deine normale Adresse.',
            unbekannt: 'Das hat leider nicht geklappt. Versuch es später nochmal oder schreib uns an kontakt@werkstudia.de.',
            keinNetz:  'Keine Verbindung. Prüf kurz dein Internet und versuch es nochmal.',
            //  Seit 06.11.2026: Mail-Kontingent fuer heute aufgebraucht.
            spaeter:   function (heute) { return 'Du bist eingetragen. Leider sind unsere Mails für heute ausgelastet – '
                     + 'deine Bestätigungsmail kommt ' + (heute ? 'heute' : 'morgen') + ' ab 7 Uhr. Es ist nichts kaputt.'; }
        },
        en: {
            einwilligung: 'I would like to be notified by email when Werkstudia launches – with information about Werkstudia and Werkstudia Pro, including the founders’ offer. '
                        + 'I can withdraw this at any time.',
            knopf:     'Join the waiting list',
            sendet:    'Sending',
            mailFalsch:'That email address does not look quite right. Please check it again.',
            vertippt:  function (d) { return 'Did you mean @' + d + '? If the address is correct, just click the button again.'; },
            ohneHaken: 'Without your consent we are not allowed to write to you.',
            offline:   'Sign-up is not reachable at the moment. Just write to kontakt@werkstudia.de.',
            raetsel:   'The security check is still running. One moment, please.',
            moment:    'One moment …',
            fertig:    'Almost done: we have sent you an email. Click the link in it and your place '
                     + 'is secured. Check your spam folder if it does not show up.',
            schonDa:   'This address is already on our list. If you have not clicked the confirmation '
                     + 'link yet, the email is in your inbox.',
            abgelaufen:'The security check has expired. Please click the button once more.',
            andrang:   'A lot of people are signing up right now. Please try again in a few minutes.',
            abgelehnt: 'We cannot accept this email address. Please use your regular one.',
            unbekannt: 'That did not work, unfortunately. Please try again later or write to kontakt@werkstudia.de.',
            keinNetz:  'No connection. Please check your internet and try again.',
            spaeter:   function (heute) { return 'You are on the list. Our emails for today are used up, unfortunately – '
                     + 'your confirmation email will arrive ' + (heute ? 'today' : 'tomorrow') + ' from 7 am (German time). Nothing is broken.'; }
        }
    };

    var M = MELDUNG[SPRACHE];
    var CONSENT_TEXT = M.einwilligung;

    //  Die Sicherheitspruefung. Ohne Sitekey bleibt der Kasten leer
    //  und WSCaptcha.an() ist falsch - dann verhaelt sich das
    //  Formular wie frueher.
    var pruefung = (window.WSCaptcha && typeof WSCaptcha.anhaengen === 'function')
        ? WSCaptcha.anhaengen(document.getElementById('ws-warteliste-captcha'))
        : null;

    function say(text, kind) {
        statusEl.textContent = text;
        statusEl.className = 'ws-waitlist-status is-' + kind;
    }

    /*  Seit 06.11.2026: Ist das Mail-Kontingent fuer heute aufgebraucht,
        kommt die Bestaetigungsmail erst am naechsten Morgen um 7 Uhr
        (Mail-Wache in der Datenbank). Dann sagen wir das sofort - in
        Orange statt Gruen -, damit niemand denkt, die Seite sei kaputt.
        Klappt die Abfrage nicht, bleibt die gruene Meldung stehen.  */
    function kontingentPruefen() {
        if (!cfg.supabaseUrl || !cfg.supabaseKey) return;
        fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/mail_kontingent_voll', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'apikey': cfg.supabaseKey },
            body: '{}'
        })
        .then(function (res) { return res.ok ? res.json() : false; })
        .then(function (voll) {
            if (voll !== true) return;
            var stunde = 12;
            try {
                stunde = parseInt(new Intl.DateTimeFormat('de-DE', {
                    hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Berlin'
                }).format(new Date()), 10);
            } catch (e) {}
            say(M.spaeter(stunde < 7), 'warn');
        })
        .catch(function () {});
    }

    function looksLikeEmail(value) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    }

    /* Haeufige Vertipper bei bekannten Anbietern.
       Faengt Faelle wie yahu.de oder gmial.com ab, bevor eine
       Bestaetigungsmail ins Leere geht. */
    var TIPPFEHLER = {
        'gmail.de': 'gmail.com', 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com',
        'gmail.con': 'gmail.com', 'gmail.com.': 'gmail.com', 'gnail.com': 'gmail.com',
        'googlemail.de': 'googlemail.com',
        'yahu.de': 'yahoo.de', 'yaho.de': 'yahoo.de', 'yahu.com': 'yahoo.com',
        'yaho.com': 'yahoo.com', 'yahoo.de.': 'yahoo.de',
        'web.d': 'web.de', 'wed.de': 'web.de', 'wbe.de': 'web.de',
        'gmx.d': 'gmx.de', 'gmx.ed': 'gmx.de', 'gxm.de': 'gmx.de',
        'hotmai.com': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmail.de.': 'hotmail.de',
        'outlok.de': 'outlook.de', 'outlok.com': 'outlook.com', 'outloo.de': 'outlook.de',
        't-onlin.de': 't-online.de', 'tonline.de': 't-online.de',
        'iclod.com': 'icloud.com', 'icloud.de': 'icloud.com'
    };

    function vertippt(email) {
        var domain = (email.split('@')[1] || '').toLowerCase();
        return TIPPFEHLER[domain] || null;
    }

    /* Endungen, die es nicht gibt - haeufiges Zeichen fuer Unsinn */
    function endungPlausibel(email) {
        var domain = (email.split('@')[1] || '').toLowerCase();
        var endung = domain.split('.').pop();
        return endung.length >= 2 && endung.length <= 24 && /^[a-z]+$/.test(endung);
    }

    function busy(on) {
        form.classList.toggle('is-sending', on);
        submitEl.disabled = on;
        labelEl.textContent = on ? M.sendet : M.knopf;
    }

    emailEl.addEventListener('input', function () {
        emailEl.removeAttribute('aria-invalid');
    });

    consentEl.addEventListener('change', function () {
        consentLb.classList.remove('ws-consent-missing');
    });

    /*  Woher der Eintrag kommt. Immer die Seite, und wenn der
        Besucher ueber einen Link mit "?von=..." gekommen ist,
        zusaetzlich die Plattform - also z.B. "startseite/tiktok".
        Geliefert wird das von zaehler.js.  */
    function einladungAusAdresse() {
        var m = /[?&]einladung=([a-f0-9]{8})(?:&|$)/i.exec(location.search);
        return m ? m[1].toLowerCase() : null;
    }

    function herkunft() {
        var seite = form.getAttribute('data-quelle') || 'website';
        var von = null;
        if (typeof window.WERKSTUDIA_HERKUNFT === 'function') {
            von = window.WERKSTUDIA_HERKUNFT();
        }
        return von ? seite + '/' + von : seite;
    }

    form.addEventListener('submit', function (event) {

        event.preventDefault();

        // Bot hat die unsichtbare Falle ausgefuellt: still abbrechen
        if (trapEl && trapEl.value) return;

        var email = emailEl.value.trim();

        if (!looksLikeEmail(email) || !endungPlausibel(email)) {
            emailEl.setAttribute('aria-invalid', 'true');
            emailEl.focus();
            say(M.mailFalsch, 'error');
            return;
        }

        var gemeint = vertippt(email);
        if (gemeint && emailEl.getAttribute('data-trotzdem') !== email) {
            emailEl.setAttribute('aria-invalid', 'true');
            emailEl.setAttribute('data-trotzdem', email);
            say(M.vertippt(gemeint), 'error');
            return;
        }

        if (!consentEl.checked) {
            consentLb.classList.add('ws-consent-missing');
            consentEl.focus();
            say(M.ohneHaken, 'error');
            return;
        }

        if (!cfg.supabaseUrl) {
            say(M.offline, 'error');
            return;
        }

        //  Das Raetsel muss geloest sein, bevor wir losschicken.
        //  Ein Token gilt genau einmal - deshalb wird es nach jedem
        //  Versuch zurueckgesetzt.
        var nachweis = (window.WSCaptcha && pruefung) ? WSCaptcha.token(pruefung) : '';
        if (window.WSCaptcha && WSCaptcha.an() && !nachweis) {
            say(M.raetsel, 'info');
            return;
        }

        busy(true);
        say(M.moment, 'info');

        function fertig() {
            if (window.WSCaptcha && pruefung) WSCaptcha.zuruecksetzen(pruefung);
        }

        fetch(cfg.supabaseUrl.replace(/\/+$/, '') + '/functions/v1/warteliste-eintragen', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: email,
                studiengang: studiumEl.value.trim() || null,
                stadt: stadtEl ? (stadtEl.value.trim().slice(0, 80) || null) : null,
                //  Einladelink (Idee 5): Code der einladenden Person aus ?einladung=…
                einladung: einladungAusAdresse(),
                quelle: herkunft(),
                einwilligung: CONSENT_TEXT,
                //  Entscheidet, in welcher Sprache die Bestaetigungsmail kommt.
                sprache: SPRACHE,
                raetsel: nachweis
            })
        })
        .then(function (res) {
            return res.json().then(function (daten) {
                return { status: res.status, daten: daten || {} };
            }, function () {
                return { status: res.status, daten: {} };
            });
        })
        .then(function (a) {

            fertig();

            if (a.daten.stand === 'eingetragen') {
                form.classList.add('is-done');
                say(M.fertig, 'success');
                //  Eigener Einladecode (erst ab Funktion Fassung 10) – die
                //  Seite /warteliste zeigt damit den Einladelink (Idee 5).
                if (a.daten.code) {
                    try { document.dispatchEvent(new CustomEvent('ws-warteliste-code', { detail: String(a.daten.code) })); } catch (e) {}
                }
                kontingentPruefen();
                return;
            }

            if (a.daten.stand === 'stand_schon_drauf') {
                form.classList.add('is-done');
                say(M.schonDa, 'success');
                return;
            }

            busy(false);

            //  Das Raetsel wurde nicht bestanden - meist, weil das
            //  Token abgelaufen ist. Ein zweiter Versuch geht durch.
            if (a.daten.fehler === 'raetsel' || a.daten.fehler === 'raetsel_fehlt') {
                say(M.abgelaufen, 'error');
                return;
            }

            //  Die Datenbank hat bewusst abgelehnt - Wegwerfadresse,
            //  gesperrte Adresse oder zu viele Anmeldungen auf einmal.
            if (a.daten.fehler === 'abgewiesen') {
                var text = a.daten.text || '';
                emailEl.setAttribute('aria-invalid', 'true');
                say(/zu viele|keine weiteren/.test(text) ? M.andrang : M.abgelehnt, 'error');
                return;
            }

            if (a.daten.fehler === 'email') {
                emailEl.setAttribute('aria-invalid', 'true');
                say(M.mailFalsch, 'error');
                return;
            }

            say(M.unbekannt, 'error');
        })
        .catch(function () {
            fertig();
            busy(false);
            say(M.keinNetz, 'error');
        });

    });

})();


/* ============================================================
   DESIGNSYSTEM - gemeinsames Verhalten
   FAQ-Akkordeon und Einblenden beim Scrollen.
   Laeuft nur, wenn die passenden Elemente auf der Seite sind.
   ============================================================ */

(function () {

    /* ---------- FAQ ---------- */

    var items = document.querySelectorAll('.ws-faq-item');

    items.forEach(function (item, index) {

        var q = item.querySelector('.ws-faq-q');
        var a = item.querySelector('.ws-faq-a');
        if (!q || !a) return;

        var id = 'ws-faq-a-' + index;
        a.id = id;
        q.setAttribute('aria-controls', id);
        q.setAttribute('aria-expanded', 'false');
        q.setAttribute('type', 'button');

        q.addEventListener('click', function () {

            var open = item.classList.contains('is-open');

            // Alle anderen schliessen
            items.forEach(function (other) {
                if (other === item) return;
                other.classList.remove('is-open');
                var oq = other.querySelector('.ws-faq-q');
                if (oq) oq.setAttribute('aria-expanded', 'false');
            });

            item.classList.toggle('is-open', !open);
            q.setAttribute('aria-expanded', String(!open));
        });
    });

    /* ---------- Einblenden beim Scrollen ---------- */

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var kannBeobachten = !reduced && ('IntersectionObserver' in window);

    /*  Nachbarn, die zusammen hereinkommen, sollen nicht gleichzeitig
        aufspringen: jede Karte in einer Reihe startet eine Idee spaeter.
        Das ist der Unterschied zwischen "ploppt auf" und "fliegt rein".  */
    /*  Die aelteren Bausteine heissen "aktiv", die neueren "sichtbar".
        Beide bleiben, damit kein Stilblatt angefasst werden muss.  */
    function anKlasse(el) {
        return el.classList.contains('ws-reveal') ? 'is-visible' : 'active';
    }

    function versatz(el) {
        var eltern = el.parentElement;
        if (!eltern) return 0;
        var reihe = [];
        for (var i = 0; i < eltern.children.length; i++) {
            var k = eltern.children[i];
            if (k.classList.contains('ws-reveal') || k.classList.contains('reveal')) reihe.push(k);
        }
        if (reihe.length < 2) return 0;
        var platz = reihe.indexOf(el);
        return Math.min(platz, 3) * 90;
    }

    var beobachter = kannBeobachten ? new IntersectionObserver(function (eintraege) {
        eintraege.forEach(function (eintrag) {
            if (!eintrag.isIntersecting) return;
            var el = eintrag.target;
            var ms = versatz(el);
            //  Eigene Verzoegerung der Seite (delay-1, delay-2) nicht ueberschreiben.
            if (ms && !el.classList.contains('delay-1') && !el.classList.contains('delay-2')) {
                el.style.transitionDelay = ms + 'ms';
            }
            el.classList.add(anKlasse(el));
            beobachter.unobserve(el);
        });
    /*  Ausloesen, sobald die Oberkante von unten ins Bild kommt - nicht
        erst, wenn ein Siebtel des Bausteins zu sehen ist. Auf dem Handy
        waren kleine Bausteine (FAQ-Zeilen, Zwischenueberschriften) sonst
        laengst vollstaendig im Bild, bevor sie sich bewegt haben. Genau
        das sieht aus wie Aufploppen statt Hereinfliegen.
        Jetzt startet die Bewegung genau an der Unterkante des
        Bildschirms: der Baustein schiebt sich herein, waehrend man
        scrollt - er steht nicht erst da und wacht dann auf.  */
    }, { threshold: 0, rootMargin: '0px 0px 120px 0px' }) : null;

    /*  Auch Teile, die erst spaeter in die Seite kommen (zum Beispiel die
        App-Leiste), sollen sich gleich verhalten. Sie melden sich hier an.  */
    window.wsEinblenden = function (el) {
        if (!el || !el.classList) return;
        el.classList.add('ws-reveal');
        if (!beobachter) { el.classList.add(anKlasse(el)); return; }
        beobachter.observe(el);
    };

    var reveals = document.querySelectorAll('.ws-reveal, .reveal, .reveal-flow');
    if (!beobachter) {
        reveals.forEach(function (el) { el.classList.add(anKlasse(el)); });
        return;
    }
    reveals.forEach(function (el) { beobachter.observe(el); });

})();
