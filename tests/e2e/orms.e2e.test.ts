import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Linter, Orm } from '../../src/config/schema.js';
import { CLI, cleanEnv, createProject, exec, execOk, freePort, startUntil } from './helpers.js';

/**
 * Task 6.7: each ORM against a real database. The URLs come from the environment
 * (CI services, or local containers); without them these tests are skipped.
 *   E2E_POSTGRES_URL=postgresql://postgres:postgres@localhost:5432/postgres
 *   E2E_MONGO_URL=mongodb://localhost:27017/e2e
 */
const POSTGRES_URL = process.env.E2E_POSTGRES_URL;
const MONGO_URL = process.env.E2E_MONGO_URL;

interface Case {
  orm: Exclude<Orm, 'none'>;
  linter: Linter;
  url: string | undefined;
  /** A URL where nothing listens, to check that the server refuses to start. */
  downUrl: string;
}

// Each ORM runs with one linter; task 11 covers every combination.
const CASES: Case[] = [
  {
    orm: 'prisma',
    linter: 'eslint-prettier',
    url: POSTGRES_URL,
    downUrl: 'postgresql://postgres:postgres@127.0.0.1:1/none',
  },
  {
    orm: 'drizzle',
    linter: 'biome',
    url: POSTGRES_URL,
    downUrl: 'postgresql://postgres:postgres@127.0.0.1:1/none',
  },
  {
    orm: 'sequelize',
    linter: 'eslint-prettier',
    url: POSTGRES_URL,
    downUrl: 'postgresql://postgres:postgres@127.0.0.1:1/none',
  },
  {
    orm: 'mongoose',
    linter: 'biome',
    url: MONGO_URL,
    downUrl: 'mongodb://127.0.0.1:1/none',
  },
];

describe.each(CASES)('create: $orm + $linter', ({ orm, linter, url, downUrl }) => {
  let root: string;
  let project: string;

  beforeAll(async () => {
    if (!url) return;
    expect(existsSync(CLI), 'Run "pnpm build" before the E2E tests').toBe(true);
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
    if (root) await rm(root, { recursive: true, force: true });
  });

  it.skipIf(!url)('type-checks, passes lint and its tests, and builds', async () => {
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

  it.skipIf(!url)('connects, reports db: ok in /health and closes on SIGTERM (R6.9)', async () => {
    const port = await freePort();
    const server = await startUntil(process.execPath, ['dist/server.js'], {
      cwd: project,
      env: cleanEnv({ NODE_ENV: 'production', PORT: String(port), DATABASE_URL: url ?? '' }),
      ready: /Server listening/,
    });

    try {
      const response = await fetch(`http://localhost:${port}/health`);
      expect(await response.json()).toMatchObject({ status: 'ok', checks: { db: 'ok' } });
      expect(response.status).toBe(200);
    } finally {
      server.child.kill('SIGTERM');
    }

    const code = await server.exited;
    // Windows has no signals: kill() terminates the process without running handlers.
    if (process.platform !== 'win32') {
      expect(code, server.output()).toBe(0);
      expect(server.output()).toContain('Shutdown complete');
    }
  });

  it.skipIf(!url)('refuses to start when the database is not reachable', async () => {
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
});
