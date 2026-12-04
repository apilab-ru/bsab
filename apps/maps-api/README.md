# maps-api (BSAB API)

NestJS backend for **BSAB**, a Beat Saber map browser. It builds a MySQL catalogue of maps by parsing [BeatSaver](https://beatsaver.com), adds song metadata and genre tags from [Discogs](https://www.discogs.com/developers) and ranked data from [BeatLeader](https://api.beatleader.xyz/swagger/index.html), and serves a filterable map list to the BSAB frontend.

Stack: NestJS 9, TypeORM, MySQL. `tsc` compiles the app.

## Features

- **Map catalogue** with paging, full-text search, positive and negative tag filters, NPS range and sorting.
- **Per-user state**: maps marked as "showed" are hidden for that user. Users can import liked songs and artists.
- **Background parsing** with `@nestjs/schedule`:

  | Schedule                     | Job                                                        |
  | ---------------------------- | ---------------------------------------------------------- |
  | every 15 min                 | Parse new BeatSaver maps (`parser/beat`)                   |
  | daily 22:23                  | Full BeatSaver re-parse (`reload=true`)                    |
  | every 5 min (:00)            | Extract songs/authors from maps (`parser/songs`)           |
  | every 5 min (:30)            | Load song metadata/tags from Discogs (`parser/songs/load`) |
  | every 3rd day of week, 00:00 | Update BeatLeader ranked info (`parser/songs/bl-ranked`)   |

- **Auth**: email/password login and registration. Bearer tokens via `passport-http-bearer` (from `@bsab/shared/auth`).

## API

Swagger UI: `https://localhost:3000/swagger` (dev, HTTPS with the bundled self-signed cert); production: `<host>/bsab/swagger`.

| Tag      | Endpoints                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `maps`   | `GET maps/list` (auth optional), `GET maps/:id`, `GET maps/tags`, `POST maps/showed`\*, `POST maps/not-work`, `POST maps/showed-list`          |
| `users`  | `POST users/login`, `POST users/registration`, `POST users/songs`_, `POST users/artists`_                                                      |
| `parser` | `GET parser/beat?page&reload`, `GET parser/songs`, `GET parser/songs/load`, `GET parser/songs/bl-ranked`, `GET parser/info`, `GET parser/stop` |

\* Requires `Authorization: Bearer <token>`.

`maps/list` query parameters: `limit`, `offset`, `search`, `tagsPositive`, `tagsNegative`, `npsFrom`, `npsTo`, `orderField`, `orderDirection`.

## Configuration

The server reads its settings from environment variables. `src/app/config/config.ts` loads them and stops at startup with the name of the first missing variable.

| Variable          | Required | Purpose                     |
| ----------------- | -------- | --------------------------- |
| `DB_HOST`         | Yes      | MySQL host                  |
| `DB_PORT`         | No       | MySQL port. Default: `3306` |
| `DB_USERNAME`     | Yes      | MySQL user                  |
| `DB_PASSWORD`     | Yes      | MySQL password              |
| `DB_DATABASE`     | Yes      | MySQL database              |
| `DISCSONGS_URL`   | Yes      | Discogs API URL             |
| `DISCSONGS_TOKEN` | Yes      | Discogs API token           |
| `PORT`            | No       | HTTP port. Default: `3000`  |

- **Local:** copy `.env.example` to `apps/maps-api/.env` and fill in the values. `nx serve maps-api` loads it with `node --env-file-if-exists`. Git ignores `.env`.
- **Production:** put the variables in `.env` next to `main.js`. PM2 loads it through `ecosystem.config.cjs`. See [Deployment](#deployment).
- `nx serve maps-api` starts the cron jobs above. Use the dedicated read-only user when you connect to the production database from a local API.

- MySQL with `utf8mb4`. TypeORM `synchronize` is **off**, so the schema has to exist already. Entities: maps, tags, user map views, settings, errors, songs, authors, bands, user songs and artists, users.
- `src/environments/environment.ts` (dev): no prefix, no delay between parser requests, HTTPS with `src/assets/cert/*.pem`.
- `src/environments/environment.prod.ts`: prefix `/bsab/`, 30 ms delay between parser requests, plain HTTP.
- The port comes from `PORT` (default `3000`).

## Run

```bash
npx nx serve maps-api          # npm run bsab
npx nx build maps-api --prod   # npm run bsab:build -> dist/apps/maps-api
npx nx test maps-api
```

### Connect to production MySQL through SSH

Use Node.js 24 and the read-only MySQL account `bsab_mac_ro` to test map reads against production. You need SSH access to the VPS and the password for this database account.

1. Open a terminal and start the tunnel. Leave this terminal open while you use the API.

   ```bash
   ssh -N -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 \
     -L 127.0.0.1:13306:172.17.0.1:3306 root@92.53.119.95
   ```

   The tunnel listens on this computer at `127.0.0.1:13306`. It forwards connections to MySQL at `172.17.0.1:3306` on the VPS.

2. Set these values in `apps/maps-api/.env`. If the file is missing, copy `apps/maps-api/.env.example` first. Enter the database password. Keep the existing `DISCSONGS_URL` and `DISCSONGS_TOKEN` values or supply them if they are missing.

   ```dotenv
   DB_HOST=127.0.0.1
   DB_PORT=13306
   DB_DATABASE=bsab
   DB_USERNAME=bsab_mac_ro
   DB_PASSWORD=<read-only database password>
   ```

   Run `chmod 600 apps/maps-api/.env` to restrict access to the file. Git ignores it. This MySQL account has only `SELECT` access to `bsab`. Map reads work, while API operations and cron jobs that write data can report permission errors.

3. From the repository root in a second terminal, start the API on port `3100`.

   ```bash
   PORT=3100 npm run maps-api -- --watch=false
   ```

   Open `https://localhost:3100/swagger` or run the command below. The local API uses a self-signed certificate, so this check uses `curl -k`.

   ```bash
   curl -kf 'https://localhost:3100/maps/list?limit=1&orderField=createdAt&orderDirection=desc'
   ```

4. When you finish, press `Ctrl+C` in the API terminal, then in the SSH terminal. If the API reports `ECONNREFUSED 127.0.0.1:13306`, reopen the tunnel before starting the API again.

## Deployment

The server runs the API with PM2 behind Nginx. Nginx proxies `bsab-api.apilab.ru` and `/bsab/` to port 3000.

The build output `dist/apps/maps-api` contains:

| File                   | Purpose                                                                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.js`              | The bundle. It does not include packages from `node_modules`.                                                                                                     |
| `package.json`         | Generated. Lists the runtime packages at the versions of the build. `mysql` comes from `apps/maps-api/package.json`, because TypeORM loads the driver at runtime. |
| `ecosystem.config.cjs` | PM2 config from `apps/maps-api/deploy`. Starts `main.js` with `--env-file=.env`.                                                                                  |

Requirements on the server: Node.js 24 and pnpm 10. pnpm keeps one store for all apps and links packages from it, so apps share disk space but keep their own versions.

First deployment:

1. Build: `npx nx build maps-api --prod`.
2. Upload the content of `dist/apps/maps-api` to `/var/www/bsab`.
3. Create `/var/www/bsab/.env` from `.env.example`. Run `chmod 600 /var/www/bsab/.env`. FTP accounts must not read it.
4. In `/var/www/bsab`, run `pnpm install --prod`.
5. Replace the old PM2 process: `pm2 delete main && pm2 start /var/www/bsab/ecosystem.config.cjs && pm2 save`.
6. Delete old `main.js` copies in `/var/www/bsab`. Old bundles contain the credentials in plain text.

Next deployments: upload the build without `.env`, run `pnpm install --prod` when `package.json` changed, then run `pm2 restart bsab-api`.

## Structure

```
src/app/
  maps/     map list/detail/tags controller (services live in @bsab/shared/maps)
  parser/   BeatSaver, BeatLeader and Discogs clients, song/author entities, cron jobs
  users/    login/registration, user songs/artists import
  config/   config from environment variables, DB config
```

Related libraries: `libs/bsab-shared` (entities, services, auth) and `libs/bsab-models` (shared interfaces).
