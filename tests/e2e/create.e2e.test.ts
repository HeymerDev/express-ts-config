import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CLI, cleanEnv, createProject, exec, execOk, freePort, startUntil } from './helpers.js';

/**
 * Task 4.7: generate a minimal project, install it and check that it type-checks,
 * passes its tests, builds, starts, answers /health and shuts down cleanly.
 */
describe('create: minimal project', () => {
  let root: string;
  let project: string;

  beforeAll(async () => {
    expect(existsSync(CLI), 'Run "pnpm build" before the E2E tests').toBe(true);
    root = await mkdtemp(path.join(os.tmpdir(), 'e2e-create-'));
    project = path.join(root, 'my-api');

    await createProject(
      [
        'my-api',
        '--yes',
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

  it('installs the dependencies and writes .env', () => {
    expect(existsSync(path.join(project, 'node_modules', 'express'))).toBe(true);
    expect(existsSync(path.join(project, '.env'))).toBe(true);
  });

  it('type-checks', async () => {
    await execOk('pnpm', ['typecheck'], { cwd: project });
  });

  it('passes ESLint and Prettier, the default linter (R9.1)', async () => {
    await execOk('pnpm', ['lint'], { cwd: project });
  });

  it('passes its own tests', async () => {
    const result = await execOk('pnpm', ['test'], { cwd: project });
    expect(result.stdout).toMatch(/Tests\s+3 passed/);
  });

  it('builds', async () => {
    await execOk('pnpm', ['build'], { cwd: project });
    expect(existsSync(path.join(project, 'dist', 'server.js'))).toBe(true);
    expect(existsSync(path.join(project, 'dist', 'modules', 'health', 'health.test.js'))).toBe(
      false,
    );
  });

  it('starts, answers /health and shuts down on SIGTERM (R6.2, R6.9)', async () => {
    const port = await freePort();
    const server = await startUntil(process.execPath, ['dist/server.js'], {
      cwd: project,
      env: cleanEnv({ NODE_ENV: 'production', PORT: String(port) }),
      ready: /Server listening/,
    });

    try {
      const response = await fetch(`http://localhost:${port}/health`);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ status: 'ok', checks: {} });

      const notFound = await fetch(`http://localhost:${port}/nope`);
      expect(notFound.status).toBe(404);
      expect(await notFound.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
    } finally {
      server.child.kill('SIGTERM');
    }

    const code = await server.exited;
    // Windows has no signals: kill() terminates the process without running handlers.
    if (process.platform !== 'win32') {
      expect(code).toBe(0);
      expect(server.output()).toContain('Shutdown complete');
    }
  });

  it('refuses to start when an environment variable is missing (R6.3)', async () => {
    // Run from another folder so the project's .env is not loaded.
    const result = await exec(process.execPath, [path.join(project, 'dist', 'server.js')], {
      cwd: root,
      env: cleanEnv({ NODE_ENV: 'production' }),
    });

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('Invalid environment variables');
    expect(result.stderr).toContain('CORS_ORIGIN');
  });

  it('generates the same metadata it was asked for', async () => {
    const meta = JSON.parse(await readFile(path.join(project, '.express-ts-config.json'), 'utf8'));
    expect(meta.answers).toMatchObject({ orm: 'none', docker: false, packageManager: 'pnpm' });
  });

  // Task 10: `pnpm g` runs the CLI pinned in the project (D2).
  it('generates a module that keeps every check passing (R11.1, R11.6)', async () => {
    const result = await execOk('pnpm', ['g', 'module', 'order-items'], { cwd: project });
    expect(result.stdout).toContain('order-items');
    expect(existsSync(path.join(project, 'src/modules/order-items/order-items.routes.ts'))).toBe(
      true,
    );

    for (const script of ['typecheck', 'lint', 'test']) {
      await execOk('pnpm', [script], { cwd: project });
    }

    const again = await exec('pnpm', ['g', 'module', 'order-items'], { cwd: project });
    expect(again.code).toBe(2);
  });
});
