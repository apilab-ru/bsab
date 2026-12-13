import { createConnection, Connection } from 'mysql';
import { SourceRow } from './convert';

/** The number of rows in one read. */
const READ_BATCH_SIZE = 1000;

/** A read-only connection to the MySQL database. */
export interface Source {
   /** Reads all rows of a table in batches, ordered by `id`. */
   readBatches(table: string): AsyncGenerator<SourceRow[]>;
   /** Reads the rows of the legacy database with the given map IDs. */
   readLegacyMaps(ids: unknown[]): Promise<Map<unknown, SourceRow>>;
   close(): Promise<void>;
}

/**
 * Runs a query and returns the rows.
 */
function query(
   connection: Connection,
   sql: string,
   values: unknown[] = []
): Promise<SourceRow[]> {
   return new Promise((resolve, reject) => {
      connection.query(sql, values, (error, rows) =>
         error ? reject(error) : resolve(rows)
      );
   });
}

/**
 * Connects to MySQL. Uses `utf8mb4`, dates as text and the session time zone UTC.
 * `legacyDatabase` is the database with the dump of 2026-12-02 on the same server (DATA-1).
 */
export async function openSource(
   url: string,
   legacyDatabase: string
): Promise<Source> {
   const parsed = new URL(url);
   const connection = createConnection({
      host: parsed.hostname,
      port: Number(parsed.port) || 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.slice(1),
      charset: 'utf8mb4',
      dateStrings: true,
      supportBigNumbers: true,
      bigNumberStrings: false,
   });

   await new Promise<void>((resolve, reject) =>
      connection.connect((error) => (error ? reject(error) : resolve()))
   );
   await query(connection, "SET time_zone = '+00:00'");
   await query(connection, 'SET SESSION TRANSACTION READ ONLY');

   return {
      async *readBatches(table: string) {
         let lastId: unknown = null;

         for (;;) {
            const rows = await query(
               connection,
               lastId === null
                  ? 'SELECT * FROM ?? ORDER BY id LIMIT ?'
                  : 'SELECT * FROM ?? WHERE id > ? ORDER BY id LIMIT ?',
               lastId === null
                  ? [table, READ_BATCH_SIZE]
                  : [table, lastId, READ_BATCH_SIZE]
            );

            if (!rows.length) {
               return;
            }

            yield rows;
            lastId = rows[rows.length - 1].id;
         }
      },

      async readLegacyMaps(ids: unknown[]) {
         const result = new Map<unknown, SourceRow>();

         if (!ids.length) {
            return result;
         }

         const rows = await query(
            connection,
            'SELECT id, uploaded, createdAt, updatedAt, lastPublishedAt FROM ??.maps WHERE id IN (?)',
            [legacyDatabase, ids]
         );

         rows.forEach((row) => result.set(row.id, row));

         return result;
      },

      close: () =>
         new Promise<void>((resolve, reject) =>
            connection.end((error) => (error ? reject(error) : resolve()))
         ),
   };
}
