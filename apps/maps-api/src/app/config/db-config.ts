import { config } from './config';
import { buildDbOptions } from './db-options';

export const DB_CONFIG = buildDbOptions(config.db);
