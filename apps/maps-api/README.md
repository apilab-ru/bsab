# maps-api (BSAB API)

NestJS backend for **BSAB**, a Beat Saber map browser. It builds a PostgreSQL catalogue of maps by parsing [BeatSaver](https://beatsaver.com), adds song metadata and genre tags from [Discogs](https://www.discogs.com/developers) and ranked data from [BeatLeader](https://api.beatleader.xyz/swagger/index.html), and serves a filterable map list to the BSAB frontend.

Stack: NestJS 9, TypeORM, PostgreSQL 17. `tsc` compiles the app.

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
  | daily 03:00                  | Delete `errors` rows that are older than 30 days           |

- **Auth**: email/password login and registration. Bearer tokens via `passport-http-bearer` (from `@bsab/shared/auth`).

## API

Swagger UI: `https://localhost:3000/swagger` (dev, HTTPS with the bundled self-signed cert); production: `<host>/bsab/swagger`.

| Tag      | Endpoints                                                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `maps`   | `GET maps/list` (auth optional), `GET maps/:id`, `GET maps/tags`, `POST maps/showed`\*, `POST maps/not-work`, `POST maps/showed-list`\*        |
| `users`  | `POST users/login`, `POST users/registration`, `POST users/songs`_, `POST users/artists`_                                                      |
| `parser` | `GET parser/beat?page&reload`, `GET parser/songs`, `GET parser/songs/load`, `GET parser/songs/bl-ranked`, `GET parser/info`, `GET parser/stop` |

\* Requires `Authorization: Bearer <token>`.

All `/parser/` routes require a bearer token for a user listed in `ADMIN_USER_IDS`. Send the token in the `Authorization: Bearer <token>` header.

`maps/list` query parameters: `limit`, `offset`, `search`, `tagsPositive`, `tagsNegative`, `npsFrom`, `npsTo`, `orderField`, `orderDirection`.

## Configuration

The server reads its settings from environment variables. `src/app/config/config.ts` loads them and stops at startup with the name of the first missing variable.

| Variable          | Required | Purpose                                                                                               |
| ----------------- | -------- | ----------------------------------------------------------------------------------------------------- |
| `DB_HOST`         | Yes      | PostgreSQL host                                                                                       |
| `DB_PORT`         | No       | PostgreSQL port. Default: `5432`                                                                      |
| `DB_USERNAME`     | Yes      | PostgreSQL role                                                                                       |
| `DB_PASSWORD`     | Yes      | PostgreSQL password                                                                                   |
| `DB_DATABASE`     | Yes      | PostgreSQL database                                                                                   |
| `DISCSONGS_URL`   | Yes      | Discogs API URL                                                                                       |
| `DISCSONGS_TOKEN` | Yes      | Discogs API token                                                                                     |
| `CRON_ENABLED`    | No       | `false` turns off the cron jobs. Default: `true`                                                      |
| `ADMIN_USER_IDS`  | No       | Comma-separated user IDs that can access `/parser/`. An empty list denies all manual parser requests. |
| `PORT`            | No       | HTTP port. Default: `3000`                                                                            |

- **Local:** copy `.env.example` to `apps/maps-api/.env` and fill in the values. `nx serve maps-api` loads it with `node --env-file-if-exists`. Git ignores `.env`.
- **Production:** `/etc/maps-api/maps-api.env` on the VPS. See [Deployment](#deployment).
- `nx serve maps-api` starts the cron jobs above. Set `CRON_ENABLED=false` when the parsers must not write, for example in a rehearsal. Use the read-only role `bsab_ro` when you connect to the production database from a local API.
- `src/environments/environment.ts` (dev): no prefix, no delay between parser requests, HTTPS with `src/assets/cert/*.pem`.
- `src/environments/environment.prod.ts`: prefix `/bsab/`, 30 ms delay between parser requests, plain HTTP.
- The port comes from `PORT` (default `3000`).

## Database

- PostgreSQL 17 with the extensions `pg_trgm` and `unaccent`. The database owner can install them.
- TypeORM `synchronize` is **off**. The migrations in `src/migrations` make the schema. The server runs new migrations at start.
- Add each new migration class to `MIGRATIONS` in `src/migrations/index.ts`. The build makes one `main.js`, so file patterns do not work.
- `search_key(text)` removes case and accents. The search, the Recommended filter and the song match use it. The search expression in `maps-service.ts` must be the same as in `maps_search_idx`.
- `maps.score` is a generated column. The API does not return it.

```bash
npx nx db-migrate maps-api         # Run the new migrations on the DB_* database
```

### Local database

```bash
createdb bsab_dev
createdb bsab_test
```

Set `DB_HOST=localhost`, `DB_DATABASE=bsab_dev`, your role and password in `apps/maps-api/.env`. The server makes the schema at start.

## Run

```bash
npx nx serve maps-api          # npm run bsab
npx nx build maps-api --prod   # npm run bsab:build -> dist/apps/maps-api
npx nx test maps-api           # Unit tests. They do not need a database.
TEST_DATABASE_URL=postgres://user:password@localhost:5432/bsab_test \
  npx nx test-integration maps-api
```

The integration tests delete all objects in the test database and run the real migrations. They stop when the database name does not end with `_test`. The workflow `.github/workflows/test.yml` runs them with a `postgres:17` service for each pull request and before each deployment.

### Connect to production PostgreSQL through SSH

Use Node.js 24 and the read-only PostgreSQL role `bsab_ro` to test map reads against production. You need SSH access to the VPS and the password of this role.

1. Open a terminal and start the tunnel. Leave this terminal open while you use the API.

   ```bash
   ssh -N -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 \
     -L 127.0.0.1:15432:127.0.0.1:5432 root@92.53.119.95
   ```

   The tunnel listens on this computer at `127.0.0.1:15432`. It forwards connections to PostgreSQL at `127.0.0.1:5432` on the VPS.

2. Set these values in `apps/maps-api/.env`. Keep the `DISCSONGS_URL` and `DISCSONGS_TOKEN` values. Run `chmod 600 apps/maps-api/.env`.

   ```dotenv
   DB_HOST=127.0.0.1
   DB_PORT=15432
   DB_DATABASE=bsab
   DB_USERNAME=bsab_ro
   DB_PASSWORD=<password from /root/bsab-ro.env on the VPS>
   CRON_ENABLED=false
   ```

   The read-only role can only read. The migrations at start do nothing when the schema is current. API operations that write data report permission errors.

3. From the repository root in a second terminal, start the API on port `3100`.

   ```bash
   PORT=3100 npm run maps-api -- --watch=false
   ```

   Open `https://localhost:3100/swagger` or run the command below. The local API uses a self-signed certificate, so this check uses `curl -k`.

   ```bash
   curl -kf 'https://localhost:3100/maps/list?limit=1&orderField=createdAt&orderDirection=desc'
   ```

4. When you finish, press `Ctrl+C` in the API terminal, then in the SSH terminal.

## Deployment

A push to `master` runs `.github/workflows/deploy-apps.yml`. It runs the tests, builds `maps-api` for production and sends the release to the VPS. The VPS runs it as `maps-api.service` from `/opt/maps-api`. The service loads `/etc/maps-api/maps-api.env`. A failed health check restores the previous release, not the settings file. Nginx proxies `/bsab/` to port 3000. The `server-config` repository owns the service, the receiver and the database role.

The build output `dist/apps/maps-api` contains `main.js` and a generated `package.json`. `pg` comes from `apps/maps-api/package.json`, because TypeORM loads the driver at runtime.

## Structure

```
src/app/
  maps/     map list/detail/tags controller (services live in @bsab/shared/maps)
  parser/   BeatSaver, BeatLeader and Discogs clients, song/author entities, cron jobs
  users/    login/registration, user songs/artists import
  config/   config from environment variables, DB options and the entity list
src/migrations/   TypeORM migrations
integration/      integration tests with PostgreSQL
scripts/          migrate
```

Related libraries: `libs/bsab-shared` (entities, services, auth) and `libs/bsab-models` (shared interfaces).
