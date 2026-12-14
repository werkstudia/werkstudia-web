/* ============================================================
   Werkstudia · Stellen vergleichen (Pro)
   ------------------------------------------------------------
   Zwei oder drei gemerkte Stellen nebeneinander: Passung,
   Stunden, Lohn, Ort, Studium, Start, Alter der Anzeige.
   Grün markiert ist, wer in einer Zeile vorn liegt - aber nur,
   wenn mindestens zwei Anzeigen dazu etwas sagen und sie sich
   unterscheiden. Was keine Anzeige nennt, wird nicht geraten.

   Free sieht die eigene Auswahl und die Zeilen, die Werte
   bleiben graue Blöcke - wie auf /pro im Bild "Deine Woche".
   Gebaut am 31.10.2026.
   ============================================================ */

(function () {

    var wahlEl = document.getElementById('ws-vgl-wahl');
    var vglEl  = document.getElementById('ws-vgl');
    var lageEl = document.getElementById('ws-lage');
    if (!wahlEl || !vglEl) return;

    var t = WSJobs.text;
    var MAX = 3;
    var BUCHST = ['A', 'B', 'C'];

    var profil = null;
    var gemerkt = [];          // Eintraege aus "Deine Bewerbungen" mit Status gemerkt
    var gewaehlt = [];         // job_ids, hoechstens drei
    var jobs = {};             // job_id -> Stelle (null = nicht mehr ausgeschrieben)

    /* ---------- Werte je Zeile ---------- */

    function lohnZahl(job) {
        var m = String(job.lohn_text || '').match(/(\d{2}(?:[.,]\d{1,2})?)/);
        return m ? Number(m[1].replace(',', '.')) : null;
    }

    function euro(n) {
        return n.toLocaleString('de-DE', { maximumFractionDigits: 0 }) + ' €';
    }

    function kriterium(p, name) {
        return (p.kriterien || []).filter(function (k) { return k.name === name; })[0] || null;
    }

    var STAND_TEXT = { ja: 'passt zu deinem Studium', teils: 'verwandtes Fach', nein: 'anderes Fach verlangt' };

    /*  Jede Zeile liefert je Stelle: text, unter (klein darunter) und
        zahl. "besser" sagt, welche Zahl vorn liegt: hoch, niedrig
        oder nah (am eigenen Wunsch aus dem Profil).  */
    var ZEILEN = [
        {
            name: 'Passung zu deinem Profil',
            besser: 'hoch',
            wert: function (job, p) {
                if (p.prozent === null) return { text: 'zu wenig Angaben', zahl: null };
                return { text: p.prozent + ' %', unter: WSJobs.passungWort(p.prozent, p), zahl: p.prozent, balken: p.prozent };
            }
        },
        {
            name: 'Stunden pro Woche',
            besser: 'nah',
            wert: function (job) {
                var s = WSJobs.stundenText(job);
                var wunsch = profil && profil.stunden_pro_woche;
                if (!s) return { text: 'nicht angegeben', unter: 'beim Bewerben erfragen', zahl: null };
                var n = job.stunden_pro_woche || null;
                var unter = '';
                if (n && wunsch) {
                    unter = n === wunsch ? 'genau dein Wunsch'
                          : (n > wunsch ? (n - wunsch) + ' h mehr als dein Wunsch' : (wunsch - n) + ' h weniger als dein Wunsch');
                }
                return { text: s, unter: unter, zahl: n };
            }
        },
        {
            name: 'Stundenlohn',
            besser: 'hoch',
            wert: function (job) {
                var l = lohnZahl(job);
                if (!job.lohn_text) return { text: 'nicht genannt', zahl: null };
                return { text: job.lohn_text, unter: 'laut Anzeige', zahl: l };
            }
        },
        {
            name: 'Im Monat, ungefähr',
            besser: 'hoch',
            wert: function (job) {
                var l = lohnZahl(job);
                var std = job.stunden_pro_woche || (profil && profil.stunden_pro_woche) || null;
                if (!l || !std) return { text: '–', unter: job.lohn_text ? 'Stunden fehlen' : 'ohne Lohn keine Rechnung', zahl: null };
                var m = l * std * 13 / 3;
                return { text: euro(m), unter: 'brutto, bei ' + std + ' h/Woche', zahl: Math.round(m) };
            }
        },
        {
            name: 'Ort und Arbeitsweise',
            wert: function (job) {
                var modell = WSJobs.modellName(job.arbeitsmodell);
                return { text: job.ort || 'Ort nicht genannt', unter: modell || '' };
            }
        },
        {
            name: 'Verlangtes Studium',
            besser: 'hoch',
            wert: function (job, p) {
                var k = kriterium(p, 'fach');
                var stufe = { ja: 3, teils: 2, nein: 1 };
                if (!job.studienfach || !job.studienfach.length) {
                    return { text: 'kein bestimmtes Fach', unter: 'die Anzeige legt sich nicht fest', zahl: null };
                }
                return {
                    text: job.studienfach.slice(0, 2).join(', ') + (job.studienfach.length > 2 ? ' …' : ''),
                    unter: (k && STAND_TEXT[k.stand]) || (job.studienfach_offen === false ? 'nur dieses Fach' : 'oder vergleichbar'),
                    zahl: k && stufe[k.stand] ? stufe[k.stand] : null
                };
            }
        },
        {
            name: 'Start',
            wert: function (job) {
                var s = WSJobs.startText(job.eintritt_ab);
                return {
                    text: s || 'nicht genannt',
                    unter: job.befristet === true ? 'befristet' : (job.befristet === false ? 'unbefristet' : '')
                };
            }
        },
        {
            name: 'Anzeige online seit',
            besser: 'niedrig',
            wert: function (job) {
                var tage = WSJobs.tageSeit(job.veroeffentlicht_am);
                if (tage === null) return { text: 'unbekannt', zahl: null };
                var text = tage <= 0 ? 'heute' : (tage === 1 ? 'einem Tag' :
                    (tage < 31 ? tage + ' Tagen' : (tage < 60 ? 'einem Monat' :
                    (tage < 365 ? Math.floor(tage / 30) + ' Monaten' : 'über einem Jahr'))));
                return { text: text, unter: tage > 60 ? 'ältere Anzeigen sind öfter schon besetzt' : '', zahl: tage };
            }
        }
    ];

    /*  Wer liegt in einer Zeile vorn? Nur wenn mindestens zwei Werte
        da sind und sie sich unterscheiden. Gleichstand: alle Besten.  */
    function vorn(zeile, werte) {
        if (!zeile.besser) return werte.map(function () { return false; });
        var zahlen = werte.map(function (w) { return w && typeof w.zahl === 'number' ? w.zahl : null; });
        var da = zahlen.filter(function (z) { return z !== null; });
        if (da.length < 2) return werte.map(function () { return false; });

        var wunsch = profil && profil.stunden_pro_woche;
        var mass = zahlen.map(function (z) {
            if (z === null) return null;
            if (zeile.besser === 'hoch') return z;
            if (zeile.besser === 'niedrig') return -z;
            return wunsch ? -Math.abs(z - wunsch) : null;
        });
        var gueltig = mass.filter(function (m) { return m !== null; });
        if (gueltig.length < 2) return werte.map(function () { return false; });
        var best = Math.max.apply(null, gueltig);
        var alleGleich = gueltig.every(function (m) { return m === best; });
        if (alleGleich) return werte.map(function () { return false; });
        return mass.map(function (m) { return m === best; });
    }

    /* ---------- Zeichnen ---------- */

    function eintrag(id) {
        return gemerkt.filter(function (e) { return e.job_id === id; })[0] || {};
    }

    function zeichneWahl() {
        if (gemerkt.length < 2) { wahlEl.innerHTML = ''; return; }
        wahlEl.innerHTML =
            '<p class="d-vgl-wahl-text">Wähle bis zu drei deiner gemerkten Stellen.</p>' +
            '<div class="d-vgl-wahl-knoepfe">' +
            gemerkt.map(function (e) {
                var an = gewaehlt.indexOf(e.job_id);
                return '<button class="d-vgl-chip" type="button" data-job="' + t(e.job_id) + '" aria-pressed="' + (an >= 0) + '"' +
                    (an < 0 && gewaehlt.length >= MAX ? ' disabled title="Höchstens drei auf einmal"' : '') + '>' +
                    (an >= 0 ? '<b class="d-vgl-b">' + BUCHST[an] + '</b>' : '<b class="d-vgl-b d-vgl-b-leer" aria-hidden="true"></b>') +
                    '<span>' + t(e.titel) + '</span></button>';
            }).join('') +
            '</div>';
    }

    function kopfZelle(id, i, punkte, moeglich, pro) {
        var e = eintrag(id);
        var job = jobs[id];
        var titel = job
            ? '<a href="stelle.html?id=' + t(id) + '">' + t(job.titel || e.titel) + '</a>'
            : '<span>' + t(e.titel) + '</span>';
        var bloecke = '';
        if (pro && moeglich) {
            for (var k = 0; k < moeglich; k++) bloecke += '<i' + (k < punkte ? ' class="d-an"' : '') + '></i>';
        }
        return '<div class="d-vgl-kopf" data-spalte="' + i + '">' +
            '<b class="d-vgl-b">' + BUCHST[i] + '</b>' +
            '<div class="d-vgl-kopf-titel">' + titel + '</div>' +
            '<div class="d-vgl-kopf-firma">' + t((job && job.arbeitgeber) || e.arbeitgeber || 'Arbeitgeber nicht genannt') + '</div>' +
            (job ? '' : '<div class="d-vgl-weg">nicht mehr ausgeschrieben</div>') +
            (pro && moeglich && job
                ? '<div class="d-vgl-woche" role="img" aria-label="vorn in ' + punkte + ' von ' + moeglich + ' Punkten">' + bloecke + '</div>' +
                  '<div class="d-vgl-woche-text">vorn in ' + punkte + ' von ' + moeglich + '</div>'
                : '') +
        '</div>';
    }

    function zeichneVergleich() {
        var pro = WSKonto.istPro();

        if (gemerkt.length < 2) {
            vglEl.innerHTML = '<div class="ws-empty"><div class="ws-empty-icon">🔍</div>' +
                '<h3>' + (gemerkt.length ? 'Noch eine Stelle fehlt' : 'Noch nichts zum Vergleichen') + '</h3>' +
                '<p>Merk dir mindestens zwei Stellen. Dann stehen sie hier nebeneinander – ' +
                'Stunden, Lohn, Studium und wie gut sie zu dir passen.</p>' +
                '<div class="ws-hero-actions"><a class="ws-btn ws-btn-primary" href="stellen.html">Stellen ansehen</a></div></div>';
            return;
        }
        if (gewaehlt.length < 2) {
            vglEl.innerHTML = '<p class="d-vgl-hinweis">Wähle oben noch ' + (2 - gewaehlt.length) +
                (gewaehlt.length ? ' weitere Stelle' : ' Stellen') + ' aus.</p>';
            return;
        }

        var werteJeZeile = ZEILEN.map(function (z) {
            return gewaehlt.map(function (id) {
                var job = jobs[id];
                if (!job) return null;
                return z.wert(job, WSJobs.passung(job, profil));
            });
        });
        var vornJeZeile = ZEILEN.map(function (z, i) { return vorn(z, werteJeZeile[i]); });

        var moeglich = vornJeZeile.filter(function (v) { return v.some(Boolean); }).length;
        var punkte = gewaehlt.map(function (id, s) {
            return vornJeZeile.filter(function (v) { return v[s]; }).length;
        });

        var spalten = gewaehlt.length;
        var html =
            '<div class="d-vgl' + (pro ? ' d-vgl-pro' : ' d-vgl-free') + '" style="--spalten:' + spalten + '">' +
            '<div class="d-vgl-reihe d-vgl-reihe-kopf">' +
                '<div class="d-vgl-name d-vgl-ecke">' + (pro ? '<span class="ws-pro-zeichen">Pro</span>' : '') + '</div>' +
                gewaehlt.map(function (id, i) { return kopfZelle(id, i, punkte[i], moeglich, pro); }).join('') +
            '</div>' +
            (pro ? '' :
                '<div class="d-vgl-schloss">' +
                    '<span class="ws-pro-zeichen">Pro</span>' +
                    '<h3>Nebeneinander sehen, welche Stelle vorn liegt.</h3>' +
                    '<p>Mit Pro stehen deine gemerkten Stellen hier Zeile für Zeile nebeneinander: ' +
                    'Passung, Stunden, Lohn, ungefährer Monatsverdienst, Studium, Start und wie alt die Anzeige ist. ' +
                    'Grün zeigt, wo eine vorn liegt.</p>' +
                    '<a class="ws-btn d-vgl-pro-knopf" href="pro.html">Pro ansehen</a>' +
                '</div>') +
            ZEILEN.map(function (z, zi) {
                return '<div class="d-vgl-reihe" style="--d-i:' + zi + '">' +
                    '<div class="d-vgl-name">' + t(z.name) + '</div>' +
                    gewaehlt.map(function (id, s) {
                        var w = werteJeZeile[zi][s];
                        if (!pro) {
                            return '<div class="d-vgl-zelle"><b class="d-vgl-b">' + BUCHST[s] + '</b>' +
                                '<span class="d-vgl-grau" aria-hidden="true"></span></div>';
                        }
                        if (!w) {
                            return '<div class="d-vgl-zelle d-vgl-leer"><b class="d-vgl-b">' + BUCHST[s] + '</b>' +
                                '<span class="d-vgl-wert">–</span></div>';
                        }
                        var istVorn = vornJeZeile[zi][s];
                        return '<div class="d-vgl-zelle' + (istVorn ? ' d-vorn' : '') + '">' +
                            '<b class="d-vgl-b">' + BUCHST[s] + '</b>' +
                            '<span class="d-vgl-wert">' + t(w.text) +
                                (istVorn ? '<span class="d-vgl-marke">vorn</span>' : '') + '</span>' +
                            (typeof w.balken === 'number'
                                ? '<span class="d-vgl-balken" aria-hidden="true"><i style="--w:' + w.balken + '%"></i></span>' : '') +
                            (w.unter ? '<span class="d-vgl-unter">' + t(w.unter) + '</span>' : '') +
                        '</div>';
                    }).join('') +
                '</div>';
            }).join('') +
            '</div>' +
            (pro
                ? '<p class="d-vgl-fuss">„Vorn“ zählt nur, was in den Anzeigen steht und sich unterscheidet. ' +
                  'Was dir am wichtigsten ist, entscheidest du. Der Monatsbetrag ist brutto und gerundet ' +
                  '(Stundenlohn × Stunden × 13 ÷ 3).</p>'
                : '');

        vglEl.innerHTML = html;
        window.requestAnimationFrame(function () {
            var d = vglEl.querySelector('.d-vgl');
            if (d) d.classList.add('d-da');
        });
    }

    function lage() {
        if (!gemerkt.length) { lageEl.textContent = 'Du hast noch keine Stelle gemerkt.'; return; }
        lageEl.textContent = gemerkt.length === 1
            ? 'Eine Stelle gemerkt – für einen Vergleich braucht es zwei.'
            : gemerkt.length + ' Stellen gemerkt. Stunden, Lohn und Passung nebeneinander – ' +
              'damit du weißt, wo du dich zuerst bewirbst.';
    }

    /* ---------- Laden ---------- */

    async function stellenHolen(ids) {
        await Promise.all(ids.filter(function (id) { return !(id in jobs); }).map(async function (id) {
            try { jobs[id] = await WSJobs.eine(id); } catch (e) { jobs[id] = null; }
        }));
    }

    async function auswahlGeaendert() {
        var p = new URLSearchParams();
        if (gewaehlt.length) p.set('ids', gewaehlt.join(','));
        history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : ''));
        zeichneWahl();
        await stellenHolen(gewaehlt);
        zeichneVergleich();
    }

    wahlEl.addEventListener('click', function (ev) {
        var k = ev.target.closest('[data-job]');
        if (!k || k.disabled) return;
        var id = k.getAttribute('data-job');
        var i = gewaehlt.indexOf(id);
        if (i >= 0) gewaehlt.splice(i, 1);
        else if (gewaehlt.length < MAX) gewaehlt.push(id);
        auswahlGeaendert();
    });

    WS.schuetzen({ profil: true }).then(async function (kontext) {
        if (!kontext) return;
        profil = kontext.profil;
        var alle = await WSKonto.aktivitaeten();
        gemerkt = alle.filter(function (e) { return e.status === 'gemerkt'; });

        //  Noch ausgeschriebene Stellen zuerst - eine Stelle, die es
        //  nicht mehr gibt, braucht man nicht mehr zu vergleichen.
        gemerkt.sort(function (a, b) { return (b.stelle_aktiv !== false) - (a.stelle_aktiv !== false); });
        var ids = gemerkt.map(function (e) { return e.job_id; });
        var gewuenscht = (new URLSearchParams(location.search).get('ids') || '').split(',')
            .filter(function (id) { return ids.indexOf(id) >= 0; });
        gewaehlt = (gewuenscht.length ? gewuenscht : ids).slice(0, MAX);

        lage();
        await auswahlGeaendert();

        var heute = new Date().toISOString().slice(0, 10);
        WSKonto.leiste('bewerbungen', alle.filter(function (e) {
            return e.status === 'beworben' && e.erinnerung_am && e.erinnerung_am <= heute;
        }).length);
    });

})();
