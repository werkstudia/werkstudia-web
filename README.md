# Werkstudia

**The job platform and toolkit for working students (Werkstudenten) in Germany.**
Live at **[werkstudia.de](https://werkstudia.de)** · English: [werkstudia.de/en](https://werkstudia.de/en)

Werkstudia collects working-student jobs, rates how well each one fits a student's
situation (hours, semester, location) and explains the rules around the job in plain
language: the 20-hour rule, health insurance, taxes, Minijob vs. Werkstudent and more.

> **Status:** pre-launch. The waitlist is open, public launch is planned for
> 1 February 2027. The site is in active development – see [CHANGELOG.md](CHANGELOG.md).

## Features

- **Job search** with a fit score per job (hours per week, semester, distance, remote).
- **51 city pages** and **65 job-field pages** (`public/stadt/`, `public/beruf/`).
- **Guides (Ratgeber)** on the legal and financial side of working while studying,
  plus calculators (net pay, hours).
- **Application tools:** CV and cover-letter builder with PDF and Word export (runs
  entirely in the browser).
- **Calendar feed** (`/kalender/*.ics`) and **currency display** based on ECB reference
  rates (`/kurse`).
- German and English pages, installable as a PWA.

## Tech stack

- Plain **HTML, CSS and vanilla JavaScript** – no framework, no build step
- **Cloudflare Workers** (static assets + a small worker)
- **Supabase** (auth, database, edge functions) as backend
- Bundled libraries: supabase-js, pdfmake, docx (see `public/vendor/LIZENZEN.txt`)

## Repository structure

| Path | Content |
|---|---|
| `public/` | The website: pages, styles, scripts, images, fonts. Served as static assets. |
| `public/stadt/`, `public/beruf/` | Generated city and job-field landing pages |
| `public/vendor/` | Third-party libraries with their licenses |
| `worker/index.js` | Cloudflare Worker for `/kurse` (cached ECB rates) and `/kalender/*.ics` |
| `wrangler.jsonc` | Cloudflare deployment configuration |
| `.github/` | Issue / PR templates and the CI check |

## Getting started

```sh
git clone https://github.com/werkstudia/werkstudia-web.git
cd werkstudia-web
npx wrangler dev        # site + worker on http://localhost:8787
```

Without Wrangler you can serve `public/` with any static file server
(e.g. `npx serve public`); only the worker routes are missing then.

### Configuration

Put your own values into `public/config.js`:

| Key | Purpose |
|---|---|
| `supabaseUrl`, `supabaseKey` | Supabase project URL and **publishable** key |
| `turnstileSitekey` | Cloudflare Turnstile site key (optional) |
| `cloudflareToken` | Cloudflare Web Analytics token (optional) |

Never put a secret (e.g. the Supabase `service_role` key) into `public/` – everything
there is shipped to the browser. The database schema and server-side functions are
not part of this repository.

## Contributing

Bug reports, corrections to the guides and pull requests are welcome.
Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. Security issues: see
[SECURITY.md](SECURITY.md).

## License

Code: [MIT](LICENSE). Third-party libraries and fonts keep their own licenses.
Legal pages (Impressum, Datenschutz, AGB) in this repository contain placeholders.
