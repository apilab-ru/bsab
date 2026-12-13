import { DataSource, QueryRunner } from 'typeorm';
import { buildDbOptions } from '../../src/app/config/db-options';
import { TargetRow } from './convert';

/** The number of rows in one insert. */
const WRITE_BATCH_SIZE = 1000;

/** The columns that the script writes in a target table. */
export interface TableColumns {
   table: string;
   columns: string[];
   /** Columns of the type `jsonb`. The script sends them as JSON text. */
   json?: string[];
   /** The table has an ID sequence. */
   identity?: boolean;
}

/** The copied tables in the copy order. */
export const TARGET_TABLES: TableColumns[] = [
   { table: 'tags', columns: ['id', 'name', 'createAt'], identity: true },
   { table: 'authors', columns: ['id', 'name', 'hash', 'avatar', 'curator'] },
   {
      table: 'users',
      columns: ['id', 'name', 'email', 'password', 'token'],
      identity: true,
   },
   { table: 'user_songs', columns: ['id', 'user_id', 'song'], identity: true },
   {
      table: 'user_artists',
      columns: ['id', 'user_id', 'artist'],
      identity: true,
   },
   {
      table: 'user_map_show',
      columns: ['id', 'mapId', 'userId'],
      identity: true,
   },
   { table: 'settings', columns: ['id', 'data', 'time'], json: ['data'] },
   {
      table: 'songs',
      columns: [
         'id',
         'discId',
         'name',
         'subName',
         'band',
         'duration',
         'tags',
         'updatedAt',
      ],
      identity: true,
   },
   {
      table: 'maps',
      columns: [
         'id',
         'name',
         'version',
         'description',
         'author',
         'bpm',
         'duration',
         'songName',
         'songId',
         'songSubName',
         'songAuthorName',
         'difs',
         'difsDetails',
         'minNps',
         'maxNps',
         'tags',
         'stats',
         'uploaded',
         'automapper',
         'ranked',
         'blRanked',
         'blRankedDate',
         'qualified',
         'createdAt',
         'updatedAt',
         'lastPublishedAt',
         'downloadURL',
         'coverURL',
         'soundURL',
         'originalDownloadURL',
         'originalCoverURL',
         'originalSoundURL',
      ],
      json: ['difsDetails', 'stats'],
   },
];

/** The tables that the script empties. `errors` is not copied, but the old rows must not stay. */
const CLEARED_TABLES = [...TARGET_TABLES.map((item) => item.table), 'errors'];

/**
 * Puts a name in double quotes for SQL.
 */
function quote(name: string): string {
   return `"${name.replace(/"/g, '""')}"`;
}

/**
 * Connects to PostgreSQL and runs the migrations.
 */
export async function openTarget(url: string): Promise<DataSource> {
   const dataSource = new DataSource({
      ...buildDbOptions({ url }),
      migrationsRun: false,
   });

   await dataSource.initialize();
   await dataSource.runMigrations({ transaction: 'each' });

   return dataSource;
}

/**
 * Returns the number of rows in the `users` table.
 */
export async function countUsers(dataSource: DataSource): Promise<number> {
   const [row] = await dataSource.query(
      'SELECT count(*)::int AS total FROM users'
   );

   return row.total;
}

/**
 * Deletes all rows of the copied tables in the transaction of the query runner.
 */
export async function clearTarget(runner: QueryRunner): Promise<void> {
   await runner.query(
      `TRUNCATE ${CLEARED_TABLES.map(quote).join(', ')} RESTART IDENTITY`
   );
}

/**
 * Inserts rows in batches.
 */
export async function insertRows(
   runner: QueryRunner,
   { table, columns, json = [] }: TableColumns,
   rows: TargetRow[]
): Promise<void> {
   for (let start = 0; start < rows.length; start += WRITE_BATCH_SIZE) {
      const batch = rows.slice(start, start + WRITE_BATCH_SIZE);
      const values: unknown[] = [];
      const tuples = batch.map((row) => {
         const placeholders = columns.map((column) => {
            const value = row[column];

            values.push(
               json.includes(column) && value !== null
                  ? JSON.stringify(value)
                  : value
            );

            return `$${values.length}`;
         });

         return `(${placeholders.join(', ')})`;
      });

      await runner.query(
         `INSERT INTO ${quote(table)} (${columns
            .map(quote)
            .join(', ')}) VALUES ${tuples.join(', ')}`,
         values
      );
   }
}

/**
 * Sets each ID sequence after the highest copied ID. Then updates the planner statistics.
 */
export async function finishTarget(dataSource: DataSource): Promise<void> {
   for (const { table } of TARGET_TABLES.filter((item) => item.identity)) {
      await dataSource.query(
         `SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE((SELECT max(id) FROM ${quote(
            table
         )}), 0) + 1, false)`,
         [table]
      );
   }

   await dataSource.query('ANALYZE');
}

/**
 * Reads all rows of a target table in batches, ordered by `id`.
 */
export async function* readTarget(
   dataSource: DataSource,
   { table, columns }: TableColumns
): AsyncGenerator<TargetRow[]> {
   let lastId: unknown = null;

   for (;;) {
      const rows: TargetRow[] = await dataSource.query(
         `SELECT ${columns.map(quote).join(', ')} FROM ${quote(table)}
          ${lastId === null ? '' : 'WHERE id > $2'}
          ORDER BY id LIMIT $1`,
         lastId === null ? [WRITE_BATCH_SIZE] : [WRITE_BATCH_SIZE, lastId]
      );

      if (!rows.length) {
         return;
      }

      yield rows;
      lastId = rows[rows.length - 1].id;
   }
}
