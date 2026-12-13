import { camelCase } from 'lodash';
import { Difficulty } from '@bsab/api/map/difficulty';
import { DifficultyDetail } from '@bsab/api/map/map-detail';
import { MapEntity } from '@bsab/shared/maps/entites/mapEntity';
import { BeatSaverItem } from '../interfaces/beatsaver';

const DIFFICULTY_ORDER = Object.values(Difficulty);

/**
 * Removes the character `\u0000`. PostgreSQL does not accept it in text.
 */
export function cleanText<T extends string | null | undefined>(value: T): T {
   return (
      typeof value === 'string' ? value.split('\u0000').join('') : value
   ) as T;
}

/**
 * Returns the known difficulties without duplicates, in the order of the `Difficulty` enum.
 */
export function sortDifficulties(list: string[]): Difficulty[] {
   const values = new Set(list.map((item) => camelCase(item)));

   return DIFFICULTY_ORDER.filter((item) => values.has(item));
}

/**
 * Returns the lowest and the highest NPS of the difficulties. Zero values are ignored.
 */
function calcNps(difs: DifficultyDetail[]): { minNps: number; maxNps: number } {
   const npsList = difs.map((it) => it.nps).filter((nps) => !!nps);

   if (!npsList.length) {
      return { minNps: 0, maxNps: 0 };
   }

   return { minNps: Math.min(...npsList), maxNps: Math.max(...npsList) };
}

/**
 * Converts a BeatSaver map to a new map entity. The parser and the repair script use it.
 */
export function convertBeatSaverItem(
   item: BeatSaverItem,
   tags: number[]
): MapEntity {
   const version = item.versions[item.versions.length - 1]!;
   const difsDetails = version.diffs.map((it) => ({
      ...it,
      difficulty: camelCase(it.difficulty) as Difficulty,
   }));

   return {
      id: item.id,
      name: cleanText(item.name),
      description: cleanText(item.description),
      author: item.uploader.id,
      bpm: item.metadata.bpm,
      duration: item.metadata.duration,
      songId: null,
      songName: cleanText(item.metadata.songName),
      songSubName: cleanText(item.metadata.songSubName),
      songAuthorName: cleanText(item.metadata.songAuthorName),
      difs: sortDifficulties(version.diffs.map((it) => it.difficulty)),
      difsDetails,
      tags,
      stats: item.stats,
      uploaded: new Date(item.uploaded),
      automapper: item.automapper,
      ranked: item.ranked,
      blRanked: false,
      blRankedDate: null,
      qualified: item.qualified,
      createdAt: new Date(item.createdAt),
      updatedAt: new Date(item.updatedAt),
      lastPublishedAt: new Date(item.lastPublishedAt),
      downloadURL: `/${item.id}/zip.zip`,
      coverURL: `/${item.id}/cover.jpg`,
      soundURL: `/${item.id}/sound.mp3`,
      originalCoverURL: version.coverURL,
      originalDownloadURL: version.downloadURL,
      originalSoundURL: version.previewURL,
      ...calcNps(difsDetails),
   };
}
