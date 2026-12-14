/* ============================================================
   Werkstudia · Hintergrunddienst (Service Worker)
   ------------------------------------------------------------
   Zweck: Damit sich Werkstudia auf dem Handy als App auf den
   Home-Bildschirm holen laesst, verlangt der Browser genau das
   hier. Ohne diese Datei gibt es auf Android keinen
   Installieren-Knopf und auf dem iPhone spaeter keine
   Push-Benachrichtigungen.

   Grundregel: IMMER ZUERST DAS NETZ FRAGEN.
   Eine Stellenboerse darf niemals eine alte Seite ausliefern -
   eine Stelle von gestern, die es nicht mehr gibt, ist genau
   das, was wir nicht wollen. Der Zwischenspeicher dient hier
   ausschliesslich als Rettung, wenn das Netz weg ist.
   ============================================================ */

const STAND  = 'werkstudia-3';

/*  Ohne ".html"! Der Worker liefert jede Seite unter der Adresse
    ohne Endung aus - und NUR dort auch mit der richtigen Typangabe.
    Unter "/offline.html" kam am 06.10.2026 zwar der richtige Inhalt,
    aber ohne "text/html" im Kopf. Der Browser haette die Rettungs-
    seite dann als Datei behandelt statt sie anzuzeigen.  */
const RETTER = '/offline';

/*  Diese wenigen Dateien liegen vorab bereit, damit die
    Offline-Seite auch wirklich aussieht wie Werkstudia.  */
const GRUNDAUSSTATTUNG = [
    RETTER,
    '/style.css',
    '/logo.png',
    '/icon-192.png'
];

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(STAND)
            .then(c => c.addAll(GRUNDAUSSTATTUNG))
            //  Fehlt eine Datei, ist das kein Grund, die
            //  Installation scheitern zu lassen.
            .catch(() => null)
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then(namen => Promise.all(
                namen.filter(n => n !== STAND && n !== 'ws-push-ziel').map(n => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    const anfrage = e.request;

    //  Nur einfache Abrufe der eigenen Seite. Alles andere -
    //  Anmeldung, Datenbank, Zahlung - laeuft unangetastet
    //  durch, als gaebe es diese Datei nicht.
    if (anfrage.method !== 'GET') return;

    let adresse;
    try { adresse = new URL(anfrage.url); } catch (_) { return; }
    if (adresse.origin !== self.location.origin) return;
    //  Seit 06.11.2026: Zahlen der Gründer-Übersicht nie zwischenspeichern.
    if (adresse.pathname.startsWith('/gruender/api/')) return;

    const istSeitenaufruf = anfrage.mode === 'navigate';

    e.respondWith(
        fetch(anfrage)
            .then(antwort => {
                //  Gelungene Abrufe legen wir beiseite - aber nur
                //  als Rettung fuer den Fall ohne Netz.
                if (antwort && antwort.status === 200 && antwort.type === 'basic') {
                    const kopie = antwort.clone();
                    caches.open(STAND).then(c => c.put(anfrage, kopie)).catch(() => null);
                }
                return antwort;
            })
            .catch(() =>
                caches.match(anfrage).then(gefunden => {
                    if (gefunden) return gefunden;
                    if (istSeitenaufruf) return caches.match(RETTER);
                    return new Response('', { status: 504, statusText: 'Kein Netz' });
                })
            )
    );
});


/* ============================================================
   Push-Benachrichtigungen
   ------------------------------------------------------------
   Die Nachricht kommt nicht von Werkstudia, sondern vom
   Push-Dienst des Geraets (Apple bei iPhone und Safari, Google
   bei Chrome und Android). Verschluesselt wurde sie vorher mit
   den Schluesseln dieses Geraets - lesen kann sie nur hier.

   Der Browser verlangt, dass auf JEDE eintreffende Meldung auch
   wirklich eine sichtbare Benachrichtigung folgt. Wer das nicht
   tut, verliert die Erlaubnis. Deshalb gibt es unten in jedem
   Fall einen Rueckfalltext.
   ============================================================ */

self.addEventListener('push', (e) => {
    let daten = {};
    try { daten = e.data ? e.data.json() : {}; } catch (_) { daten = {}; }

    const titel = daten.titel || 'Werkstudia';
    const text  = daten.text  || 'Es gibt etwas Neues für dich.';

    e.waitUntil(
        self.registration.showNotification(titel, {
            body: text,
            icon: '/icon-192.png',
            badge: '/icon-192.png',
            //  Gleiche Kennung = die Meldung ersetzt die vorherige,
            //  statt sich zu stapeln.
            tag: daten.kennung || 'werkstudia',
            renotify: true,
            data: { adresse: daten.adresse || '/app' }
        })
    );
});

self.addEventListener('notificationclick', (e) => {
    e.notification.close();
    let ziel = (e.notification.data && e.notification.data.adresse) || '/app';
    if (typeof ziel !== 'string' || ziel.charAt(0) !== '/' || ziel.charAt(1) === '/') ziel = '/app';
    const voll = new URL(ziel, self.location.origin).href;

    e.waitUntil((async () => {
        //  Merkzettel fuer iOS (11.12.2026): Die Home-Bildschirm-App
        //  oeffnet nach einem Tipp manchmal nur ihre Startseite statt
        //  der Adresse. push-ziel.js auf den Startseiten holt das Ziel
        //  hier ab und springt weiter (hoechstens 2 Minuten alt).
        try {
            const c = await caches.open('ws-push-ziel');
            await c.put('/__push-ziel', new Response(JSON.stringify({ ziel: ziel, zeit: Date.now() }),
                { headers: { 'Content-Type': 'application/json' } }));
        } catch (_) { /* egal - dann eben ohne Merkzettel */ }

        const fenster = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const f of fenster) {
            //  Laeuft Werkstudia schon, wird dieses Fenster benutzt -
            //  sonst oeffnen sich mit der Zeit zehn.
            if (f.url.indexOf(self.location.origin) !== 0) continue;
            if ('navigate' in f) {
                try { const n = await f.navigate(voll); if (n && 'focus' in n) return n.focus(); } catch (_) { /* weiter */ }
            }
            if ('focus' in f) return f.focus();
        }
        if (self.clients.openWindow) return self.clients.openWindow(voll);
        return null;
    })());
});
