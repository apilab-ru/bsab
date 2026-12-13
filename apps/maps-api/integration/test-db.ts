import { DataSource } from 'typeorm';
import { buildDbOptions } from '../src/app/config/db-options';
import { MapEntity } from '@bsab/shared/maps/entites/mapEntity';
import { Difficulty } from '@bsab/api/map/difficulty';

/** The tables that the tests empty before each test. */
const TABLES = [
   'maps',
   'songs',
   'authors',
   'tags',
   'users',
   'user_songs',
   'user_artists',
   'user_map_show',
   'settings',
   'errors',
];

/**
 * Connects to TEST_DATABASE_URL, deletes all objects and runs the real migrations.
 * Stops when the database name does not end with `_test`, so that a real database is safe.
 */
export async function createTestDataSource(): Promise<DataSource> {
   const url = process.env.TEST_DATABASE_URL;

   if (!url) {
      throw new Error('Set TEST_DATABASE_URL to run the integration tests.');
   }

   const name = new URL(url).pathname.slice(1);

   if (!name.endsWith('_test')) {
      throw new Error(`The test database name must end with _test: ${name}`);
   }

   const dataSource = new DataSource({
      ...buildDbOptions({ url }),
      migrationsRun: false,
   });

   await dataSource.initialize();
   await dataSource.query('DROP SCHEMA public CASCADE');
   await dataSource.query('CREATE SCHEMA public');
   await dataSource.runMigrations({ transaction: 'each' });

   return dataSource;
}

/**
 * Deletes the rows of all tables and resets the ID sequences.
 */
export async function clearTables(dataSource: DataSource): Promise<void> {
   await dataSource.query(
      `TRUNCATE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`
   );
}

/**
 * Makes a valid map. The test gives only the fields that it checks.
 */
export function makeMap(
   id: string,
   fields: Partial<MapEntity> = {}
): MapEntity {
   const date = new Date('2026-01-01T00:00:00Z');

   return {
      id,
      name: `Map ${id}`,
      description: '',
      author: 1,
      bpm: 120,
      duration: 180,
      songId: null,
      songName: `Song ${id}`,
      songSubName: '',
      songAuthorName: 'Artist',
      difs: [Difficulty.expert],
      difsDetails: [],
      minNps: 3,
      maxNps: 5,
      tags: [],
      stats: { plays: 0, downloads: 0, upvotes: 0, downvotes: 0, score: 0.5 },
      uploaded: date,
      automapper: false,
      ranked: false,
      blRanked: false,
      blRankedDate: null,
      qualified: false,
      createdAt: date,
      updatedAt: date,
      lastPublishedAt: date,
      downloadURL: `/${id}/zip.zip`,
      coverURL: `/${id}/cover.jpg`,
      soundURL: `/${id}/sound.mp3`,
      originalDownloadURL: 'https://example.com/zip',
      originalCoverURL: 'https://example.com/cover',
      originalSoundURL: 'https://example.com/sound',
      ...fields,
   };
}
