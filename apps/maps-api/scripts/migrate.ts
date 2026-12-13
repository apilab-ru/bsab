import { DataSource } from 'typeorm';
import { loadDbConfig } from '../src/app/config/db-env';
import { buildDbOptions } from '../src/app/config/db-options';

/**
 * Runs the new migrations on the database from the `DB_*` variables.
 * The server also runs them at start.
 */
async function main(): Promise<void> {
   const dataSource = new DataSource({
      ...buildDbOptions(loadDbConfig()),
      migrationsRun: false,
   });

   await dataSource.initialize();

   const done = await dataSource.runMigrations({ transaction: 'each' });

   console.log(
      done.length
         ? `Applied: ${done.map((item) => item.name).join(', ')}`
         : 'The schema is current.'
   );
   await dataSource.destroy();
}

main().catch((error) => {
   console.error(error);
   process.exit(1);
});
