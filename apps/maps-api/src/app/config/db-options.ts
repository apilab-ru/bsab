import { DataSourceOptions } from 'typeorm';
import { type DbConnection } from './db-env';
import { ENTITIES } from './entities';
import { MIGRATIONS } from '../../migrations';

/**
 * Builds the TypeORM options for a PostgreSQL database. The server and the scripts use it.
 * The pool is small, because only one server process uses the database.
 */
export function buildDbOptions(
   db: DbConnection | { url: string }
): DataSourceOptions {
   return {
      type: 'postgres',
      ...db,
      entities: ENTITIES,
      migrations: MIGRATIONS,
      migrationsRun: true,
      synchronize: false,
      extra: { max: 5, options: '-c timezone=UTC' },
   };
}
