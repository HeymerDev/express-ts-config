import { randomBytes } from 'node:crypto';
import pg from 'pg';

/**
 * Each ORM gets its own database, so tables left by one never reach another (Prisma
 * refuses to migrate a database with tables it does not know) and runs can repeat.
 */
export function uniqueDatabaseName(prefix: string): string {
  return `${prefix}_${randomBytes(4).toString('hex')}`;
}

/** The same server URL with another database: `postgresql://.../postgres` → `.../<name>`. */
export function withDatabase(url: string, name: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${name}`;
  return parsed.href;
}

async function adminQuery(serverUrl: string, sql: string): Promise<void> {
  const client = new pg.Client({ connectionString: serverUrl });
  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
}

/** Names come from `uniqueDatabaseName`, so they are safe to put in the SQL. */
export function createPostgresDatabase(serverUrl: string, name: string): Promise<void> {
  return adminQuery(serverUrl, `CREATE DATABASE "${name}"`);
}

export function dropPostgresDatabase(serverUrl: string, name: string): Promise<void> {
  return adminQuery(serverUrl, `DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
}
