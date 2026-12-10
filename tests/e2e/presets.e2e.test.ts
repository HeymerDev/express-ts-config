import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CLI, cleanEnv, exec } from './helpers.js';

/**
 * Task 9: presets with the built CLI, in a config folder of its own. The variables
 * cover every OS: APPDATA (Windows), HOME (macOS) and XDG_CONFIG_HOME (Linux).
 */
describe('presets', () => {
  let root: string;
  let env: NodeJS.ProcessEnv;
  let presetsDir: string;

  const cli = (args: string[]) =>
    exec(process.execPath, [CLI, ...args, '--lang', 'en'], { cwd: root, env });

  beforeAll(async () => {
    expect(existsSync(CLI), 'Run "pnpm build" before the E2E tests').toBe(true);
    root = await mkdtemp(path.join(os.tmpdir(), 'e2e-presets-'));
    const config = path.join(root, 'config');
    env = cleanEnv({ APPDATA: config, XDG_CONFIG_HOME: config, HOME: config });

    // Ask the CLI where it keeps presets, instead of repeating the rule per OS.
    const listed = await cli(['preset', 'list']);
    presetsDir = /\((.+)\)\./.exec(listed.stdout)?.[1] ?? '';
    expect(presetsDir.startsWith(config)).toBe(true);
  });

  afterAll(async () => {
    if (root) await rm(root, { recursive: true, force: true });
  });

  it('creates a project from a saved preset, with flags taking priority', async () => {
    await mkdir(presetsDir, { recursive: true });
    await writeFile(
      path.join(presetsDir, 'team.json'),
      JSON.stringify({ version: 1, answers: { orm: 'drizzle', linter: 'biome', docker: false } }),
    );

    const result = await cli([
      'team-api',
      '--preset',
      'team',
      '--linter',
      'eslint-prettier',
      '--yes',
      '--no-git',
      '--no-install',
    ]);

    expect(result.code, result.stderr).toBe(0);
    const pkg = JSON.parse(await readFile(path.join(root, 'team-api', 'package.json'), 'utf8'));
    expect(pkg.dependencies['drizzle-orm']).toBeDefined();
    expect(pkg.devDependencies.eslint).toBeDefined();
    expect(existsSync(path.join(root, 'team-api', 'Dockerfile'))).toBe(false);
  });

  it('lists, shows and removes presets', async () => {
    expect((await cli(['preset', 'list'])).stdout).toContain('  team');
    expect((await cli(['preset', 'show', 'team'])).stdout).toContain('"drizzle"');
    expect((await cli(['preset', 'remove', 'team'])).code).toBe(0);
    expect((await cli(['preset', 'list'])).stdout).toContain('No presets saved yet');
  });

  it('refuses a preset from an http URL before any request', async () => {
    const result = await cli(['x-api', '--preset', 'http://example.com/p.json', '--yes']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('only https:// URLs are allowed');
    expect(existsSync(path.join(root, 'x-api'))).toBe(false);
  });
});
