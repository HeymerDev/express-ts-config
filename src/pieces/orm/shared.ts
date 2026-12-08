import type { Orm } from '../../config/schema.js';
import type { AnchorInsert } from '../../engine/anchors.js';
import type { EnvVar } from '../../engine/plan.js';
import type { Ctx } from '../types.js';

export type Database = 'postgres' | 'mongodb';

/** Database used by each ORM in the MVP (R7.2). */
export function databaseOf(orm: Orm): Database | undefined {
  if (orm === 'none') return undefined;
  return orm === 'mongoose' ? 'mongodb' : 'postgres';
}

/** Local PostgreSQL user and password, shared by .env.example, docker-compose and CI. */
export const POSTGRES_USER = 'postgres';
export const POSTGRES_PASSWORD = 'postgres';

/** Database name used by the tests' environment and by the CI database service. */
export const TEST_DATABASE = 'test';

/** Database name for local URLs: the project name without scope, as a safe identifier. */
export function databaseName(projectName: string): string {
  const name = projectName.replace(/^@[^/]+\//, '');
  return name.replace(/[^a-z0-9_]/g, '_');
}

export interface DatabaseUrls {
  /** URL written to `.env.example`, pointing to a local database. */
  local: string;
  /** URL used by the tests' environment. Tests never connect to it. */
  test: string;
}

function postgresUrl(database: string): string {
  return `postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@localhost:5432/${database}`;
}

export function postgresUrls(ctx: Ctx): DatabaseUrls {
  return {
    local: postgresUrl(databaseName(ctx.answers.projectName)),
    test: postgresUrl(TEST_DATABASE),
  };
}

export function mongoUrls(ctx: Ctx): DatabaseUrls {
  return {
    local: `mongodb://localhost:27017/${databaseName(ctx.answers.projectName)}`,
    test: `mongodb://localhost:27017/${TEST_DATABASE}`,
  };
}

/** `DATABASE_URL`, shared by every ORM piece (design §6.4). */
export function databaseEnv(urls: DatabaseUrls): EnvVar[] {
  return [{ name: 'DATABASE_URL', example: urls.local, comment: 'Database connection string' }];
}

/**
 * The common contract of every ORM piece (task 6.1): `DATABASE_URL` in the env schema and
 * in the tests' environment, and the `database` resource from `src/db/client.ts` registered
 * in the lifecycle, so it is connected on start, health-checked and closed on shutdown.
 */
export function databaseAnchors(urls: DatabaseUrls): AnchorInsert[] {
  return [
    {
      file: 'src/config/env.ts',
      anchor: 'env-schema',
      content: '/** Connection string of the database. */\nDATABASE_URL: z.url(),',
    },
    {
      file: 'src/test/app.ts',
      anchor: 'test-env',
      content: `DATABASE_URL: '${urls.test}',`,
    },
    {
      file: 'src/core/lifecycle.ts',
      anchor: 'lifecycle-imports',
      content: "import { database } from '../db/client.js';",
    },
    { file: 'src/core/lifecycle.ts', anchor: 'lifecycle-resources', content: 'database,' },
  ];
}

/** Lines shared by the AGENTS.md section of every ORM. */
export function databaseDocLines(): string[] {
  return [
    '- `DATABASE_URL` in `.env` points to the database.',
    '- The connection is the `database` resource in `src/db/client.ts`: it connects when the server starts, `GET /health` reports it as `db`, and it is closed on shutdown.',
    '- Only repositories (`<module>.repository.ts`) use the database. Services call repositories and never import the ORM.',
    '- Tests use `createTestApp()` from `src/test/app.ts`, which does not connect to the database.',
  ];
}
