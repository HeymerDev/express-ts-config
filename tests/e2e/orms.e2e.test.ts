import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Linter, Orm } from '../../src/config/schema.js';
import {
  createPostgresDatabase,
  dropPostgresDatabase,
  uniqueDatabaseName,
  withDatabase,
} from './databases.js';
import { CLI, cleanEnv, createProject, exec, execOk, freePort, startUntil } from './helpers.js';

/**
 * Task 6.7: each ORM against a real database. The URLs come from the environment
 * (CI services, or local containers); without them these tests are skipped.
 *   E2E_POSTGRES_URL=postgresql://postgres:postgres@localhost:5432/postgres
 *   E2E_MONGO_URL=mongodb://localhost:27017/e2e
 * Task 11 (design §12): each one also generates a module and uses it against the database.
 */
const POSTGRES_URL = process.env.E2E_POSTGRES_URL;
const MONGO_URL = process.env.E2E_MONGO_URL;

interface Case {
  orm: Exclude<Orm, 'none'>;
  linter: Linter;
  /** URL of the database server; each case uses a database of its own on it. */
  serverUrl: string | undefined;
  /** A URL where nothing listens, to check that the server refuses to start. */
  downUrl: string;
  /** Scripts that create the module's table after `generate module`. */
  migrate: string[][];
}

const POSTGRES_DOWN = 'postgresql://postgres:postgres@127.0.0.1:1/none';

// Each ORM runs with one linter; combinations.e2e.test.ts covers every combination.
const CASES: Case[] = [
  {
    orm: 'prisma',
    linter: 'eslint-prettier',
    serverUrl: POSTGRES_URL,
    downUrl: POSTGRES_DOWN,
    migrate: [['db:migrate', '--name', 'add-products']],
  },
  {
    orm: 'drizzle',
    linter: 'biome',
    serverUrl: POSTGRES_URL,
    downUrl: POSTGRES_DOWN,
    migrate: [['db:generate'], ['db:migrate']],
  },
  {
    orm: 'sequelize',
    linter: 'eslint-prettier',
    serverUrl: POSTGRES_URL,
    downUrl: POSTGRES_DOWN,
    migrate: [['db:migrate']],
  },
  {
    orm: 'mongoose',
    linter: 'biome',
    serverUrl: MONGO_URL,
    downUrl: 'mongodb://127.0.0.1:1/none',
    migrate: [],
  },
];

describe.each(CASES)('create: $orm + $linter', ({ orm, linter, serverUrl, downUrl, migrate }) => {
  const database = uniqueDatabaseName(`e2e_${orm}`);
  const url = serverUrl && withDatabase(serverUrl, database);
  let root: string;
  let project: string;

  beforeAll(async () => {
    if (!serverUrl) return;
    expect(existsSync(CLI), 'Run "pnpm build" before the E2E tests').toBe(true);
    // MongoDB creates the database on first write.
    if (orm !== 'mongoose') await createPostgresDatabase(serverUrl, database);
    root = await mkdtemp(path.join(os.tmpdir(), `e2e-${orm}-`));
    project = path.join(root, `${orm}-api`);

    await createProject(
      [
        `${orm}-api`,
        '--yes',
        '--orm',
        orm,
        '--linter',
        linter,
        '--no-docker',
        '--no-ci',
        '--no-git-hooks',
        '--no-git',
        '--package-manager',
        'pnpm',
      ],
      root,
    );
  });

  afterAll(async () => {
    if (!serverUrl) return;
    if (orm === 'mongoose') {
      // With the project's own driver; the CLI repo does not depend on MongoDB.
      await exec(
        process.execPath,
        [
          '--input-type=module',
          '-e',
          "import m from 'mongoose'; await m.connect(process.env.DATABASE_URL); await m.connection.dropDatabase(); await m.disconnect();",
        ],
        { cwd: project, env: cleanEnv({ DATABASE_URL: url ?? '' }) },
      );
    } else {
      await dropPostgresDatabase(serverUrl, database);
    }
    if (root) await rm(root, { recursive: true, force: true });
  });

  /** Starts the built server against the case's database and runs `use` with its URL. */
  async function withServer(use: (baseUrl: string) => Promise<void>) {
    const port = await freePort();
    const server = await startUntil(process.execPath, ['dist/server.js'], {
      cwd: project,
      env: cleanEnv({ NODE_ENV: 'production', PORT: String(port), DATABASE_URL: url ?? '' }),
      ready: /Server listening/,
    });
    try {
      await use(`http://localhost:${port}`);
    } finally {
      server.child.kill('SIGTERM');
    }
    return server;
  }

  it.skipIf(!serverUrl)('type-checks, passes lint and its tests, and builds', async () => {
    if (orm === 'prisma') {
      // Generated after installing (design §5.7).
      expect(existsSync(path.join(project, 'src', 'generated', 'prisma', 'client.ts'))).toBe(true);
    }
    await execOk('pnpm', ['typecheck'], { cwd: project });
    await execOk('pnpm', ['lint'], { cwd: project });
    const tests = await execOk('pnpm', ['test'], { cwd: project });
    expect(tests.stdout).toMatch(/Tests\s+3 passed/);
    await execOk('pnpm', ['build'], { cwd: project });
  });

  it.skipIf(!serverUrl)(
    'connects, reports db: ok in /health and closes on SIGTERM (R6.9)',
    async () => {
      const server = await withServer(async (base) => {
        const response = await fetch(`${base}/health`);
        expect(await response.json()).toMatchObject({ status: 'ok', checks: { db: 'ok' } });
        expect(response.status).toBe(200);
      });

      const code = await server.exited;
      // Windows has no signals: kill() terminates the process without running handlers.
      if (process.platform !== 'win32') {
        expect(code, server.output()).toBe(0);
        expect(server.output()).toContain('Shutdown complete');
      }
    },
  );

  it.skipIf(!serverUrl)('refuses to start when the database is not reachable', async () => {
    const result = await exec(process.execPath, ['dist/server.js'], {
      cwd: project,
      env: cleanEnv({
        NODE_ENV: 'production',
        PORT: String(await freePort()),
        DATABASE_URL: downUrl,
      }),
    });

    expect(result.code).toBe(1);
    expect(result.stdout + result.stderr).toContain('Could not start the resources');
  });

  it.skipIf(!serverUrl)(
    'generates a module whose repository works with the database (R11.3)',
    async () => {
      const env = cleanEnv({ DATABASE_URL: url ?? '' });
      await execOk('pnpm', ['g', 'module', 'products'], { cwd: project, env });
      for (const script of migrate) {
        await execOk('pnpm', script, { cwd: project, env });
      }
      for (const script of ['typecheck', 'lint', 'test', 'build']) {
        await execOk('pnpm', [script], { cwd: project, env });
      }

      await withServer(async (base) => {
        const json = { 'content-type': 'application/json' };
        const created = await fetch(`${base}/products`, {
          method: 'POST',
          headers: json,
          body: JSON.stringify({ name: 'First' }),
        });
        expect(created.status).toBe(201);
        const product = (await created.json()) as { id: string; name: string };
        expect(product.name).toBe('First');

        expect(await (await fetch(`${base}/products`)).json()).toEqual([product]);
        expect(await (await fetch(`${base}/products/${product.id}`)).json()).toEqual(product);

        const updated = await fetch(`${base}/products/${product.id}`, {
          method: 'PATCH',
          headers: json,
          body: JSON.stringify({ name: 'Renamed' }),
        });
        expect(await updated.json()).toMatchObject({ id: product.id, name: 'Renamed' });

        expect((await fetch(`${base}/products/${product.id}`, { method: 'DELETE' })).status).toBe(
          204,
        );
        expect((await fetch(`${base}/products/${product.id}`)).status).toBe(404);
      });
    },
  );
});
