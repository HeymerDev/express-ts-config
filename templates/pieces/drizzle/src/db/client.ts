import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import type { Resource } from '../core/lifecycle.js';
import * as schema from './schema.js';

export type Database = NodePgDatabase<typeof schema>;

let pool: pg.Pool | undefined;
let client: Database | undefined;

/** The Drizzle client. Use it only in repositories, after the `database` resource started. */
export function db(): Database {
  if (!client) throw new Error('The database is not connected');
  return client;
}

/** Connects on start, closes the pool on shutdown and answers the `db` health check. */
export const database: Resource = {
  name: 'db',
  start: async (env) => {
    pool = new pg.Pool({ connectionString: env.DATABASE_URL });
    client = drizzle({ client: pool, schema });
    await pool.query('SELECT 1');
  },
  stop: async () => {
    await pool?.end();
    pool = undefined;
    client = undefined;
  },
  check: async () => {
    if (!pool) return false;
    await pool.query('SELECT 1');
    return true;
  },
};
