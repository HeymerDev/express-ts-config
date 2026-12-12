import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CLI, createProject, exec, execOk, freePort } from './helpers.js';

/**
 * Task 7.4: the generated Dockerfile builds an image that connects to the database of the
 * generated docker-compose.yml. Needs Docker, so it only runs with E2E_DOCKER=1 (Ubuntu CI).
 */
const ENABLED = process.env.E2E_DOCKER === '1';
// Generous: the build installs every dependency inside the container, without a cache.
const BUILD_TIMEOUT = 1_800_000;

describe.skipIf(!ENABLED)('create: Docker', () => {
  const suffix = Math.random().toString(36).slice(2, 8);
  const composeProject = `e2e-docker-${suffix}`;
  const image = `e2e-docker-api:${suffix}`;
  let root: string;
  let project: string;

  const compose = (...args: string[]) =>
    execOk(
      'docker',
      [
        'compose',
        '-p',
        composeProject,
        '-f',
        'docker-compose.yml',
        '-f',
        'e2e.override.yml',
        ...args,
      ],
      { cwd: project },
    );

  beforeAll(async () => {
    expect(existsSync(CLI), 'Run "pnpm build" before the E2E tests').toBe(true);
    root = await mkdtemp(path.join(os.tmpdir(), 'e2e-docker-'));
    project = path.join(root, 'docker-api');

    await createProject(
      [
        'docker-api',
        '--yes',
        '--orm',
        'prisma',
        '--docker',
        '--no-ci',
        '--no-git-hooks',
        '--no-git',
        '--package-manager',
        'pnpm',
      ],
      root,
    );
    // The CLI devDependency points to the local tarball (global-setup.ts), which does not
    // exist inside `docker build`. Once the CLI is on npm the image installs it like any
    // other package; until then the image is built without it.
    await execOk('pnpm', ['remove', '@heymerdev/create-express-ts'], { cwd: project });
    // CI already uses the database ports, so the database is reached through the
    // compose network instead of a published port.
    await writeFile(
      path.join(project, 'e2e.override.yml'),
      'services:\n  db:\n    ports: !reset []\n',
    );
  }, BUILD_TIMEOUT);

  afterAll(async () => {
    if (project) {
      await exec('docker', ['compose', '-p', composeProject, 'down', '-v'], { cwd: project });
      await exec('docker', ['image', 'rm', '-f', image], { cwd: project });
    }
    if (root) await rm(root, { recursive: true, force: true });
  });

  it(
    'starts the database of docker-compose.yml (R8.2)',
    async () => {
      await compose('up', '-d', '--wait');
    },
    BUILD_TIMEOUT,
  );

  it(
    'builds the image, which runs as node without development dependencies (R8.1)',
    async () => {
      await execOk('docker', ['build', '-t', image, '.'], { cwd: project });

      const user = await execOk('docker', ['image', 'inspect', '-f', '{{.Config.User}}', image], {
        cwd: project,
      });
      expect(user.stdout.trim()).toBe('node');

      const modules = await execOk(
        'docker',
        ['run', '--rm', '--entrypoint', 'ls', image, 'node_modules'],
        { cwd: project },
      );
      expect(modules.stdout).toContain('express');
      expect(modules.stdout).not.toMatch(/^(typescript|prisma|vitest)$/m);
    },
    BUILD_TIMEOUT,
  );

  it('connects to the database, answers /health and shuts down on docker stop', async () => {
    const port = await freePort();
    const container = `e2e-docker-api-${suffix}`;
    await execOk(
      'docker',
      [
        'run',
        '-d',
        '--name',
        container,
        '--network',
        `${composeProject}_default`,
        '-p',
        `${port}:3000`,
        '-e',
        'CORS_ORIGIN=*',
        '-e',
        'DATABASE_URL=postgresql://postgres:postgres@db:5432/docker_api',
        image,
      ],
      { cwd: project },
    );

    try {
      const body = await waitForHealth(port);
      expect(body).toMatchObject({ status: 'ok', checks: { db: 'ok' } });

      await execOk('docker', ['stop', container], { cwd: project });
      const state = await execOk('docker', ['inspect', '-f', '{{.State.ExitCode}}', container], {
        cwd: project,
      });
      const logs = await execOk('docker', ['logs', container], { cwd: project });
      expect(state.stdout.trim(), logs.stdout + logs.stderr).toBe('0');
      expect(logs.stdout).toContain('Shutdown complete');
    } finally {
      await exec('docker', ['rm', '-f', container], { cwd: project });
    }
  }, 120_000);
});

async function waitForHealth(port: number): Promise<unknown> {
  const deadline = Date.now() + 60_000;
  for (;;) {
    try {
      const response = await fetch(`http://localhost:${port}/health`);
      if (response.ok) return await response.json();
    } catch {
      // Not listening yet.
    }
    if (Date.now() > deadline) throw new Error('The container did not become healthy');
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
