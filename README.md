# Finances frontend

Website of [Finances Manager](https://front.finances.artadevs.tech), an app to keep track of expenses. Its API is in
[finances-backend](https://github.com/ArielMAJ/finances-backend).

Angular 22 (signals, without zone.js), TypeScript and Tailwind CSS.

## Run it

With Node.js 24, and the API running at `http://localhost:8080`:

```bash
npm ci
npm start       # http://localhost:4200
npm run check   # format, lint and tests
```

Or `docker compose up --build`, also at `http://localhost:4200`.

## Where things are

- `src/app/core`: the login (its token stays in a cookie that only the API reads), the requests to the API and the calculations.
- `src/app/pages`: one file for each page, which only loads when it opens.
- `src/app/components`: what the pages share.
- `src/styles.css`: the colors of the light and dark modes, which follow the system.
- `vercel.json`: the security headers. A new address that the page needs to reach goes in its `connect-src`.

## From a change to production

1. A pull request to `dev` runs CI: commit messages, format, lint, tests, known vulnerabilities and the build.
2. What gets to `dev` runs CI again and creates the release branch, with the version that the commits ask for.
3. Vercel deploys what gets to `main`.
