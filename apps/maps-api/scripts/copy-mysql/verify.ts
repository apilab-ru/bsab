import { createHash } from 'crypto';
import { DataSource } from 'typeorm';
import { TargetRow } from './convert';
import { readTarget, TableColumns } from './target';

/** The checksum is a sum of 48-bit row hashes modulo 2^48. It stays an exact JavaScript number. */
const CHECKSUM_MODULO = 2 ** 48;

/** The number of rows and a checksum that does not depend on the row order. */
export interface TableChecksum {
   rows: number;
   checksum: number;
}

/**
 * Converts a value to a form that is equal for a converted row and for a row read from PostgreSQL.
 */
function normalize(value: unknown): unknown {
   if (value instanceof Date) {
      return value.toISOString();
   }

   if (Array.isArray(value)) {
      return value.map(normalize);
   }

   if (value && typeof value === 'object') {
      return Object.keys(value)
         .sort()
         .map((key) => [key, normalize(value[key])]);
   }

   if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T.*Z$/.test(value)) {
      return new Date(value).toISOString();
   }

   return value ?? null;
}

/** Adds rows to a checksum. */
export class ChecksumBuilder {
   private value: TableChecksum = { rows: 0, checksum: 0 };

   constructor(private columns: string[]) {}

   add(rows: TargetRow[]): void {
      rows.forEach((row) => {
         const text = JSON.stringify(
            this.columns.map((column) => normalize(row[column]))
         );
         const hash = createHash('md5').update(text).digest('hex');

         this.value.rows += 1;
         this.value.checksum =
            (this.value.checksum + parseInt(hash.slice(0, 12), 16)) %
            CHECKSUM_MODULO;
      });
   }

   result(): TableChecksum {
      return { ...this.value };
   }
}

/**
 * Calculates the checksum of a target table.
 */
export async function checksumTarget(
   dataSource: DataSource,
   table: TableColumns
): Promise<TableChecksum> {
   const builder = new ChecksumBuilder(table.columns);

   for await (const rows of readTarget(dataSource, table)) {
      builder.add(rows);
   }

   return builder.result();
}
