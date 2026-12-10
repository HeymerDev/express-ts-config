import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LINTERS, ORMS } from '../../src/config/schema.js';
import { CLI, createProject, execOk } from './helpers.js';

/**
 * Design §12: the 10 ORM × linter combinations with every other piece on (Docker, CI,
 * git hooks, OpenAPI). The minimal project is covered by create.e2e.test.ts.
 * Ten installs take a while, so these run only with E2E_FULL=1.
 */
const FULL = process.env.E2E_FULL === '1';

const CASES = ORMS.flatMap((orm) => LINTERS.map((linter) => ({ orm, linter })));

describe.skipIf(!FULL).each(CASES)('create: $orm + $linter + every piece', ({ orm, linter }) => {
  let root: string;
  let project: string;

  beforeAll(async () => {
    expect(existsSync(CLI), 'Run "pnpm build" before the E2E tests').toBe(true);
    root = await mkdtemp(path.join(os.tmpdir(), `e2e-${orm}-${linter}-`));
    project = path.join(root, 'full-api');

    await createProject(
      [
        'full-api',
        '--yes',
        '--orm',
        orm,
        '--linter',
        linter,
        '--docker',
        '--ci',
        '--git-hooks',
        '--openapi',
        '--git',
        '--package-manager',
        'pnpm',
      ],
      root,
    );
  });

  afterAll(async () => {
    if (root) await rm(root, { recursive: true, force: true });
  });

  // The generated tests include the OpenAPI ones: /health is in the document (task 8.2).
  it('type-checks, lints, passes its tests and builds', async () => {
    for (const script of ['typecheck', 'lint', 'test', 'build']) {
      await execOk('pnpm', [script], { cwd: project });
    }
  });

  // Task 10.6: generated modules use the ORM and keep every check passing (R11.6).
  it('generates modules that keep every check passing', async () => {
    await execOk('pnpm', ['g', 'module', 'order-items'], { cwd: project });
    await execOk('pnpm', ['g', 'module', 'people', '--singular', 'person'], { cwd: project });

    for (const script of ['typecheck', 'lint', 'test', 'build']) {
      await execOk('pnpm', [script], { cwd: project });
    }
  });
});
