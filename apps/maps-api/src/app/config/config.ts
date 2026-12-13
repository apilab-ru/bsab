import { DbConnection, loadDbConfig, requireEnv } from './db-env';

/**
 * Server settings that come from environment variables.
 */
export interface Config {
   db: DbConnection;
   discsongs: {
      url: string;
      token: string;
   };
   /** When it is `false`, the server does not start the cron jobs. */
   cronEnabled: boolean;
}

/**
 * Builds the server config from environment variables.
 */
export function loadConfig(): Config {
   return {
      db: loadDbConfig(),
      discsongs: {
         url: requireEnv('DISCSONGS_URL'),
         token: requireEnv('DISCSONGS_TOKEN'),
      },
      cronEnabled: process.env.CRON_ENABLED !== 'false',
   };
}

export const config = loadConfig();
