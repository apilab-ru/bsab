/** The connection settings of the PostgreSQL database. */
export interface DbConnection {
   host: string;
   port: number;
   username: string;
   password: string;
   database: string;
}

const DEFAULT_DB_PORT = 5432;

/**
 * Reads a required environment variable. Throws when it is missing or empty.
 */
export function requireEnv(name: string): string {
   const value = process.env[name];

   if (!value) {
      throw new Error(
         `Environment variable ${name} is not set. See apps/maps-api/.env.example.`
      );
   }

   return value;
}

/**
 * Reads the database settings from the `DB_*` environment variables.
 */
export function loadDbConfig(): DbConnection {
   return {
      host: requireEnv('DB_HOST'),
      port: Number(process.env.DB_PORT) || DEFAULT_DB_PORT,
      username: requireEnv('DB_USERNAME'),
      password: requireEnv('DB_PASSWORD'),
      database: requireEnv('DB_DATABASE'),
   };
}
