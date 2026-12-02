# Bsab

Nx monorepo (Nx 15, React 18, NestJS 9, TypeScript) with tools for **Beat Saber** custom maps.

The Ratopia companion app (`ratopia-dictionary`) moved to its own repo, `ratopia-monorepo`, with its git history.
`maps-api` and `local-api` (plus `bsab-shared` and `utils`) moved here from `nest-monorepo`, with their git history.

## Projects

| Project                                     | Type | Path               | What it is                                                                                                      |
| ------------------------------------------- | ---- | ------------------ | --------------------------------------------------------------------------------------------------------------- |
| [`web`](apps/web/README.md)                 | app  | `apps/web`         | Public catalogue of Beat Saber maps: search, filter, preview, install.                                          |
| [`local-web`](apps/local-web/README.md)     | app  | `apps/local-web`   | UI for a local API: manage local maps, playlists and Cinema videos.                                             |
| [`maps-api`](apps/maps-api/README.md)       | app  | `apps/maps-api`    | NestJS + TypeORM/MySQL backend: map catalogue parsed from BeatSaver/BeatLeader, users, tags. Port 3000.         |
| [`local-api`](apps/local-api/README.md)     | app  | `apps/local-api`   | NestJS (HTTPS) local companion: reads/installs maps in the Beat Saber folder, playlists, file proxy. Port 3333. |
| [`ui-kit`](libs/ui-kit/README.md)           | lib  | `libs/ui-kit`      | Shared React components: filter, map card, map players, loaders.                                                |
| [`shared`](libs/shared/README.md)           | lib  | `libs/shared`      | Small framework-agnostic helpers (forms, Redux helpers, hashing).                                               |
| [`bsab-shared`](libs/bsab-shared/README.md) | lib  | `libs/bsab-shared` | NestJS modules shared by the backends: auth, map/tag entities and services, settings.                           |
| [`utils`](libs/utils/README.md)             | lib  | `libs/utils`       | NestJS helpers: exception filter, error log service, auth guards.                                               |
| [`bsab-models`](libs/bsab-models/README.md) | lib  | `libs/bsab-models` | TypeScript models shared with the backend API.                                                                  |

Dependency graph (run `npx nx graph` for the live version):

```
web                ──> ui-kit, bsab-models, shared
local-web          ──> ui-kit, bsab-models
ui-kit             ──> bsab-models
maps-api           ──> bsab-shared, bsab-models, utils
local-api          ──> bsab-shared, bsab-models, utils
bsab-shared        ──> bsab-models, utils
```

### Import aliases (`tsconfig.base.json`)

| Alias            | Points to                |
| ---------------- | ------------------------ |
| `@bsab/api/*`    | `libs/bsab-models/src/*` |
| `@bsab/shared/*` | `libs/bsab-shared/src/*` |
| `@bsab/ui-kit/*` | `libs/ui-kit/src/*`      |
| `@shared/*`      | `libs/shared/src/*`      |
| `@utils/*`       | `libs/utils/src/*`       |

## Getting started

```bash
git clone <repo-url>
npm install
```

`maps-api` reads database and API credentials from `apps/maps-api/.env`, which Git ignores. See [configuration](apps/maps-api/README.md#configuration) and [connecting to production MySQL through SSH](apps/maps-api/README.md#connect-to-production-mysql-through-ssh).

## Common commands

```bash
npx nx serve web                  # http://localhost:4200
npx nx serve local-web            # http://localhost:4212
npx nx storybook ui-kit           # http://localhost:4400
npx nx serve maps-api             # https://localhost:3000 (npm run maps-api)
npx nx serve local-api            # https://localhost:3333

npx nx build <project>            # production build to dist/apps/<project>
npx nx test <project>             # Jest unit tests
npx nx lint <project>             # ESLint
npx nx affected:test              # test only projects changed vs. master
```

## Backends

| App         | Backend                                                                             | Configured in                      |
| ----------- | ----------------------------------------------------------------------------------- | ---------------------------------- |
| `web`       | `maps-api`, deployed at `https://api2.apilab.ru/bsab`, plus an optional `local-api` | `apps/web/src/environments/`       |
| `local-web` | `local-api` at `https://localhost:3333/`                                            | `apps/local-web/src/environments/` |

`maps-api` runs on shared hosting through Phusion Passenger (see `apps/maps-api/src/.htaccess`).

## Tooling

- **Nx 15.2** with the `@nrwl/react`, `@nrwl/webpack`, `@nrwl/node`, `@nrwl/jest` and `@nrwl/storybook` plugins.
  The default project is `web`, so `npm start`, `npm run build` and `npm test` use `web`.
- **Babel** compiles the React apps (`compiler: "babel"`); the NestJS apps use `tsc`. Styles are SCSS, mostly CSS modules (`*.module.scss`).
- **Jest 28** for tests, **ESLint 8** and **Prettier 2** (single quotes) for code style.
- **Storybook 6.5** for `ui-kit`.
- **knip** is installed and can find unused files, exports and dependencies: `npx knip`.

## Generating code

```bash
npx nx g @nrwl/react:app my-app                         # new application
npx nx g @nrwl/react:lib my-lib                         # new library (add an alias to tsconfig.base.json)
npx nx g @nrwl/react:component my-cmp --project=my-app  # new component
npx nx g @nrwl/react:storybook-configuration my-lib     # add Storybook to a project
```

The generator defaults in `nx.json` use SCSS, Jest and ESLint.
