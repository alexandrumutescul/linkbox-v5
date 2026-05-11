# Linkbox

Linkbox is a single-process bookmark manager: one Node/Express server exposes the JSON API, initializes a local SQLite database, and serves the built React SPA. It is designed for low-cost Node hosts where a persistent disk and one small process fit within a $15/month budget.

## Requirements

- Node.js 20 or newer
- npm
- A host or volume with persistent local disk for the SQLite database file

## Environment

Copy the example file and edit the values before starting production:

```sh
cp .env.example .env
```

Required:

- `LINKBOX_API_TOKEN` — bearer token required by bookmark API routes such as `/api/bookmarks`. Health checks remain unauthenticated.

Optional:

- `PORT` — HTTP port for `npm start` (defaults to `3000`).
- `NODE_ENV` — use `production` for the compiled single-process server. The `npm start` script sets this automatically.
- `LINKBOX_DATABASE_PATH` — SQLite file path. Defaults to `./data/linkbox.sqlite`.
- `LINKBOX_DATA_DIR` — directory used for the default `linkbox.sqlite` when `LINKBOX_DATABASE_PATH` is not set.

For production, point `LINKBOX_DATABASE_PATH` (or `LINKBOX_DATA_DIR`) at a persistent disk path so bookmarks survive restarts and deployments.

## Install, build, and start

```sh
npm install
cp .env.example .env
# edit .env and set a strong LINKBOX_API_TOKEN
npm run build
LINKBOX_API_TOKEN=your-secret-token npm start
```

`npm run build` compiles the Express server to `dist/src/server/index.js` and emits the Vite client to `dist/client`. `npm start` runs only the compiled Node server; no separate Vite process is needed in production.

## Health check

After starting the server, verify it with:

```sh
curl http://localhost:3000/api/health
```

A healthy server returns JSON similar to:

```json
{"status":"healthy","service":"Linkbox","timestamp":"2025-01-01T00:00:00.000Z"}
```

The SPA is available at `/`, and deep links such as `/bookmarks` fall back to the built `index.html`. API paths stay JSON endpoints; for example `/api/bookmarks` requires `Authorization: Bearer <LINKBOX_API_TOKEN>`.

## Low-cost single-process deployment

1. Provision a minimal Node host with persistent local storage.
2. Install dependencies with `npm ci` or `npm install`.
3. Set environment variables, especially `LINKBOX_API_TOKEN` and a persistent `LINKBOX_DATABASE_PATH` such as `/var/lib/linkbox/linkbox.sqlite`.
4. Run `npm run build` during deployment.
5. Run `npm start` as the only web process.
6. Configure the host health check to call `/api/health`.

This deployment model avoids external databases and paid services. SQLite writes to the configured local file, so the database path must be backed by persistent storage if the host rebuilds or restarts containers.
