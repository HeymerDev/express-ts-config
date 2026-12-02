import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CLI, execOk } from './helpers.js';

/**
 * Task 5.4: the base project passes `lint` with each linter. ESLint + Prettier is covered
 * by create.e2e.test.ts (it is the default); this one covers Biome.
 */
describe('create: Biome', () => {
  let root: string;
  let project: string;

  beforeAll(async () => {
    expect(existsSync(CLI), 'Run "pnpm build" before the E2E tests').toBe(true);
    root = await mkdtemp(path.join(os.tmpdir(), 'e2e-biome-'));
    project = path.join(root, 'biome-api');

    await execOk(
      process.execPath,
      [
        CLI,
        'biome-api',
        '--yes',
        '--linter',
        'biome',
        '--no-docker',
        '--no-ci',
        '--no-git-hooks',
        '--no-git',
        '--package-manager',
        'pnpm',
      ],
      { cwd: root },
    );
  });

  afterAll(async () => {
    if (root) await rm(root, { recursive: true, force: true });
  });

  it('passes Biome (R9.1)', async () => {
    await execOk('pnpm', ['lint'], { cwd: project });
  });

  it('is already formatted: format changes nothing', async () => {
    const result = await execOk('pnpm', ['format'], { cwd: project });
    expect(result.stdout + result.stderr).toMatch(/No fixes applied/);
  });

  it('type-checks and passes its tests', async () => {
    await execOk('pnpm', ['typecheck'], { cwd: project });
    await execOk('pnpm', ['test'], { cwd: project });
  });
});
