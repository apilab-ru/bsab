# Stack

## Purpose

This file gives the technologies of `maps-api` and the rules for its database.

## Requirements

### Database

| ID   | Rule                                                                                                                                                                      |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DB-1 | `maps-api` uses PostgreSQL 17 on the VPS with the extensions `pg_trgm` and `unaccent`. The role `bsab` owns the database `bsab`. The role `bsab_ro` can only read.        |
| DB-2 | TypeORM `synchronize` is off. Each schema change is a migration in `apps/maps-api/src/migrations`. Add the class to `MIGRATIONS` in `index.ts`. Do not use file patterns. |
| DB-3 | The server runs new migrations at start. `npx nx db-migrate maps-api` runs them on the `DB_*` database.                                                                   |
| DB-4 | Give each entity column an explicit type and `nullable` value. Use `text` for text, `timestamptz` in UTC for dates and `double precision` for decimal numbers.            |
| DB-5 | Use `search_key()` to compare text without case and accents. The search expression in `maps-service.ts` must be the same as in `maps_search_idx`.                         |
| DB-6 | The sort order of an index must be the same as the sort order of its query, including `NULLS LAST` and `NULLS FIRST`. Add `maps.id` as the last sort field.               |
| DB-7 | Put `maps.` before each property name in a query builder condition. Do not put user values in the SQL text. Use parameters.                                               |
| DB-8 | Save a part of a loaded map with `MapsService.updateFields`. Do not save a full loaded entity again.                                                                      |
| DB-9 | Split a write with many rows into batches of 1,000 rows. One query accepts a maximum of 65,535 parameters.                                                                |

### Tests

- Test each new query with `npx nx test-integration maps-api`. The tests need `TEST_DATABASE_URL` with a database name that ends with `_test`.
- `npm test` must operate without a database.

## Verification

- Run the [local checks](contributing.md#local-checks) and `npx nx test-integration maps-api`.
- Run `EXPLAIN ANALYZE` for a new list or count query on a copy of the production data. Make sure that it uses an index.
