# BSAB

Tools for **Beat Saber** custom maps: a public map catalogue and a local companion to manage installed maps, playlists and Cinema videos.

App: https://bsab.apilab.ru/

## Schema
<img src="specs/schema.svg" width="100%">

## Projects

| Project                                     | Type | What it is                                                                                  |
| ------------------------------------------- | ---- | ------------------------------------------------------------------------------------------- |
| [`web`](apps/web/README.md)                 | app  | Public catalogue of Beat Saber maps: search, filter, preview, install.                      |
| [`local-web`](apps/local-web/README.md)     | app  | UI for the local API: manage local maps, playlists and Cinema videos.                       |
| [`maps-api`](apps/maps-api/README.md)       | app  | Backend: map catalogue parsed from BeatSaver and BeatLeader, users, tags.                   |
| [`local-api`](apps/local-api/README.md)     | app  | Local companion server: reads and installs maps in the Beat Saber folder, playlists, proxy. |
| [`ui-kit`](libs/ui-kit/README.md)           | lib  | Shared React components: filter, map card, map players, loaders.                            |
| [`shared`](libs/shared/README.md)           | lib  | Small framework-agnostic helpers (forms, Redux helpers, hashing).                           |
| [`bsab-shared`](libs/bsab-shared/README.md) | lib  | NestJS modules shared by the backends: auth, map and tag entities and services, settings.   |
| [`utils`](libs/utils/README.md)             | lib  | NestJS helpers: exception filter, error log service, auth guards.                           |
| [`bsab-models`](libs/bsab-models/README.md) | lib  | TypeScript models shared by the frontends and the backends.                                 |

Each project README has its stack, configuration, commands and structure. Run `npx nx graph` to see the dependency graph.

## Getting started

```bash
npm install
npx nx serve <project>
```

Rules for contributors are in [AGENTS.md](AGENTS.md) and [specs](specs/index.md).
