import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ORMS } from '../../src/config/schema.js';
import { CLI, createProject } from './helpers.js';

/**
 * Task 11.3 (NF3): without installing dependencies, creating a project takes less than
 * 5 seconds. Measured end to end with the built CLI (Node startup, templates, writing the
 * files and `git init`), with every piece, so the CI fails when it gets slower.
 */
const LIMIT_MS = 5_000;

describe('generation time (NF3)', () => {
  let root: string;

  beforeAll(async () => {
    expect(existsSync(CLI), 'Run "pnpm build" before the E2E tests').toBe(true);
    root = await mkdtemp(path.join(os.tmpdir(), 'e2e-time-'));
  });

  afterAll(async () => {
    if (root) await rm(root, { recursive: true, force: true });
  });

  it.each(ORMS)(`creates a %s project with every piece in under ${LIMIT_MS} ms`, async (orm) => {
    const start = performance.now();
    await createProject(
      [
        `${orm}-api`,
        '--yes',
        '--orm',
        orm,
        '--docker',
        '--ci',
        '--git-hooks',
        '--openapi',
        '--git',
        '--no-install',
        '--package-manager',
        'pnpm',
      ],
      root,
    );
    const elapsed = Math.round(performance.now() - start);

    expect(elapsed, `${orm}: ${elapsed} ms`).toBeLessThan(LIMIT_MS);
  });
});
