import { convertBeatSaverItem } from '../../src/app/parser/services/beat-saver-convert';
import { BeatSaverItem } from '../../src/app/parser/interfaces/beatsaver';
import { buildRepair } from './repair';

const SOURCE = {
   id: 'a1',
   name: 'Fire 🔥',
   description: 'Text',
   uploader: { id: 5, name: 'Mapper', hash: 'h', avatar: 'a', curator: false },
   metadata: {
      bpm: 120,
      duration: 180,
      songName: 'Song Name That Is Longer Than Thirty',
      songSubName: '',
      songAuthorName: 'Band',
   },
   stats: { plays: 1, downloads: 2, upvotes: 3, downvotes: 0, score: 0.9 },
   uploaded: '2025-01-01T07:00:00Z',
   automapper: false,
   ranked: false,
   qualified: false,
   versions: [
      {
         diffs: [],
         coverURL: 'c',
         downloadURL: 'd',
         previewURL: 'p',
      },
   ],
   createdAt: '2025-01-01T07:00:00Z',
   updatedAt: '2025-01-02T07:00:00Z',
   lastPublishedAt: '2025-01-01T07:00:00Z',
   tags: [],
} as unknown as BeatSaverItem;

describe('repair-maps buildRepair', () => {
   it('changes only the columns that differ and keeps the song of the same full name', () => {
      const current = {
         ...convertBeatSaverItem(SOURCE, [1]),
         name: 'Fire ',
         createdAt: new Date('2025-01-01T10:00:00Z'),
         // MySQL rounded the milliseconds. This is not a change.
         updatedAt: new Date('2025-01-02T07:00:00.600Z'),
         songId: 7,
      };

      const repair = buildRepair(current, SOURCE, {
         name: 'song name that is longer than thirty',
         band: 'band',
      });

      expect(repair.changed).toEqual(['name', 'createdAt']);
      expect(repair.update).toEqual({
         id: 'a1',
         name: 'Fire 🔥',
         createdAt: new Date('2025-01-01T07:00:00Z'),
      });
   });

   it('removes the song link when the stored song name was cut', () => {
      const current = { ...convertBeatSaverItem(SOURCE, []), songId: 7 };

      const repair = buildRepair(current, SOURCE, {
         name: 'song name that is longer than',
         band: 'band',
      });

      expect(repair.update).toEqual({ id: 'a1', songId: null });
   });

   it('returns no update when nothing changed', () => {
      const current = convertBeatSaverItem(SOURCE, []);

      expect(buildRepair(current, SOURCE, undefined).update).toBeNull();
   });
});
