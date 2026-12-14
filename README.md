# Werkstudia – Website

Source code of [werkstudia.de](https://werkstudia.de), a job platform and toolkit for
working students (Werkstudenten) in Germany: job search, salary/hours/tax/insurance
guides, application tools (CV and cover letter builder) and a Pro plan.

Plain HTML, CSS and vanilla JavaScript – no build step. Hosted on Cloudflare Workers
(static assets) with Supabase as backend.

## Structure

| Path | Content |
|---|---|
| `public/` | The website (HTML pages, styles, scripts, images, fonts). Served as static assets. |
| `public/vendor/` | Bundled third-party libraries (supabase-js, pdfmake, docx) with their licenses. |
| `worker/index.js` | Small Cloudflare Worker: `/kurse` (cached ECB exchange rates) and `/kalender/*.ics` (calendar feed). |
| `wrangler.jsonc` | Cloudflare deployment config. |

## Run locally

```sh
npx wrangler dev
```

Or serve `public/` with any static file server (worker routes won't be available then).

## Configuration

Set your own values in `public/config.js`:

- `supabaseUrl` / `supabaseKey` – Supabase project URL and **publishable** key
- `turnstileSitekey` – Cloudflare Turnstile site key (optional)
- `cloudflareToken` – Cloudflare Web Analytics token (optional)

Never put a secret (e.g. Supabase `service_role`) into `public/`.
The database schema and server-side functions are not part of this repository.

## License

MIT – see [LICENSE](LICENSE). Legal pages (Impressum, Datenschutz etc.) contain placeholders.
