# Finances frontend

Website of [Finances Manager](https://front.finances.artadevs.tech), an app to keep track of expenses. Its API is in
[finances-backend](https://github.com/ArielMAJ/finances-backend).

Angular 22 (signals, without zone.js), TypeScript and Tailwind CSS. In English, Portuguese and Spanish, light and dark.

## Run it

With Node.js 24, and the API running at `http://localhost:8080`:

```bash
npm ci
npm start       # http://localhost:4200
npm run check   # format, lint and tests
npm run e2e     # tests in a browser, with the website and the API running
```

Or `docker compose up --build`, also at `http://localhost:4200`.

## Where things are

How the parts fit together: [docs/architecture.md](docs/architecture.md).

- `src/app/core`: the login (its token stays in a cookie that only the API reads), the requests to the API and the calculations.
- `src/app/pages`: one file for each page, which only loads when it opens.
- `src/app/components`: what the pages share.
- `src/app/i18n`: the texts of each language, and how it finds out which one to use. `languages.ts` says how to add one.
- `src/app/core/slide.ts`: the movement of everything that works as a switch.
- `src/styles.css`: the colors of the light and dark modes.
- `e2e`: the tests in a browser.
- `vercel.json`: the security headers. A new address that the page needs to reach goes in its `connect-src`.

## From a change to production

1. A pull request to `dev` runs CI: commit messages, format, lint, tests, known vulnerabilities, the build,
   and a browser that uses the whole system.
2. What gets to `dev` runs CI again. When there is enough for a release, run the _Release_ workflow on `dev`: it creates
   the release branch, with the version that the commits ask for.
3. Vercel deploys the release branch as a preview, and what gets to `main`, and `publish-release.yml` publishes the version on GitHub, with its tag.
