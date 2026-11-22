# maps-api (BSAB API)

NestJS backend for **BSAB**, a Beat Saber map browser. It builds a MySQL catalogue of maps by parsing [BeatSaver](https://beatsaver.com), adds song metadata and genre tags from [Discogs](https://www.discogs.com/developers) and ranked data from [BeatLeader](https://api.beatleader.xyz/swagger/index.html), and serves a filterable map list to the BSAB frontend.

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

Create the git-ignored **`src/app/config/config.ts`**, typed by `config.d.ts`:

```ts
// apps/maps-api/src/app/config/config.ts
import { Config } from './config.d';

export const config: Config = {
  db: { host: 'localhost', username: 'root', password: '', database: 'bsab' },
  discsongs: { url: 'https://api.discogs.com', token: '<discogs token>' },
};
```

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

## Deployment

Runs under Phusion Passenger. See `src/.htaccess`, which is copied into the build output. `src/postbuild.js` rewrites module paths to a shared `node_modules`. Its `dir` is a hard-coded Windows path, so adjust it before running.

## Structure

```
src/app/
  maps/     map list/detail/tags controller (services live in @bsab/shared/maps)
  parser/   BeatSaver, BeatLeader and Discogs clients, song/author entities, cron jobs
  users/    login/registration, user songs/artists import
  config/   DB config (+ git-ignored config.ts)
```

Related libraries: `libs/bsab-shared` (entities, services, auth) and `libs/bsab-models` (shared interfaces).
