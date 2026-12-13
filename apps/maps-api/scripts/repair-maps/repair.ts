import { isEqual } from 'lodash';
import { MapEntity } from '@bsab/shared/maps/entites/mapEntity';
import { MapFieldsUpdate } from '@bsab/shared/maps/services/maps-service';
import { convertBeatSaverItem } from '../../src/app/parser/services/beat-saver-convert';
import { prepareSongName } from '../../src/app/parser/services/song-name';
import { BeatSaverItem } from '../../src/app/parser/interfaces/beatsaver';

/** The map columns that the repair loads again from BeatSaver. */
export const REPAIRED_FIELDS = [
   'name',
   'description',
   'songName',
   'songSubName',
   'songAuthorName',
   'uploaded',
   'createdAt',
   'updatedAt',
   'lastPublishedAt',
   'stats',
] as const;

/** The stored name and band of a song. */
export interface SongName {
   name: string;
   band: string | null;
}

/** The changes for one map. */
export interface MapRepair {
   update: MapFieldsUpdate | null;
   /** The names of the changed columns. `songId` is in the list when the song link is removed. */
   changed: string[];
}

/** MySQL `datetime` rounded the BeatSaver milliseconds. A smaller difference is not a change. */
const DATE_TOLERANCE_MS = 1000;

/**
 * Compares two column values. Dates are equal when they differ by less than one second.
 */
function sameValue(a: unknown, b: unknown): boolean {
   if (a instanceof Date && b instanceof Date) {
      return Math.abs(a.getTime() - b.getTime()) < DATE_TOLERANCE_MS;
   }

   return isEqual(a, b);
}

/**
 * Finds the changed columns of a map. Removes the song link when the full song name changed,
 * so that the parser makes the song again (DATA-5).
 */
export function buildRepair(
   current: MapEntity,
   source: BeatSaverItem,
   song: SongName | undefined
): MapRepair {
   const fresh = convertBeatSaverItem(source, current.tags);
   const update: MapFieldsUpdate = { id: current.id };
   const changed: string[] = [];

   REPAIRED_FIELDS.forEach((field) => {
      if (!sameValue(current[field], fresh[field])) {
         (update as Record<string, unknown>)[field] = fresh[field];
         changed.push(field);
      }
   });

   if (
      song &&
      (song.name !== prepareSongName(fresh.songName) ||
         song.band !== prepareSongName(fresh.songAuthorName))
   ) {
      update.songId = null;
      changed.push('songId');
   }

   return { update: changed.length ? update : null, changed };
}
