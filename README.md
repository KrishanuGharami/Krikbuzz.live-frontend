# Krikbuzz Live frontend

React, Vite, Tailwind, and PWA frontend for Krikbuzz Live. The backend is maintained separately at `KrishanuGharami/Krikbuzz.live-backend`.

## Local development

```sh
npm ci
```

Set `VITE_PUBLIC_API_URL=http://localhost:3000` in `.env.local`, start the backend on port 3000, then run:

```sh
npm run dev
```

Vite proxies `/api` and `/ws` to the local backend. To build the static site, run `npm run build`.

## Render deployment

Deploy this repository as a Render Static Site with the included `render.yaml`. The blueprint installs from `package-lock.json`, builds the Vite app, and rewrites client-side routes to `index.html`. Set `VITE_PUBLIC_API_URL` to the backend's public origin, without a trailing slash, before the build. In the backend service, set `CORS_ORIGINS` to this site's exact origin.

The API base URL is embedded at build time. Do not put database credentials, JWT secrets, admin passwords, or AI provider keys in this repository or in any `VITE_*` setting.
