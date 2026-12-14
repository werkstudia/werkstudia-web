/* ============================================================
   Werkstudia · Bewerbungsunterlagen als Datei
   ------------------------------------------------------------
   Seit 10.10.2026. Vorher entstand die PDF ueber den Druckdialog
   des Browsers - mit Kopf- und Fusszeilen, die man von Hand
   abschalten musste, und auf dem iPhone ueber drei Umwege.

   Jetzt entstehen zwei echte Dateien, beide direkt auf dem Geraet,
   ohne dass etwas hochgeladen wird:

   - PDF zum Verschicken: A4, echte Schrift (kein Bild - Bewerber-
     systeme lesen den Text aus), Seitenzahlen ab zwei Seiten, beim
     Anschreiben das Anschriftfeld nach DIN 5008 (Form B), passend
     fuer Fensterumschlaege.
   - Word-Datei (.docx) fuer alle, die noch etwas anpassen wollen
     oder bei denen ein Arbeitgeber ausdruecklich Word verlangt.

   Die Bausteine dafuer (pdfmake, docx) und die Schriften (Liberation
   Sans und Serif - metrisch gleich wie Arial und Times) liegen in
   /vendor und werden erst beim Klick geladen. Lizenzen: vendor/LIZENZEN.txt
   ============================================================ */

(function () {

    var MM = 72 / 25.4;   // Punkte je Millimeter

    /* ---------- Nachladen ---------- */

    var geladen = {};
    function skript(src) {
        if (geladen[src]) return geladen[src];
        geladen[src] = new Promise(function (ja, nein) {
            var s = document.createElement('script');
            s.src = src; s.async = true;
            s.onload = function () { ja(); };
            s.onerror = function () { delete geladen[src]; nein(new Error('Nicht geladen: ' + src)); };
            document.head.appendChild(s);
        });
        return geladen[src];
    }

    function base64(puffer) {
        var bytes = new Uint8Array(puffer), teile = [], schritt = 0x8000;
        for (var i = 0; i < bytes.length; i += schritt) {
            teile.push(String.fromCharCode.apply(null, bytes.subarray(i, i + schritt)));
        }
        return btoa(teile.join(''));
    }

    var SCHRIFTEN = {
        Sans:  { normal: 'LiberationSans-Regular.ttf',  bold: 'LiberationSans-Bold.ttf',
                 italics: 'LiberationSans-Italic.ttf',  bolditalics: 'LiberationSans-Bold.ttf' },
        Serif: { normal: 'LiberationSerif-Regular.ttf', bold: 'LiberationSerif-Bold.ttf',
                 italics: 'LiberationSerif-Italic.ttf', bolditalics: 'LiberationSerif-Bold.ttf' }
    };

    var pdfBereit = null;
    function pdfLaden() {
        if (pdfBereit) return pdfBereit;
        pdfBereit = skript('/vendor/pdfmake-0.2.10.min.js').then(function () {
            var dateien = {};
            Object.keys(SCHRIFTEN).forEach(function (f) {
                Object.keys(SCHRIFTEN[f]).forEach(function (s) { dateien[SCHRIFTEN[f][s]] = true; });
            });
            return Promise.all(Object.keys(dateien).map(function (name) {
                return fetch('/vendor/schriften/' + name).then(function (a) {
                    if (!a.ok) throw new Error('Schrift fehlt: ' + name);
                    return a.arrayBuffer();
                }).then(function (b) { return [name, base64(b)]; });
            })).then(function (liste) {
                window.pdfMake.vfs = window.pdfMake.vfs || {};
                liste.forEach(function (x) { window.pdfMake.vfs[x[0]] = x[1]; });
                window.pdfMake.fonts = SCHRIFTEN;
                return window.pdfMake;
            });
        });
        pdfBereit.catch(function () { pdfBereit = null; });
        return pdfBereit;
    }

    function wordLaden() {
        return skript('/vendor/docx-8.5.0.umd.js').then(function () { return window.docx; });
    }

    /* ---------- Speichern ---------- */

    function sichern(blob, dateiname) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = dateiname;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
    }

    function pdfSichern(pdfMake, def, dateiname) {
        return new Promise(function (ja, nein) {
            try {
                pdfMake.createPdf(def).getBlob(function (blob) { sichern(blob, dateiname + '.pdf'); ja(); });
            } catch (e) { nein(e); }
        });
    }

    function seiten(pdfMake, def) {
        return new Promise(function (ja) {
            pdfMake.createPdf(def).getBuffer(function (puffer) {
                var text = '';
                var b = new Uint8Array(puffer);
                for (var i = 0; i < b.length; i += 0x8000) text += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
                ja((text.match(/\/Type\s*\/Page(?!s)/g) || []).length);
            });
        });
    }

    function seitenFuss(name) {
        return function (seite, seiten) {
            if (seiten < 2) return null;
            return {
                margin: [25 * MM, 8 * MM, 20 * MM, 0],
                columns: [
                    { text: name || '', fontSize: 8, color: '#7a868b' },
                    { text: 'Seite ' + seite + ' von ' + seiten, fontSize: 8, color: '#7a868b', alignment: 'right' }
                ]
            };
        };
    }

    function linie(breite, dicke, farbe) {
        return { canvas: [{ type: 'line', x1: 0, y1: 0, x2: breite, y2: 0, lineWidth: dicke, lineColor: farbe }] };
    }

    /* ============================================================
       LEBENSLAUF
       d = { name, kontakt[], geburt, kurzprofil, bloecke[{titel,
             eintraege[{zeit,titel,ort,text}]}], sprachen[{titel,text}],
             faehigkeiten[], ortDatum, vorlage }
       ============================================================ */

    var LL_STIL = {
        klassisch: { rand: [25, 20, 20, 20], groesse: 10.5, name: 22, nameFarbe: '#111b1f',
                     akzent: '#111b1f', kopfLinie: 0.8, zeitBreite: 32, zeitFarbe: '#4d5b61', zeitFett: false },
        modern:    { rand: [25, 20, 20, 20], groesse: 10.5, name: 25, nameFarbe: '#0a5f6e',
                     akzent: '#0d8093', kopfLinie: 2.4, zeitBreite: 34, zeitFarbe: '#0d8093', zeitFett: true },
        kompakt:   { rand: [20, 15, 18, 15], groesse: 9.5, name: 17, nameFarbe: '#111b1f',
                     akzent: '#111b1f', kopfLinie: 0.5, zeitBreite: 26, zeitFarbe: '#4d5b61', zeitFett: false }
    };

    function lebenslaufPdfDef(d, eng) {
        var s = LL_STIL[d.vorlage] || LL_STIL.klassisch;
        //  eng: etwas weniger Luft, wenn sonst nur ein Rest auf Seite 2 landet.
        var luft = eng ? 0.72 : 1;
        var breite = (210 - s.rand[0] - s.rand[2]) * MM;
        var inhalt = [];

        inhalt.push({ text: d.name || 'Lebenslauf', fontSize: s.name, bold: true, color: s.nameFarbe,
                      characterSpacing: d.vorlage === 'modern' ? -0.3 : 0, margin: [0, 0, 0, 4] });
        if (d.kontakt.length) inhalt.push({ text: d.kontakt.join('  ·  '), fontSize: s.groesse - 1, color: '#4d5b61' });
        if (d.geburt) inhalt.push({ text: d.geburt, fontSize: s.groesse - 1, color: '#4d5b61', margin: [0, 2, 0, 0] });
        inhalt.push(Object.assign(linie(breite, s.kopfLinie, s.akzent), { margin: [0, 10, 0, 4] }));

        function ueberschrift(text) {
            var teile = [{ text: text.toUpperCase(), bold: true, fontSize: s.groesse - 0.5,
                           characterSpacing: 1.1, color: s.akzent, margin: [0, 12 * luft, 0, 3] }];
            if (d.vorlage !== 'modern') teile.push(Object.assign(linie(breite, 0.4, '#b9c3c6'), { margin: [0, 0, 0, 6 * luft] }));
            else teile.push({ text: '', margin: [0, 0, 0, 4] });
            return teile;
        }

        function zeile(links, rechts) {
            return {
                table: { widths: [s.zeitBreite * MM, '*'], body: [[links, rechts]], dontBreakRows: true },
                layout: { hLineWidth: function () { return 0; }, vLineWidth: function () { return 0; },
                          paddingLeft: function () { return 0; }, paddingRight: function (i) { return i === 0 ? 8 : 0; },
                          paddingTop: function () { return 0; }, paddingBottom: function () { return 0; } },
                margin: [0, 0, 0, 7 * luft], unbreakable: true
            };
        }

        if (d.kurzprofil) {
            inhalt = inhalt.concat(ueberschrift('Kurzprofil'));
            inhalt.push({ text: d.kurzprofil, margin: [0, 0, 0, 2] });
        }

        d.bloecke.forEach(function (b) {
            if (!b.eintraege.length) return;
            var kopf = ueberschrift(b.titel);
            b.eintraege.forEach(function (e, i) {
                var rechts = [];
                if (e.titel) rechts.push({ text: e.titel, bold: true });
                if (e.ort) rechts.push({ text: e.ort, color: '#4d5b61' });
                if (e.text) rechts.push({ text: e.text, margin: [0, 2, 0, 0] });
                var z = zeile({ text: e.zeit || '', fontSize: s.groesse - 1, color: s.zeitFarbe, bold: s.zeitFett }, { stack: rechts });
                //  Ueberschrift nie allein am Seitenende: sie haengt am ersten Eintrag.
                if (i === 0) inhalt.push({ stack: kopf.concat([z]), unbreakable: true });
                else inhalt.push(z);
            });
        });

        if (d.sprachen.length) {
            var kopfS = ueberschrift('Sprachen');
            d.sprachen.forEach(function (e, i) {
                var z = zeile({ text: e.titel, fontSize: s.groesse - 1, color: s.zeitFarbe, bold: s.zeitFett },
                              { text: e.text || '', color: '#26363c' });
                if (i === 0) inhalt.push({ stack: kopfS.concat([z]), unbreakable: true });
                else inhalt.push(z);
            });
        }

        if (d.faehigkeiten.length) {
            inhalt.push({ stack: ueberschrift('Kenntnisse').concat([{ text: d.faehigkeiten.join('  ·  ') }]), unbreakable: true });
        }

        //  Ort, Datum und Unterschrift - in Deutschland erwartet.
        inhalt.push({
            unbreakable: true, margin: [0, 18, 0, 0],
            stack: [
                { text: d.ortDatum, fontSize: s.groesse - 0.5 },
                Object.assign(linie(62 * MM, 0.6, '#7a868b'), { margin: [0, 24, 0, 3] }),
                { text: d.name || '', fontSize: s.groesse - 1, color: '#4d5b61' }
            ]
        });

        return {
            pageSize: 'A4',
            pageMargins: [s.rand[0] * MM, s.rand[1] * MM, s.rand[2] * MM, (s.rand[3] + 2) * MM],
            info: { title: 'Lebenslauf' + (d.name ? ' – ' + d.name : ''), author: d.name || '', subject: 'Lebenslauf' },
            defaultStyle: { font: 'Sans', fontSize: s.groesse, lineHeight: eng ? 1.15 : 1.22, color: '#1b2a30' },
            footer: seitenFuss(d.name),
            content: inhalt
        };
    }

    /* ============================================================
       ANSCHREIBEN (DIN 5008, Form B)
       b = { absender{name, zeilen[]}, empfaenger[], ortDatum, betreff,
             anrede, absaetze[], gruss, name, anlagen, vorlage }
       ============================================================ */

    var BRIEF_STIL = {
        klassisch: { font: 'Sans',  groesse: 11,   akzent: '#111b1f', linie: '#111b1f', linieDicke: 0.6 },
        modern:    { font: 'Sans',  groesse: 11,   akzent: '#0a5f6e', linie: '#0d8093', linieDicke: 1.6 },
        serif:     { font: 'Serif', groesse: 11.5, akzent: '#111b1f', linie: '#9aa9ad', linieDicke: 0.5 }
    };

    function briefPdfDef(b) {
        var s = BRIEF_STIL[b.vorlage] || BRIEF_STIL.klassisch;
        var links = 25 * MM, rechts = 20 * MM;
        var breite = 210 * MM - links - rechts;

        //  Briefkopf: Name und Kontakt in einer Zeile, darunter eine Linie.
        var kopf = {
            absolutePosition: { x: links, y: 18 * MM },
            stack: [
                { text: [
                    { text: b.absender.name || '', bold: true, color: s.akzent, fontSize: b.vorlage === 'modern' ? 13 : 12 },
                    { text: b.absender.zeilen.length ? '   ' + b.absender.zeilen.join('  ·  ') : '', fontSize: 8.5, color: '#4d5b61' }
                  ], font: 'Sans' },
                Object.assign(linie(breite, s.linieDicke, s.linie), { margin: [0, 5, 0, 0] })
            ]
        };

        //  Anschriftfeld Form B: beginnt 45 mm von oben; die ersten
        //  17,7 mm sind Zusatz- und Vermerkzone (hier: die Ruecksende-
        //  angabe klein und unterstrichen, wie im Fensterumschlag ueblich).
        var ruecksende = [b.absender.name].concat(b.absender.zeilen.slice(0, 2)).filter(Boolean).join(' · ');
        var anschrift = {
            absolutePosition: { x: links, y: 45 * MM },
            width: 85 * MM,
            stack: [
                { text: ruecksende, fontSize: 7, color: '#4d5b61', decoration: 'underline', margin: [0, 9 * MM, 0, 3 * MM] },
                { text: b.empfaenger.length ? b.empfaenger.join('\n') : ' ', lineHeight: 1.15 }
            ]
        };

        var text = [];
        //  Datum rechtsbuendig auf Hoehe des Informationsblocks.
        text.push({ text: b.ortDatum, alignment: 'right', margin: [0, 0, 0, 8 * MM] });
        text.push({ text: b.betreff, bold: true, color: s.akzent, margin: [0, 0, 0, 7 * MM] });
        text.push({ text: b.anrede, margin: [0, 0, 0, 4.2 * MM] });
        b.absaetze.forEach(function (p) {
            text.push({ text: p, margin: [0, 0, 0, 4.2 * MM], lineHeight: b.vorlage === 'serif' ? 1.3 : 1.22 });
        });
        text.push({
            unbreakable: true,
            stack: [
                { text: b.gruss, margin: [0, 0.8 * MM, 0, 13 * MM] },
                { text: b.name, color: b.vorlage === 'modern' ? s.akzent : '#1b2a30' },
                { text: b.anlagen, fontSize: s.groesse - 1.5, color: '#4d5b61', margin: [0, 8 * MM, 0, 0] }
            ]
        });

        return {
            pageSize: 'A4',
            //  Seite 1 beginnt der Fliesstext unter dem Anschriftfeld
            //  (98,5 mm), Folgeseiten oben bei 20 mm.
            pageMargins: [links, 20 * MM, rechts, 22 * MM],
            info: { title: b.betreff || 'Anschreiben', author: b.name || '', subject: 'Anschreiben' },
            defaultStyle: { font: s.font, fontSize: s.groesse, lineHeight: 1.22, color: '#1b2a30' },
            footer: seitenFuss(b.name),
            content: [kopf, anschrift, { text: '', margin: [0, 78.5 * MM, 0, 0] }].concat(text)
        };
    }

    /* ============================================================
       WORD (.docx)
       ============================================================ */

    var TW = 56.6929;   // Twips je Millimeter

    function wordSeite(docx, rand) {
        return { page: {
            size: { width: Math.round(210 * TW), height: Math.round(297 * TW) },
            margin: { left: Math.round(rand[0] * TW), top: Math.round(rand[1] * TW),
                      right: Math.round(rand[2] * TW), bottom: Math.round(rand[3] * TW) }
        } };
    }

    function farbe(x) { return x.replace('#', '').toUpperCase(); }

    function lebenslaufWord(docx, d) {
        var s = LL_STIL[d.vorlage] || LL_STIL.klassisch;
        var P = docx.Paragraph, R = docx.TextRun;
        var keineRahmen = {
            top: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            bottom: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            left: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            right: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            insideHorizontal: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
            insideVertical: { style: docx.BorderStyle.NONE, size: 0, color: 'FFFFFF' }
        };
        var hp = function (pt) { return Math.round(pt * 2); };
        var kinder = [];

        kinder.push(new P({ children: [new R({ text: d.name || 'Lebenslauf', bold: true, size: hp(s.name), color: farbe(s.nameFarbe) })],
                            spacing: { after: 60 } }));
        if (d.kontakt.length) kinder.push(new P({ children: [new R({ text: d.kontakt.join('  ·  '), size: hp(s.groesse - 1), color: '4D5B61' })] }));
        if (d.geburt) kinder.push(new P({ children: [new R({ text: d.geburt, size: hp(s.groesse - 1), color: '4D5B61' })] }));
        kinder.push(new P({ children: [], spacing: { after: 120 },
                            border: { bottom: { style: docx.BorderStyle.SINGLE, size: Math.max(4, Math.round(s.kopfLinie * 8)), color: farbe(s.akzent), space: 4 } } }));

        function ueberschrift(text) {
            return new P({
                children: [new R({ text: text.toUpperCase(), bold: true, size: hp(s.groesse - 0.5), color: farbe(s.akzent), characterSpacing: 20 })],
                spacing: { before: 200, after: 80 }, keepNext: true,
                border: d.vorlage !== 'modern' ? { bottom: { style: docx.BorderStyle.SINGLE, size: 4, color: 'B9C3C6', space: 2 } } : undefined
            });
        }

        function tabelle(zeilen) {
            return new docx.Table({
                width: { size: 100, type: docx.WidthType.PERCENTAGE },
                columnWidths: [Math.round(s.zeitBreite * TW), Math.round((165 - s.zeitBreite) * TW)],
                borders: keineRahmen,
                rows: zeilen.map(function (z) {
                    return new docx.TableRow({ cantSplit: true, children: [
                        new docx.TableCell({ width: { size: Math.round(s.zeitBreite * TW), type: docx.WidthType.DXA }, borders: keineRahmen,
                            children: [new P({ children: [new R({ text: z.links, size: hp(s.groesse - 1), color: farbe(s.zeitFarbe), bold: s.zeitFett })] })] }),
                        new docx.TableCell({ borders: keineRahmen, children: z.rechts })
                    ] });
                })
            });
        }

        if (d.kurzprofil) {
            kinder.push(ueberschrift('Kurzprofil'));
            d.kurzprofil.split('\n').forEach(function (z) { kinder.push(new P({ children: [new R({ text: z })] })); });
        }

        d.bloecke.forEach(function (b) {
            if (!b.eintraege.length) return;
            kinder.push(ueberschrift(b.titel));
            kinder.push(tabelle(b.eintraege.map(function (e) {
                var r = [];
                if (e.titel) r.push(new P({ children: [new R({ text: e.titel, bold: true })] }));
                if (e.ort) r.push(new P({ children: [new R({ text: e.ort, color: '4D5B61' })] }));
                (e.text ? e.text.split('\n') : []).forEach(function (z, i) {
                    r.push(new P({ children: [new R({ text: z })], spacing: { before: i === 0 ? 40 : 0 } }));
                });
                if (!r.length) r.push(new P({ children: [] }));
                r.push(new P({ children: [], spacing: { after: 60 } }));
                return { links: e.zeit || '', rechts: r };
            })));
        });

        if (d.sprachen.length) {
            kinder.push(ueberschrift('Sprachen'));
            kinder.push(tabelle(d.sprachen.map(function (e) {
                return { links: e.titel, rechts: [new P({ children: [new R({ text: e.text || '' })] })] };
            })));
        }

        if (d.faehigkeiten.length) {
            kinder.push(ueberschrift('Kenntnisse'));
            kinder.push(new P({ children: [new R({ text: d.faehigkeiten.join('  ·  ') })] }));
        }

        kinder.push(new P({ children: [new R({ text: d.ortDatum })], spacing: { before: 320 }, keepNext: true }));
        kinder.push(new P({ children: [], spacing: { before: 440 }, keepNext: true,
                            border: { bottom: { style: docx.BorderStyle.SINGLE, size: 4, color: '7A868B', space: 1 } },
                            indent: { right: Math.round((165 - 62) * TW) } }));
        kinder.push(new P({ children: [new R({ text: d.name || '', size: hp(s.groesse - 1), color: '4D5B61' })] }));

        return new docx.Document({
            creator: d.name || '', title: 'Lebenslauf' + (d.name ? ' – ' + d.name : ''),
            styles: { default: { document: { run: { font: 'Arial', size: hp(s.groesse), color: '1B2A30' },
                                             paragraph: { spacing: { line: 264 } } } } },
            sections: [{ properties: wordSeite(docx, [s.rand[0], s.rand[1], s.rand[2], s.rand[3]]), children: kinder }]
        });
    }

    function briefWord(docx, b) {
        var s = BRIEF_STIL[b.vorlage] || BRIEF_STIL.klassisch;
        var P = docx.Paragraph, R = docx.TextRun;
        var hp = function (pt) { return Math.round(pt * 2); };
        var schrift = s.font === 'Serif' ? 'Times New Roman' : 'Arial';
        var kinder = [];

        //  Briefkopf
        kinder.push(new P({
            children: [
                new R({ text: b.absender.name || '', bold: true, color: farbe(s.akzent), size: hp(b.vorlage === 'modern' ? 13 : 12), font: 'Arial' }),
                new R({ text: b.absender.zeilen.length ? '   ' + b.absender.zeilen.join('  ·  ') : '', size: hp(8.5), color: '4D5B61', font: 'Arial' })
            ],
            border: { bottom: { style: docx.BorderStyle.SINGLE, size: Math.max(4, Math.round(s.linieDicke * 8)), color: farbe(s.linie), space: 4 } }
        }));

        //  Anschriftfeld: ab 45 mm von oben (Seitenrand oben 18 mm).
        var ruecksende = [b.absender.name].concat(b.absender.zeilen.slice(0, 2)).filter(Boolean).join(' · ');
        kinder.push(new P({ children: [new R({ text: ruecksende, size: hp(7), color: '4D5B61', underline: {} })],
                            spacing: { before: Math.round(31 * TW) } }));
        (b.empfaenger.length ? b.empfaenger : ['']).forEach(function (z, i) {
            kinder.push(new P({ children: [new R({ text: z })], spacing: { before: i === 0 ? Math.round(3 * TW) : 0 } }));
        });

        kinder.push(new P({ children: [new R({ text: b.ortDatum })], alignment: docx.AlignmentType.RIGHT,
                            spacing: { before: Math.round(14 * TW), after: Math.round(8 * TW) } }));
        kinder.push(new P({ children: [new R({ text: b.betreff, bold: true, color: farbe(s.akzent) })],
                            spacing: { after: Math.round(7 * TW) } }));
        kinder.push(new P({ children: [new R({ text: b.anrede })], spacing: { after: Math.round(4.2 * TW) } }));
        b.absaetze.forEach(function (p) {
            var zeilen = p.split('\n');
            kinder.push(new P({
                children: zeilen.map(function (z, i) { return new R({ text: z, break: i > 0 ? 1 : 0 }); }),
                spacing: { after: Math.round(4.2 * TW) }
            }));
        });
        kinder.push(new P({ children: [new R({ text: b.gruss })], keepNext: true, spacing: { after: Math.round(13 * TW) } }));
        kinder.push(new P({ children: [new R({ text: b.name, color: b.vorlage === 'modern' ? farbe(s.akzent) : '1B2A30' })], keepNext: true }));
        kinder.push(new P({ children: [new R({ text: b.anlagen, size: hp(s.groesse - 1.5), color: '4D5B61' })],
                            spacing: { before: Math.round(8 * TW) } }));

        return new docx.Document({
            creator: b.name || '', title: b.betreff || 'Anschreiben',
            styles: { default: { document: { run: { font: schrift, size: hp(s.groesse), color: '1B2A30' },
                                             paragraph: { spacing: { line: 264 } } } } },
            sections: [{ properties: wordSeite(docx, [25, 18, 20, 20]), children: kinder }]
        });
    }

    function wordSichern(docx, dokument, dateiname) {
        return docx.Packer.toBlob(dokument).then(function (blob) { sichern(blob, dateiname + '.docx'); });
    }

    /* ---------- Oeffentlich ---------- */

    window.WSDokument = {
        lebenslaufPdf: function (d, dateiname) {
            //  Landet nur ein kleiner Rest (etwa die Unterschrift) auf der
            //  naechsten Seite, wird enger gesetzt - eine fast leere zweite
            //  Seite wirkt unfertig.
            return pdfLaden().then(function (pdfMake) {
                return seiten(pdfMake, lebenslaufPdfDef(d, false)).then(function (n) {
                    if (n < 2) return lebenslaufPdfDef(d, false);
                    //  Jedes Mal frisch bauen: pdfmake veraendert die Beschreibung
                    //  beim Setzen, eine zweite Verwendung geraet durcheinander.
                    return seiten(pdfMake, lebenslaufPdfDef(d, true)).then(function (m) {
                        return lebenslaufPdfDef(d, m < n);
                    });
                }).then(function (def) { return pdfSichern(pdfMake, def, dateiname); });
            });
        },
        lebenslaufWord: function (d, dateiname) {
            return wordLaden().then(function (docx) { return wordSichern(docx, lebenslaufWord(docx, d), dateiname); });
        },
        briefPdf: function (b, dateiname) {
            return pdfLaden().then(function (pdfMake) { return pdfSichern(pdfMake, briefPdfDef(b), dateiname); });
        },
        briefWord: function (b, dateiname) {
            return wordLaden().then(function (docx) { return wordSichern(docx, briefWord(docx, b), dateiname); });
        },
        //  Fuer Tests: die PDF-Beschreibung ohne Speichern.
        _lebenslaufDef: lebenslaufPdfDef,
        _briefDef: briefPdfDef
    };

})();
