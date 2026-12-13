import { QueryRunner } from 'typeorm';
import {
   ConvertContext,
   ConvertError,
   ConvertStats,
   SourceRow,
   TargetRow,
   convertAuthor,
   convertMap,
   convertSettings,
   convertSong,
   convertText,
   mergeTags,
} from './convert';
import { Source, openSource } from './source';
import {
   TARGET_TABLES,
   TableColumns,
   clearTarget,
   countUsers,
   finishTarget,
   insertRows,
   openTarget,
} from './target';
import { ChecksumBuilder, TableChecksum, checksumTarget } from './verify';

const USAGE = `Copies the maps-api data from MySQL to PostgreSQL.

Usage: npx nx copy-mysql maps-api [-- --replace]

Environment:
  SOURCE_MYSQL_URL       mysql://user:password@host:port/bsab (a read-only account)
  LEGACY_MYSQL_DATABASE  The database with the dump of 2026-12-02. Default: bsab_legacy
  TARGET_DATABASE_URL    postgres://user:password@host:port/bsab

Options:
  --replace  Replace the data when the target already has users.`;

/** Converts one source row. A converter can use the conversion context. */
type RowConverter = (row: SourceRow, context: ConvertContext) => TargetRow;

/** The converted rows of a table and their checksum. */
interface CopyResult {
   source: number;
   expected: TableChecksum;
}

/**
 * Copies the text columns without `\u0000` and the other columns without a change.
 */
function plainRow(table: string, textColumns: string[]): RowConverter {
   return (row, { stats }) => {
      const result = { ...row };

      textColumns.forEach((column) => {
         result[column] = convertText(
            table,
            column,
            row[column] as string,
            stats
         );
      });

      return result;
   };
}

const CONVERTERS: Record<string, RowConverter> = {
   authors: (row, { stats }) => convertAuthor(row, stats),
   users: plainRow('users', ['name']),
   user_songs: plainRow('user_songs', ['song']),
   user_artists: plainRow('user_artists', ['artist']),
   user_map_show: plainRow('user_map_show', []),
   settings: (row) => convertSettings(row),
   songs: (row, context) => convertSong(row, context),
};

/**
 * Reads a required environment variable.
 */
function env(name: string, fallback?: string): string {
   const value = process.env[name] || fallback;

   if (!value) {
      console.error(USAGE);
      throw new Error(`Set ${name}.`);
   }

   return value;
}

/**
 * Reads, converts and writes one table. `maps` also reads the legacy dates.
 */
async function copyTable(
   source: Source,
   runner: QueryRunner,
   table: TableColumns,
   context: ConvertContext
): Promise<CopyResult> {
   const checksum = new ChecksumBuilder(table.columns);
   let total = 0;

   for await (const rows of source.readBatches(table.table)) {
      let converted: TargetRow[];

      if (table.table === 'maps') {
         const legacy = await source.readLegacyMaps(rows.map((row) => row.id));

         converted = rows.map((row) =>
            convertMap(row, legacy.get(row.id), context)
         );
      } else {
         converted = rows.map((row) => CONVERTERS[table.table](row, context));
      }

      await insertRows(runner, table, converted);
      checksum.add(converted);
      total += rows.length;
   }

   return { source: total, expected: checksum.result() };
}

/**
 * Runs the copy in one transaction and compares the result.
 */
async function main(): Promise<void> {
   const args = process.argv.slice(2);

   if (args.includes('--help')) {
      console.log(USAGE);

      return;
   }

   const source = await openSource(
      env('SOURCE_MYSQL_URL'),
      env('LEGACY_MYSQL_DATABASE', 'bsab_legacy')
   );
   const target = await openTarget(env('TARGET_DATABASE_URL'));

   try {
      if ((await countUsers(target)) > 0 && !args.includes('--replace')) {
         throw new Error(
            'The target already has users. Add --replace to replace the data.'
         );
      }

      const stats: ConvertStats = {};
      const results: Record<string, CopyResult> = {};
      const started = Date.now();
      const runner = target.createQueryRunner();

      await runner.connect();
      await runner.startTransaction();

      try {
         await clearTarget(runner);

         const tagRows: SourceRow[] = [];

         for await (const rows of source.readBatches('tags')) {
            tagRows.push(...rows);
         }

         const tags = mergeTags(tagRows, stats);
         const tagsTable = TARGET_TABLES[0];
         const tagsChecksum = new ChecksumBuilder(tagsTable.columns);

         await insertRows(runner, tagsTable, tags.rows);
         tagsChecksum.add(tags.rows);
         results.tags = {
            source: tagRows.length,
            expected: tagsChecksum.result(),
         };

         const context: ConvertContext = { stats, tagIdMap: tags.idMap };

         for (const table of TARGET_TABLES.slice(1)) {
            console.log(`Copying ${table.table}...`);
            results[table.table] = await copyTable(
               source,
               runner,
               table,
               context
            );
         }

         await runner.commitTransaction();
      } catch (error) {
         await runner.rollbackTransaction();
         throw error;
      } finally {
         await runner.release();
      }

      await finishTarget(target);

      const copySeconds = Math.round((Date.now() - started) / 1000);

      console.log(`\nCopy finished in ${copySeconds} s.\n`);
      console.log('Table          Source   Target   Checksum');

      let differences = 0;

      for (const table of TARGET_TABLES) {
         const actual = await checksumTarget(target, table);
         const { source: sourceRows, expected } = results[table.table];
         const same =
            actual.rows === expected.rows &&
            actual.checksum === expected.checksum;

         differences += same ? 0 : 1;
         console.log(
            `${table.table.padEnd(14)} ${String(sourceRows).padStart(
               6
            )}   ${String(actual.rows).padStart(6)}   ${
               same ? 'equal' : 'DIFFERENT'
            } ${actual.checksum.toString(16)}`
         );
      }

      console.log('\nConversions:');
      Object.keys(stats)
         .sort()
         .forEach((name) => console.log(`  ${name}: ${stats[name]}`));
      console.log(`\nDifferences: ${differences}`);

      if (differences) {
         process.exitCode = 1;
      }
   } finally {
      await source.close();
      await target.destroy();
   }
}

main().catch((error) => {
   // Do not print the driver details. They can contain row values, such as emails.
   const message =
      error instanceof ConvertError ? error.message : String(error?.message);

   console.error(`Copy failed: ${message}`);
   process.exit(1);
});
