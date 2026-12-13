# PostgreSQL migration: code plan

## Purpose

This file gives the code changes for the [migration to PostgreSQL](implementation-plan.md#migration-to-postgresql). The implementation plan owns the schedule, the data errors (`DATA-*`), the database differences (`PG-*`) and the production change.

The SQL and TypeORM patterns in this file were tested with TypeORM 0.3.31, `pg` 8.23.1, PostgreSQL 17 and 116,697 generated maps.

## Order of the changes

A push to `master` deploys `maps-api`. Thus, only change 1 goes to `master` before the production change. Changes 2 to 6 go to the branch `postgresql`.

| Change | Content                        | Plan step | Merge target                              |
| ------ | ------------------------------ | --------- | ----------------------------------------- |
| 1      | Preparation that MySQL accepts | 2 and 4   | `master`, immediately                     |
| 2      | Driver, entities and schema    | 3         | `postgresql`                              |
| 3      | Queries and services           | 4         | `postgresql`                              |
| 4      | Integration tests and CI       | 2 and 5   | `postgresql`                              |
| 5      | Copy script                    | 6         | `postgresql`                              |
| 6      | Data repair                    | 7         | `postgresql`                              |
| 7      | Documentation and cleanup      | 9 and 10  | `postgresql`, then `master` after step 10 |

## Change 1. Preparation

These changes correct existing errors. They do not need PostgreSQL.

| File                                           | Change                                                                                                                                                                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parser/parser.controler.ts`                   | Add an error handler to `subscribe` in `parserPage`. Without it, a failed BeatSaver request can stop the process. Catch the errors of the cron methods also.                                                  |
| `settings-service.ts`, `errors-service.ts`     | Catch the errors of the `save` calls that nobody waits for. Write them to the log.                                                                                                                            |
| `parser/services/songs-service.ts`             | Wait for `songRepo.save(existSong)` and for `mapsService.updateItem`. Do not call `combineLatest` with an empty list.                                                                                         |
| `parser/services/parser-beat-saver.service.ts` | In `updateMaps`, save only the fields that change. Do not save `blRankedDate`. This stops the `NaN` errors (DATA-4). Remove the unused methods `filterIncorrectMaps`, `getErrorsByType` and `parseErrorList`. |
| `maps-service.ts`                              | Add `updateFields`. It saves only the given columns of each map. `updateMaps`, `songs-service.ts` and `beat-leader.service.ts` use it. Remove `updateItem`.                                                   |
| `parser/services/beat-leader.service.ts`       | Use `HH` in the date format.                                                                                                                                                                                  |
| `maps-service.ts`                              | Add `maps.id` as the second sort field.                                                                                                                                                                       |
| `config/config.ts`, `app.module.ts`            | Add the optional variable `CRON_ENABLED`. The default is `true`. When it is `false`, do not import `ScheduleModule`. Move `ScheduleModule.forRoot()` from `parser.module.ts` to `app.module.ts`.              |
| `apps/web/src/app/models/search.ts`            | Change `bkRankedDate` to `blRankedDate`.                                                                                                                                                                      |

Check: read the `maps-api.service` log for 24 hours after the deployment. There must be no restart and no new `NaN` errors. Count the new `errors` rows by error text. Only the DATA-3 and DATA-7 errors can remain. The PostgreSQL schema corrects them.

## Change 2. Driver, entities and schema

### Packages

- Add `pg` to the root `package.json` and to `apps/maps-api/package.json`. Remove `mysql` from `apps/maps-api/package.json`.
- Move `mysql` to `devDependencies`. Only the copy script uses it. Add `@types/pg` to `devDependencies`.

### Connection

| File                   | Content                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| `config/db-env.ts`     | `loadDbConfig()` reads the `DB_*` variables. The scripts use it without the other variables. |
| `config/entities.ts`   | `ENTITIES`, the list of all entities.                                                        |
| `config/db-options.ts` | `buildDbOptions(connection)`. The server, the scripts and the integration tests use it.      |
| `config/db-config.ts`  | `DB_CONFIG = buildDbOptions(config.db)`.                                                     |

```ts
export function buildDbOptions(
  db: DbConnection | { url: string }
): DataSourceOptions {
  return {
    type: 'postgres',
    ...db,
    entities: ENTITIES,
    migrations: MIGRATIONS,
    migrationsRun: true,
    synchronize: false,
    extra: { max: 5, options: '-c timezone=UTC' },
  };
}
```

- Change the default port to `5432`.
- `npx nx db-migrate maps-api` runs the new migrations on the `DB_*` database.
- `MIGRATIONS` is a list of imported classes in `apps/maps-api/src/migrations/index.ts`. Do not use file patterns, because the build makes one `main.js`.
- The server runs new migrations at start. Only one server process runs, so a lock is not necessary.

### Entities

Give each column an explicit type and `nullable` value. Use the column names that exist now, so the API does not change.

| Entity              | Change                                                                                                                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MapEntity`         | `difs`: `text[]`. `tags`: `int[]`. `difsDetails` and `stats`: `jsonb`. `bpm`, `minNps` and `maxNps`: `double precision`. Dates: `timestamptz`. All text: `text`. Add `score` and `blRanked`. |
| `SongEntity`        | `tags`: `int[]`. Names: `text`. `subName`, `band` and `discId` are nullable. Add `updatedAt` with `@UpdateDateColumn`.                                                                       |
| `SettingsEntity`    | `id`: `@PrimaryColumn` with `text`. `data`: `jsonb`. Add `time` with `@UpdateDateColumn`.                                                                                                    |
| `ErrorEntity`       | `error` and `data`: `text`. `date`: `@CreateDateColumn` with `timestamptz`.                                                                                                                  |
| `AuthorEntity`      | `id`: `@PrimaryColumn`, because BeatSaver gives the ID. `name` and `avatar`: `text` (DATA-7). `hash`, `avatar` and `curator` are nullable.                                                   |
| `TagEntity`         | `name`: `text`, unique. The column `createAt` moves with its default value.                                                                                                                  |
| `UserMapShowEntity` | `id` is a `number` in the TypeScript type. Add `@Unique(['userId', 'mapId'])`.                                                                                                               |
| `UserEntity`        | `email`, `password` and `token` are nullable.                                                                                                                                                |
| `BandEntity`        | Remove it. The table is empty and no code uses it.                                                                                                                                           |

PostgreSQL calculates `score`. The application does not write it, and the API does not return it:

```ts
@Column({
   type: 'double precision',
   select: false,
   insert: false,
   update: false,
   nullable: true,
})
score?: number;
```

### First migration

File: `apps/maps-api/src/migrations/<timestamp>-init.ts`. Write the SQL manually. Put each statement in its own `query` call.

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE FUNCTION search_key(value text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
AS $$ SELECT lower(public.unaccent('public.unaccent', value)) $$;

-- In CREATE TABLE maps:
--   score double precision
--     GENERATED ALWAYS AS ((stats->>'score')::double precision) STORED

CREATE INDEX maps_created_idx ON maps ("createdAt" DESC NULLS LAST, id DESC);
CREATE INDEX maps_score_idx ON maps (score DESC NULLS LAST, id DESC);
CREATE INDEX maps_tags_idx ON maps USING gin (tags);
CREATE INDEX maps_song_idx ON maps ("songId");
CREATE INDEX maps_search_idx ON maps USING gin (
   search_key(name || E'\n' || "songName" || E'\n' || description) gin_trgm_ops
);

CREATE UNIQUE INDEX users_email_idx ON users (lower(email));
CREATE INDEX songs_name_idx ON songs (name);
CREATE INDEX user_songs_user_idx ON user_songs (user_id);
CREATE INDEX user_artists_user_idx ON user_artists (user_id);
CREATE INDEX errors_date_idx ON errors (date);
```

- The sort order of each index must be the same as the sort order of the query, including `NULLS LAST`. Otherwise PostgreSQL reads the full table.

- The `bsab` role owns the database. It can install these two extensions without superuser access.
- Use `GENERATED BY DEFAULT AS IDENTITY` for generated IDs. The copy script must insert the old IDs.
- Do not add foreign keys (DATA-7).
- Do not add indexes for `minNps`, `maxNps`, `bpm` and `blRankedDate` until the rehearsal shows that they are necessary.

## Change 3. Queries and services

### `maps-service.ts`

| Filter or sort | New code                                                                                                        | Corrects   |
| -------------- | --------------------------------------------------------------------------------------------------------------- | ---------- |
| `tagsPositive` | `maps.tags @> :tagsPositive`, with the number list as the parameter.                                            | PG-1       |
| `tagsNegative` | `NOT (maps.tags && :tagsNegative)`                                                                              | PG-1       |
| `search`       | `search_key(maps.name \|\| E'\n' \|\| maps.songName \|\| E'\n' \|\| maps.description) LIKE search_key(:search)` | PG-4       |
| `scoreFrom`    | `maps.score >= :score`                                                                                          | PG-1       |
| `blRanked`     | `maps.blRanked`                                                                                                 | PG-3       |
| `ranked`       | `maps.ranked = :ranked`, with a boolean parameter.                                                              | -          |
| `dateFrom`     | `maps.createdAt >= :dateFrom`. Do not use `DATE()`, because it prevents the use of the index.                   | PG-12      |
| `showed`       | `EXISTS` for `true` and `NOT EXISTS` for `false`. Do not put the user ID in the SQL text.                       | -          |
| `recommended`  | See below. Remove `distinctOn` and the joins.                                                                   | PG-4, PG-5 |
| Other filters  | Put `maps.` before each property name.                                                                          | PG-7       |
| Sort           | `NULLS LAST` for descending and `NULLS FIRST` for ascending. Then `maps.id` in the same direction.              | PG-6       |

The SQL expression in the search must be the same as in the index. If it is different, PostgreSQL reads the full table.

```sql
(
   search_key(maps.songName) IN
      (SELECT search_key(song) FROM user_songs WHERE user_id = :userId)
   OR search_key(maps.songSubName) IN
      (SELECT search_key(song) FROM user_songs WHERE user_id = :userId)
   OR search_key(maps.songAuthorName) IN
      (SELECT search_key(artist) FROM user_artists WHERE user_id = :userId)
)
```

Other changes in this file and in `interfaces/map.ts`:

- Change `OrderField.score` to `maps.score`.
- Make the tag lists in one helper that accepts only numbers.
- In `markAsShowedList`, remove duplicate IDs and save in batches of 1,000. Two equal IDs cause an error (PG-8). A list with 40,000 views also failed, because one query accepts a maximum of 65,535 parameters.

### Other services

| File                           | Change                                                                                                                                                                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tags-service.ts`              | Insert with `orIgnore()`, because `tags.name` is now unique. Ignore empty names. Change `hipHopRock` to `hipHopRap` in `TAGS_CAST_MAP`.                                                                                             |
| `songs-service.ts`             | Use `IsNull()` when the band is `null`. TypeORM ignores `band: null`, so a song without a band now matches each song with the same name. Remove accents in `prepareSongName` (`song-name.ts`).                                      |
| `beat-leader.service.ts`       | Remove `uncertainDate`. Save `blRanked: true` and a date or `NULL`. Use `Date` objects, not formatted text. `GET parser/songs/bl-ranked?full=true` loads all the dates.                                                             |
| `parser-beat-saver.service.ts` | Remove duplicates from `difs` and use the order of the `Difficulty` enum. Remove `\u0000` from text. Remove the limit of 250 characters for names. The conversion is in `beat-saver-convert.ts`, so the repair script uses it also. |
| `authors-service.ts`           | Save only the author columns. Remove `\u0000` from the name.                                                                                                                                                                        |
| `users.service.ts`             | Use a lower-case email for registration and login. Save songs and artists in batches.                                                                                                                                               |
| `errors-service.ts`            | Add `deleteOlderThan(days)`. The job `deleteOldErrorsJob` in `parser.controler.ts` runs it each day at 03:00 with 30 days.                                                                                                          |

## Change 4. Integration tests and CI

- Add the target `test-integration` to `apps/maps-api/project.json` with its own Jest configuration `jest.integration.config.ts`. `npm test` must operate without a database.
- The tests are in `apps/maps-api/integration/*.integration.ts`. `test-db.ts` makes the schema and the fixture maps.
- The tests use `TEST_DATABASE_URL`. They run the real migrations in an empty database. They stop when the database name does not end with `_test`.
- Use a small set of fixture maps. Do not call external services.

| Test             | Cases                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Filters          | Included and excluded tags, text in a different case and with accents, a description match, score, BeatLeader and dates. |
| Guests and users | Hidden maps without a cover, viewed and not viewed maps, recommended maps by song, second name and artist.               |
| Sort and pages   | Maps without a score in the two directions. Pages of maps with equal dates contain each map one time.                    |
| List and count   | The count is equal to the list length for each filter.                                                                   |
| Saves            | Emoji, decimal `bpm`, a repeated `upsert`, duplicate views and more than 65,535 parameters.                              |
| Songs            | Two songs with the same name, one with a band and one without a band.                                                    |
| Users            | Login with an email in a different case. A second registration with the same email fails.                                |

GitHub Actions:

- Add the workflow `test.yml` for pull requests. It runs lint, the unit tests and the integration tests with a `postgres:17` service.
- In `deploy-apps.yml`, call `test.yml` before `build`.

## Change 5. Copy script

Folder: `apps/maps-api/scripts/copy-mysql/`. The script runs on a developer computer through two SSH tunnels. The server does not need it.

Command: `npx nx copy-mysql maps-api [-- --replace]`.

| Variable                | Content                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `SOURCE_MYSQL_URL`      | `mysql://user:password@host:port/bsab`, a read-only account.                         |
| `LEGACY_MYSQL_DATABASE` | The database with the dump of 2026-12-02 on the same server. Default: `bsab_legacy`. |
| `TARGET_DATABASE_URL`   | `postgres://user:password@host:port/bsab`.                                           |

| File         | Content                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.ts`    | Reads the arguments and the environment, runs the steps and shows the report.                                                                                             |
| `source.ts`  | Reads MySQL with `charset: 'utf8mb4'`, `dateStrings: true` and the session time zone `+00:00`.                                                                            |
| `convert.ts` | Pure functions that convert one row. It has unit tests.                                                                                                                   |
| `target.ts`  | Runs the migrations, empties the tables, writes batches of 1,000 rows and sets the ID sequences.                                                                          |
| `verify.ts`  | Compares the row counts and a checksum of the converted rows. The checksum does not depend on the row order, because MySQL and PostgreSQL sort text in a different order. |

Sequence:

1. Connect to the databases. Stop when the target has users and the argument `--replace` is missing.
2. Run the PostgreSQL migrations.
3. Read `tags`. Make a map from each duplicate tag ID to the ID that stays.
4. In one transaction, copy `tags`, `authors`, `users`, `user_songs`, `user_artists`, `user_map_show`, `settings`, `songs` and `maps`.
5. Set the ID sequences. Run `ANALYZE`.
6. Compare the data. Show the number of rows, conversions and differences.

Conversion rules:

| Source value                                | Result                                                                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `difs` text with commas                     | A list in the order of the `Difficulty` enum.                                                                                    |
| `tags` in `maps` and `songs`                | The new tag IDs without `null`, the empty tag and duplicates.                                                                    |
| `blRankedDate` with any value               | `blRanked` is `true` and the date is `NULL`. The old dates have time zone and format errors. Change 6 loads all the dates again. |
| `maps` `datetime` equal to the legacy value | The value minus 3 hours, in UTC (DATA-1).                                                                                        |
| Other `maps` `datetime` values              | The same value in UTC.                                                                                                           |
| `timestamp` values                          | The same value in UTC. MySQL stores them in UTC.                                                                                 |
| Duplicate tag names                         | The tag with the lowest ID stays. The other IDs change to it.                                                                    |
| `tinyint(1)`                                | A boolean.                                                                                                                       |
| Text with `\u0000`                          | The text without this character.                                                                                                 |

For DATA-1, restore the dump of 2026-12-02 into a new MySQL database `bsab_legacy` with the playbook `mysql-restore.yml`. The script compares each date of a map with the same field in `bsab_legacy.maps`.

Do not copy `errors`, `genres`, `songs_bands` and `maps.showed`. The script never prints emails, password hashes or tokens.

## Change 6. Data repair

Folder: `apps/maps-api/scripts/repair-maps/`. The script uses the API `https://api.beatsaver.com/maps/ids/<ids>` with a maximum of 50 IDs.

Command: `npx nx repair-maps maps-api [-- --apply] [--delay=<ms>] [--limit=<n>] [--restart]`. The script uses the `DB_*` variables.

- Save the last completed map ID in `settings`. After a stop, the script continues from this ID.
- Wait between the requests. When the response is `429`, wait for a longer time and try again.
- Update the name, the description, the song fields, the dates and the statistics. Use the same conversion function as `ParserBeatSaverService`.
- Add the missing authors. Add the missing maps with the normal daily reload.
- The full song name changed when `prepareSongName` of the new song name or of the new artist is not equal to the stored song. This also finds the cut names (DATA-5).
- Set `maps.songId` to `NULL` when the full song name changed. `parseSongsFromMaps` then makes the song again. Delete songs that no map uses.
- Dates that differ by less than one second are equal. MySQL `datetime` rounded the BeatSaver milliseconds.
- With `--limit`, the script stops after the given number of maps. It deletes the songs and loads the BeatLeader dates only after the last map.
- Run the full load of BeatLeader dates.
- Before the first write, show the number of changes for 100 maps. Continue only with the argument `--apply`.

## Change 7. Documentation and cleanup

| Repository      | File                                   | Change                                                                            |
| --------------- | -------------------------------------- | --------------------------------------------------------------------------------- |
| `bsab`          | `apps/maps-api/.env.example`           | Port `5432`, `CRON_ENABLED`.                                                      |
| `bsab`          | `apps/maps-api/README.md`              | PostgreSQL, migrations, the tunnel, the tests and `maps-api.service`. Remove PM2. |
| `bsab`          | `apps/maps-api/deploy`, `project.json` | Remove `ecosystem.config.cjs`. The server runs `maps-api.service`, not PM2.       |
| `bsab`          | `scripts/copy-mysql`, `package.json`   | Remove the script and `mysql` after step 10.                                      |
| `server-config` | `maps-api.service`                     | `After=postgresql.service` and `Wants=postgresql.service`.                        |
| `server-config` | `vars/postgresql.yml`                  | Add `bsab`.                                                                       |
| `server-config` | New playbook `bsab-database.yml`       | Create the `bsab` role, the database and the read-only role.                      |

## Verification

- Run the [local checks](contributing.md#local-checks) and `npx nx test-integration maps-api`.
- Build `maps-api` for production. Start `main.js` with an empty PostgreSQL database. Make sure that it makes the schema and that `GET /bsab/maps/list` returns an empty list.
- Run the copy script two times. Make sure that the second result is the same.
- Run `EXPLAIN` for the search. Make sure that it uses `maps_search_idx`.
- Compare the old API and the new API as [step 8](implementation-plan.md#step-8-rehearsal) tells.
