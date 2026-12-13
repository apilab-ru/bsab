import axios, { AxiosError } from 'axios';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DataSource, In, MoreThan } from 'typeorm';
import { MapEntity } from '@bsab/shared/maps/entites/mapEntity';
import { MapsService } from '@bsab/shared/maps/services/maps-service';
import { SettingsEntity } from '@bsab/shared/settings/entites/settings.entity';
import { ErrorsService } from '@utils/exceptions/errors-service';
import { loadDbConfig } from '../../src/app/config/db-env';
import { buildDbOptions } from '../../src/app/config/db-options';
import { AuthorEntity } from '../../src/app/parser/entites/author.entity';
import { SongEntity } from '../../src/app/parser/entites/song.entity';
import { BeatSaverItem } from '../../src/app/parser/interfaces/beatsaver';
import { BeatLeaderService } from '../../src/app/parser/services/beat-leader.service';
import { cleanText } from '../../src/app/parser/services/beat-saver-convert';
import { buildRepair, SongName } from './repair';

const USAGE = `Loads all maps from BeatSaver again and corrects the stored values.

Usage: npx nx repair-maps maps-api [-- --apply] [--delay=<ms>] [--restart]

Without --apply, the script shows the changes for 100 maps and does not write.
The script saves the last completed map ID and continues from it after a stop.

Environment: DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE.

Options:
  --apply      Write the changes. At the end, load all the BeatLeader dates again.
  --delay=ms   The wait between two BeatSaver requests. Default: 1000.
  --restart    Start again from the first map.
  --limit=n    With --apply, stop after n maps. Run again to continue.`;

const API = 'https://api.beatsaver.com/maps/ids/';

/** BeatSaver accepts a maximum of 50 IDs in one request. */
const IDS_PER_REQUEST = 50;

const PREVIEW_MAPS = 100;

const SETTINGS_ID = 'repairMaps';

const RATE_LIMIT_WAIT_MS = 60 * 1000;

const MAX_ATTEMPTS = 10;

/** The saved progress of the repair. */
interface Progress {
   lastId: string | null;
   maps: number;
   updated: number;
   notFound: number;
}

/** The counters of the changes. The report shows them. */
type Counters = Record<string, number>;

/**
 * Waits for the given time.
 */
function wait(ms: number): Promise<void> {
   return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Loads up to 50 maps from BeatSaver. When the response is 429, waits and tries again.
 */
async function loadBeatSaverMaps(
   ids: string[]
): Promise<Record<string, BeatSaverItem>> {
   for (let attempt = 1; ; attempt++) {
      try {
         const { data } = await axios.get(API + ids.join(','), {
            headers: { 'User-Agent': 'bsab-repair-maps' },
            timeout: 30000,
         });

         // One ID gives one map, not a record.
         return ids.length === 1 && data?.id ? { [data.id]: data } : data ?? {};
      } catch (error) {
         const status = (error as AxiosError).response?.status;

         if (status === 404) {
            return {};
         }

         if (attempt >= MAX_ATTEMPTS) {
            throw error;
         }

         const retryAfter =
            Number((error as AxiosError).response?.headers?.['retry-after']) *
            1000;
         const delay =
            status === 429
               ? retryAfter || RATE_LIMIT_WAIT_MS
               : RATE_LIMIT_WAIT_MS / 4;

         console.warn(
            `BeatSaver error ${status ?? (error as Error).message}. Wait ${
               delay / 1000
            } s.`
         );
         await wait(delay);
      }
   }
}

/**
 * Reads the value of an option such as `--delay=500`.
 */
function option(args: string[], name: string): string | undefined {
   return args
      .find((arg) => arg.startsWith(`--${name}=`))
      ?.slice(name.length + 3);
}

/**
 * Adds one to a counter.
 */
function count(counters: Counters, name: string, value = 1): void {
   counters[name] = (counters[name] ?? 0) + value;
}

/**
 * Prints the counters in name order.
 */
function printCounters(title: string, counters: Counters): void {
   console.log(title);
   Object.keys(counters)
      .sort()
      .forEach((name) => console.log(`  ${name}: ${counters[name]}`));
}

/** The result of one batch. */
interface BatchResult {
   notFound: number;
   updated: number;
}

/**
 * Repairs one batch of maps. Without `apply`, it only counts the changes.
 */
async function repairBatch(
   dataSource: DataSource,
   maps: MapEntity[],
   counters: Counters,
   apply: boolean
): Promise<BatchResult> {
   const sources = await loadBeatSaverMaps(maps.map((item) => item.id));
   const songIds = maps
      .map((item) => item.songId)
      .filter((id): id is number => id !== null);
   const songs = new Map<number, SongName>();

   if (songIds.length) {
      const rows = await dataSource
         .getRepository(SongEntity)
         .find({ select: ['id', 'name', 'band'], where: { id: In(songIds) } });

      rows.forEach((row) => songs.set(row.id, row));
   }

   let notFound = 0;
   const authors: Partial<AuthorEntity>[] = [];
   const updates = [];

   maps.forEach((item) => {
      const source = sources[item.id];

      if (!source) {
         // Keep maps that BeatSaver does not return.
         notFound += 1;

         return;
      }

      const { id, name, hash, avatar, curator } = source.uploader;

      authors.push({ id, name: cleanText(name), hash, avatar, curator });

      const repair = buildRepair(item, source, songs.get(item.songId));

      repair.changed.forEach((field) => count(counters, field));

      if (repair.update) {
         updates.push(repair.update);
      }
   });

   count(counters, 'maps not returned by BeatSaver', notFound);
   count(counters, 'maps with changes', updates.length);

   if (!apply) {
      return { notFound, updated: updates.length };
   }

   const added = await dataSource
      .getRepository(AuthorEntity)
      .createQueryBuilder()
      .insert()
      .values(authors)
      .orIgnore()
      .returning(['id'])
      .execute();

   // RETURNING gives only the inserted rows. ON CONFLICT DO NOTHING skips the others.
   count(counters, 'authors added', added.raw.length);

   const mapsService = new MapsService(
      dataSource,
      new ErrorsService(dataSource)
   );

   await firstValueFrom(mapsService.updateFields(updates));

   return { notFound, updated: updates.length };
}

/**
 * Deletes the songs that no map uses. The parser makes the songs of the maps again.
 */
async function deleteUnusedSongs(dataSource: DataSource): Promise<number> {
   const [, deleted] = await dataSource.query(
      'DELETE FROM songs WHERE NOT EXISTS (SELECT 1 FROM maps WHERE maps."songId" = songs.id)'
   );

   return deleted;
}

/**
 * Runs the repair from the saved position.
 */
async function main(): Promise<void> {
   const args = process.argv.slice(2);

   if (args.includes('--help')) {
      console.log(USAGE);

      return;
   }

   const apply = args.includes('--apply');
   const delay = Number(option(args, 'delay') ?? 1000);
   const dataSource = new DataSource({
      ...buildDbOptions(loadDbConfig()),
      migrationsRun: false,
   });

   await dataSource.initialize();

   try {
      const settings = dataSource.getRepository(SettingsEntity);
      const saved = await settings.findOneBy({ id: SETTINGS_ID });
      const progress: Progress =
         saved && !args.includes('--restart')
            ? (saved.data as Progress)
            : { lastId: null, maps: 0, updated: 0, notFound: 0 };
      const counters: Counters = {};
      const limit = apply
         ? Number(option(args, 'limit') ?? Infinity)
         : PREVIEW_MAPS;
      let lastId = progress.lastId;
      let read = 0;
      let finished = false;

      console.log(
         lastId ? `Continue after map ${lastId}.` : 'Start from the first map.'
      );

      while (read < limit) {
         const maps = await dataSource.getRepository(MapEntity).find({
            where: lastId ? { id: MoreThan(lastId) } : {},
            order: { id: 'ASC' },
            take: Math.min(IDS_PER_REQUEST, limit - read),
         });

         if (!maps.length) {
            finished = true;
            break;
         }

         const result = await repairBatch(dataSource, maps, counters, apply);

         lastId = maps[maps.length - 1].id;
         read += maps.length;

         if (apply) {
            progress.lastId = lastId;
            progress.maps += maps.length;
            progress.notFound += result.notFound;
            progress.updated += result.updated;
            await settings.save({ id: SETTINGS_ID, data: progress });
            console.log(`${progress.maps} maps. Last ID: ${lastId}.`);
         }

         await wait(delay);
      }

      if (!apply) {
         printCounters(
            `Changes for ${read} maps (nothing is written):`,
            counters
         );
         console.log('\nRun again with --apply to write the changes.');

         return;
      }

      if (!finished) {
         printCounters(`Changes for ${read} maps:`, counters);
         console.log('\nThe limit is reached. Run again to continue.');

         return;
      }

      count(counters, 'songs deleted', await deleteUnusedSongs(dataSource));

      console.log('Load all the BeatLeader dates again...');

      const beatLeader = new BeatLeaderService(
         new HttpService(axios.create()),
         new MapsService(dataSource, new ErrorsService(dataSource))
      );
      const ranked = await firstValueFrom(beatLeader.updateBeatLeaders(true));

      count(counters, 'BeatLeader ranked maps', ranked.length);
      printCounters('Changes:', counters);
   } finally {
      await dataSource.destroy();
   }
}

main().catch((error) => {
   console.error(`Repair failed: ${error?.message}`);
   process.exit(1);
});
