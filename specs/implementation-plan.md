# Implementation plan

| Order | Plan                                                | Estimate  |
| ----- | --------------------------------------------------- | --------- |
| 1     | [Migration to PostgreSQL](#migration-to-postgresql) | 10.5 days |
| 2     | [Discogs genres](#discogs-genres)                   | 10 days   |

Do the migration first. Then the Discogs plan writes its new columns and filters only once.

## Migration to PostgreSQL

### Purpose

The VPS uses fewer resources, because it runs only one database server. The `maps-api` server moves to the PostgreSQL 17 server that already runs on the VPS. Then the MySQL server stops.

### Scope

- In scope: the `maps-api` database, its entities, its queries, its deployment, its data errors and its documentation.
- Not in scope: a change from TypeORM to a different ORM, new API features and `local-api`. `local-api` has no database.
- Not in scope: a move of the databases `crm_lang`, `filecab` and `leads`. They are not important and do not delay the stop of MySQL.

### Decisions

| ID   | Decision                                                                                                                                |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------- |
| PD-1 | The purpose is to decrease the resource usage of the VPS.                                                                               |
| PD-2 | A maintenance stop of a maximum of 1 hour is permitted.                                                                                 |
| PD-3 | The database uses the PostgreSQL 17 server on the same VPS. MySQL stops after the migration.                                            |
| PD-6 | The databases `crm_lang`, `filecab` and `leads` are not important. Only a backup is necessary before MySQL stops.                       |
| PD-4 | Keep TypeORM. Do not change to Prisma at the same time. Two large changes together make errors difficult to find.                       |
| PD-5 | For an unknown BeatLeader date, the API returns `NULL` and the new `blRanked` flag. The `web` application does not read `blRankedDate`. |

### Current state

The numbers come from the production dump of 2026-12-02.

| Area   | State                                                                                                                                                                   |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Driver | `mysql` 2.18.1 with TypeORM 0.3.31. The root `package.json` and `apps/maps-api/package.json` contain the driver.                                                        |
| Schema | The dump contains it. The repository has no migrations and `synchronize` is off.                                                                                        |
| Data   | 116,697 maps, 85,819 songs, 11,854 authors, 435 tags, 2,510 views, 1,136 liked songs, 685 artists and 2 users. 8,710 maps have no cover URL and are hidden from guests. |
| Errors | The `errors` table has 49,437 rows. It is approximately 40% of the data.                                                                                                |
| Unused | `genres`, `songs_bands` and the column `maps.showed` have no use in the code.                                                                                           |
| Tests  | `maps-api` has one test file, for `UsersService`. The map queries have no tests.                                                                                        |
| Server | `maps-api.service` with the settings in `/etc/maps-api/maps-api.env`. A push to `master` deploys it. A failed health check restores the old release, not the settings.  |
| Writes | Cron jobs start with the server and write every 5 and 15 minutes. Two users write views.                                                                                |

A trial with the `maps` and `songs` tables on a local PostgreSQL 17 server gave these results. A Mac is faster than the VPS.

| Item                                        | Result                              |
| ------------------------------------------- | ----------------------------------- |
| Conversion of the dump                      | 37 seconds                          |
| Load and indexes                            | Less than 10 seconds                |
| Size of `maps`                              | 165 MB of data and 80 MB of indexes |
| Size of `songs`                             | 12 MB                               |
| List by date, tag or score, and text search | 1 to 3 ms                           |
| Count by tag and NPS                        | 63 ms                               |

### Differences to correct

| ID    | MySQL behavior in the code                                                                                | Problem in PostgreSQL                                                                                                | Solution                                                                                                         |
| ----- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| PG-1  | `JSON_CONTAINS` and `JSON_EXTRACT` in `maps-service.ts` and `interfaces/map.ts`.                          | These functions do not exist. Double quotes contain names, not text.                                                 | Use `int[]` for the tags with `@>` and `&&`. Put the score in a generated column.                                |
| PG-2  | The column types `set`, `json` and `double` in `mapEntity.ts`.                                            | TypeORM does not start with `set` or `double`.                                                                       | Use `text[]`, `jsonb` and `double precision`. Remove duplicates from `difs` and keep the order of the MySQL set. |
| PG-3  | `blRankedDate` contains `0000-00-00 00:00:00` for an unknown date. The API returns it.                    | This date is not valid.                                                                                              | Add a `blRanked` flag. Set the 480 unknown dates to `NULL`.                                                      |
| PG-4  | `LIKE` and `=` ignore case and accents. All the text columns use `general_ci` or `unicode_ci` collations. | They compare case and accents. Search, login by email, the song match and the Recommended filter give fewer results. | Use a SQL function that removes case and accents. Use a lower-case email.                                        |
| PG-5  | `distinctOn` in the Recommended filter. TypeORM ignores it for MySQL.                                     | TypeORM adds `DISTINCT ON`. The query fails, because the sort starts with a different column.                        | Use `EXISTS` conditions, not joins.                                                                              |
| PG-6  | `NULL` is the lowest value in a sort.                                                                     | `NULL` is the highest value. Maps without a value come first in a descending sort.                                   | Set `NULLS LAST` for descending and `NULLS FIRST` for ascending sorts.                                           |
| PG-7  | Names without quotes, such as `blRankedDate is not NULL`.                                                 | PostgreSQL changes the name to lower case and does not find the column.                                              | Use `maps.` before each property name. TypeORM then adds the quotes.                                             |
| PG-8  | `upsert` for `user_map_show` accepts the same map two times in one request.                               | The query fails.                                                                                                     | Remove duplicate IDs first and save in batches. Keep the unique index on `userId` and `mapId`.                   |
| PG-9  | `SettingsEntity.id` is a generated number in the entity, but the code saves text such as `parserProcess`. | The save fails.                                                                                                      | Use a text primary key.                                                                                          |
| PG-10 | TypeORM maps a `number` without a type to an integer. `bpm` is `double(8,3)` and has decimals.            | A decimal value in an integer column fails.                                                                          | Set explicit types for all numbers. Use `double precision` for `bpm`.                                            |
| PG-11 | The columns have length limits, for example 30 characters for `songs.name`.                               | Long text and the character `\u0000` cause errors.                                                                   | Use `text`. Remove `\u0000` in the parser and in the copy script.                                                |
| PG-12 | `maps` uses `datetime`. It has no time zone, and the values are mixed. See DATA-1.                        | Dates can move by some hours.                                                                                        | Use `timestamptz` and UTC. Correct the old values in the copy.                                                   |

Also add `maps.id` as the second sort field. Without it, pages can repeat or lose maps that have the same sort value. This problem is also in MySQL.

### Data errors to correct

| ID     | Error                                                                                                                                                                                                               | Solution                                                                                                                    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| DATA-1 | The old server saved `maps` dates in Moscow time. The new server reads them as UTC. In production, maps added before the server move are 3 hours ahead of BeatSaver. The new maps are correct.                      | When a value is equal to the value in the dump of 2026-12-02, subtract 3 hours. Do not change other values. Keep this dump. |
| DATA-2 | The backup script used the 3-byte `utf8` character set. The dump of 2026-12-02 has no emoji. In production, approximately 5% of the sampled maps from before the move lost their emoji.                             | The backup script now uses `utf8mb4`. Load the names and the descriptions from BeatSaver again.                             |
| DATA-3 | The songs and artists columns of `maps` do not accept emoji, and some columns are too short. The errors table shows 35 maps that are not in the dump for this reason.                                               | Use `text`. Load the missing maps again.                                                                                    |
| DATA-4 | `beat-leader.service.ts` and the zero date cause the value `NaN`. Each daily reload fails for 461 ranked maps. This makes 82% of the errors.                                                                        | PG-3 corrects it. Also use `HH`, not `hh`, in the date format. Load the BeatLeader dates again.                             |
| DATA-5 | `songs.name` has a limit of 30 characters. 8,533 names have exactly this length and are probably cut. 684 groups of songs are duplicates.                                                                           | Make the songs again from `maps`. Keep `discId` only when the full name did not change.                                     |
| DATA-6 | 160 maps have `null` in `tags` and 87 maps have duplicate tags.                                                                                                                                                     | Remove these values in the copy.                                                                                            |
| DATA-7 | 11,106 maps have an author that is not in `authors`. `authors.avatar` has a limit of 100 characters, but the Gravatar URLs have 104 characters. `authors.name` does not accept emoji. 90 views have an unknown map. | Use `text` for `avatar` and `name`. Do not add foreign keys for these columns in this migration.                            |
| DATA-8 | The `errors` table gets the same errors again on each run. From 2026-09-01 to 2026-12-01, it got approximately 500 rows each day for approximately 3,950 maps and authors. Each row keeps the full entity.          | Correct DATA-3, DATA-4 and DATA-7. Do not copy the old rows. Delete rows that are older than 30 days.                       |

### Solution

- Keep TypeORM. Add the `pg` driver and remove `mysql`.
- Make the schema with TypeORM migrations. Keep `synchronize` off.
- Copy the data with a TypeScript script in the repository. Read the live MySQL database with `utf8mb4`. Use the dump only for rehearsals and for DATA-1.
- Do not copy the `errors` rows and the unused tables. This removes approximately 100 MB.
- Use a short maintenance stop for the final copy. Do not write to two databases at the same time.

### Steps

The [code plan](postgresql-migration.md) gives the changes in each file.

One day is one working day of one developer who knows the repository.

| Step | Work                                 | Estimate      | Depends on |
| ---- | ------------------------------------ | ------------- | ---------- |
| 1    | Remaining audit                      | 0.5 day       | -          |
| 2    | Local and CI environment             | 0.5 day       | 1          |
| 3    | Schema and entities                  | 1.5 days      | 2          |
| 4    | Queries                              | 1.5 days      | 3          |
| 5    | Integration tests                    | 1.5 days      | 4          |
| 6    | Copy script                          | 1 day         | 3          |
| 7    | Data repair from the source services | 1 day         | 6          |
| 8    | Rehearsal                            | 0.5 day       | 5, 7       |
| 9    | Production change                    | 1 day         | 8          |
| 10   | Stop of MySQL                        | 0.5 day       | 9          |
|      | Reserve                              | 1 day         |            |
|      | **Total**                            | **10.5 days** |            |

#### Step 1. Remaining audit

- [x] Examine the schema, the collations, the row counts and the incorrect values in the dump.
- [x] Find the other databases on the MySQL server.
- [x] Correct `mysql-backup.sh` in `server-config` (DATA-2).
- [ ] Make a new dump. Make sure that it contains `SET NAMES utf8mb4` and emoji.
- [ ] Record the memory and CPU usage of MySQL, PostgreSQL and `maps-api` on the VPS. Step 10 compares them.
- [ ] Find the cause of the short API failures. On 2026-12-11, some requests returned `502` or had a timeout. Read the `maps-api.service` log.

#### Step 2. Local and CI environment

- [x] Add a setup command for a local PostgreSQL 17 database.
- [x] Add a setting that turns off the cron jobs. Rehearsals must not start the parsers.
- [x] Run the integration tests with PostgreSQL 17 in GitHub Actions before the deployment job.

Result (2026-12-13): `apps/maps-api/README.md` gives the local setup (`createdb`, `npx nx db-migrate maps-api`). The workflow `test.yml` runs for pull requests, and `deploy-apps.yml` calls it before `build`. The workflow has not run on GitHub yet.

#### Step 3. Schema and entities

Context: `mapEntity.ts`, `song.entity.ts`, `settings.entity.ts`, `error.entity.ts`, `user.entity.ts`, `userMapShowEntity.ts`, `db-config.ts`.

- [x] Change the driver and the connection settings. Remove the `charset` setting. Set a small connection pool.
- [x] Set an explicit type and the `NULL` rule for each column (PG-2, PG-3, PG-9 to PG-12).
- [x] Write the first migration and a command that runs migrations.
- [x] Add unique indexes for the views, `tags.name` and the user email.
- [x] Add a GIN index for `maps.tags`, one trigram index for the search and indexes for the date and the score.
- [x] Use `text` for `authors.avatar` and `authors.name` (DATA-7).
- [x] Delete `errors` rows that are older than 30 days automatically (DATA-8).

Result (2026-12-13): the production build made the schema in an empty database and `GET /bsab/maps/list` returned an empty list. `maps_created_idx` uses `NULLS LAST`. With the default order, the date list did not use the index.

#### Step 4. Queries

Context: `maps-service.ts`, `interfaces/map.ts`, `beat-leader.service.ts`, `songs-service.ts`, `users.service.ts`.

- [x] Change the tag, score and BeatLeader conditions (PG-1, PG-3, PG-7).
- [x] Change the search, the login and the song match (PG-4).
- [x] Change the Recommended filter, the sort order and the view import (PG-5, PG-6, PG-8).
- [x] Remove the MySQL zero date and correct the date format in `beat-leader.service.ts` (DATA-4).
- [x] Remove the unused methods `filterIncorrectMaps`, `getErrorsByType` and `parseErrorList` from `parser-beat-saver.service.ts`. `parseErrorList` sets `minNps` to the maximum NPS.
- [ ] One day after the deployment of change 1, count the new `errors` rows by error text. Only the DATA-3 and DATA-7 errors can remain. Explain each other error.
- [x] Correct the key `bkRankedDate` in `apps/web/src/app/models/search.ts`. Now the API ignores it and sorts by `createdAt`.

Result (2026-12-13): the code is on the branch `postgresql`. The check of the `errors` rows needs the deployment of change 1.

#### Step 5. Integration tests

- [x] Test each filter and each sort field with a real PostgreSQL database.
- [x] Test the list and the count with the same filter. Test paging with equal sort values.
- [x] Test `upsert`, views, login, registration, settings and the parser with fixtures.

Result (2026-12-13): 23 integration tests pass with a local PostgreSQL 17 (`npx nx test-integration maps-api`).

#### Step 6. Copy script

- [x] Read MySQL with a read-only account. Write in batches and in one fixed table order.
- [x] Convert the values from the two tables above. Stop on an unknown value and show the row ID.
- [x] Merge the duplicate tag `hyperpop` and remove the empty tag. Replace the old tag IDs in `maps.tags` and `songs.tags`.
- [x] Set each ID sequence to the highest ID after the copy.
- [x] Make the script safe to run again from the start.
- [x] Compare the row counts and a checksum of the converted rows.

Result (2026-12-13, Mac, dump of 2026-12-02 in a local MySQL 8.4 as `bsab` and `bsab_legacy`): 30 to 37 seconds, all row counts and checksums equal. The second run with `--replace` gave the same checksums. Conversions: 433 of 435 tags (1 merged, 1 empty), 933 maps with `blRanked`, 160 maps with `null` in `tags`, 87 maps with duplicate tags. In this rehearsal, the source and the legacy database were the same dump, so all `maps` dates moved by 3 hours. The dates of a sample of maps were then equal to BeatSaver, except for the milliseconds.

#### Step 7. Data repair from the source services

This step can run after the production change, while the API operates.

- [ ] Load all the maps from BeatSaver again in batches of 50 IDs. This is approximately 2,350 requests. Obey the rate limit.
- [ ] Update the names, the descriptions, the song fields, the dates and the authors (DATA-1, DATA-2, DATA-7).
- [ ] Add the maps that are missing (DATA-3).
- [ ] Load the BeatLeader dates again (DATA-4). Make the songs again (DATA-5).
- [ ] Keep maps that BeatSaver does not return.

Result (2026-12-13): the script `npx nx repair-maps maps-api` is ready. On the local copy, the preview of 100 maps showed 74 maps with changes: 61 statistics, 20 song links, 13 artists, 7 descriptions, 4 names and 4 dates. 3 maps were not on BeatSaver. `--apply --limit=100` added 14 authors, and the next run continued after the saved map ID. The step runs after the production change.

#### Step 8. Rehearsal

- [ ] Copy a new dump with `utf8mb4`. Record the duration on the VPS hardware.
- [ ] Send the same requests to the old API and the new API. Compare the IDs, the order and the totals. Explain each difference.
- [ ] Examine the slow queries with `EXPLAIN ANALYZE`.
- [ ] Do the rollback one time.

#### Step 9. Production change

Context: the `server-config` repository.

- [ ] Create the `bsab` role and database with an Ansible playbook. `filecab-api/configure-database.py` is an example.
- [ ] Add `bsab` to `playbooks/vars/postgresql.yml`. Make a backup and restore it one time.
- [ ] Change `mysql.service` to `postgresql.service` in `maps-api.service`.
- [ ] Stop `maps-api.service`. This also stops the cron jobs. Make a MySQL backup.
- [ ] Run the migrations, the copy and the comparison.
- [ ] Change the `DB_*` values in `/etc/maps-api/maps-api.env` and keep a copy of the old file. Turn off the cron jobs.
- [ ] Merge the branch. The merge deploys `maps-api` and starts the service.
- [ ] Examine the list, the filters, the login and the views. Then turn on the cron jobs.
- [x] Update `.env.example`, the default port `5432` and `apps/maps-api/README.md`. The README still describes PM2.

#### Step 10. Stop of MySQL

The MySQL server also has the databases `crm_lang`, `filecab` and `leads`. They do not move. After the stop, the API of `crm-lang.apilab.ru`, the old API `api2.apilab.ru/file-cab/` and the programs that use `leads` do not operate.

- [ ] Keep the MySQL `bsab` database read-only for 14 days.
- [ ] Make a last backup of all four databases with `utf8mb4`. Restore it one time and keep it.
- [ ] Stop the old FileCab API. Then stop and disable `mysql.service`. Keep its files for 30 days.
- [ ] Remove MySQL and the old FileCab API from the baseline and the backup playbooks in `server-config`.
- [ ] Compare the memory and CPU usage with step 1.

### Rollback

- Before the API accepts writes: restore the old settings file and the old release. Restore both, because the old release cannot use PostgreSQL.
- After the API accepts writes: the same steps. Export the new views first. The parsers can load the new maps again.

### Verification

- Run the [local checks](contributing.md#local-checks) and the integration tests.
- Make sure that each copied table has the expected number of rows and that the comparison shows no unexplained difference.
- Compare 100 old maps and 100 new maps with BeatSaver. Make sure that the dates are equal and that the emoji are correct.
- Search the same word in lower case and in upper case. Make sure that the totals are equal.
- Create a user, log in and open a map. Make sure that the server saves the view and that the IDs do not conflict.
- Run each cron job one time. Make sure that the `errors` table has no new database errors (DATA-8).
- Run the daily reload one time. Make sure that it updates the 461 maps of DATA-4 without errors.
- Make sure that the 35 maps of DATA-3 and the authors of DATA-7 are in the database, with their emoji and their full text.

## Discogs genres

### Purpose

The `web` application shows detailed music genres from [Discogs](https://www.discogs.com/developers) on each map. The user can filter the maps by these genres.

### Current state

| Area           | State                                                                                                                                                                             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Import         | `SongsService.loadSongs` runs every 5 minutes for 20 songs. It takes the first Discogs search result and adds its genres and styles to `songs.tags` and `maps.tags`.              |
| Matches        | In the dump of 2026-12-02, Discogs gave a result for 12,693 of 85,819 songs (15%). Cut song names are a possible cause. See DATA-5.                                               |
| Production     | `GET /maps/tags` returns 445 tags. In samples of 100 maps, 11 to 18 maps have a tag with an ID above 49. These names are from the Discogs vocabulary. Recent maps have them also. |
| `web`          | It uses the fixed `TAGS` list in `libs/ui-kit/src/filter/models/tags.ts` (IDs 1 to 44). It hides all the other tags.                                                              |
| Specifications | `functionality.md` has no requirements for Discogs genres.                                                                                                                        |

### Problems to correct

| ID  | Problem                                                                                                                                                                     | Source                                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| P-1 | The importer does not compare the result with the title and the artist. A wrong song can give wrong genres.                                                                 | `songs-meta-api.service.ts`              |
| P-2 | 20 requests start together. One failed request stops the full batch. The next run can select the same songs again.                                                          | `songs-service.ts`, `loadSongs`          |
| P-3 | A song with no result gets `discId = 0`. The importer does not try it again.                                                                                                | `songs-service.ts`, `loadSongs`          |
| P-4 | `songs.tags` starts with the BeatSaver tags of a map. Other maps of the same song then get these tags, for example `accuracy` or `speed`. These tags describe only one map. | `songs-service.ts`, `parseSongsFromMaps` |
| P-5 | `maps.tags` mixes BeatSaver tags and Discogs genres. The source of a tag is not known.                                                                                      | `mapEntity.ts`                           |
| P-6 | Discogs `Hip Hop` becomes `hipHopRock` (49). The BeatSaver tag is `hipHopRap` (25). Thus, the filter does not find these maps. The table also has two `hyperpop` tags.      | `tags-service.ts`, `TAGS_CAST_MAP`       |
| P-7 | `GET /parser/songs/load` starts an import without authentication.                                                                                                           | `parser.controler.ts`                    |

### Solution

- Keep the BeatSaver tags in `maps.tags`. Put the Discogs genres in a new JSON column `maps.genres`.
- Keep the Discogs data of a song only in `songs`. Copy the genres from the song to its maps.
- Get the genre names from the API. Do not add 400 names to the fixed list in `ui-kit`.

### Steps

One day is one working day of one developer who knows the repository.

| Step | Work                       | Estimate    | Depends on |
| ---- | -------------------------- | ----------- | ---------- |
| 1    | Decisions and requirements | 0.5 day     | -          |
| 2    | Data model                 | 1.5 days    | 1          |
| 3    | Importer                   | 2 days      | 2          |
| 4    | API                        | 1 day       | 2          |
| 5    | Web                        | 2 days      | 4          |
| 6    | Import of existing songs   | 1 day       | 3          |
| 7    | Release                    | 0.5 day     | 5, 6       |
|      | Reserve                    | 1.5 days    |            |
|      | **Total**                  | **10 days** |            |

Step 6 also needs unattended run time. Assumption: 95,700 songs at most (the highest song ID in production) and 60 requests each minute. The result is approximately 27 hours. At the current speed of 20 songs each 5 minutes, it is approximately 17 days.

#### Step 1. Decisions and requirements

Context: [Functionality](functionality.md), the open decisions below.

- [ ] Get an answer for each open decision.
- [ ] Add a Discogs genres section with requirements to `functionality.md`.
- [ ] Read the current Discogs API terms. Record the rate limit, the attribution text and the rules for stored data.

#### Step 2. Data model

Context: `mapEntity.ts`, `song.entity.ts`, `parser-beat-saver.service.ts`.

- [ ] Write the SQL migration and the rollback. TypeORM `synchronize` is off.
- [ ] Add `maps.genres`. Add the genres, the import status and the date of the last attempt to `songs`.
- [ ] Stop the copy of BeatSaver tags between maps (P-4).
- [ ] Update `maps.tags` from BeatSaver in the daily reload. This removes the incorrect tags.
- [ ] Merge the duplicate tags and correct the `hipHop` mapping (P-6).

#### Step 3. Importer

Context: `songs-service.ts`, `songs-meta-api.service.ts`, `tags-service.ts`.

- [ ] Get some results for each song. Compare the normalized title and artist. Save no genres when the match is weak (P-1).
- [ ] Send requests one after the other, below the rate limit. Obey the `429` response.
- [ ] Isolate the error of each song and save it with `ErrorsService` (P-2).
- [ ] Try failed songs again. Try songs with no result again after a longer delay (P-3).
- [ ] Protect the manual import endpoint (P-7).
- [ ] Add unit tests for the match, the retry, the rate limit and the tag mapping. Use fixtures.

#### Step 4. API

Context: `maps.controler.ts`, `maps-service.ts`, `libs/bsab-models`.

- [ ] Return `genres` in `GET /maps/list` and `GET /maps/:id`.
- [ ] Add a genre list endpoint with the name and the number of maps.
- [ ] Add include and exclude filters for genres. Use them in the list, the count and the count cache key.
- [ ] Measure the query time on a copy of the production data (108,000 maps). Add an index if it is necessary.

#### Step 5. Web

Context: `tags.tsx`, `tags-filter.tsx`, `filter-values.ts`, `map-dialog.tsx`.

- [ ] Load the genre list from the API.
- [ ] Show the genres on the map card and in the map dialog.
- [ ] Add a genre section with a search to the Tags popover. Show the most frequent genres first.
- [ ] Keep the genre filter in the URL. Make sure that old links operate.
- [ ] Add the Discogs attribution if the terms require it.

#### Step 6. Import of existing songs

- [ ] Write an import command that can stop and continue.
- [ ] Run it for 200 songs. Examine the matches manually. Continue only when a minimum of 90% is correct.
- [ ] Make a database backup. Run the full import.

#### Step 7. Release

- [ ] Run the migration before the deployment of `maps-api`. Then deploy `web`.
- [ ] Update `apps/maps-api/README.md`.
- [ ] Examine the importer errors for one day.

### Smaller option

Estimate: 2 to 3 days. Show the genres that are already in `maps.tags`, load the tag names from the API and correct P-6. This option keeps the wrong matches and the mixed tags (P-1, P-4 and P-5).

### Open decisions

| ID  | Question                                             | Recommendation                                                               |
| --- | ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| D-1 | Full plan or smaller option?                         | Full plan. The user sees wrong genres with the smaller option.               |
| D-2 | Keep the current import on until the release?        | Turn it off. It continues to add unverified genres to `maps.tags`.           |
| D-3 | Show all the Discogs styles or only a selected list? | Show the styles that have a minimum of 50 maps. Find the others with search. |
| D-4 | Who can start a manual import?                       | Only an authenticated administrator. The user model has no roles now.        |

### Verification

- Run the [local checks](contributing.md#local-checks).
- Select a genre in the `web` application. Make sure that each map in the list has this genre and that the count uses the same filter.
- Import two maps of one song with different style tags. Make sure that each map keeps only its own style tags.
- Simulate a `429` response. Make sure that the other songs are imported and that the failed song is tried again.
