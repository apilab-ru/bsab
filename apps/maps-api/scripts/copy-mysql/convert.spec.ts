import {
   ConvertContext,
   ConvertError,
   convertDifs,
   convertMap,
   convertTags,
   mergeTags,
} from './convert';

/**
 * Makes a valid MySQL `maps` row as `mysql` gives it.
 */
function sourceMap(fields: Record<string, unknown> = {}) {
   return {
      id: 'a1',
      name: 'Name',
      version: null,
      description: 'Text\u0000',
      author: 5,
      bpm: 128.5,
      duration: 180,
      songName: 'Song',
      songId: null,
      songSubName: '',
      songAuthorName: 'Artist',
      difs: 'expertPlus,hard',
      difsDetails: '[]',
      minNps: 1,
      maxNps: 2,
      tags: '[1]',
      stats: '{"score":0.5}',
      uploaded: '2025-01-01 10:00:00',
      automapper: 0,
      ranked: 1,
      blRankedDate: '0000-00-00 00:00:00',
      qualified: 0,
      createdAt: '2025-01-01 10:00:00',
      updatedAt: '2026-12-05 10:00:00',
      lastPublishedAt: '2025-01-01 10:00:00',
      showed: 0,
      downloadURL: '/a1/zip.zip',
      coverURL: '/a1/cover.jpg',
      soundURL: '/a1/sound.mp3',
      originalDownloadURL: null,
      originalCoverURL: 'https://example.com/cover',
      originalSoundURL: null,
      ...fields,
   };
}

/**
 * Makes a context where tag 3 is merged into tag 2 and tag 4 is removed.
 */
function makeContext(): ConvertContext {
   return {
      stats: {},
      tagIdMap: new Map([
         [1, 1],
         [2, 2],
         [3, 2],
      ]),
   };
}

describe('copy-mysql convert', () => {
   it('removes null, removed tags and duplicates, and replaces merged tags', () => {
      const context = makeContext();

      expect(
         convertTags('maps', 'a1', '[1, null, 3, 2, 4, 1]', context)
      ).toEqual([1, 2]);
      expect(convertTags('maps', 'a1', 'null', context)).toEqual([]);
   });

   it('keeps the lowest ID of a duplicate tag name and removes the empty name', () => {
      const result = mergeTags(
         [
            { id: 9, name: 'hyperpop', createAt: '2025-01-01 00:00:00' },
            { id: 4, name: 'hyperpop', createAt: '2025-01-01 00:00:00' },
            { id: 5, name: '', createAt: '2025-01-01 00:00:00' },
         ],
         {}
      );

      expect(result.rows.map((row) => row.id)).toEqual([4]);
      expect([...result.idMap]).toEqual([
         [4, 4],
         [9, 4],
      ]);
   });

   it('orders the difficulties as the enum and stops on an unknown value', () => {
      expect(convertDifs('a1', 'easy,expertPlus,easy')).toEqual([
         'expertPlus',
         'easy',
      ]);
      expect(() => convertDifs('a1', 'expert,legend')).toThrow(ConvertError);
   });

   it('subtracts 3 hours only from the dates that are equal to the legacy dump', () => {
      const context = makeContext();
      const row = convertMap(
         sourceMap(),
         {
            uploaded: '2025-01-01 10:00:00',
            createdAt: '2025-01-01 10:00:00',
            updatedAt: '2026-12-01 10:00:00',
            lastPublishedAt: '2025-01-01 10:00:00',
         },
         context
      );

      expect(row.createdAt).toBe('2025-01-01T07:00:00.000Z');
      expect(row.updatedAt).toBe('2026-12-05T10:00:00.000Z');
   });

   it('converts the BeatLeader date to the flag, booleans, JSON and text', () => {
      const row = convertMap(sourceMap(), undefined, makeContext());

      expect(row).toMatchObject({
         blRanked: true,
         blRankedDate: null,
         ranked: true,
         automapper: false,
         difs: ['expertPlus', 'hard'],
         stats: { score: 0.5 },
         description: 'Text',
         createdAt: '2025-01-01T10:00:00.000Z',
      });
      expect(
         convertMap(sourceMap({ blRankedDate: null }), undefined, makeContext())
            .blRanked
      ).toBe(false);
   });

   it('stops on a zero date in a required column', () => {
      expect(() =>
         convertMap(
            sourceMap({ createdAt: '0000-00-00 00:00:00' }),
            undefined,
            makeContext()
         )
      ).toThrow('maps a1: createdAt is a zero date');
   });
});
