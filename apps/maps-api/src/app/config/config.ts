/**
 * Server settings that come from environment variables.
 */
export interface Config {
   db: {
      host: string;
      port: number;
      username: string;
      password: string;
      database: string;
   };
   discsongs: {
      url: string;
      token: string;
   };
   /** When it is `false`, the server does not start the cron jobs. */
   cronEnabled: boolean;
}

const DEFAULT_DB_PORT = 3306;

/**
 * Reads a required environment variable. Throws when it is missing or empty.
 */
function requireEnv(name: string): string {
   const value = process.env[name];

   if (!value) {
      throw new Error(
         `Environment variable ${name} is not set. See apps/maps-api/.env.example.`
      );
   }

   return value;
}

/**
 * Builds the server config from environment variables.
 */
export function loadConfig(): Config {
   return {
      db: {
         host: requireEnv('DB_HOST'),
         port: Number(process.env.DB_PORT) || DEFAULT_DB_PORT,
         username: requireEnv('DB_USERNAME'),
         password: requireEnv('DB_PASSWORD'),
         database: requireEnv('DB_DATABASE'),
      },
      discsongs: {
         url: requireEnv('DISCSONGS_URL'),
         token: requireEnv('DISCSONGS_TOKEN'),
      },
      cronEnabled: process.env.CRON_ENABLED !== 'false',
   };
}

export const config = loadConfig();
