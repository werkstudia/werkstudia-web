/* Werkstudia – Website-Film /film, Fassung 12 (Neubau 14.12.2026)
   Nach Jans Referenzvideo (Produktfilm im Kino-Look): neue Geschichte, neue Stimme (Enceladus),
   keine Mitmach-Stellen. Alles wird in render(T) aus der Abspielzeit der Tonspur berechnet,
   dadurch laufen Bild und Stimme immer zusammen. Ohne Ton läuft eine Uhr.
   Drehbuch: intern/website-film/konzept-kino/drehbuch.md · Wortzeiten: intern/website-film/neubau/zeitplan.json */
(function () {
    'use strict';
    var TON = 'film-ton-12.mp3';   // Stimme + leise Musik, −16 LUFS (intern/website-film/neubau)
    var Z = {"dauer":56.27,"saetze":[{"id":"woche","woerter":[{"w":"Stell","a":0.0,"e":0.22},{"w":"dir","a":0.22,"e":0.38},{"w":"vor:","a":0.38,"e":0.92},{"w":"Montag","a":1.4,"e":1.68},{"w":"um","a":1.68,"e":1.8},{"w":"acht","a":1.8,"e":2.1},{"w":"Vorlesung.","a":2.1,"e":2.82},{"w":"Dienstag","a":3.04,"e":3.38},{"w":"Seminar,","a":3.38,"e":4.02},{"w":"Mittwoch","a":4.32,"e":4.64},{"w":"Lerngruppe.","a":4.64,"e":5.48},{"w":"Und","a":5.76,"e":6.0},{"w":"irgendwo","a":6.0,"e":6.16},{"w":"dazwischen","a":6.16,"e":6.58},{"w":"soll","a":6.58,"e":6.72},{"w":"ein","a":6.72,"e":6.88},{"w":"Job","a":6.88,"e":7.0},{"w":"passen.","a":7.0,"e":7.48}]},{"id":"flut","woerter":[{"w":"Du","a":8.18,"e":8.62},{"w":"suchst.","a":8.62,"e":9.22},{"w":"Hunderte","a":9.38,"e":9.86},{"w":"Anzeigen","a":9.86,"e":10.36},{"w":"aber","a":10.66,"e":10.94},{"w":"keine","a":10.94,"e":11.26},{"w":"sagt","a":11.26,"e":11.6},{"w":"dir,","a":11.6,"e":11.72},{"w":"ob","a":11.78,"e":11.88},{"w":"die","a":11.88,"e":12.06},{"w":"Stunden","a":12.06,"e":12.3},{"w":"in","a":12.3,"e":12.46},{"w":"deine","a":12.46,"e":12.58},{"w":"Woche","a":12.58,"e":12.82},{"w":"passen,","a":12.82,"e":13.32},{"w":"was","a":13.38,"e":13.54},{"w":"du","a":13.54,"e":13.74},{"w":"verdienst","a":13.74,"e":14.14},{"w":"oder","a":14.14,"e":14.4},{"w":"ob","a":14.4,"e":14.56},{"w":"du","a":14.56,"e":14.72},{"w":"in","a":14.72,"e":14.76},{"w":"der","a":14.76,"e":14.98},{"w":"Prüfungsphase","a":14.98,"e":15.54},{"w":"weniger","a":15.54,"e":15.86},{"w":"arbeiten","a":15.86,"e":16.24},{"w":"kannst.","a":16.24,"e":16.52}]},{"id":"chaos","woerter":[{"w":"Also","a":17.35,"e":18.11},{"w":"schreibst","a":18.11,"e":18.45},{"w":"du","a":18.45,"e":18.55},{"w":"Mails,","a":18.55,"e":19.11},{"w":"wartest,","a":19.49,"e":19.89},{"w":"fragst","a":20.11,"e":20.37},{"w":"nach.","a":20.37,"e":20.65},{"w":"Und","a":21.13,"e":21.33},{"w":"verlierst","a":21.33,"e":21.61},{"w":"den","a":21.61,"e":21.71},{"w":"Überblick.","a":21.71,"e":22.05}]},{"id":"wende","woerter":[{"w":"Genau","a":23.16,"e":24.0},{"w":"dafür","a":24.0,"e":24.4},{"w":"ist","a":24.4,"e":24.64},{"w":"Werkstudia","a":24.64,"e":25.3},{"w":"da.","a":25.3,"e":25.44}]},{"id":"suche","woerter":[{"w":"Du","a":26.37,"e":27.01},{"w":"sagst,","a":27.01,"e":27.33},{"w":"was","a":27.37,"e":27.53},{"w":"du","a":27.53,"e":27.79},{"w":"studierst,","a":27.79,"e":28.27},{"w":"wo","a":28.43,"e":28.51},{"w":"du","a":28.51,"e":28.75},{"w":"wohnst","a":28.75,"e":29.15},{"w":"und","a":29.15,"e":29.39},{"w":"wie","a":29.39,"e":29.55},{"w":"viele","a":29.55,"e":29.71},{"w":"Stunden","a":29.71,"e":29.95},{"w":"du","a":29.95,"e":30.11},{"w":"hast.","a":30.11,"e":30.41},{"w":"Werkstudia","a":30.95,"e":31.43},{"w":"prüft","a":31.43,"e":31.73},{"w":"die","a":31.73,"e":31.95},{"w":"Stellen","a":31.95,"e":32.13},{"w":"gegen","a":32.13,"e":32.39},{"w":"deine","a":32.39,"e":32.57},{"w":"Woche","a":32.57,"e":32.87},{"w":"und","a":33.29,"e":33.45},{"w":"zeigt","a":33.45,"e":33.65},{"w":"dir","a":33.65,"e":33.85},{"w":"die,","a":33.85,"e":34.15},{"w":"die","a":34.17,"e":34.35},{"w":"wirklich","a":34.35,"e":34.71},{"w":"passen.","a":34.71,"e":35.13}]},{"id":"blick","woerter":[{"w":"Jede","a":35.69,"e":36.39},{"w":"Anzeige","a":36.39,"e":36.81},{"w":"auf","a":36.81,"e":36.97},{"w":"einen","a":36.97,"e":37.21},{"w":"Blick.","a":37.21,"e":37.49},{"w":"Was","a":37.83,"e":38.05},{"w":"fehlt,","a":38.05,"e":38.37},{"w":"fragst","a":38.61,"e":38.79},{"w":"du","a":38.79,"e":38.91},{"w":"gezielt","a":38.91,"e":39.25},{"w":"nach.","a":39.25,"e":39.47}]},{"id":"bewerben","woerter":[{"w":"Und","a":40.26,"e":41.18},{"w":"deine","a":41.18,"e":41.36},{"w":"Bewerbungen","a":41.36,"e":41.88},{"w":"liegen","a":41.88,"e":42.12},{"w":"an","a":42.12,"e":42.46},{"w":"einem","a":42.46,"e":42.64},{"w":"Ort,","a":42.64,"e":43.04},{"w":"mit","a":43.32,"e":43.42},{"w":"dem","a":43.42,"e":43.6},{"w":"nächsten","a":43.6,"e":43.9},{"w":"Schritt.","a":43.9,"e":44.14}]},{"id":"claim","woerter":[{"w":"Du","a":45.18,"e":45.7},{"w":"suchst.","a":45.7,"e":46.22},{"w":"Werkstudia","a":46.62,"e":47.26},{"w":"macht","a":47.26,"e":47.48},{"w":"den","a":47.48,"e":47.64},{"w":"Rest.","a":47.64,"e":47.82}]},{"id":"start","woerter":[{"w":"Start","a":48.87,"e":49.43},{"w":"ist","a":49.43,"e":49.75},{"w":"am","a":49.75,"e":50.01},{"w":"ersten","a":50.01,"e":50.33},{"w":"Februar,","a":50.33,"e":50.93},{"w":"kostenlos.","a":51.13,"e":51.77},{"w":"Trag","a":52.01,"e":52.23},{"w":"dich","a":52.23,"e":52.35},{"w":"jetzt","a":52.35,"e":52.59},{"w":"in","a":52.59,"e":52.71},{"w":"die","a":52.71,"e":52.81},{"w":"Warteliste","a":52.81,"e":53.23},{"w":"ein","a":53.23,"e":53.49},{"w":"dann","a":53.93,"e":54.07},{"w":"bist","a":54.07,"e":54.23},{"w":"du","a":54.23,"e":54.35},{"w":"schon","a":54.35,"e":54.47},{"w":"ab","a":54.47,"e":54.59},{"w":"dem","a":54.59,"e":54.71},{"w":"fünfundzwanzigsten","a":54.71,"e":55.41},{"w":"Januar","a":55.41,"e":55.73},{"w":"dabei.","a":55.73,"e":55.87}]}]};
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var rahmen = $('#k-rahmen'), B = $('#k-buehne'), Q = true;

    /* ---------------- Zeit-Helfer ---------------- */
    var SATZ = {};
    Z.saetze.forEach(function (s) { SATZ[s.id] = s; });
    function A(id) { return SATZ[id].woerter[0].a; }
    function E(id) { var w = SATZ[id].woerter; return w[w.length - 1].e; }
    function W(id, wort, n) {
        var ws = SATZ[id].woerter, k = 0;
        for (var i = 0; i < ws.length; i++) if (ws[i].w.replace(/[^\wäöüÄÖÜß]/g, '') === wort && k++ === (n || 0)) return ws[i].a;
        throw new Error('Wort fehlt: ' + id + '/' + wort);
    }
    var ENDE = Z.dauer + 0.5;
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function p(T, a, d) { return cl((T - a) / d); }
    function io(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function ao(x) { return 1 - Math.pow(1 - x, 3); }
    function mx(a, b, x) { return a + (b - a) * x; }

    /* ---------------- Schreiben (nur bei Änderung) ---------------- */
    var stand = new Map();
    function r1(v) { return Math.round((v || 0) * 10) / 10; }
    function st(el, q) {
        var o = q.o === undefined ? 1 : q.o, key;
        //  Freie Bauteile (.m, Zeiger, Flieger) werden versteckt; Teile in einem Bauteil nur durchsichtig,
        //  sonst würde ihr „visible“ das Verstecken des Eltern-Bauteils aufheben.
        var frei = el.classList.contains('m') || el === zeiger || el.parentNode === flieger;
        if (o <= 0.004) {
            if (stand.get(el) !== 'weg') { if (frei) el.style.visibility = 'hidden'; else el.style.opacity = '0'; stand.set(el, 'weg'); }
            return;
        }
        var b = ruhig ? 0 : (q.b || 0), rx = ruhig ? 0 : q.rx, ry = ruhig ? 0 : q.ry, rz = ruhig ? 0 : q.rz, z = ruhig ? 0 : q.z;
        var tr = (el.classList.contains('m') ? 'translate(-50%,-50%) ' : '') +
            'translate3d(' + r1(q.x) + 'px,' + r1(q.y) + 'px,' + r1(z) + 'px)' +
            (rx ? ' rotateX(' + r1(rx) + 'deg)' : '') + (ry ? ' rotateY(' + r1(ry) + 'deg)' : '') + (rz ? ' rotateZ(' + r1(rz) + 'deg)' : '') +
            (q.s !== undefined && q.s !== 1 ? ' scale(' + (Math.round(q.s * 1000) / 1000) + ')' : '');
        var f = b > 0.4 ? 'blur(' + (Math.round(b * 2) / 2) + 'px)' : 'none';
        key = tr + '|' + o.toFixed(3) + '|' + f + '|' + (q.ls === undefined ? '' : q.ls.toFixed(3));
        if (stand.get(el) === key) return;
        stand.set(el, key);
        if (frei) el.style.visibility = 'visible';
        el.style.transform = tr; el.style.opacity = o.toFixed(3); el.style.filter = f;
        if (q.ls !== undefined) el.style.letterSpacing = q.ls.toFixed(3) + 'em';
    }
    function txt(el, t) { if (stand.get(el) !== 't' + t) { stand.set(el, 't' + t); el.textContent = t; } }
    function htm(el, t) { if (stand.get(el) !== 'h' + t) { stand.set(el, 'h' + t); el.innerHTML = t; } }
    function kl(el, c, an) { if (el.classList.contains(c) !== !!an) el.classList.toggle(c, !!an); }
    function stil(el, k, v) { var s = k + ':' + v; if (stand.get(el) !== s) { stand.set(el, s); el.style.setProperty(k, v); } }
    //  Auftauchen aus Unschärfe und Tiefe, später wieder weg
    function huelle(T, t0, t1, d0, d1) { return { e: ao(p(T, t0, d0 || 0.6)), a: io(p(T, t1, d1 || 0.5)) }; }
    function zahl(n) { return Math.round(n).toLocaleString('de-DE'); }
    function tippen(text, T, t0, t1) { var n = Math.round(text.length * p(T, t0, t1 - t0)); return text.slice(0, n); }

    /* ---------------- Lage eines Bauteils auf der Bühne ----------------
       Summiert die Abstände bis zum bewegten Wurzel-Element (.m) und rechnet mit dessen Lage und Größe um. */
    function ort(el, wurzel, wx, wy, s) {
        var x = el.offsetWidth / 2, y = el.offsetHeight / 2, n = el;
        while (n && n !== wurzel) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
        return { x: wx + (x - wurzel.offsetWidth / 2) * s, y: wy + (y - wurzel.offsetHeight / 2) * s };
    }

    /* ---------------- Bauteile anlegen ---------------- */
    var woche = $('#woche'), raster = $('#woche-raster');
    var TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr'], tagEl = [];
    TAGE.forEach(function (t) { var d = document.createElement('div'); d.className = 'k-tag'; d.innerHTML = '<b>' + t + '</b>'; raster.appendChild(d); tagEl.push(d); });
    $$('.k-uhr span', raster).forEach(function (s, i) { s.style.top = (i * 20) + '%'; });
    function lage(el, von, bis) { el.style.top = ((von - 8) * 10) + '%'; el.style.height = ((bis - von) * 10) + '%'; }
    var BLOECKE = [
        [0, 8, 10, 'Vorlesung', 'Statistik', ['woche', 'Montag']],
        [1, 10, 12, 'Seminar', 'Wirtschaftsrecht', ['woche', 'Dienstag']],
        [2, 14, 16, 'Lerngruppe', 'Raum 2.14', ['woche', 'Mittwoch']],
        [2, 8, 10, 'Vorlesung', 'Programmieren', 5.0], [0, 12, 14, 'Übung', '', 5.15], [3, 8, 11, 'Vorlesung', 'Datenbanken', 5.3], [4, 10, 12, 'Tutorium', '', 5.45]
    ].map(function (b) {
        var el = document.createElement('div'); el.className = 'k-block'; el.innerHTML = b[3] + (b[4] ? '<small>' + b[4] + '</small>' : '');
        lage(el, b[1], b[2]); tagEl[b[0]].appendChild(el);
        return { el: el, t: typeof b[5] === 'number' ? b[5] : W(b[5][0], b[5][1]) };
    });
    var LUECKEN = [[1, 13, 18], [3, 12, 18], [4, 13, 18]].map(function (l) {
        var el = document.createElement('div'); el.className = 'k-luecke'; lage(el, l[1], l[2]); tagEl[l[0]].appendChild(el); return el;
    });
    var job = document.createElement('div'); job.className = 'k-job'; job.textContent = 'Job?'; lage(job, 13, 17); tagEl[3].appendChild(job);

    var flut = $('#flut'), MINI = [];
    var TITEL = ['Werkstudent Vertrieb', 'Werkstudent Marketing', 'Werkstudent IT-Support', 'Werkstudent Personal', 'Werkstudent Einkauf', 'Werkstudent Logistik', 'Werkstudent Finanzen', 'Werkstudent Social Media', 'Werkstudent Qualität', 'Werkstudent Data Science', 'Werkstudent Projektassistenz', 'Werkstudent Recht', 'Werkstudent Kundenservice', 'Werkstudent Softwaretest', 'Werkstudent Buchhaltung', 'Werkstudent Online-Shop'];
    var ORTE = ['Köln', 'Berlin', 'Hamburg', 'München', 'Leipzig', 'Frankfurt', 'Stuttgart', 'Düsseldorf'];
    function zufall(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
    TITEL.forEach(function (t, i) {
        var el = document.createElement('div'); el.className = 'm k-glas k-mini';
        el.innerHTML = '<div class="k-fenster-leiste"><i></i><i></i><i></i></div><h4>' + t + '</h4><p class="k-firma">Beispielfirma · ' + ORTE[i % ORTE.length] + '</p><div class="k-text-grau"><i></i><i></i><i></i></div>';
        flut.appendChild(el);
        MINI.push({ el: el, u: zufall(i + 1), v: zufall(i + 40), w: zufall(i + 80), r: zufall(i + 120) });
    });

    var stapel = $('#stapel'), STAPEL = [];
    [['Gesendet · Vertrieb', ''], ['Keine Antwort · Tag 9', 'k-grau'], ['Gesendet · Marketing', ''], ['Absage · Controlling', 'k-rot'],
     ['Nachfrage · IT-Support', ''], ['Keine Antwort · Tag 14', 'k-grau'], ['Gesendet · Einkauf', ''], ['Frist verpasst?', 'k-rot']].forEach(function (m, i) {
        var el = document.createElement('div'); el.className = 'm k-glas k-meldung ' + m[1];
        el.innerHTML = '<i class="k-haken"></i><span>' + m[0] + '</span>'; stapel.appendChild(el);
        STAPEL.push({ el: el, u: zufall(i + 200), v: zufall(i + 230), r: zufall(i + 260) });
    });

    var TREFFER = [
        ['Werkstudent Datenanalyse', 'Beispiel Logistik GmbH · Köln', '16 h/Woche', [[0, 0, 20], [1, 60, 100], [2, 0, 20], [3, 0, 30], [4, 20, 40]], [[1, 0, 50], [3, 50, 90]]],
        ['Werkstudent Wirtschaftsinformatik', 'Beispiel Versicherung AG · Köln', '14 h/Woche', [[0, 0, 20], [1, 20, 40], [2, 60, 80], [3, 0, 30]], [[1, 50, 90], [4, 20, 70]]],
        ['Werkstudent IT-Projekte', 'Beispiel Stadtwerke · Köln', '12 h/Woche', [[0, 0, 20], [2, 0, 20], [3, 0, 30], [4, 20, 40]], [[2, 30, 70], [4, 50, 90]]]
    ];
    TREFFER.forEach(function (t, i) {
        var el = $('#treffer-' + (i + 1)), tage = ['', '', '', '', ''];
        t[3].forEach(function (b) { tage[b[0]] += '<b style="top:' + b[1] + '%;height:' + (b[2] - b[1]) + '%"></b>'; });
        t[4].forEach(function (b) { tage[b[0]] += '<u style="top:' + b[1] + '%;height:' + (b[2] - b[1]) + '%"></u>'; });
        el.innerHTML = '<h4>' + t[0] + '</h4><p class="k-firma">' + t[1] + '</p><div class="k-t-woche">' + tage.map(function (x) { return '<i>' + x + '</i>'; }).join('') +
            '</div><div class="k-t-fuss"><span>' + t[2] + '</span><em class="k-passt">passt in deine Woche</em></div>';
    });
    var stadt = $('#stadt');
    (function () {
        var h = '';
        for (var i = 0; i < 34; i++) {
            var w = 50 + zufall(i + 300) * 110, x = i * 72 - 20, hh = 120 + zufall(i + 330) * 280;
            h += '<b style="left:' + x + 'px;width:' + w + 'px;height:' + hh + 'px"></b>';
            for (var k = 0; k < 7; k++) if (zufall(i * 9 + k) > 0.45) h += '<i style="left:' + (x + 8 + zufall(i * 13 + k) * (w - 16)) + 'px;bottom:' + (10 + zufall(i * 17 + k) * (hh - 30)) + 'px"></i>';
        }
        stadt.innerHTML = h;
    })();

    /* ---------------- Seidenlicht ----------------
       Haarfeine silberne Linien wie Stoff. Bei Start, Wende und Schluss rahmen sie die Mitte als Bögen,
       sonst fließen sie ruhig unten durchs Bild. Höchstens 20 Bilder/s. */
    var seide = $('#k-seide'), sc = seide.getContext ? seide.getContext('2d') : null, sW = 0, sH = 0, seideStand = '';
    function seideMass() { if (!sc) return; sW = rahmen.clientWidth; sH = rahmen.clientHeight; seide.width = sW; seide.height = sH; seideStand = ''; }
    function boegen(T) {
        return 1 - io(p(T, 0.8, 1.2)) + io(p(T, 22.9, 0.8)) - io(p(T, 25.9, 1.0)) + io(p(T, 44.9, 1.1));
    }
    function seideMalen(T) {
        if (!sc) return;
        var r = cl(boegen(T)), zeit = ruhig ? 4 : T;
        var key = r.toFixed(2) + '|' + (Math.round(zeit * 20) / 20).toFixed(2) + '|' + sW + 'x' + sH;
        if (key === seideStand) return;
        seideStand = key;
        var w = sW, h = sH, N = w < 700 ? 26 : 42, cy = h * 0.47;
        sc.clearRect(0, 0, w, h);
        for (var i = 0; i < N; i++) {
            var kk = i / N, a = (0.06 + 0.32 * Math.pow(Math.sin(kk * Math.PI), 3)) * (0.5 + 0.5 * r);
            var g = sc.createLinearGradient(0, 0, w, 0);
            g.addColorStop(0, 'rgba(226,233,242,' + (a * 0.12) + ')'); g.addColorStop(0.35, 'rgba(226,233,242,' + a + ')');
            g.addColorStop(0.7, 'rgba(226,233,242,' + (a * 0.7) + ')'); g.addColorStop(1, 'rgba(226,233,242,' + (a * 0.12) + ')');
            sc.strokeStyle = g; sc.lineWidth = 0.9;
            var oben = i % 2 === 0, Am = Math.min(h, w * 0.75) * (0.30 + 0.16 * kk);
            sc.beginPath();
            for (var x = -20; x <= w + 20; x += 14) {
                var u = x / w, v = 2 * u - 1;
                var bogen = cy + (oben ? -1 : 1) * (Am * Math.pow(Math.max(0, 1 - v * v), 0.7) * 0.62 + h * 0.05);
                var welle = h * (0.72 + 0.16 * kk) - h * 0.28 * Math.pow(u, 1.6);
                var y = bogen * r + welle * (1 - r) + Math.sin(u * 3.1 + zeit * 0.45 + kk * 2.2) * h * (0.02 + 0.05 * (1 - r)) + Math.sin(u * 7.3 - zeit * 0.3 + kk * 5.1) * h * 0.015 * (1 - kk);
                if (x === -20) sc.moveTo(x, y); else sc.lineTo(x, y);
            }
            sc.stroke();
        }
    }
    var blitz = $('#k-blitz');
    function blitzen(T) {
        var o = 0, pos = 0;
        [0.15, 22.95].forEach(function (t0) { var x = p(T, t0, 0.8); if (x > 0 && x < 1) { o = Math.sin(x * Math.PI) * 0.9; pos = 100 - x * 100; } });
        if (ruhig) o = 0;
        stil(blitz, 'opacity', o.toFixed(3)); stil(blitz, 'background-position', pos.toFixed(1) + '% 0');
    }

    /* ---------------- Drehbuch ---------------- */
    var D = {};   // Zeiten und Lagen, die vom Format abhängen (einpassen → drehbuch)
    var zeiger = $('#zeiger'), zRing = $('i', zeiger), meldung = $('#meldung'), meldungText = $('#meldung-text');
    function drehbuch() {
        D.t = {
            flutZahl: W('flut', 'Hunderte'), stunden: W('flut', 'Stunden'), lohn: W('flut', 'verdienst'), pruef: W('flut', 'Prüfungsphase'),
            mail: A('chaos'), wartest: W('chaos', 'wartest'), fragst: W('chaos', 'fragst'), verlierst: W('chaos', 'verlierst'),
            wende: A('wende'), studierst: W('suche', 'studierst'), wohnst: W('suche', 'wohnst'), std: W('suche', 'Stunden'),
            prueft: W('suche', 'prüft'), zeigt: W('suche', 'zeigt'), passen: W('suche', 'passen'),
            blick: A('blick'), fehlt: W('blick', 'fehlt'), fragstB: W('blick', 'fragst'),
            bew: A('bewerben'), schritt: W('bewerben', 'nächsten'), claim: A('claim'), claim2: W('claim', 'Werkstudia'),
            start: A('start'), gratis: W('start', 'kostenlos'), einlass: W('start', 'fünfundzwanzigsten')
        };
        D.raumS0 = Q ? 0.7 : 0.78; D.raumS1 = Q ? 1.12 : 0.95; D.raumY = Q ? -125 : -75;
        //  Zeiger-Wege: [Zeit, x, y, Klick]
        var t = D.t, raumS = D.raumS1;
        var send = ort($('#mail-senden'), $('#mail'), 0, Q ? -10 : -80, 1);
        var karte = Q ? { x: -500, y: 180 } : { x: 0, y: -90 };
        var dj = $('#dialog-ja'), dlg = $('#dialog'), schirm = $('#schirm'), raum = $('#raum');
        var dOff = ort(dj, raum, 0, 0, 1);
        //  Der Dialog ist mit translate(-50%,-50%) zentriert: Abstand zur Schirm-Mitte nachrechnen
        var dx = dOff.x - dlg.offsetWidth / 2, dy = dOff.y - dlg.offsetHeight / 2;
        var ja = { x: dx * raumS, y: (dy - D.raumY) * raumS };
        D.zeiger = [
            [t.wartest - 0.75, send.x + 260, send.y + 200, 0], [t.wartest - 0.3, send.x + 6, send.y + 6, 1], [t.wartest + 0.1, send.x + 30, send.y + 40, 0],
            [], [t.blick - 0.9, karte.x + 420, karte.y + 260, 0], [t.blick - 0.45, karte.x + 10, karte.y - 20, 1], [t.blick + 0.4, 10, (Q ? -40 : -100) - 20, 2],
            [], [t.bew + 1.15, ja.x + 240, ja.y + 220, 0], [t.bew + 1.6, ja.x + 4, ja.y + 6, 1], [t.bew + 2.0, ja.x + 40, ja.y + 60, 0]
        ];
    }
    function zeigerRender(T) {
        var Zw = D.zeiger, seg = null;
        for (var i = 0; i < Zw.length - 1; i++) {
            if (!Zw[i].length || !Zw[i + 1].length) continue;
            var a = Zw[i], b = Zw[i + 1];
            var anfang = !Zw[i - 1] || !Zw[i - 1].length, ende = !Zw[i + 2] || !Zw[i + 2].length;
            if (T >= a[0] - (anfang ? 0.25 : 0) && T <= b[0] + (ende ? 0.25 : 0)) { seg = [a, b, anfang, ende]; break; }
        }
        if (!seg) { st(zeiger, { o: 0 }); return; }
        var a0 = seg[0], b0 = seg[1], x = io(p(T, a0[0], b0[0] - a0[0]));
        var o = (seg[2] ? p(T, a0[0] - 0.25, 0.25) : 1) * (seg[3] ? 1 - p(T, b0[0], 0.25) : 1);
        var klick = 0;
        [a0, b0].forEach(function (k) { if (k[3] === 1) { var d = T - k[0]; if (d > -0.05 && d < 0.3) klick = Math.max(klick, 1 - Math.abs(d - 0.05) / 0.25); } });
        st(zeiger, { o: o, x: mx(a0[1], b0[1], x) + BW / 2 - 6, y: mx(a0[2], b0[2], x) + BH / 2 - 4, s: 1 - 0.15 * klick });
        stil(zRing, 'opacity', (klick * 0.9).toFixed(2)); stil(zRing, 'transform', 'scale(' + (0.6 + 0.6 * klick).toFixed(2) + ')');
    }
    var MELDUNGEN = [];
    function meldungRender(T) {
        var t = D.t;
        MELDUNGEN = [[t.wartest - 0.1, t.fragst - 0.05, 'Gesendet'], [t.fragst + 0.3, t.verlierst - 0.05, 'Gesendet · Nachfrage'], [t.bew + 1.95, t.schritt - 0.2, 'Beworben · Werkstudent Datenanalyse']];
        var m = null;
        MELDUNGEN.forEach(function (x) { if (T > x[0] - 0.05 && T < x[1] + 0.4) m = x; });
        if (!m) { st(meldung, { o: 0 }); return; }
        txt(meldungText, m[2]);
        var h = huelle(T, m[0], m[1], 0.35, 0.35);
        st(meldung, { o: h.e * (1 - h.a), x: Q ? 470 : 0, y: (Q ? -360 : -640) + (1 - h.e) * -30 - h.a * 20, b: (1 - h.e) * 8, s: 0.94 + 0.06 * h.e });
    }

    /* ---------------- Szenen ---------------- */
    function szeneWoche(T) {
        var e = ao(p(T, 0.3, 1.5)), a = io(p(T, 7.6, 1.1));
        var drift = io(p(T, 1.2, 6.5));
        st(woche, { o: e * (1 - a), x: 0, y: (Q ? 10 : -40), s: Q ? 1.12 : 1, z: mx(-700, 0, e) - 500 * a, rx: mx(30, 9, e) - 4 * drift, ry: mx(-20, -9, e) + 15 * drift, b: (1 - e) * 18 + a * 14 });
        BLOECKE.forEach(function (b) { var x = ao(p(T, b.t, 0.45)); st(b.el, { o: x, x: 0, y: (1 - x) * -14, s: 0.9 + 0.1 * x, b: (1 - x) * 6 }); });
        var lu = W('woche', 'dazwischen');
        LUECKEN.forEach(function (l, i) { var x = ao(p(T, lu - 0.15 + i * 0.12, 0.4)); st(l, { o: x, x: 0, y: 0, b: (1 - x) * 5 }); });
        var j = ao(p(T, W('woche', 'Job'), 0.5));
        st(job, { o: j, x: 0, y: 0, s: 0.85 + 0.15 * j, b: (1 - j) * 8 });
    }
    function szeneFlut(T) {
        var t = D.t, t0 = A('flut'), fokus = io(p(T, t.flutZahl + 1.3, 0.8)), weg = io(p(T, t.mail - 0.7, 0.8));
        var fe = ao(p(T, t0 + 0.1, 0.6));
        st($('#flut-feld'), { o: fe * (1 - weg), x: 0, y: Q ? -350 : -620, b: (1 - fe) * 10 + fokus * 3, s: 0.96 + 0.04 * fe, ls: 0 });
        txt($('#flut-zahl'), zahl(1284 * io(p(T, t.flutZahl, 1.2))) + ' Anzeigen');
        var cz = (T - t0) * 330;
        MINI.forEach(function (m, i) {
            var auf = ao(p(T, t.flutZahl - 0.4 + i * 0.07, 0.5));
            var z = -3300 + m.w * 2600 + cz, x = (m.u - 0.5) * (Q ? 2100 : 1300), y = (m.v - 0.5) * (Q ? 1100 : 1900);
            if (Math.abs(x) < (Q ? 260 : 200) && Math.abs(y) < 200) x += x < 0 ? -320 : 320;
            var nah = cl((z - 150) / 350), fern = cl((-z - 2600) / 600);
            var o = auf * (1 - nah) * (1 - fern) * (1 - 0.6 * fokus) * (1 - weg);
            st(m.el, { o: o, x: x, y: y, z: z, ry: (m.r - 0.5) * 50 - x * 0.012, rx: (m.v - 0.5) * 20, b: Math.min(16, Math.abs(z + 400) / 110) + fokus * 8 });
        });
        var fz = $('#flut-fokus');
        st(fz, { o: fokus * (1 - weg), x: 0, y: Q ? 50 : 10, z: mx(-700, 0, fokus) - weg * 300, rx: mx(18, 5, fokus) + weg * 10, ry: mx(-18, -6, fokus) + io(p(T, t.stunden, 4)) * 8, rz: weg * -6, b: (1 - fokus) * 16 + weg * 12 });
        [t.stunden, t.lohn, t.pruef].forEach(function (tz, i) {
            var zeile = $('[data-z="' + i + '"]', fz), x = ao(p(T, tz, 0.45));
            stil(zeile, '--u', (x * 100).toFixed(1) + '%');
            st($('.k-frage', zeile), { o: ao(p(T, tz + 0.15, 0.4)), x: 0, y: 0, s: 0.7 + 0.3 * ao(p(T, tz + 0.15, 0.4)), b: (1 - ao(p(T, tz + 0.15, 0.4))) * 6 });
        });
    }
    var MAILTEXT = 'Sehr geehrte Damen und Herren,\nwie viele Stunden pro Woche wären möglich – und geht in der Prüfungsphase weniger?';
    function szeneMail(T) {
        var t = D.t, e = ao(p(T, t.mail - 0.2, 0.6)), zur = io(p(T, t.wartest + 0.05, 0.6)), chaos = io(p(T, t.verlierst, 1.4)), weg = io(p(T, t.wende - 0.55, 0.5));
        var mail = $('#mail');
        st(mail, { o: e * (1 - weg), x: Q ? -280 * zur : 0, y: (Q ? -10 : -80) - (Q ? 0 : 330) * zur, z: mx(-500, 0, e) - 260 * zur, rx: mx(14, 3, e), ry: mx(-10, 0, e) + 12 * zur, rz: chaos * 7, b: (1 - e) * 14 + zur * 4 + chaos * 8 });
        var tx = tippen(MAILTEXT, T, t.mail + 0.55, t.wartest - 0.85);
        htm($('#mail-text'), tx.replace(/</g, '') + (T < t.wartest - 0.4 && T > t.mail + 0.3 ? '<i class="k-cursor"></i>' : ''));
        var dr = T - (t.wartest - 0.3);
        st($('#mail-senden'), { o: 1, x: 0, y: 0, s: dr > 0 && dr < 0.25 ? 0.93 : 1 });
        var pe = ao(p(T, t.wartest + 0.1, 0.6));
        st($('#postfach'), { o: pe * (1 - weg), x: Q ? 360 : 0, y: Q ? 30 : 300, z: mx(-400, 0, pe), rx: 4, ry: Q ? -10 : 0, rz: chaos * -5, b: (1 - pe) * 12 + chaos * 7 });
        txt($('#postfach-tag'), 'Tag ' + (1 + Math.floor(13 * cl((T - t.wartest - 0.2) / (t.verlierst + 0.6 - t.wartest)))));
        STAPEL.forEach(function (s, i) {
            var x = ao(p(T, t.verlierst - 0.2 + i * 0.17, 0.45));
            st(s.el, { o: x * (1 - weg), x: (s.u - 0.5) * (Q ? 1100 : 700), y: (s.v - 0.5) * (Q ? 620 : 1100), z: mx(-300, 60 * i, x), rz: (s.r - 0.5) * 30 * x, ry: (s.u - 0.5) * 30, b: (1 - x) * 10 + chaos * 3 * (i % 3) });
        });
    }
    var logo = $('#logo'), unter = $('#unterzeile'), zeileEl = $('#zeile'), marke = $('#chip-marke');
    function zeileLage() { return Q ? { x: 0, y: -170 } : { x: 0, y: -470 }; }
    function szeneWende(T) {
        var t = D.t, lo = io(p(T, t.wende + 0.35, 0.7)) * (1 - io(p(T, t.wende + 2.55, 0.5)));
        st(logo, { o: lo, x: 0, y: Q ? -50 : -80 });
        var u = ao(p(T, t.wende + 0.9, 1.0)), morph = io(p(T, t.wende + 2.6, 0.75));
        var zl = zeileLage(), m = ort(marke, zeileEl, zl.x, zl.y, 1);
        st(unter, { o: u * (1 - p(T, t.wende + 3.15, 0.2)), x: mx(0, m.x, morph), y: mx(Q ? 80 : 100, m.y, morph), s: mx(1, 0.62, morph), b: (1 - u) * 12, ls: mx(0.45, 0.01, u) });
    }
    function szeneSuche(T) {
        var t = D.t, zl = zeileLage();
        var e = ao(p(T, t.wende + 2.7, 0.7)), weg = io(p(T, t.blick - 0.6, 0.6));
        var taste = io(p(T, t.std + 0.95, 0.3)) * (1 - io(p(T, t.prueft - 0.3, 0.3)));
        st(zeileEl, { o: e * (1 - weg), x: zl.x, y: zl.y, z: (1 - e) * -300, rx: (1 - e) * 16, b: (1 - e) * 10 + taste * 8 + weg * 8, s: 1 - 0.04 * weg });
        st(marke, { o: p(T, t.wende + 3.1, 0.25), x: 0, y: 0 });
        var tipp = '', chips = [T >= t.studierst + 0.1, T >= t.wohnst + 0.15, T >= t.std + 0.5];
        if (!chips[0]) tipp = tippen('Wirtschaftsinformatik', T, t.studierst - 0.75, t.studierst);
        else if (!chips[1]) tipp = tippen('Köln', T, t.wohnst - 0.3, t.wohnst);
        else if (!chips[2]) tipp = tippen('bis 16 Stunden pro Woche', T, t.std - 0.3, t.std + 0.4);
        htm($('#zeile-tippen'), tipp + (T > t.wende + 3.2 && T < t.std + 0.9 ? '<i class="k-cursor"></i>' : ''));
        chips.forEach(function (an, i) {
            var c = $('#chip-' + (i + 1)); stil(c, 'display', an ? 'inline-flex' : 'none');
            var x = ao(p(T, [t.studierst + 0.1, t.wohnst + 0.15, t.std + 0.5][i], 0.35));
            st(c, { o: 0.2 + 0.8 * x, x: 0, y: 0, s: 0.85 + 0.15 * x, b: (1 - x) * 5 });
        });
        var dr = T - (t.std + 1.25);
        st($('#zeile-knopf'), { o: 1, x: 0, y: 0, s: dr > 0 && dr < 0.3 ? 0.9 : 1 });
        //  Nahaufnahme: beleuchtete Taste wird gedrückt
        var druck = dr > 0 && dr < 0.22 ? 1 : 0;
        st($('#taste'), { o: taste, x: 0, y: (Q ? 0 : -60) + druck * 12, z: mx(-400, 0, taste), rx: 32 - 6 * taste, ry: -24 + 6 * taste, rz: 4, s: 1 - 0.03 * druck, b: (1 - taste) * 14 });
        //  Arbeit: Schimmer, dann „Geprüft“ mit Zweig
        var stl = { x: 0, y: zl.y + (Q ? 95 : 180) };
        var arbeit = ao(p(T, t.prueft - 0.1, 0.3)) * (1 - p(T, t.zeigt - 0.15, 0.25)), fertig = ao(p(T, t.zeigt - 0.1, 0.35));
        st($('#status'), { o: (arbeit + fertig > 0 ? 1 : 0) * (1 - weg), x: stl.x, y: stl.y, b: weg * 6 });
        var sa = $('#status-arbeit');
        txt(sa, 'Prüft ' + zahl(412 * io(p(T, t.prueft, t.zeigt - t.prueft - 0.2))) + ' Stellen gegen deine Woche …');
        st(sa, { o: arbeit, x: 0, y: 0 }); stil(sa, 'background-position', (100 - ((T * 70) % 140)).toFixed(1) + '% 0');
        txt($('#status-fertig-text'), 'Geprüft · 3 passen');
        st($('#status-fertig'), { o: fertig, x: 0, y: 0, b: (1 - fertig) * 6 });
        txt($('#status-zweig'), '409 passen nicht zu Stunden, Ort oder Studium');
        st($('#status-zweig'), { o: ao(p(T, t.zeigt + 0.15, 0.4)), x: 0, y: 0 });
        //  Treffer: erst unscharf, dann Fokus-Zug
        var scharf = io(p(T, t.zeigt - 0.15, 0.6));
        [1, 2, 3].forEach(function (n, i) {
            var el = $('#treffer-' + n), auf = ao(p(T, t.prueft + 0.1 + i * 0.12, 0.6));
            var x = Q ? (i - 1) * 520 : 0, y = Q ? 180 : -90 + i * 290;
            var drag = n === 1 ? io(p(T, t.blick - 0.4, 0.75)) : 0, mitWeg = n === 1 ? io(p(T, t.blick + 0.1, 0.3)) : weg;
            st(el, { o: auf * (0.45 + 0.55 * scharf) * (1 - mitWeg), x: mx(x, 0, drag), y: mx(y, Q ? -40 : -100, drag), z: (1 - auf) * -300, rx: mx(20, 7, scharf) * (1 - drag), ry: Q ? (i - 1) * -8 * (1 - drag) : 0, s: 1 + drag * 0.25, b: (1 - scharf) * 16 + mitWeg * 6 });
            var pm = ao(p(T, t.zeigt + 0.45 + i * 0.3, 0.3));
            st($('.k-passt', el), { o: pm, x: 0, y: 0, s: 0.7 + 0.3 * pm });
        });
    }
    var blickEl = $('#blick'), marks = $$('#blick-text mark'), kacheln = $$('.k-kachel'), flieger = $('#flieger');
    var FLIEG = marks.map(function (m) { var s = document.createElement('span'); s.textContent = m.textContent; flieger.appendChild(s); return s; });
    function szeneBlick(T) {
        var t = D.t, e = ao(p(T, t.blick + 0.05, 0.55)), weg = io(p(T, t.bew - 0.35, 0.55));
        var platz = io(p(T, t.fragstB - 0.3, 0.6));
        var by = (Q ? -40 : -100) - platz * (Q ? 50 : 70), bs = mx(0.7, 1, e) * (1 - 0.08 * platz);
        st(blickEl, { o: e * (1 - weg), x: 0, y: by, z: weg * 300, rx: mx(10, 3, e) - 3 * platz, ry: mx(-6, -2, e), s: bs, b: (1 - e) * 10 + weg * 10 });
        var lt = $('#blick-text'), lese = p(T, t.blick + 0.65, 1.0);
        st($('#blick-lesen'), { o: lese > 0 && lese < 1 ? 1 : 0, x: 0, y: 70 + lese * (lt.offsetHeight - 70) });
        marks.forEach(function (m, i) {
            var tm = t.blick + 0.85 + i * 0.2;
            kl(m, 'an', T >= tm);
            var f = p(T, tm, 0.45), fl = FLIEG[i], k = kacheln[i];
            if (f > 0 && f < 1 && e > 0.9) {
                var a0 = ort(m, blickEl, 0, by, bs), b0 = ort($('b', k), blickEl, 0, by, bs), x = io(f);
                st(fl, { o: Math.sin(f * Math.PI) * 1.4, x: mx(a0.x, b0.x, x) + BW / 2 - fl.offsetWidth / 2, y: mx(a0.y, b0.y, x) + BH / 2 - fl.offsetHeight / 2 - Math.sin(x * Math.PI) * 60, s: mx(1, 0.9, x) });
            } else st(fl, { o: 0 });
            kl(k, 'voll', T >= tm + 0.4);
        });
        var fe = [t.fehlt, t.fehlt + 0.2];
        [4, 5].forEach(function (n, i) { kl(kacheln[n], 'voll', T >= fe[i]); kl(kacheln[n], 'k-ring', T >= fe[i] && T < t.bew - 0.4); });
        var bsEl = $('#blick-status'), ps = $$('p', bsEl);
        var arbeit = p(T, t.blick + 0.5, 0.2) * (1 - p(T, t.blick + 1.75, 0.2)), fertig = ao(p(T, t.blick + 1.8, 0.35));
        st(ps[0], { o: arbeit, x: 0, y: 0 }); stil(ps[0], 'background-position', (100 - ((T * 70) % 140)).toFixed(1) + '% 0');
        st(ps[1], { o: fertig, x: 0, y: 0, b: (1 - fertig) * 6 });
        var n = ao(p(T, t.fragstB - 0.05, 0.5));
        st($('#nachricht'), { o: n * (1 - weg), x: Q ? 250 : 0, y: (Q ? 300 : 520) + (1 - n) * 40, z: weg * 300, s: 0.94 + 0.06 * n, b: (1 - n) * 8 + weg * 10 });
    }
    var raumEl = $('#raum'), fwand = $('.k-fensterwand'), dlg = $('#dialog');
    function szeneRaum(T) {
        var t = D.t, e = ao(p(T, t.bew - 0.3, 0.6)), rein = io(p(T, t.bew + 0.35, 0.8)), raus = io(p(T, t.claim - 0.75, 0.9)), weg = io(p(T, t.claim - 0.3, 0.6));
        var k = rein * (1 - raus), s = mx(D.raumS0, D.raumS1, k);
        st(raumEl, { o: e * (1 - weg), x: 0, y: -D.raumY * s * k, z: 0, rx: 5 * (1 - k), ry: 12 * (1 - k) * (1 - raus) - 8 * raus, s: s, b: (1 - e) * 10 + weg * 10 });
        stil(fwand, 'filter', ruhig ? 'none' : 'blur(' + (Math.round(k * 8) / 2) + 'px)');
        var dl = ao(p(T, t.bew + 1.0, 0.35)) * (1 - io(p(T, t.bew + 1.75, 0.25)));
        if (dl < 0.01) stil(dlg, 'visibility', 'hidden');
        else { stil(dlg, 'visibility', 'visible'); stil(dlg, 'opacity', dl.toFixed(3)); stil(dlg, 'transform', 'translate(-50%,-50%) scale(' + (0.92 + 0.08 * dl).toFixed(3) + ')'); stil(dlg, 'filter', ruhig ? 'none' : 'blur(' + ((1 - dl) * 6).toFixed(1) + 'px)'); }
        var dj = $('#dialog-ja'), dr = T - (t.bew + 1.6);
        stil(dj, 'transform', dr > 0 && dr < 0.2 ? 'scale(.93)' : 'none');
        var beworben = T >= t.bew + 1.8, stn = $('#st-neu');
        txt(stn, beworben ? 'Beworben' : 'Gemerkt'); kl(stn, 'k-st-b', beworben);
        var ring = T >= t.schritt;
        kl($('#zeile-neu'), 'k-ring', ring); kl($('#nx-neu'), 'k-ring', ring);
    }
    function szeneSchluss(T) {
        var t = D.t, a = ao(p(T, t.claim + 0.25, 0.8)), b = ao(p(T, t.claim2 - 0.1, 0.8)), hoch = io(p(T, t.start - 0.35, 0.8));
        st($('#satz'), { o: a, x: 0, y: mx(0, Q ? -290 : -480, hoch), s: mx(1, Q ? 0.6 : 0.72, hoch), b: 0 });
        st($('#satz-1'), { o: a, x: 0, y: 0, b: (1 - a) * 14, ls: mx(0.35, -0.02, a) });
        st($('#satz-2'), { o: b, x: 0, y: 0, b: (1 - b) * 14, ls: mx(0.3, -0.01, b) });
        var ti = ao(p(T, t.start + 0.1, 0.8));
        st($('#ticket'), { o: ti, x: 0, y: Q ? -20 : -60, z: (1 - ti) * -500, rx: (1 - ti) * 34 + Math.sin(T * 0.8) * 1.5 * ti, ry: Math.sin(T * 0.6) * 3 * ti, b: (1 - ti) * 14 });
        var g = ao(p(T, t.gratis, 0.4));
        st($('#gratis'), { o: g, x: 0, y: 0, s: 0.7 + 0.3 * g });
        var kach = $$('.k-kachel-f');
        kach.forEach(function (k, i) { var f = io(p(T, t.einlass - 0.1 + i * 0.12, 0.6)); stil(k, 'transform', 'rotateX(' + (-180 * f).toFixed(1) + 'deg)'); });
        var f = io(p(T, t.einlass, 0.5));
        st($('.k-ticket-text .k-alt'), { o: 1 - f, x: 0, y: -14 * f, b: f * 6 });
        st($('.k-ticket-text .k-neu'), { o: f, x: 0, y: 14 * (1 - f), b: (1 - f) * 6 });
    }

    /* ---------------- Untertitel ---------------- */
    var UT = [];
    Z.saetze.forEach(function (s) {
        var teil = [];
        s.woerter.forEach(function (w, i) {
            teil.push(w);
            var satzende = /[.,:;?!]$/.test(w.w), lang = teil.length >= 7;
            if (satzende || lang || i === s.woerter.length - 1) {
                var naechstes = s.woerter[i + 1];
                UT.push({ a: teil[0].a - 0.05, e: naechstes ? naechstes.a - 0.02 : w.e + 0.35, t: teil.map(function (x) { return x.w; }).join(' ').replace(/\bersten\b/, '1.').replace(/fünfundzwanzigsten/, '25.').replace(/Anzeigen aber/, 'Anzeigen – aber').replace(/Woche und/, 'Woche – und').replace(/ein dann/, 'ein – dann') });
                teil = [];
            }
        });
    });
    var ut = $('#k-ut');
    function untertitel(T) {
        var u = null;
        for (var i = 0; i < UT.length; i++) if (T >= UT[i].a && T < UT[i].e) u = UT[i];
        txt(ut, u ? u.t : '');
    }

    /* ---------------- Bild ---------------- */
    var ende = $('#k-ende'), BW = 1600, BH = 900;
    function render(T) {
        seideMalen(T); blitzen(T);
        szeneWoche(T); szeneFlut(T); szeneMail(T); szeneWende(T); szeneSuche(T); szeneBlick(T); szeneRaum(T); szeneSchluss(T);
        meldungRender(T); zeigerRender(T); untertitel(T < E('start') - 0.3 || window.innerHeight > 560 ? T : -1);
        var en = ao(p(T, E('start') - 0.6, 0.6));
        stil(ende, 'opacity', en.toFixed(3)); stil(ende, 'visibility', en > 0.01 ? 'visible' : 'hidden'); kl(ende, 'da', en > 0.5);
    }
    function einpassen() {
        var w = rahmen.clientWidth, h = rahmen.clientHeight;
        Q = w / h > 0.95;
        BW = Q ? 1600 : 900; BH = Q ? 900 : 1500;
        kl(B, 'hoch', !Q);
        var s = Math.min(w / BW, h / BH);
        B.style.transform = 'translate(' + (-BW * s / 2).toFixed(1) + 'px,' + (-BH * s / 2).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
        seideMass();
    }

    /* ---------------- Abspielen ---------------- */
    var audio = null, gestartet = false, laeuft = false, fertig = false, uhrStand = 0, uhrStart = 0, raf = 0;
    var bedien = $('#k-bedien'), pauseKnopf = $('#k-pause'), tonKnopf = $('#k-ton'), startEl = $('#k-start'), pausiert = $('#k-pausiert');
    function jetzt() {
        if (audio) return audio.currentTime;
        return laeuft ? uhrStand + (performance.now() - uhrStart) / 1000 : uhrStand;
    }
    function schleife() {
        var T = jetzt();
        render(T);
        if (T >= ENDE && !audio) { laeuft = false; fertigSein(); }
        if (laeuft) raf = requestAnimationFrame(schleife);
    }
    function zeigen() {
        bedien.hidden = !gestartet;
        kl(pauseKnopf, 'k-steht', !laeuft);
        pauseKnopf.setAttribute('aria-label', laeuft ? 'Pause' : 'Weiterspielen');
        pausiert.hidden = laeuft || !gestartet || fertig;
    }
    function abspielen() {
        laeuft = true; fertig = false;
        if (audio) { var pr = audio.play(); if (pr && pr.catch) pr.catch(function () { ohneTon(); }); }
        else uhrStart = performance.now();
        cancelAnimationFrame(raf); raf = requestAnimationFrame(schleife); zeigen();
    }
    function anhalten() {
        if (!laeuft) return;
        if (audio) audio.pause(); else uhrStand = jetzt();
        laeuft = false; cancelAnimationFrame(raf); render(jetzt()); zeigen();
    }
    function ohneTon() {
        var stand0 = audio ? audio.currentTime : 0;
        audio = null; uhrStand = stand0; uhrStart = performance.now();
        if (laeuft) { cancelAnimationFrame(raf); raf = requestAnimationFrame(schleife); }
    }
    function fertigSein() { fertig = true; laeuft = false; render(ENDE); zeigen(); }
    function starten() {
        if (gestartet) return;
        gestartet = true;
        startEl.style.transition = 'opacity .45s, transform .45s'; startEl.style.opacity = '0'; startEl.style.transform = 'translateY(-14px)';
        setTimeout(function () { startEl.hidden = true; }, 480);
        if (TON) {
            audio = new Audio(TON); audio.preload = 'auto'; audio.setAttribute('playsinline', '');
            audio.addEventListener('ended', fertigSein);
            audio.addEventListener('error', ohneTon);
        }
        abspielen();
    }
    function vonVorn() {
        fertig = false;
        if (audio) audio.currentTime = 0; else uhrStand = 0;
        abspielen();
    }
    $('#k-play').addEventListener('click', starten);
    $('#k-nochmal').addEventListener('click', vonVorn);
    pauseKnopf.addEventListener('click', function (e) { e.stopPropagation(); if (!gestartet || fertig) return; if (laeuft) anhalten(); else abspielen(); });
    tonKnopf.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!audio) return;
        audio.muted = !audio.muted; kl(tonKnopf, 'k-stumm', audio.muted); tonKnopf.setAttribute('aria-label', audio.muted ? 'Ton an' : 'Ton aus');
    });
    rahmen.addEventListener('click', function (e) {
        if (!gestartet || fertig || e.target.closest('a,button')) return;
        if (laeuft) anhalten(); else abspielen();
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === ' ' || e.key === 'Enter') {
            if (document.activeElement && /^(A|BUTTON)$/.test(document.activeElement.tagName)) return;
            e.preventDefault();
            if (!gestartet) starten(); else if (fertig) vonVorn(); else if (laeuft) anhalten(); else abspielen();
        }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) anhalten(); });

    //  Eingebettet (Vollbild-Ebene auf der Startseite, /film?eingebettet=1): Zurück schließt die Ebene.
    var eingebettet = /[?&]eingebettet=1/.test(location.search) && window.parent !== window;
    $('#k-zurueck').addEventListener('click', function (e) {
        if (eingebettet) { e.preventDefault(); anhalten(); window.parent.postMessage({ typ: 'film-zu' }, location.origin); return; }
        var ref = document.referrer || '';
        if (ref.indexOf(location.origin) === 0 && history.length > 1) { e.preventDefault(); history.back(); }
    });
    window.addEventListener('message', function (e) {
        if (e.origin !== location.origin || !e.data) return;
        if (e.data.typ === 'film-pause') anhalten();
        if (e.data.typ === 'film-neu' && gestartet) vonVorn();
    });
    var umbau = 0;
    window.addEventListener('resize', function () {
        cancelAnimationFrame(umbau);
        umbau = requestAnimationFrame(function () { stand = new Map(); $$('[style]', B).forEach(function (el) { if (el.classList.contains('m') || el.parentNode === flieger) el.removeAttribute('style'); }); einpassen(); drehbuch(); render(gestartet ? jetzt() : -0.001); });
    });

    //  Schluss nach Datum (Fund 862): ab 25.01.2027 Einlass, ab 01.02.2027 offen; ?startphase=… zum Prüfen
    function schlussNachDatum() {
        var d = new Date(), cta = $('#k-cta'), probe = (/[?&]startphase=(vorher|einlass|offen)(?:&|$)/.exec(location.search) || [])[1];
        var phase = probe || (d >= new Date('2027-02-01T00:00:00+01:00') ? 'offen' : d >= new Date('2027-01-25T00:00:00+01:00') ? 'einlass' : 'vorher');
        if (phase === 'offen') { $('span', cta).textContent = 'Zu Werkstudia'; cta.href = '/?von=film'; }
        else if (phase === 'einlass') { $('span', cta).textContent = 'Zugang anlegen'; cta.href = '/login?zugang=neu'; }
    }
    function bereit() {
        schlussNachDatum(); einpassen(); drehbuch();
        var m = /[?&]t=([\d.]+)/.exec(location.search);
        if (m) { gestartet = true; startEl.hidden = true; uhrStand = +m[1]; render(uhrStand); return; }
        render(-0.001);
        //  ?sofort=1 (eingebettet, der Tipp kam schon auf der Website): gleich abspielen, wenn der Browser Ton erlaubt
        if (eingebettet && /[?&]sofort=1/.test(location.search)) {
            var probe = new Audio(TON), pr = probe.play();
            if (pr && pr.then) pr.then(function () { probe.pause(); starten(); }).catch(function () {});
        }
    }
    window.__film = { render: function (T) { gestartet = true; startEl.hidden = true; laeuft = false; uhrStand = T; render(T); }, ende: ENDE, zeit: function () { return [jetzt(), laeuft]; } };
    var schriften = document.fonts && document.fonts.load
        ? Promise.all([document.fonts.load('800 40px "Bricolage Grotesque"'), document.fonts.load('400 40px "Bricolage Grotesque"'), document.fonts.load('600 20px "Figtree"')]).catch(function () {})
        : Promise.resolve();
    Promise.race([schriften, new Promise(function (r) { setTimeout(r, 2500); })]).then(bereit);
})();
