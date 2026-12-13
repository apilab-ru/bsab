import { DataSource } from 'typeorm';
import { firstValueFrom } from 'rxjs';
import { MapsService } from '@bsab/shared/maps/services/maps-service';
import { MapsSearch } from '@bsab/shared/maps/interfaces/maps-search';
import { MapEntity } from '@bsab/shared/maps/entites/mapEntity';
import { UserMapShowEntity } from '@bsab/shared/maps/entites/userMapShowEntity';
import { OrderDirection } from '@bsab/api/request/request';
import { ErrorsService } from '@utils/exceptions/errors-service';
import { UserSongsEntity } from '../src/app/users/entites/user-songs.entity';
import { UserArtistEntity } from '../src/app/users/entites/user-artist.entity';
import { clearTables, createTestDataSource, makeMap } from './test-db';

const USER_ID = 1;

let dataSource: DataSource;
let service: MapsService;

/**
 * Saves the maps directly in the table.
 */
function insertMaps(maps: MapEntity[]): Promise<unknown> {
   return dataSource.getRepository(MapEntity).insert(maps);
}

/**
 * Returns the IDs of the maps that the list request finds, in the list order.
 */
async function listIds(
   query: Partial<MapsSearch>,
   userId?: number
): Promise<string[]> {
   const { list } = await service.loadList(
      { limit: 100, offset: 0, ...query } as MapsSearch,
      100,
      userId
   );

   return list.map((item) => item.id);
}

/**
 * Returns the sorted IDs of the maps that the list request finds. Checks that the count is equal.
 */
async function findIds(
   query: Partial<MapsSearch>,
   userId?: number
): Promise<string[]> {
   const ids = await listIds(query, userId);
   const total = await service.loadCount(query, userId);

   expect(total).toBe(ids.length);

   return ids.sort();
}

beforeAll(async () => {
   dataSource = await createTestDataSource();
});

afterAll(() => dataSource?.destroy());

beforeEach(async () => {
   await clearTables(dataSource);
   service = new MapsService(dataSource, new ErrorsService(dataSource));
});

describe('filters', () => {
   it('includes and excludes tags', async () => {
      await insertMaps([
         makeMap('a', { tags: [1, 2] }),
         makeMap('b', { tags: [1] }),
         makeMap('c', { tags: [2, 3] }),
      ]);

      expect(await findIds({ tagsPositive: '[1,2]' })).toEqual(['a']);
      expect(await findIds({ tagsNegative: '[2]' })).toEqual(['b']);
      expect(
         await findIds({ tagsPositive: '[2]', tagsNegative: '[3]' })
      ).toEqual(['a']);
   });

   it('ignores tag values that are not integers', async () => {
      await insertMaps([makeMap('a', { tags: [1] }), makeMap('b')]);

      expect(await findIds({ tagsPositive: '["x", 1.5]' })).toEqual(['a', 'b']);
      expect(await findIds({ tagsPositive: 'not json' })).toEqual(['a', 'b']);
   });

   it('finds text without case and accents in the name, the song and the description', async () => {
      await insertMaps([
         makeMap('a', { name: 'Café Del Mar' }),
         makeMap('b', { songName: 'CAFE remix' }),
         makeMap('c', { description: 'a quiet cafe' }),
         makeMap('d', { name: 'Other' }),
      ]);

      expect(await findIds({ search: 'cafe' })).toEqual(['a', 'b', 'c']);
      expect(await findIds({ search: 'CAFÉ' })).toEqual(['a', 'b', 'c']);
   });

   it('does not use LIKE wildcards from the search text', async () => {
      await insertMaps([
         makeMap('a', { name: '100% speed' }),
         makeMap('b', { name: '100 speed' }),
      ]);

      expect(await findIds({ search: '100%' })).toEqual(['a']);
   });

   it('filters by score, BeatLeader, ranked and date', async () => {
      await insertMaps([
         makeMap('a', {
            stats: {
               plays: 0,
               downloads: 0,
               upvotes: 0,
               downvotes: 0,
               score: 0.9,
            },
            blRanked: true,
            ranked: true,
            createdAt: new Date('2026-05-02T00:00:00Z'),
         }),
         makeMap('b', {
            blRanked: true,
            blRankedDate: new Date('2026-03-01T10:00:00Z'),
            createdAt: new Date('2026-05-01T23:59:59Z'),
         }),
         makeMap('c'),
      ]);

      expect(await findIds({ scoreFrom: '80' })).toEqual(['a']);
      expect(await findIds({ blRanked: 'true' })).toEqual(['a', 'b']);
      expect(await findIds({ ranked: 'true' })).toEqual(['a']);
      expect(await findIds({ ranked: 'false' })).toEqual(['b', 'c']);
      expect(await findIds({ dateFrom: '2026-05-02' })).toEqual(['a']);
   });

   it('filters by NPS, BPM and duration', async () => {
      await insertMaps([
         makeMap('a', { minNps: 2, maxNps: 4, bpm: 99.5, duration: 100 }),
         makeMap('b', { minNps: 6, maxNps: 8, bpm: 200, duration: 300 }),
      ]);

      expect(await findIds({ npsFrom: '5' })).toEqual(['b']);
      expect(await findIds({ npsTo: '5' })).toEqual(['a']);
      expect(await findIds({ bpmFrom: '100' })).toEqual(['b']);
      expect(await findIds({ bpmTo: '99.5' })).toEqual(['a']);
      expect(await findIds({ durationFrom: '200' })).toEqual(['b']);
      expect(await findIds({ durationTo: '200' })).toEqual(['a']);
   });
});

describe('guests and users', () => {
   it('hides maps without a cover from guests only', async () => {
      await insertMaps([
         makeMap('a'),
         makeMap('b', { originalCoverURL: null }),
      ]);

      expect(await findIds({})).toEqual(['a']);
      expect(await findIds({}, USER_ID)).toEqual(['a', 'b']);
   });

   it('filters viewed and not viewed maps of the user', async () => {
      await insertMaps([makeMap('a'), makeMap('b'), makeMap('c')]);
      await dataSource.getRepository(UserMapShowEntity).insert([
         { userId: USER_ID, mapId: 'a' },
         { userId: 2, mapId: 'b' },
      ]);

      expect(await findIds({ showed: 'true' }, USER_ID)).toEqual(['a']);
      expect(await findIds({ showed: 'false' }, USER_ID)).toEqual(['b', 'c']);
   });

   it('recommends maps by song, second name and artist without case and accents', async () => {
      await insertMaps([
         makeMap('a', { songName: 'Bohème' }),
         makeMap('b', { songName: 'X', songSubName: 'BOHEME' }),
         makeMap('c', { songName: 'Y', songAuthorName: 'Daft Punk' }),
         makeMap('d', { songName: 'Z', songAuthorName: 'Other' }),
      ]);
      await dataSource.getRepository(UserSongsEntity).insert([
         { user_id: USER_ID, song: 'boheme' },
         { user_id: 2, song: 'z' },
      ]);
      await dataSource
         .getRepository(UserArtistEntity)
         .insert([{ user_id: USER_ID, artist: 'daft punk' }]);

      expect(await findIds({ recommended: 'true' }, USER_ID)).toEqual([
         'a',
         'b',
         'c',
      ]);
   });
});

describe('sort and pages', () => {
   it('puts maps without a score last in a descending sort and first in an ascending sort', async () => {
      await insertMaps([
         makeMap('a'),
         makeMap('b', {
            stats: { plays: 0, downloads: 0, upvotes: 0, downvotes: 0 },
         } as Partial<MapEntity>),
         makeMap('c', {
            stats: {
               plays: 0,
               downloads: 0,
               upvotes: 0,
               downvotes: 0,
               score: 0.9,
            },
         }),
      ]);

      expect(
         await listIds({
            orderField: 'score',
            orderDirection: OrderDirection.desc,
         })
      ).toEqual(['c', 'a', 'b']);
      expect(
         await listIds({
            orderField: 'score',
            orderDirection: OrderDirection.asc,
         })
      ).toEqual(['b', 'a', 'c']);
   });

   it('puts maps without a BeatLeader date last in a descending sort', async () => {
      await insertMaps([
         makeMap('a', { blRanked: true }),
         makeMap('b', {
            blRanked: true,
            blRankedDate: new Date('2026-03-01T00:00:00Z'),
         }),
      ]);

      expect(
         await listIds({
            orderField: 'blRankedDate',
            orderDirection: OrderDirection.desc,
         })
      ).toEqual(['b', 'a']);
   });

   it('returns each map one time in pages of maps with equal dates', async () => {
      const ids = Array.from(
         { length: 25 },
         (_, index) => `m${String(index).padStart(2, '0')}`
      );

      await insertMaps(ids.map((id) => makeMap(id)));

      const pages = [];

      for (let offset = 0; offset < ids.length; offset += 10) {
         pages.push(...(await listIds({ limit: 10, offset })));
      }

      expect(pages).toHaveLength(ids.length);
      expect(new Set(pages).size).toBe(ids.length);
   });
});

describe('saves', () => {
   it('keeps emoji and decimal BPM, and a repeated upsert does not fail', async () => {
      const map = makeMap('a', { name: 'Fire 🔥', bpm: 128.5 });

      await firstValueFrom(service.saveList([map]));
      await firstValueFrom(service.saveList([{ ...map, name: 'Fire 🔥🔥' }]));

      const saved = await dataSource
         .getRepository(MapEntity)
         .findOneByOrFail({ id: 'a' });

      expect(saved.name).toBe('Fire 🔥🔥');
      expect(saved.bpm).toBe(128.5);
   });

   it('changes only the given columns', async () => {
      await insertMaps([
         makeMap('a', {
            blRanked: true,
            blRankedDate: new Date('2026-03-01T00:00:00Z'),
         }),
      ]);

      await firstValueFrom(service.updateFields([{ id: 'a', ranked: true }]));

      const saved = await dataSource
         .getRepository(MapEntity)
         .findOneByOrFail({ id: 'a' });

      expect(saved.ranked).toBe(true);
      expect(saved.blRankedDate).toEqual(new Date('2026-03-01T00:00:00Z'));
   });

   it('saves duplicate views and more views than one query accepts', async () => {
      const ids = Array.from({ length: 40000 }, (_, index) => `v${index}`);

      await service.markAsShowedList(USER_ID, [...ids, 'v1', 'v1']);
      await service.markAsShowedList(USER_ID, ['v1', 'new']);

      const total = await dataSource
         .getRepository(UserMapShowEntity)
         .countBy({ userId: USER_ID });

      expect(total).toBe(ids.length + 1);
   });
});
