/* ============================================================
   Werkstudia · Prüfungsphase planen (Free, seit 05.11.2026)
   ------------------------------------------------------------
   Vorbild: Prompt "Exam Revision Timetable Planner" (prompts.chat,
   frei nutzbar) - aus den Prüfungsterminen einen Plan machen. Für
   Werkstudenten zählt dabei nicht der Lernplan pro Fach, sondern die
   Frage: Ab wann arbeite ich weniger, und wie sage ich es meinem
   Arbeitgeber?

   Eingabe: Prüfungen (Datum, Fach freiwillig), Lernzeit vor der
   ersten Prüfung, Stunden in der Lernzeit.
   Ausgabe: Wochenband (ein Block = 2 Stunden), fertige Nachricht an
   den Arbeitgeber, Kalenderdatei, Sprung zur Prüfungsphase-Pause.

   Ohne Datenbank und ohne KI: Der Plan bleibt nur in diesem Browser
   (localStorage 'ws-pruefplan'). Ort: Profil, #ws-pruefplan.
   ============================================================ */

(function () {

    var SPEICHER = 'ws-pruefplan';
    var box = document.getElementById('ws-pruefplan');
    if (!box) return;

    function t(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    /* ---------- Stand ---------- */

    function normalStunden() {
        var f = document.querySelector('[name="stunden_pro_woche"]');
        var n = f ? parseInt(f.value, 10) : NaN;
        return n > 0 && n <= 40 ? n : 20;
    }

    function lesen() {
        try {
            var s = JSON.parse(window.localStorage.getItem(SPEICHER) || 'null');
            if (s && Array.isArray(s.pruefungen)) return s;
        } catch (e) { /* ohne Speicher beginnt der Plan leer */ }
        return null;
    }
    function schreiben() {
        try { window.localStorage.setItem(SPEICHER, JSON.stringify(plan)); }
        catch (e) { /* ohne Speicher geht der Plan beim Schliessen verloren - kein Fehler */ }
    }

    var plan = lesen() || { pruefungen: [{ datum: '', fach: '' }], wochen: 3, lern: null, anrede: 'sie' };
    if (!plan.pruefungen.length) plan.pruefungen.push({ datum: '', fach: '' });

    /* ---------- Datum ---------- */

    function tag(iso) { return new Date(iso + 'T12:00:00'); }
    function iso(d) {
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function plus(isoTag, n) { var d = tag(isoTag); d.setDate(d.getDate() + n); return iso(d); }
    function montag(isoTag) { var d = tag(isoTag); var w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return iso(d); }
    function kurz(isoTag) { var d = tag(isoTag); return d.getDate() + '.' + (d.getMonth() + 1) + '.'; }
    function lang(isoTag) {
        return tag(isoTag).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' });
    }
    function kw(isoTag) {
        var d = tag(isoTag);
        d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7);
        var j = new Date(d.getFullYear(), 0, 4);
        return 1 + Math.round(((d - j) / 86400000 - 3 + (j.getDay() + 6) % 7) / 7);
    }
    function heute() { return iso(new Date()); }

    /* ---------- Rechnen ---------- */

    function rechnen() {
        var termine = plan.pruefungen.filter(function (p) { return /^\d{4}-\d{2}-\d{2}$/.test(p.datum || ''); })
            .slice().sort(function (a, b) { return a.datum < b.datum ? -1 : 1; });
        if (!termine.length) return null;
        var erste = termine[0].datum, letzte = termine[termine.length - 1].datum;
        var normal = normalStunden();
        var lern = plan.lern == null ? Math.min(normal, Math.max(0, Math.round(normal / 2))) : plan.lern;
        var start = montag(plus(erste, -7 * plan.wochen));
        if (start < montag(heute())) start = montag(heute());
        var wochen = [];
        for (var w = plus(start, -7); w <= plus(montag(letzte), 7); w = plus(w, 7)) {
            var inLernzeit = w >= start && w <= montag(letzte);
            wochen.push({
                montag: w,
                stunden: inLernzeit ? lern : normal,
                lern: inLernzeit,
                pruefungen: termine.filter(function (p) { return p.datum >= w && p.datum <= plus(w, 6); }).length
            });
        }
        return { termine: termine, erste: erste, letzte: letzte, start: start, normal: normal, lern: lern,
                 wochen: wochen, lernWochen: wochen.filter(function (x) { return x.lern; }).length };
    }

    function brief(r) {
        var du = plan.anrede === 'du';
        var n = r.termine.length;
        var zahl = n === 1 ? 'eine Prüfung' : n + ' Prüfungen';
        var zeit = r.erste === r.letzte ? 'Am ' + kurz(r.erste) + ' schreibe ich ' + zahl + '.'
            : 'Zwischen dem ' + kurz(r.erste) + ' und dem ' + kurz(r.letzte) + ' schreibe ich ' + zahl + '.';
        var bitte = r.lern === 0
            ? 'würde ich vom ' + kurz(r.start) + ' bis zum ' + kurz(r.letzte) + ' gern eine Pause einlegen'
            : 'würde ich vom ' + kurz(r.start) + ' bis zum ' + kurz(r.letzte) + ' gern ' + r.lern +
              ' statt ' + r.normal + ' Stunden pro Woche arbeiten';
        return (du ? 'Hallo [Name],' : 'Hallo [Frau/Herr Name],') + '\n\n' +
            'meine Prüfungsphase steht an: ' + zeit + ' Damit ich Arbeit und Klausuren gut unter einen Hut bekomme, ' +
            bitte + '. Ab dem ' + kurz(plus(r.letzte, 1)) + ' bin ich wieder wie gewohnt da – in den Semesterferien ' +
            'gern auch mit mehr Stunden, wenn das hilft.\n\n' +
            (du ? 'Passt das für dich? ' : 'Passt das für Sie? ') +
            'Offene Aufgaben übergebe ich vorher gern geordnet.\n\nViele Grüße\n[Dein Name]';
    }

    function ics(r) {
        function d(x) { return x.replace(/-/g, ''); }
        function s(x) { return String(x).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,'); }
        var jetzt = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        var z = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Werkstudia//Pruefungsphase//DE', 'CALSCALE:GREGORIAN',
                 'BEGIN:VEVENT', 'UID:lernzeit-' + d(r.start) + '@werkstudia.de', 'DTSTAMP:' + jetzt,
                 'DTSTART;VALUE=DATE:' + d(r.start), 'DTEND;VALUE=DATE:' + d(plus(r.letzte, 1)),
                 'SUMMARY:' + s('Lernzeit – ' + (r.lern === 0 ? 'Pause im Job' : r.lern + ' Std. pro Woche im Job')),
                 'TRANSP:TRANSPARENT', 'END:VEVENT'];
        r.termine.forEach(function (p, i) {
            z.push('BEGIN:VEVENT', 'UID:pruefung-' + d(p.datum) + '-' + i + '@werkstudia.de', 'DTSTAMP:' + jetzt,
                   'DTSTART;VALUE=DATE:' + d(p.datum), 'DTEND;VALUE=DATE:' + d(plus(p.datum, 1)),
                   'SUMMARY:' + s('Prüfung' + (p.fach ? ': ' + p.fach : '')),
                   'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + s('Prüfung' + (p.fach ? ': ' + p.fach : '')),
                   'TRIGGER:-PT6H', 'END:VALARM', 'END:VEVENT');
        });
        z.push('END:VCALENDAR');
        return z.join('\r\n') + '\r\n';
    }

    /* ---------- Zeichnen ---------- */

    function eingabeHtml() {
        var normal = normalStunden();
        var lern = plan.lern == null ? Math.min(normal, Math.max(0, Math.round(normal / 2))) : plan.lern;
        var stufen = [0, 4, 6, 8, 10, 12, 15, 20].filter(function (n) { return n <= normal; });
        if (stufen.indexOf(lern) < 0) stufen.push(lern);
        stufen.sort(function (a, b) { return a - b; });
        return '<p class="ws-einst-vor">Trag deine Prüfungen ein. Werkstudia zeigt dir, ab wann du lernst und wie viele ' +
                'Stunden du in der Zeit arbeitest – und schreibt die Nachricht an deinen Arbeitgeber vor. ' +
                'Der Plan bleibt nur auf diesem Gerät.</p>' +
            '<div class="ws-pp-liste">' + plan.pruefungen.map(function (p, i) {
                return '<div class="ws-pp-zeile">' +
                    '<label>Prüfung ' + (i + 1) + ' <input type="date" data-pp-datum="' + i + '" min="' + heute() + '" value="' + t(p.datum) + '"></label>' +
                    '<label><span>Fach <span class="ws-freiwillig">freiwillig</span></span>' +
                        '<input type="text" data-pp-fach="' + i + '" maxlength="60" value="' + t(p.fach) + '" placeholder="z. B. Statistik"></label>' +
                    (plan.pruefungen.length > 1
                        ? '<button class="ws-pp-weg" type="button" data-pp-weg="' + i + '" aria-label="Prüfung ' + (i + 1) + ' entfernen">×</button>'
                        : '') +
                    '</div>';
            }).join('') + '</div>' +
            (plan.pruefungen.length < 10
                ? '<button class="ws-btn ws-btn-quiet ws-pp-neu" type="button" data-pp-neu>+ Weitere Prüfung</button>'
                : '') +
            '<div class="ws-pp-wahl">' +
                '<div><p class="ws-pp-frage">Wie lange lernst du vor der ersten Prüfung?</p>' +
                    '<div class="ws-briefchips">' + [2, 3, 4, 6].map(function (w) {
                        return '<button class="ws-briefchip" type="button" data-pp-wochen="' + w + '" aria-pressed="' +
                            (plan.wochen === w ? 'true' : 'false') + '">' + w + ' Wochen</button>';
                    }).join('') + '</div></div>' +
                '<label class="ws-pp-frage">In der Lernzeit arbeite ich' +
                    '<select data-pp-lern>' + stufen.map(function (n) {
                        return '<option value="' + n + '"' + (n === lern ? ' selected' : '') + '>' +
                            (n === 0 ? 'gar nicht (Pause)' : n + ' Stunden pro Woche') + '</option>';
                    }).join('') + '</select>' +
                    '<span class="ws-pp-klein">Sonst ' + normal + ' Stunden – so steht es oben in deinem Profil.</span>' +
                '</label>' +
            '</div>';
    }

    function ergebnisHtml() {
        var r = rechnen();
        if (!r) return '<p class="ws-pp-leer">Sobald du ein Datum einträgst, steht hier dein Plan.</p>';
        var hoch = Math.max(r.normal, 2);
        var band = '<div class="ws-pp-band" role="img" aria-label="' + t('Wochenplan: ' + r.lernWochen +
                ' Wochen mit ' + r.lern + ' statt ' + r.normal + ' Stunden, letzte Prüfung am ' + lang(r.letzte)) + '">' +
            r.wochen.map(function (w) {
                var bloecke = Math.round(w.stunden / 2), alle = Math.ceil(hoch / 2);
                var html = '';
                for (var i = 0; i < alle; i++) {
                    html += '<i class="' + (i < bloecke ? (w.lern ? 'ws-pp-b-lern' : 'ws-pp-b-job') : 'ws-pp-b-frei') + '"></i>';
                }
                return '<div class="ws-pp-woche' + (w.lern ? ' ist-lern' : '') + '">' +
                    '<span class="ws-pp-marke">' + (w.pruefungen ? (w.pruefungen === 1 ? 'Prüfung' : w.pruefungen + ' Prüf.') : '') + '</span>' +
                    '<span class="ws-pp-saeule">' + html + '</span>' +
                    '<span class="ws-pp-kw">KW ' + kw(w.montag) + '</span>' +
                    '<span class="ws-pp-tag">' + kurz(w.montag) + '</span>' +
                    '</div>';
            }).join('') + '</div>' +
            '<div class="ws-pp-legende"><span><i class="ws-pp-b-job"></i>Job wie sonst</span>' +
                '<span><i class="ws-pp-b-lern"></i>Job in der Lernzeit</span><span><i class="ws-pp-b-frei"></i>frei zum Lernen</span>' +
                '<span>Ein Block = 2 Stunden</span></div>';

        var satz = 'Lernzeit von ' + lang(r.start) + ' bis ' + lang(r.letzte) + ': ' + r.lernWochen +
            (r.lernWochen === 1 ? ' Woche' : ' Wochen') + ' mit ' + (r.lern === 0 ? 'Pause im Job' : r.lern + ' statt ' + r.normal + ' Stunden') + '.';

        var pauseDa = !!document.getElementById('ws-pause-datum');
        return '<p class="ws-pp-satz">' + t(satz) + '</p>' + band +
            '<div class="ws-pp-brief">' +
                '<p class="ws-pp-frage">Nachricht an deinen Arbeitgeber</p>' +
                '<div class="ws-briefchips">' +
                    '<button class="ws-briefchip" type="button" data-pp-anrede="sie" aria-pressed="' + (plan.anrede !== 'du' ? 'true' : 'false') + '">Wir siezen uns</button>' +
                    '<button class="ws-briefchip" type="button" data-pp-anrede="du" aria-pressed="' + (plan.anrede === 'du' ? 'true' : 'false') + '">Wir duzen uns</button>' +
                '</div>' +
                '<textarea class="ws-pp-text" rows="9" data-pp-text aria-label="Nachricht an deinen Arbeitgeber">' + t(brief(r)) + '</textarea>' +
                '<p class="ws-pp-klein">Ersetze, was in [eckigen Klammern] steht. Am besten schreibst du zwei, drei Wochen vor der Lernzeit.</p>' +
            '</div>' +
            '<div class="ws-frage-knoepfe ws-pp-knoepfe">' +
                '<button class="ws-btn ws-btn-primary" type="button" data-pp-kopieren>Nachricht kopieren</button>' +
                '<button class="ws-btn ws-btn-quiet" type="button" data-pp-mail>Als Mail öffnen</button>' +
                '<button class="ws-btn ws-btn-quiet" type="button" data-pp-kalender>In den Kalender</button>' +
                (pauseDa ? '<button class="ws-btn ws-btn-quiet" type="button" data-pp-pause title="Bis zur letzten Prüfung keine Stellenmails">Stellenmails pausieren</button>' : '') +
            '</div>';
    }

    function zeichne() {
        box.innerHTML = '<div id="ws-pp-eingabe">' + eingabeHtml() + '</div>' +
            '<div id="ws-pp-ergebnis" aria-live="polite">' + ergebnisHtml() + '</div>';
    }
    function ergebnisNeu() {
        var e = document.getElementById('ws-pp-ergebnis');
        if (e) e.innerHTML = ergebnisHtml();
    }

    /* ---------- Bedienung ---------- */

    box.addEventListener('input', function (ev) {
        var el = ev.target;
        if (el.hasAttribute('data-pp-datum')) plan.pruefungen[+el.getAttribute('data-pp-datum')].datum = el.value;
        else if (el.hasAttribute('data-pp-fach')) plan.pruefungen[+el.getAttribute('data-pp-fach')].fach = el.value.trim();
        else return;
        schreiben();
        ergebnisNeu();
    });

    box.addEventListener('change', function (ev) {
        if (!ev.target.hasAttribute('data-pp-lern')) return;
        plan.lern = parseInt(ev.target.value, 10) || 0;
        schreiben();
        ergebnisNeu();
    });

    box.addEventListener('click', function (ev) {
        var k = ev.target.closest('button');
        if (!k || !box.contains(k)) return;

        if (k.hasAttribute('data-pp-neu')) {
            plan.pruefungen.push({ datum: '', fach: '' });
            schreiben(); zeichne();
            var neu = box.querySelector('[data-pp-datum="' + (plan.pruefungen.length - 1) + '"]');
            if (neu) neu.focus();
        } else if (k.hasAttribute('data-pp-weg')) {
            plan.pruefungen.splice(+k.getAttribute('data-pp-weg'), 1);
            schreiben(); zeichne();
            var erst = box.querySelector('[data-pp-datum="0"]');
            if (erst) erst.focus();
        } else if (k.hasAttribute('data-pp-wochen')) {
            plan.wochen = +k.getAttribute('data-pp-wochen');
            box.querySelectorAll('[data-pp-wochen]').forEach(function (x) {
                x.setAttribute('aria-pressed', x === k ? 'true' : 'false');
            });
            schreiben(); ergebnisNeu();
        } else if (k.hasAttribute('data-pp-anrede')) {
            plan.anrede = k.getAttribute('data-pp-anrede');
            schreiben(); ergebnisNeu();
            var a = box.querySelector('[data-pp-anrede="' + plan.anrede + '"]');
            if (a) a.focus();
        } else if (k.hasAttribute('data-pp-kopieren')) {
            var feld = box.querySelector('[data-pp-text]');
            var text = feld ? feld.value : '';
            var fertig = function () { if (window.WSJobs) WSJobs.flash('Nachricht kopiert'); };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(fertig, function () { if (feld) { feld.select(); document.execCommand('copy'); fertig(); } });
            } else if (feld) { feld.select(); document.execCommand('copy'); fertig(); }
        } else if (k.hasAttribute('data-pp-mail')) {
            var f2 = box.querySelector('[data-pp-text]');
            location.href = 'mailto:?subject=' + encodeURIComponent('Meine Prüfungsphase – Stunden') +
                '&body=' + encodeURIComponent(f2 ? f2.value : '');
        } else if (k.hasAttribute('data-pp-kalender')) {
            var r = rechnen();
            if (!r) return;
            var link = document.createElement('a');
            link.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics(r));
            link.download = 'pruefungsphase.ics';
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            if (window.WSJobs) WSJobs.flash('Kalenderdatei geladen – öffnen, um die Termine einzutragen');
        } else if (k.hasAttribute('data-pp-pause')) {
            //  Die Pause selbst stellt der Kasten darunter ein (pause.js) -
            //  hier nur das Datum vorbereiten; starten muss der Nutzer.
            var r2 = rechnen();
            var datum = document.getElementById('ws-pause-datum');
            if (!r2 || !datum) return;
            var bis = r2.letzte;
            if (datum.max && bis > datum.max) bis = datum.max;
            datum.value = bis;
            datum.dispatchEvent(new Event('change', { bubbles: true }));
            var block = document.getElementById('ws-pause-block');
            if (block) block.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            var start = document.querySelector('#ws-pause [data-pause-sichern]');
            if (start) start.focus({ preventScroll: true });
            if (window.WSJobs) WSJobs.flash(bis === r2.letzte ? 'Datum eingetragen – jetzt nur noch die Pause starten'
                : 'Länger als zehn Wochen geht nicht – Datum auf das Höchste gesetzt');
        }
    });

    zeichne();
    //  Die Stunden aus dem Profil kommen erst nach dem Laden ins Formular.
    setTimeout(function () { if (!box.contains(document.activeElement)) zeichne(); }, 1500);
    var feldStunden = document.querySelector('[name="stunden_pro_woche"]');
    if (feldStunden) feldStunden.addEventListener('change', function () { plan.lern = null; zeichne(); });
})();
