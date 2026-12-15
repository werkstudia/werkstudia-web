# Contributing to Werkstudia

Thanks for helping! Werkstudia is maintained by a small team, so clear and small
contributions get reviewed fastest.

## Ways to help

- **Report a bug** – use the *Bug report* issue template (page, device, browser, steps).
- **Correct a guide** – rules on hours, insurance or taxes change. Please link an
  official source (e.g. a law, the Deutsche Rentenversicherung or the Krankenkasse).
- **Suggest a feature** – use the *Feature request* template and describe the problem first.
- **Send a pull request** – see below.

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Keep each PR focused on one change.
3. Test your change in the browser on desktop **and** mobile width.
4. If you change text on a German page, change the English counterpart too
   (and the other way round).
5. Run the syntax check that CI runs:
   ```sh
   for f in worker/index.js public/*.js; do node --check "$f" || exit 1; done
   ```
6. Fill in the pull request template.

## Code style

- Plain HTML, CSS and vanilla JavaScript – please don't add frameworks or a build step.
- No new third-party requests (trackers, CDNs): visitors should only talk to
  werkstudia.de and the services listed in the privacy policy.
- Accessibility matters: semantic HTML, labels for form fields, sufficient contrast.
- Never commit secrets. `public/` is shipped to every visitor.

## Code of conduct

Be respectful and constructive. We follow the
[Contributor Covenant](https://www.contributor-covenant.org/version/2/1/code_of_conduct/).
