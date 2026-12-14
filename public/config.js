/* ============================================================
   Werkstudia · Konfiguration
   ------------------------------------------------------------
   Hier stehen nur OEFFENTLICHE Werte. Dieser Schluessel darf im
   Browser sichtbar sein - genau dafuer ist er gemacht. Was damit
   moeglich ist, entscheiden die Zugriffsregeln in Supabase.

   Der geheime Schluessel (service_role) gehoert NIEMALS
   in diese Datei.
   ============================================================ */

window.WERKSTUDIA_CONFIG = {
    supabaseUrl: 'https://YOUR-PROJECT-REF.supabase.co',
    supabaseKey: 'YOUR-SUPABASE-PUBLISHABLE-KEY',

    /*  Cloudflare Turnstile. Der Sitekey ist oeffentlich - er gehoert
        in die Seite, damit das Raetsel ueberhaupt erscheinen kann. Der
        zugehoerige geheime Schluessel liegt bei Supabase und wird dort
        gegen Cloudflare geprueft.

        Steht hier nichts, verhaelt sich die Seite wie frueher: kein
        Widget, kein Token. Dann muss aber auch bei Supabase unter
        "Bot and Abuse Protection" der Schutz AUS sein, sonst weist der
        Server jede Anmeldung ab.  */
    turnstileSitekey: 'YOUR-TURNSTILE-SITEKEY',

    /*  Cloudflare Web Analytics. Der Token ist oeffentlich und
        gehoert in die Seite. Solange hier nichts steht, wird gar
        nicht gezaehlt - die Seite laedt dann auch nichts nach.
        Den Token gibt es im Cloudflare-Konto unter
        Analytics & Logs -> Web Analytics.  */
    cloudflareToken: ''
};
