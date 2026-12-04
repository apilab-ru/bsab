# local-api (BSAB Local)

A local NestJS companion server for **BSAB**. It runs on the same PC as Beat Saber and gives the BSAB web client access to the game's local files: installed custom levels, playlists and map sources. It does not use a database. All state lives on disk.

Stack: NestJS 9 over HTTPS, port 3333. `tsc` compiles the app.

## Features

- **Installed maps**: reads `Beat Saber_Data/CustomLevels`, parses each map's `info.dat`, and caches the result in a per-map cache file.
- **Map files**: the levels folder is served statically under `/map/<id>/<file>` (covers, audio and so on).
- **Install maps**: unpacks every zip in `installPath` into `CustomLevels` and deletes the archives afterwards.
- **Cinema**: uploads a video and saves BeatSaberCinema settings for a map.
- **Playlists**: CRUD for `.bplist` files in the game's `Playlists` folder, plus adding a song to a playlist.
- **Proxy**: serves files from a local files directory, or zips a whole map folder on the fly (`proxy/source`).

## API

Swagger UI: `https://localhost:3333/swagger`

| Tag         | Endpoints                                                                                                                                                             |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `maps`      | `GET maps?offset&limit`, `GET maps/ids`, `GET maps/install`, `POST maps/:id/upload-video` (multipart field `video`, optional `details` JSON), `PATCH maps/:id/cinema` |
| `playlists` | `GET playlists`, `POST playlists`, `PATCH playlists/:id`, `DELETE playlists/:id`, `POST playlists/:playlistId/add-song/:songId`                                       |
| `proxy`     | `GET proxy/file?file=`, `GET proxy/source?file=` (zip of a map folder)                                                                                                |
| static      | `GET /map/<mapFolder>/<file>`                                                                                                                                         |

There is also a `local-parser` module (`GET parser/sync`) that syncs local maps with the remote BSAB API (`apiEndpoint`). It is currently disabled in `app.module.ts`.

## Configuration

All settings are in `src/environments/environment.ts`. **Edit the paths for your machine** before running:

| Key             | Default                                    | Meaning                                                                              |
| --------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| `port`          | `3333`                                     | HTTPS port (`PORT` env var overrides it)                                             |
| `levelsPath`    | `<gamePath>/Beat Saber_Data/CustomLevels/` | Installed custom maps                                                                |
| `playlistsPath` | `<gamePath>/Playlists/`                    | Game playlists                                                                       |
| `installPath`   | local downloads folder                     | Zip archives to install                                                              |
| `fileDir`       | `F:/beat-saber-files/`                     | Root for `proxy/file`                                                                |
| `apiEndpoint`   | `https://api2.apilab.ru/bsab`              | Remote BSAB API (used by `local-parser`)                                             |
| `ssl`           | `src/assets/cert/localhost*.pem`           | Self-signed cert. The server always runs on HTTPS so an HTTPS web client can call it |

The browser has to trust the bundled certificate (for example with [mkcert](https://github.com/FiloSottile/mkcert)). Otherwise requests from the web client will fail.

## Run

| Command                   | Purpose                                                                 |
| ------------------------- | ----------------------------------------------------------------------- |
| `npm run local-api`       | Development: builds, starts and restarts the server on each code change |
| `npm run local-api:start` | Daily use: builds a production bundle once and starts it                |

The bundle `dist/apps/local-api/main.js` does not include packages from `node_modules`. Node.js looks for packages in the parent folders of `main.js`, so the bundle uses the `node_modules` of this repository. You can start it from any working directory with `node <repo>/dist/apps/local-api/main.js`.

Keep the bundle inside the repository. If you copy `dist/apps/local-api` to another folder, it cannot find its packages.

## Structure

```
src/app/
  maps/          map reading, caching, install, cinema
  playlists/     .bplist CRUD
  proxy/         file proxy + map zip streaming
  local-parser/  (disabled) sync with the remote BSAB API
```
