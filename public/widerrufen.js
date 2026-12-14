/* ============================================================
   Werkstudia · Widerrufsbutton (§ 356a BGB)
   ------------------------------------------------------------
   Gebaut wie der Kündigungsknopf (kuendigen.js): keine Anmeldung,
   kein Halteangebot, keine Rückfrage. Formular prüfen, absenden,
   Quittung mit Datum und Uhrzeit zeigen; die Bestätigung geht
   sofort per Mail an die eingetragene Adresse.
   Die Seite verrät nicht, ob zu einer Adresse ein Vertrag besteht.
   Datenbank: intern/datenbank/widerruf.sql (vorgebaut 04.11.2026).

   Seit 15.11.2026 (Funde 353, 458): Absenden ueber die Edge Function
   formular-eingang (formular-eingang.js) mit unsichtbarem Raetsel und
   Mengenbremse. Der Widerruf zaehlt mit dem Eingang (fristwahrend).
   Wer nicht angemeldet war, bestaetigt per Knopf in der Mail, dass der
   Widerruf von ihm kommt (Link auf diese Seite, ?b=...) - erst dann
   beendet Jan Pro und erstattet.
   ============================================================ */

(function () {

    var form  = document.getElementById('ws-wid-form');
    var knopf = document.getElementById('ws-wid-knopf');
    var lage  = document.getElementById('ws-wid-lage');
    if (!form || !knopf || !window.WSFormular) return;

    var karte    = document.getElementById('ws-form-karte');
    var quittung = document.getElementById('ws-quittung');
    var liste    = document.getElementById('ws-quittung-liste');
    var hinweis  = document.getElementById('ws-quittung-hinweis');
    //  Englische Fassung /withdraw (05.11.2026, Fund 237): dieselbe Datei,
    //  Texte nach <html lang>. Die Bestaetigungsmail bleibt deutsch.
    var EN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
    var T = EN ? {
        knopf: 'Confirm withdrawal', laeuft: 'Submitting …',
        notweg: ' – or send us an informal email to kontakt@werkstudia.de. That is also a valid withdrawal.',
        zeichen: 'Reference', ein: 'Received on', uhr: '', vertrag: 'Contract', am: 'Taken out on',
        mail: 'Email address', name: 'Name',
        hinweis: function (m) { return 'Your withdrawal has been received and recorded in time. '
            + 'We are sending the confirmation to ' + m + ' now (in German). '
            + 'We will end Pro and refund any payments no later than 14 days after receipt. '
            + 'If no email arrives or you signed up with a different address, withdraw again using that one.'; },
        keineMail: 'Please enter the email address you used to take out Pro.',
        adresse: 'This email address does not look complete. Please check it again.',
        zuOft: 'We have already received several withdrawals for this address today. '
             + 'The first one counts – you do not need to do anything else. Questions: kontakt@werkstudia.de',
        fehler1: 'That did not work just now. Please try again in a moment',
        fehler2: 'We could not accept the withdrawal just now. Please try again in a moment',
        raetsel: 'The security check did not work. Please reload the page and try again',
        andrang: 'We are receiving an unusual number of requests right now. Please try again in a few minutes',
        klickHinweis: 'Important: if there is an account for this address, the email contains a button '
            + '"Widerruf bestätigen" (confirm withdrawal). Your withdrawal already counts from the time above; '
            + 'the button only confirms that it really comes from you – we end Pro and refund after that. ',
        kKnopf: 'Confirm withdrawal', kLaeuft: 'Confirming …',
        kOk: 'Thank you – you have confirmed your withdrawal. We will end Pro and refund any payments no later than 14 days after receipt. ',
        kSchon: 'This withdrawal was already confirmed. ',
        kMail: 'A confirmation is on its way by email (in German)',
        kAlt: 'This link has expired (it is valid for 30 days). Please simply withdraw again below.',
        kUnbekannt: 'We do not recognise this link. Please use the button from the email exactly as it is – or withdraw again below.'
    } : {
        knopf: 'Widerruf bestätigen', laeuft: 'Wird eingereicht …',
        notweg: ' – oder schick uns eine formlose Mail an kontakt@werkstudia.de. Auch die ist ein wirksamer Widerruf.',
        zeichen: 'Zeichen', ein: 'Eingegangen am', uhr: ' Uhr', vertrag: 'Vertrag', am: 'Abgeschlossen am',
        mail: 'E-Mail-Adresse', name: 'Name',
        hinweis: function (m) { return 'Dein Widerruf ist eingegangen und fristwahrend festgehalten. '
            + 'Die Bestätigung schicken wir dir gerade an ' + m + '. '
            + 'Wir beenden Pro und erstatten gezahlte Beträge spätestens 14 Tage nach Eingang. '
            + 'Kommt keine Mail an oder hast du mit einer anderen Adresse abgeschlossen, '
            + 'widerrufe zusätzlich mit dieser.'; },
        keineMail: 'Bitte trag die E-Mail-Adresse ein, mit der du Pro abgeschlossen hast.',
        adresse: 'Diese E-Mail-Adresse sieht nicht vollständig aus. Bitte prüf sie noch einmal.',
        zuOft: 'Für diese Adresse liegen uns heute schon mehrere Widerrufe vor. '
             + 'Der erste zählt – du musst nichts weiter tun. Bei Fragen: kontakt@werkstudia.de',
        fehler1: 'Das hat gerade nicht geklappt. Bitte versuch es gleich noch einmal',
        fehler2: 'Wir konnten den Widerruf gerade nicht entgegennehmen. Bitte versuch es gleich noch einmal',
        raetsel: 'Die Sicherheitsprüfung hat nicht geklappt. Bitte lade die Seite neu und versuch es noch einmal',
        andrang: 'Gerade kommen ungewöhnlich viele Anfragen an. Bitte versuch es in ein paar Minuten noch einmal',
        klickHinweis: 'Wichtig: Besteht zu dieser Adresse ein Konto, findest du in der Mail einen Knopf '
            + '„Widerruf bestätigen“. Dein Widerruf zählt schon ab dem Eingang oben; mit dem Knopf bestätigst '
            + 'du nur, dass er wirklich von dir kommt – danach beenden wir Pro und erstatten. ',
        kKnopf: 'Widerruf bestätigen', kLaeuft: 'Wird bestätigt …',
        kOk: 'Danke – du hast deinen Widerruf bestätigt. Wir beenden Pro und erstatten gezahlte Beträge spätestens 14 Tage nach Eingang. ',
        kSchon: 'Dieser Widerruf war schon bestätigt. ',
        kMail: 'Die Bestätigung kommt gleich per Mail',
        kAlt: 'Dieser Link ist abgelaufen (er gilt 30 Tage). Bitte widerrufe unten einfach noch einmal.',
        kUnbekannt: 'Diesen Link kennen wir nicht. Bitte nutze den Knopf aus der Mail genau so, wie er ist – oder widerrufe unten noch einmal.'
    };
    var KNOPF    = T.knopf;
    var NOTWEG   = T.notweg;

    function feld(id) { return document.getElementById(id); }
    function text(id) { var e = feld(id); return e ? e.value.trim() : ''; }

    function melden(t, fehler) {
        if (!lage) return;
        lage.textContent = t || '';
        lage.classList.toggle('is-fehler', !!fehler);
    }

    //  Wer aus dem Profil kommt: widerrufen.html?mail=… füllt vor;
    //  sonst die Adresse, mit der jemand in diesem Browser angemeldet ist.
    try {
        var vor = new URLSearchParams(window.location.search).get('mail');
        var an  = WSFormular.anmeldung();
        if (!vor && an && an.email) vor = an.email;
        if (vor && feld('w-email') && !feld('w-email').value) feld('w-email').value = vor;
    } catch (e) { /* dann eben von Hand */ }

    /* ---------- Bestätigungs-Klick aus der Mail (?b=…) ----------
       Ein Knopf, kein automatisches Bestätigen (Link-Scanner).  */
    var kennung = WSFormular.klickKennung();
    var klickKarte = feld('ws-klick-karte');
    if (kennung && klickKarte) {
        var kKnopf = feld('ws-klick-knopf');
        var kLage  = feld('ws-klick-lage');
        var kText  = feld('ws-klick-text');
        var kMelden = function (t, f) { kLage.textContent = t || ''; kLage.classList.toggle('is-fehler', !!f); };
        karte.hidden = true;
        klickKarte.hidden = false;
        kKnopf.addEventListener('click', function () {
            kKnopf.disabled = true;
            kKnopf.textContent = T.kLaeuft;
            kMelden('');
            WSFormular.senden({ aktion: 'widerruf_klick', token: kennung }, null).then(function (a) {
                var b = a.body || {};
                if (b.ok) {
                    kKnopf.hidden = true;
                    kText.textContent = (b.schon ? T.kSchon : T.kOk) + T.kMail
                        + (b.zeichen ? ' (' + T.zeichen + ' ' + b.zeichen + ').' : '.');
                    try { history.replaceState(null, '', location.pathname); } catch (e) { /* egal */ }
                } else if (b.grund === 'abgelaufen' || b.grund === 'unbekannt') {
                    kMelden(b.grund === 'abgelaufen' ? T.kAlt : T.kUnbekannt, true);
                    kKnopf.hidden = true;
                    karte.hidden = false;
                } else {
                    kMelden(T.fehler1 + NOTWEG, true);
                    kKnopf.disabled = false;
                    kKnopf.textContent = T.kKnopf;
                }
            }).catch(function () {
                kMelden(T.fehler2 + NOTWEG, true);
                kKnopf.disabled = false;
                kKnopf.textContent = T.kKnopf;
            });
        });
    }

    //  Rätsel (meist unsichtbar)
    var kiste = window.WSCaptcha ? WSCaptcha.anhaengen(feld('w-raetsel')) : null;

    function zeile(begriff, wert) {
        if (!wert) return;
        var d = document.createElement('div');
        var dt = document.createElement('dt');
        var dd = document.createElement('dd');
        dt.textContent = begriff;
        dd.textContent = wert;          //  textContent: Nutzereingabe
        d.appendChild(dt);
        d.appendChild(dd);
        liste.appendChild(d);
    }

    function datumDeutsch(iso) {
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
        return m ? m[3] + '.' + m[2] + '.' + m[1] : iso;
    }

    function quittungZeigen(antwort, eingabe) {
        if (!quittung || !liste) return;
        liste.innerHTML = '';
        zeile(T.zeichen, antwort.zeichen);
        zeile(T.ein, antwort.eingegangen + T.uhr);
        zeile(T.vertrag, eingabe.p_vertrag || 'Werkstudia Pro');
        zeile(T.am, datumDeutsch(eingabe.p_bestellt_am));
        zeile(T.mail, eingabe.p_email);
        zeile(T.name, eingabe.p_name);
        if (hinweis) {
            hinweis.textContent = (antwort.klick_moeglich && !antwort.angemeldet ? T.klickHinweis : '')
                + T.hinweis(eingabe.p_email);
        }
        karte.hidden = true;
        quittung.hidden = false;
        quittung.setAttribute('tabindex', '-1');
        quittung.focus();
        quittung.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function zurueck() { knopf.disabled = false; knopf.textContent = KNOPF; }

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        var mail = feld('w-email');
        if (!mail || !mail.value.trim() || mail.value.indexOf('@') < 1) {
            if (mail) { mail.setAttribute('aria-invalid', 'true'); mail.focus(); }
            melden(T.keineMail, true);
            return;
        }
        mail.removeAttribute('aria-invalid');

        var eingabe = {
            p_email:       mail.value.trim(),
            p_name:        text('w-name'),
            p_vertrag:     text('w-vertrag') || 'Werkstudia Pro',
            p_bestellt_am: text('w-bestellt')
        };

        knopf.disabled = true;
        knopf.textContent = T.laeuft;
        melden('');

        WSFormular.senden({
            aktion: 'widerrufen',
            email: eingabe.p_email,
            name: eingabe.p_name,
            vertrag: eingabe.p_vertrag,
            bestellt_am: eingabe.p_bestellt_am
        }, kiste).then(function (a) {
            var antwort = a.body || {};
            if (!antwort.ok) {
                var grund = antwort.grund;
                if (grund === 'adresse') {
                    melden(T.adresse, true);
                } else if (grund === 'zu_oft') {
                    melden(T.zuOft, true);
                } else if (grund === 'raetsel') {
                    melden(T.raetsel + NOTWEG, true);
                } else if (grund === 'andrang') {
                    melden(T.andrang + NOTWEG, true);
                } else {
                    melden(T.fehler1 + NOTWEG, true);
                }
                zurueck();
                return;
            }
            quittungZeigen(antwort, eingabe);
        }).catch(function () {
            melden(T.fehler2 + NOTWEG, true);
            zurueck();
        });
    });

})();
