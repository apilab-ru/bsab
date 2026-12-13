import { Difficulty } from '@bsab/api/map/difficulty';
import { cleanText } from '../../src/app/parser/services/beat-saver-convert';

const DIFFICULTY_ORDER = Object.values(Difficulty);

/** MySQL writes this value for an unknown date. */
const ZERO_DATE = '0000-00-00 00:00:00';

/** The old server saved the `maps` dates in Moscow time (DATA-1). */
const LEGACY_OFFSET_MS = 3 * 60 * 60 * 1000;

/** A source value that the script cannot convert. The script stops and shows the row. */
export class ConvertError extends Error {
   constructor(table: string, id: unknown, field: string, reason: string) {
      super(`${table} ${String(id)}: ${field} ${reason}`);
   }
}

/** The number of each conversion. The report shows them. */
export type ConvertStats = Record<string, number>;

/** A MySQL row. The values are as `mysql` gives them with `dateStrings: true`. */
export type SourceRow = Record<string, unknown>;

/** A converted row. Keys are PostgreSQL column names. */
export type TargetRow = Record<string, unknown>;

/** The tag rows that stay and the new ID of each old tag ID. */
export interface TagMerge {
   rows: TargetRow[];
   idMap: Map<number, number>;
}

/** The context of a row conversion. */
export interface ConvertContext {
   stats: ConvertStats;
   tagIdMap: Map<number, number>;
}

/**
 * Adds one to a conversion counter.
 */
function count(stats: ConvertStats, name: string, value = 1): void {
   stats[name] = (stats[name] ?? 0) + value;
}

/**
 * Converts a MySQL `datetime` or `timestamp` text in UTC to an ISO date.
 */
function toIso(
   table: string,
   id: unknown,
   field: string,
   value: unknown
): string {
   const date = new Date(`${String(value).replace(' ', 'T')}Z`);

   if (typeof value !== 'string' || isNaN(date.getTime())) {
      throw new ConvertError(table, id, field, `is not a date: ${value}`);
   }

   return date.toISOString();
}

/**
 * Converts a required date. When the value is equal to the legacy value, subtracts 3 hours (DATA-1).
 */
export function convertMapDate(
   id: unknown,
   field: string,
   value: unknown,
   legacy: unknown,
   stats: ConvertStats
): string {
   if (value === ZERO_DATE) {
      throw new ConvertError('maps', id, field, 'is a zero date');
   }

   const iso = toIso('maps', id, field, value);

   if (legacy === undefined || legacy !== value) {
      return iso;
   }

   count(stats, `maps.${field} minus 3 hours`);

   return new Date(new Date(iso).getTime() - LEGACY_OFFSET_MS).toISOString();
}

/**
 * Converts a nullable `timestamp` in UTC.
 */
export function convertTimestamp(
   table: string,
   id: unknown,
   field: string,
   value: unknown
): string | null {
   if (value === null || value === undefined || value === ZERO_DATE) {
      return null;
   }

   return toIso(table, id, field, value);
}

/**
 * Converts a `tinyint(1)` value to a boolean.
 */
export function convertBool(
   table: string,
   id: unknown,
   field: string,
   value: unknown,
   nullable = false
): boolean | null {
   if (value === null && nullable) {
      return null;
   }

   if (value === 0 || value === 1) {
      return value === 1;
   }

   throw new ConvertError(table, id, field, `is not 0 or 1: ${value}`);
}

/**
 * Removes `\u0000` from a text and counts the changes.
 */
export function convertText<T extends string | null>(
   table: string,
   field: string,
   value: T,
   stats: ConvertStats
): T {
   const result = cleanText(value);

   if (result !== value) {
      count(stats, `${table}.${field} without \\u0000`);
   }

   return result;
}

/**
 * Converts the MySQL `set` text to a list in the order of the `Difficulty` enum.
 */
export function convertDifs(id: unknown, value: unknown): Difficulty[] {
   if (typeof value !== 'string') {
      throw new ConvertError('maps', id, 'difs', `is not a text: ${value}`);
   }

   const items = new Set(value.split(',').filter((item) => item !== ''));

   items.forEach((item) => {
      if (!DIFFICULTY_ORDER.includes(item as Difficulty)) {
         throw new ConvertError(
            'maps',
            id,
            'difs',
            `has an unknown value: ${item}`
         );
      }
   });

   return DIFFICULTY_ORDER.filter((item) => items.has(item));
}

/**
 * Reads a MySQL `json` column. `mysql` gives it as text.
 */
export function parseJson(
   table: string,
   id: unknown,
   field: string,
   value: unknown
): unknown {
   if (typeof value !== 'string') {
      return value;
   }

   try {
      return JSON.parse(value);
   } catch {
      throw new ConvertError(table, id, field, 'is not valid JSON');
   }
}

/**
 * Converts a tag list. Removes `null`, the removed tags and duplicates. Replaces merged tag IDs (DATA-6).
 */
export function convertTags(
   table: string,
   id: unknown,
   value: unknown,
   context: ConvertContext
): number[] {
   const list = parseJson(table, id, 'tags', value);

   if (list === null) {
      count(context.stats, `${table}.tags null`);

      return [];
   }

   if (!Array.isArray(list)) {
      throw new ConvertError(table, id, 'tags', 'is not a list');
   }

   const result: number[] = [];

   list.forEach((item) => {
      if (item === null) {
         count(context.stats, `${table}.tags without null`);

         return;
      }

      if (!Number.isInteger(item)) {
         throw new ConvertError(
            table,
            id,
            'tags',
            `has a value that is not an ID: ${item}`
         );
      }

      const newId = context.tagIdMap.get(item);

      if (newId === undefined) {
         count(context.stats, `${table}.tags without a removed tag`);

         return;
      }

      if (newId !== item) {
         count(context.stats, `${table}.tags with a merged tag`);
      }

      if (result.includes(newId)) {
         count(context.stats, `${table}.tags without a duplicate`);

         return;
      }

      result.push(newId);
   });

   return result;
}

/**
 * Merges the tags with the same name into the tag with the lowest ID. Removes tags with an empty name.
 */
export function mergeTags(rows: SourceRow[], stats: ConvertStats): TagMerge {
   const idMap = new Map<number, number>();
   const idByName = new Map<string, number>();
   const result: TargetRow[] = [];

   [...rows]
      .sort((a, b) => Number(a.id) - Number(b.id))
      .forEach((row) => {
         const id = Number(row.id);
         const name = String(row.name ?? '').trim();

         if (!name) {
            count(stats, 'tags removed: empty name');

            return;
         }

         const keptId = idByName.get(name);

         if (keptId !== undefined) {
            count(stats, 'tags merged: duplicate name');
            idMap.set(id, keptId);

            return;
         }

         idByName.set(name, id);
         idMap.set(id, id);
         result.push({
            id,
            name,
            createAt: convertTimestamp('tags', id, 'createAt', row.createAt),
         });
      });

   return { rows: result, idMap };
}

/**
 * Converts a `maps` row. `legacy` is the row with the same ID in the dump of 2026-12-02.
 */
export function convertMap(
   row: SourceRow,
   legacy: SourceRow | undefined,
   context: ConvertContext
): TargetRow {
   const { stats } = context;
   const id = row.id;
   const date = (field: string): string =>
      convertMapDate(id, field, row[field], legacy?.[field], stats);
   const bool = (field: string): boolean =>
      convertBool('maps', id, field, row[field]) as boolean;
   const text = (field: string): string =>
      convertText('maps', field, row[field] as string, stats);
   const nullableText = (field: string): string | null =>
      convertText('maps', field, (row[field] as string | null) ?? null, stats);

   // The old dates have time zone and format errors. The data repair loads them again.
   const blRanked = row.blRankedDate !== null && row.blRankedDate !== undefined;

   if (blRanked) {
      count(stats, 'maps.blRankedDate set to NULL');
   }

   return {
      id,
      name: text('name'),
      version: nullableText('version'),
      description: text('description'),
      author: row.author ?? null,
      bpm: Number(row.bpm),
      duration: Number(row.duration),
      songName: text('songName'),
      songId: row.songId ?? null,
      songSubName: text('songSubName'),
      songAuthorName: text('songAuthorName'),
      difs: convertDifs(id, row.difs),
      difsDetails: parseJson('maps', id, 'difsDetails', row.difsDetails),
      minNps: Number(row.minNps),
      maxNps: Number(row.maxNps),
      tags: convertTags('maps', id, row.tags, context),
      stats: parseJson('maps', id, 'stats', row.stats),
      uploaded: date('uploaded'),
      automapper: bool('automapper'),
      ranked: bool('ranked'),
      blRanked,
      blRankedDate: null,
      qualified: bool('qualified'),
      createdAt: date('createdAt'),
      updatedAt: date('updatedAt'),
      lastPublishedAt: date('lastPublishedAt'),
      downloadURL: text('downloadURL'),
      coverURL: text('coverURL'),
      soundURL: text('soundURL'),
      originalDownloadURL: nullableText('originalDownloadURL'),
      originalCoverURL: nullableText('originalCoverURL'),
      originalSoundURL: nullableText('originalSoundURL'),
   };
}

/**
 * Converts a `songs` row.
 */
export function convertSong(
   row: SourceRow,
   context: ConvertContext
): TargetRow {
   const { stats } = context;

   return {
      id: row.id,
      discId: row.discId ?? null,
      name: convertText('songs', 'name', row.name as string, stats),
      subName: convertText(
         'songs',
         'subName',
         (row.subName as string) ?? null,
         stats
      ),
      band: convertText('songs', 'band', (row.band as string) ?? null, stats),
      duration: Number(row.duration),
      tags: convertTags('songs', row.id, row.tags, context),
      updatedAt: convertTimestamp('songs', row.id, 'updatedAt', row.updatedAt),
   };
}

/**
 * Converts an `authors` row.
 */
export function convertAuthor(row: SourceRow, stats: ConvertStats): TargetRow {
   return {
      id: row.id,
      name: convertText('authors', 'name', row.name as string, stats),
      hash: row.hash ?? null,
      avatar: row.avatar ?? null,
      curator: convertBool('authors', row.id, 'curator', row.curator, true),
   };
}

/**
 * Converts a `settings` row.
 */
export function convertSettings(row: SourceRow): TargetRow {
   return {
      id: row.id,
      data: parseJson('settings', row.id, 'data', row.data),
      time: convertTimestamp('settings', row.id, 'time', row.time),
   };
}
