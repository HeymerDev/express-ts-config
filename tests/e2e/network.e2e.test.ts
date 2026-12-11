import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Linter, ORMS } from '../../src/config/schema.js';
import { CLI, cleanEnv, exec } from './helpers.js';

/**
 * Task 11.4 (R15.1): the CLI makes no network requests besides installing dependencies
 * and downloading a preset from a URL the user gave. The CLI runs with a preloaded module
 * that records and blocks every connection, DNS lookup and `fetch`.
 */
const GUARD = pathToFileURL(path.join(import.meta.dirname, 'fixtures', 'no-network.mjs')).href;

describe('network access', () => {
  let root: string;
  let log: string;
  let env: NodeJS.ProcessEnv;

  /** Runs the built CLI (or a script) with the guard, in `cwd`. */
  const guarded = (args: string[], cwd = root) =>
    exec(process.execPath, ['--import', GUARD, ...args], { cwd, env });
  const cli = (args: string[], cwd = root) => guarded([CLI, ...args, '--lang', 'en'], cwd);
  const attempts = async () =>
    existsSync(log) ? (await readFile(log, 'utf8')).trim().split('\n') : [];

  beforeAll(async () => {
    expect(existsSync(CLI), 'Run "pnpm build" before the E2E tests').toBe(true);
    root = await mkdtemp(path.join(os.tmpdir(), 'e2e-network-'));
    const config = path.join(root, 'config');
    await mkdir(config);
    log = path.join(root, 'network.log');
    // The presets folder of every OS points to a temp folder.
    env = cleanEnv({ NETWORK_LOG: log, APPDATA: config, XDG_CONFIG_HOME: config, HOME: config });
  });

  afterAll(async () => {
    if (root) await rm(root, { recursive: true, force: true });
  });

  it('the guard catches network access (control)', async () => {
    await guarded(['-e', "fetch('https://example.com/').catch(() => {})"]);
    await guarded(['-e', "require('node:https').get('https://example.com/')"]);

    const seen = await attempts();
    expect(seen).toContain('fetch https://example.com/');
    expect(seen.length).toBeGreaterThan(1);
    await rm(log, { force: true });
  });

  it('creates every ORM with every piece and generates modules without network', async () => {
    for (const [index, orm] of ORMS.entries()) {
      const linter: Linter = index % 2 === 0 ? 'eslint-prettier' : 'biome';
      const name = `${orm}-api`;
      const created = await cli([
        name,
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
        '--no-install',
        '--package-manager',
        'pnpm',
      ]);
      expect(created.code, created.stderr).toBe(0);

      const generated = await cli(['generate', 'module', 'products'], path.join(root, name));
      expect(generated.code, generated.stderr).toBe(0);
    }

    expect(await attempts()).toEqual([]);
  });

  it('shows help, version and presets without network', async () => {
    for (const args of [['--help'], ['--version'], ['preset', 'list'], ['generate', '--help']]) {
      const result = await cli(args);
      expect(result.code, `${args.join(' ')}: ${result.stderr}`).toBe(0);
    }

    expect(await attempts()).toEqual([]);
  });

  it('only fetches the URL of a preset the user asked for', async () => {
    const url = 'https://presets.example.test/team.json';
    const result = await cli(['from-url', '--preset', url, '--trust-preset', '--yes']);

    // The guard blocks the download, so the CLI reports it and creates nothing.
    expect(result.code).not.toBe(0);
    expect(existsSync(path.join(root, 'from-url'))).toBe(false);
    expect(await attempts()).toEqual([`fetch ${url}`]);
  });
});
