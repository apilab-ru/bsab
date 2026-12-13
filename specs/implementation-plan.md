# Implementation plan

| Order | Plan                              | Estimate |
| ----- | --------------------------------- | -------- |
| 1     | [Discogs genres](#discogs-genres) | 10 days  |

The migration of `maps-api` to PostgreSQL finished on 2026-12-13. [Stack](stack.md) gives the database rules.

## Discogs genres

### Purpose

The `web` application shows detailed music genres from [Discogs](https://www.discogs.com/developers) on each map. The user can filter the maps by these genres.

### Current state

| Area           | State                                                                                                                                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Import         | `SongsService.loadSongs` runs every 5 minutes for 20 songs. It takes the first Discogs search result and adds its genres and styles to `songs.tags` and `maps.tags`.                                                          |
| Matches        | In the dump of 2026-12-02, Discogs gave a result for 12,693 of 85,819 songs (15%). Cut song names were a possible cause. The data repair of 2026-12-13 made the songs again from the full map names. Count the matches again. |
| Production     | `GET /maps/tags` returns 445 tags. In samples of 100 maps, 11 to 18 maps have a tag with an ID above 49. These names are from the Discogs vocabulary. Recent maps have them also.                                             |
| `web`          | It uses the fixed `TAGS` list in `libs/ui-kit/src/filter/models/tags.ts` (IDs 1 to 44). It hides all the other tags.                                                                                                          |
| Specifications | `functionality.md` has no requirements for Discogs genres.                                                                                                                                                                    |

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
