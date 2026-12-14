/* ============================================================
   Werkstudia · Kündigungsknopf (§ 312k BGB)
   ------------------------------------------------------------
   Diese Seite darf nichts tun ausser kuendigen. Kein Halteangebot,
   kein Rabatt, keine Rueckfrage - der BGH hat das am 16.07.2026
   ausdruecklich klargestellt. Deshalb macht auch diese Datei
   nichts weiter als: Formular pruefen, absenden, Quittung zeigen.

   Es wird KEINE Anmeldung verlangt. Der Knopf muss ohne Login
   erreichbar sein; die Zuordnung laeuft ueber die Adresse, und
   die Bestaetigung geht per Mail an genau diese Adresse. Wer eine
   fremde Adresse eintraegt, erfaehrt hier nichts ueber sie: die
   Antwort sieht in jedem Fall gleich aus.

   Seit 15.11.2026 (Funde 353, 355, 459): Absenden ueber die Edge
   Function formular-eingang (formular-eingang.js) mit unsichtbarem
   Raetsel und Mengenbremse. Ohne Anmeldung wirkt die Kuendigung
   erst, wenn der Inhaber der Adresse in der Mail auf "Kuendigung
   bestaetigen" tippt - der Link fuehrt auf diese Seite (?b=...).
   ============================================================ */

(function () {

    var form  = document.getElementById('ws-kuend-form');
    var knopf = document.getElementById('ws-kuend-knopf');
    var lage  = document.getElementById('ws-kuend-lage');
    if (!form || !knopf || !window.WSFormular) return;

    var karte    = document.getElementById('ws-form-karte');
    var quittung = document.getElementById('ws-quittung');
    var liste    = document.getElementById('ws-quittung-liste');
    var hinweis  = document.getElementById('ws-quittung-hinweis');
    var NOTWEG   = ' – oder schick uns eine formlose Mail an kontakt@werkstudia.de. '
                 + 'Auch die ist eine wirksame Kündigung.';

    function feld(id) { return document.getElementById(id); }

    function melden(text, fehler, ziel) {
        var z = ziel || lage;
        if (!z) return;
        z.textContent = text || '';
        z.classList.toggle('is-fehler', !!fehler);
    }

    /* ---------- Bestätigungs-Klick aus der Mail (?b=…) ----------
       Bewusst ein Knopf und kein automatisches Bestätigen beim
       Öffnen: Virenscanner in Mailprogrammen öffnen Links von selbst. */

    var kennung = WSFormular.klickKennung();
    var klickKarte = document.getElementById('ws-klick-karte');
    if (kennung && klickKarte) {
        var kKnopf = document.getElementById('ws-klick-knopf');
        var kLage  = document.getElementById('ws-klick-lage');
        var kText  = document.getElementById('ws-klick-text');
        karte.hidden = true;
        klickKarte.hidden = false;
        kKnopf.addEventListener('click', function () {
            kKnopf.disabled = true;
            kKnopf.textContent = 'Wird bestätigt …';
            melden('', false, kLage);
            WSFormular.senden({ aktion: 'kuendigung_klick', token: kennung }, null).then(function (a) {
                var b = a.body || {};
                if (b.ok) {
                    kKnopf.hidden = true;
                    kText.textContent = (b.schon ? 'Diese Kündigung war schon bestätigt. ' : 'Danke – deine Kündigung ist jetzt wirksam. ')
                        + (b.endet_am ? 'Dein Abo endet am ' + b.endet_am + '. Bis dahin kannst du Pro weiter nutzen. ' : '')
                        + 'Die Bestätigung kommt gleich noch einmal per Mail' + (b.zeichen ? ' (Zeichen ' + b.zeichen + ').' : '.');
                    try { history.replaceState(null, '', location.pathname); } catch (e) { /* egal */ }
                    return;
                }
                if (b.grund === 'abgelaufen') {
                    melden('Dieser Link ist abgelaufen (er gilt 30 Tage). Bitte kündige unten einfach noch einmal.', true, kLage);
                    karte.hidden = false;
                } else if (b.grund === 'unbekannt') {
                    melden('Diesen Link kennen wir nicht. Bitte nutze den Knopf aus der Mail genau so, wie er ist – '
                         + 'oder kündige unten noch einmal.', true, kLage);
                    karte.hidden = false;
                } else {
                    melden('Das hat gerade nicht geklappt. Bitte versuch es gleich noch einmal' + NOTWEG, true, kLage);
                    kKnopf.disabled = false;
                    kKnopf.textContent = 'Kündigung bestätigen';
                    return;
                }
                kKnopf.hidden = true;
            }).catch(function () {
                melden('Wir konnten dich gerade nicht erreichen. Bitte versuch es gleich noch einmal' + NOTWEG, true, kLage);
                kKnopf.disabled = false;
                kKnopf.textContent = 'Kündigung bestätigen';
            });
        });
    }

    /* ---------- Rätsel (meist unsichtbar) ---------- */

    var kiste = window.WSCaptcha ? WSCaptcha.anhaengen(feld('k-raetsel')) : null;

    /* ---------- Grund nur bei ausserordentlicher Kündigung ---------- */

    var grundBlock = document.getElementById('k-grund-block');

    function grundPruefen() {
        var art = form.querySelector('input[name="art"]:checked');
        var ausser = art && art.value === 'ausserordentlich';
        if (grundBlock) grundBlock.hidden = !ausser;
    }

    form.querySelectorAll('input[name="art"]').forEach(function (r) {
        r.addEventListener('change', grundPruefen);
    });
    grundPruefen();

    /* ---------- Adresse vorbelegen ----------
       kuendigen?mail=… (aus dem Profil) oder - wenn in diesem Browser
       jemand angemeldet ist - dessen Adresse. */

    try {
        var vor = new URLSearchParams(window.location.search).get('mail');
        var an  = WSFormular.anmeldung();
        if (!vor && an && an.email) vor = an.email;
        if (vor && feld('k-email') && !feld('k-email').value) {
            feld('k-email').value = vor;
        }
    } catch (e) { /* alte Browser: dann eben von Hand */ }

    /* ---------- Absenden ---------- */

    function text(id) {
        var e = feld(id);
        return e ? e.value.trim() : '';
    }

    function zeile(begriff, wert) {
        if (!wert) return;
        var d = document.createElement('div');
        var dt = document.createElement('dt');
        var dd = document.createElement('dd');
        dt.textContent = begriff;
        dd.textContent = wert;          //  textContent, nicht innerHTML:
        d.appendChild(dt);              //  hier landet, was der Nutzer
        d.appendChild(dd);              //  selbst getippt hat.
        liste.appendChild(d);
    }

    function quittungZeigen(antwort, eingabe) {
        if (!quittung || !liste) return;
        liste.innerHTML = '';

        zeile('Aktenzeichen', antwort.zeichen);
        zeile('Eingegangen am', antwort.eingegangen + ' Uhr');
        zeile('Vertrag', eingabe.vertrag || 'Werkstudia Pro');
        zeile('E-Mail-Adresse', eingabe.email);
        if (eingabe.name)  zeile('Name', eingabe.name);
        zeile('Art', eingabe.art === 'ausserordentlich'
                     ? 'Außerordentliche Kündigung'
                     : 'Ordentliche Kündigung');
        if (eingabe.grund) zeile('Grund', eingabe.grund);
        if (eingabe.zum) {
            var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(eingabe.zum);
            zeile('Kündigung zum', m ? m[3] + '.' + m[2] + '.' + m[1] : eingabe.zum);
        }
        /*  Ob zu der Adresse ein Abo besteht und wann es endet, zeigt
            die Seite nicht an - sonst koennte jeder fremde Adressen
            ausprobieren. Beides steht in der Bestaetigungsmail.  */
        if (hinweis) {
            var t = 'Deine Kündigung ist eingegangen; Datum und Uhrzeit sind festgehalten. '
                + 'Die Bestätigung schicken wir dir gerade an ' + eingabe.email + '. ';
            if (antwort.angemeldet) {
                t += 'Du bist angemeldet – die Kündigung ist damit wirksam. ';
            } else if (antwort.klick_moeglich) {
                t += 'Wichtig: Besteht zu dieser Adresse ein Abo, findest du in der Mail einen Knopf '
                   + '„Kündigung bestätigen“. Erst damit wird die Kündigung wirksam – so kann niemand '
                   + 'Fremdes deinen Vertrag kündigen. ';
            }
            t += 'Bis zum Vertragsende bleibt dein Zugang vollständig nutzbar; danach wird dein Konto '
               + 'auf Free umgestellt – Bewerbungen, Lebenslauf und Anschreiben bleiben erhalten. '
               + 'Kommt keine Mail an oder hast du dich mit einer anderen Adresse angemeldet, kündige '
               + 'zusätzlich mit dieser.';
            hinweis.textContent = t;
        }

        karte.hidden = true;
        quittung.hidden = false;
        quittung.setAttribute('tabindex', '-1');
        quittung.focus();
        quittung.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function zurueck() {
        knopf.disabled = false;
        knopf.textContent = 'Jetzt kündigen';
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        var mail = feld('k-email');
        if (!mail || !mail.value.trim() || mail.value.indexOf('@') < 1) {
            if (mail) { mail.setAttribute('aria-invalid', 'true'); mail.focus(); }
            melden('Bitte trag die E-Mail-Adresse ein, mit der du angemeldet bist.', true);
            return;
        }
        mail.removeAttribute('aria-invalid');

        var art = form.querySelector('input[name="art"]:checked');
        var eingabe = {
            aktion:  'kuendigen',
            email:   mail.value.trim(),
            name:    text('k-name'),
            art:     art ? art.value : 'ordentlich',
            grund:   grundBlock && !grundBlock.hidden ? text('k-grund') : '',
            zum:     text('k-zum'),
            vertrag: text('k-vertrag') || 'Werkstudia Pro'
        };

        knopf.disabled = true;
        knopf.textContent = 'Wird eingereicht …';
        melden('');

        WSFormular.senden(Object.assign({}, eingabe), kiste).then(function (a) {
            var antwort = a.body || {};
            if (!antwort.ok) {
                var grund = antwort.grund;
                if (grund === 'adresse') {
                    melden('Diese E-Mail-Adresse sieht nicht vollständig aus. '
                         + 'Bitte prüf sie noch einmal.', true);
                } else if (grund === 'zu_oft') {
                    melden('Für diese Adresse liegen uns heute schon mehrere Kündigungen vor. '
                         + 'Die erste zählt – du musst nichts weiter tun. Bei Fragen: '
                         + 'kontakt@werkstudia.de', true);
                } else if (grund === 'raetsel') {
                    melden('Die Sicherheitsprüfung hat nicht geklappt. Bitte lade die Seite neu und '
                         + 'versuch es noch einmal' + NOTWEG, true);
                } else if (grund === 'andrang') {
                    melden('Gerade kommen ungewöhnlich viele Anfragen an. Bitte versuch es in ein paar '
                         + 'Minuten noch einmal' + NOTWEG, true);
                } else {
                    melden('Das hat gerade nicht geklappt. Bitte versuch es gleich noch '
                         + 'einmal' + NOTWEG, true);
                }
                zurueck();
                return;
            }
            quittungZeigen(antwort, eingabe);
        }).catch(function () {
            melden('Wir konnten die Kündigung gerade nicht entgegennehmen. '
                 + 'Bitte versuch es gleich noch einmal' + NOTWEG, true);
            zurueck();
        });
    });

})();
