/* ======================================================================
   Werkstudia · Kleiner Server vor der Website (seit 30.10.2026)
   ----------------------------------------------------------------------
   Die Website besteht aus fertigen Dateien (Ordner public). Dieses
   Programm läuft nur für eine einzige Adresse: /kurse. Alles andere
   geht unverändert an die Dateien weiter (siehe run_worker_first in
   wrangler.jsonc - für alle anderen Adressen wird es gar nicht gefragt).

   /kurse liefert die Referenzkurse der Europäischen Zentralbank
   (EZB), damit die Preisseiten Euro-Preise ungefähr in eine andere
   Währung umrechnen können. Warum hier und nicht im Browser:
     - Besucher sprechen nur mit werkstudia.de, ihre Adresse geht an
       keinen fremden Dienst.
     - Die EZB wird höchstens alle paar Stunden gefragt, nicht bei
       jedem Seitenaufruf.
   Die EZB veröffentlicht werktags gegen 16 Uhr. Geholt wird, wenn
   der gemerkte Stand älter als 6 Stunden ist. Ist die EZB nicht
   erreichbar, kommt der letzte gute Stand (bis zu 30 Tage alt) -
   mit seinem Datum. Die Seite blendet die Umrechnung selbst aus,
   wenn dieses Datum zu alt ist (waehrung.js).
   ====================================================================== */

import '../public/kalender-ics.js';


const QUELLE = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';
const FRISCH = new Request('https://werkstudia.de/__kurse/frisch');
const LETZTER = new Request('https://werkstudia.de/__kurse/letzter');

export function lesen(xml) {
  const zeit = /time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(xml);
  if (!zeit) return null;
  const kurse = {};
  const muster = /currency=['"]([A-Z]{3})['"]\s+rate=['"]([0-9.]+)['"]/g;
  let t;
  while ((t = muster.exec(xml))) {
    const wert = parseFloat(t[2]);
    if (wert > 0 && isFinite(wert)) kurse[t[1]] = wert;
  }
  if (Object.keys(kurse).length < 5) return null;
  return { stand: zeit[1], quelle: 'Europäische Zentralbank', basis: 'EUR', kurse };
}

function antwort(text, status) {
  return new Response(text, {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status ? 'no-store' : 'public, max-age=3600'
    }
  });
}

function merken(text, sekunden) {
  return new Response(text, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + sekunden } });
}

export async function kurse(ctx, cache, holen) {
  const frisch = await cache.match(FRISCH);
  if (frisch) return antwort(await frisch.text());
  try {
    const ezb = await holen(QUELLE);
    if (!ezb.ok) throw new Error('EZB ' + ezb.status);
    const daten = lesen(await ezb.text());
    if (!daten) throw new Error('EZB-Antwort unlesbar');
    const text = JSON.stringify(daten);
    ctx.waitUntil(Promise.all([
      cache.put(FRISCH, merken(text, 6 * 3600)),
      cache.put(LETZTER, merken(text, 30 * 86400))
    ]));
    return antwort(text);
  } catch (e) {
    const alt = await cache.match(LETZTER);
    if (alt) return antwort(await alt.text());
    return antwort(JSON.stringify({ fehler: 'Kurse gerade nicht verfügbar' }), 503);
  }
}

/* ----------------------------------------------------------------------
   /kalender/<schluessel>.ics  (Pro, seit 31.10.2026)
   Kalender-Abo für Fristen und Nachfass-Termine. Google, Apple und
   Outlook rufen diese Adresse regelmäßig ab. Gefragt wird die
   Datenbank-Funktion kalender_feed mit dem ÖFFENTLICHEN Schlüssel aus
   public/config.js - kein Geheimnis in dieser Datei. Nur wer die
   geheime Adresse kennt, bekommt Termine; die Datenbank prüft, ob
   der Besitzer noch Pro hat. Unbekannter Schlüssel: 404.
   Den Kalendertext baut public/kalender-ics.js (dieselbe Fassung
   wie im Browser).
   ---------------------------------------------------------------------- */
export function konfiguration(js) {
  const url = /supabaseUrl:\s*'([^']+)'/.exec(js);
  const key = /supabaseKey:\s*'([^']+)'/.exec(js);
  return url && key ? { url: url[1], key: key[1] } : null;
}

export async function kalender(schluessel, holeConfig, holen) {
  const leer = (status) => new Response(status === 404 ? 'Unbekannter Kalender' : 'Gerade nicht erreichbar',
    { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(schluessel)) return leer(404);
  const k = konfiguration(await holeConfig());
  if (!k) return leer(503);
  let daten;
  try {
    const r = await holen(k.url + '/rest/v1/rpc/kalender_feed', {
      method: 'POST',
      headers: { apikey: k.key, Authorization: 'Bearer ' + k.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_schluessel: schluessel })
    });
    if (!r.ok) return leer(503);
    daten = await r.json();
  } catch (e) { return leer(503); }
  if (!daten || daten.ok !== true) return leer(404);
  const text = globalThis.WSIcs.bauen(daten.pro === false ? [] : daten.termine);
  return new Response(text, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="werkstudia-fristen.ics"',
      'Cache-Control': 'private, max-age=900',
      'X-Robots-Tag': 'noindex'
    }
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/kurse') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
      return kurse(ctx, caches.default, (u) => fetch(u, { headers: { 'User-Agent': 'werkstudia.de Kursabruf' } }));
    }
    const kal = /^\/kalender\/([^/]+)\.ics$/.exec(url.pathname);
    if (kal) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
      const holeConfig = async () => (await env.ASSETS.fetch(new Request(new URL('/config.js', url)))).text();
      return kalender(decodeURIComponent(kal[1]), holeConfig, (u, o) => fetch(u, o));
    }
    if (url.pathname.startsWith('/kalender/')) return new Response('Unbekannter Kalender', { status: 404 });
    return env.ASSETS.fetch(request);
  }
};
