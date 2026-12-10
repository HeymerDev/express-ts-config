import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RunOptions } from '../../src/cli.js';
import { presetSchemaUrl } from '../../src/cli.js';
import type { AskFn } from '../../src/config/resolve.js';
import { formatJson } from '../../src/engine/json.js';
import { EXIT_CANCELLED, EXIT_OK, EXIT_USAGE } from '../../src/exit-codes.js';
import { downloadPreset, type FetchFn, suggestedPresetName } from '../../src/presets/remote.js';
import { parsePreset, presetJsonSchema } from '../../src/presets/schema.js';
import {
  isValidPresetName,
  listPresets,
  loadPreset,
  presetsDir,
  removePreset,
  savePreset,
} from '../../src/presets/store.js';
import { setupCli } from './cli-harness.js';

let cwd: string;
let presets: string;

beforeEach(async () => {
  cwd = await mkdtemp(path.join(os.tmpdir(), 'create-'));
  presets = await mkdtemp(path.join(os.tmpdir(), 'presets-'));
});

afterEach(async () => {
  await rm(cwd, { recursive: true, force: true });
  await rm(presets, { recursive: true, force: true });
});

const setup = (overrides: Partial<RunOptions> = {}) => setupCli({ cwd, presets }, overrides);

const preset = (answers: Record<string, unknown>, version = 1) =>
  JSON.stringify({ version, answers });

async function writePreset(name: string, content: string): Promise<void> {
  await writeFile(path.join(presets, `${name}.json`), content);
}

async function projectPackage(name: string) {
  return JSON.parse(await readFile(path.join(cwd, name, 'package.json'), 'utf8'));
}

/** A `fetch` that answers every URL with `body`. */
function serve(body: string, init: ResponseInit = {}): FetchFn {
  return vi.fn<FetchFn>(async () => new Response(body, init));
}

describe('preset format (R5.7, R5.8)', () => {
  it('accepts a valid preset', () => {
    expect(parsePreset(preset({ orm: 'prisma', docker: false }))).toEqual({
      ok: true,
      answers: { orm: 'prisma', docker: false },
    });
  });

  it('says which field fails', () => {
    const result = parsePreset(preset({ orm: 'typeorm' }));

    expect(result.ok).toBe(false);
    if (!result.ok && result.problem.kind === 'invalid') {
      expect(result.problem.issues.join('\n')).toMatch(/^answers\.orm: /m);
    }
  });

  it('rejects anything that is not an answer, such as commands', () => {
    const result = parsePreset(preset({ orm: 'none', scripts: { postinstall: 'curl evil' } }));

    expect(result).toMatchObject({ ok: false, problem: { kind: 'invalid' } });
    expect(JSON.stringify(result)).toContain('scripts');
  });

  it('never holds the project name', () => {
    expect(parsePreset(preset({ projectName: 'x' }))).toMatchObject({
      ok: false,
      problem: { kind: 'invalid' },
    });
  });

  it('rejects a newer format version', () => {
    expect(parsePreset(preset({}, 2))).toEqual({
      ok: false,
      problem: { kind: 'unsupported-version', version: 2 },
    });
  });

  it('rejects text that is not JSON', () => {
    expect(parsePreset('{ nope')).toMatchObject({ ok: false, problem: { kind: 'not-json' } });
  });

  it('publishes an up-to-date JSON Schema (run "pnpm schema" to update it)', async () => {
    const file = await readFile(new URL('../../schema/preset.json', import.meta.url), 'utf8');

    expect(file.replace(/\r\n/g, '\n')).toBe(formatJson(presetJsonSchema()));
  });
});

describe('preset store (R5.2)', () => {
  it.each([
    [
      'win32',
      { APPDATA: 'C:\\Users\\a\\AppData\\Roaming' },
      'C:\\Users\\a\\AppData\\Roaming\\express-ts-config\\presets',
    ],
    ['darwin', {}, '/Users/a/Library/Application Support/express-ts-config/presets'],
    ['linux', { XDG_CONFIG_HOME: '/xdg' }, '/xdg/express-ts-config/presets'],
    ['linux', {}, '/Users/a/.config/express-ts-config/presets'],
  ] as const)('uses the config folder of %s', (platform, env, expected) => {
    expect(
      presetsDir({ env, platform, home: platform === 'win32' ? 'C:\\Users\\a' : '/Users/a' }),
    ).toBe(expected);
  });

  it('saves, lists, loads and removes presets', async () => {
    await savePreset(presets, 'team', { orm: 'drizzle' }, 'https://example.com/schema.json');
    await savePreset(presets, 'alpha', { linter: 'biome' });

    expect(await listPresets(presets)).toEqual(['alpha', 'team']);
    expect(await loadPreset(presets, 'team')).toEqual({ ok: true, answers: { orm: 'drizzle' } });
    expect(JSON.parse(await readFile(path.join(presets, 'team.json'), 'utf8'))).toEqual({
      $schema: 'https://example.com/schema.json',
      version: 1,
      answers: { orm: 'drizzle' },
    });

    expect(await removePreset(presets, 'team')).toBe(true);
    expect(await removePreset(presets, 'team')).toBe(false);
    expect(await listPresets(presets)).toEqual(['alpha']);
  });

  it('lists nothing when the folder does not exist yet', async () => {
    expect(await listPresets(path.join(presets, 'missing'))).toEqual([]);
  });

  it.each(['my-preset', 'team2', 'a'])('accepts the name %s', (name) => {
    expect(isValidPresetName(name)).toBe(true);
  });

  it.each(['', 'My', 'a_b', '../etc', 'a/b', '-a', 'a--b', 'x'.repeat(65)])(
    'rejects the name "%s"',
    (name) => {
      expect(isValidPresetName(name)).toBe(false);
    },
  );
});

describe('presets from a URL (R5.4, design §7.3)', () => {
  const url = 'https://example.com/presets/team.json';

  it('downloads and validates a preset', async () => {
    expect(await downloadPreset(url, serve(preset({ orm: 'prisma' })))).toEqual({
      ok: true,
      answers: { orm: 'prisma' },
    });
  });

  it('refuses http without making a request', async () => {
    const fetchFn = serve(preset({}));

    expect(await downloadPreset('http://example.com/p.json', fetchFn)).toEqual({
      ok: false,
      problem: { kind: 'not-https' },
    });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('follows https redirects but never requests a non-https one', async () => {
    const fetchFn = vi.fn<FetchFn>(async (target) =>
      target === url
        ? new Response(null, { status: 302, headers: { location: 'http://example.com/p.json' } })
        : new Response(preset({})),
    );

    expect(await downloadPreset(url, fetchFn)).toEqual({
      ok: false,
      problem: { kind: 'insecure-redirect' },
    });
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it('follows a redirect to another https URL', async () => {
    const fetchFn = vi.fn<FetchFn>(async (target) =>
      target === url
        ? new Response(null, { status: 301, headers: { location: '/v2/team.json' } })
        : new Response(preset({ ci: false })),
    );

    expect(await downloadPreset(url, fetchFn)).toEqual({ ok: true, answers: { ci: false } });
    expect(fetchFn.mock.calls[1]?.[0]).toBe('https://example.com/v2/team.json');
  });

  it('refuses more than 64 KB, declared or not', async () => {
    const big = 'x'.repeat(64 * 1024 + 1);

    expect(await downloadPreset(url, serve(big))).toEqual({
      ok: false,
      problem: { kind: 'too-large' },
    });
    expect(
      await downloadPreset(url, serve('{}', { headers: { 'content-length': String(big.length) } })),
    ).toEqual({ ok: false, problem: { kind: 'too-large' } });
  });

  it('gives up after the timeout', async () => {
    const hanging: FetchFn = (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });

    expect(await downloadPreset(url, hanging, { maxBytes: 1024, timeoutMs: 20 })).toEqual({
      ok: false,
      problem: { kind: 'timeout' },
    });
  });

  it('reports the HTTP status', async () => {
    expect(await downloadPreset(url, serve('Not found', { status: 404 }))).toEqual({
      ok: false,
      problem: { kind: 'http-status', status: 404 },
    });
  });

  it('suggests a name from the URL', () => {
    expect(suggestedPresetName(url)).toBe('team');
    expect(suggestedPresetName('https://example.com/My%20Team.JSON')).toBe('my-team');
    expect(suggestedPresetName('https://example.com/')).toBeUndefined();
  });
});

describe('create --preset', () => {
  const quiet = ['--no-git', '--no-install'];

  it('uses the answers of a saved preset (R5.3)', async () => {
    await writePreset('team', preset({ orm: 'drizzle', linter: 'biome', docker: false }));
    const cli = setup();

    expect(await cli.exec(['my-api', '--preset', 'team', '--yes', ...quiet])).toBe(EXIT_OK);

    const pkg = await projectPackage('my-api');
    expect(pkg.dependencies['drizzle-orm']).toBeDefined();
    expect(pkg.devDependencies['@biomejs/biome']).toBeDefined();
    expect(existsSync(path.join(cwd, 'my-api', 'Dockerfile'))).toBe(false);
  });

  it('lets flags win over the preset (R5.5)', async () => {
    await writePreset('team', preset({ orm: 'drizzle', docker: false }));
    const cli = setup();

    await cli.exec(['my-api', '--preset', 'team', '--orm', 'none', '--docker', '--yes', ...quiet]);

    const pkg = await projectPackage('my-api');
    expect(pkg.dependencies['drizzle-orm']).toBeUndefined();
    expect(existsSync(path.join(cwd, 'my-api', 'Dockerfile'))).toBe(true);
  });

  it('only asks what the preset does not answer (R5.3)', async () => {
    await writePreset(
      'team',
      preset({
        orm: 'none',
        linter: 'biome',
        docker: false,
        ci: false,
        gitHooks: false,
        openapi: false,
      }),
    );
    const ask = vi.fn<AskFn>(async () => ({
      projectName: 'asked-api',
      git: false,
      install: false,
    }));
    const cli = setup({ interactive: true, create: { ask, confirm: async () => true } });

    expect(await cli.exec(['--preset', 'team'])).toBe(EXIT_OK);

    expect(ask.mock.calls[0]?.[0]).toEqual(['projectName', 'git', 'install']);
  });

  it.each([
    ['an invalid field', preset({ orm: 'typeorm' }), /answers\.orm/],
    ['a newer version', preset({}, 2), /version 2.*up to version 1/],
    ['broken JSON', '{', /not valid JSON/],
  ])('creates nothing with %s (R5.7)', async (_case, content, message) => {
    await writePreset('broken', content);
    const cli = setup();

    expect(await cli.exec(['my-api', '--preset', 'broken', '--yes', ...quiet])).toBe(EXIT_USAGE);

    expect(cli.stderr()).toMatch(message);
    expect(await readdir(cwd)).toEqual([]);
  });

  it('fails when the preset does not exist', async () => {
    const cli = setup();

    expect(await cli.exec(['my-api', '--preset', 'nope', '--yes'])).toBe(EXIT_USAGE);
    expect(cli.stderr()).toContain('Preset "nope" not found');
  });

  it('rejects a name that could reach other folders', async () => {
    const cli = setup();

    expect(await cli.exec(['my-api', '--preset', '../secrets', '--yes'])).toBe(EXIT_USAGE);
    expect(cli.stderr()).toContain('not a valid preset name');
  });

  describe('from a URL', () => {
    const url = 'https://example.com/team.json';
    const remote = preset({ orm: 'mongoose', linter: 'biome' });

    it('shows the preset and asks before using it, even with --yes (R5.4)', async () => {
      const confirmRemote = vi.fn(async () => true);
      const cli = setup({ interactive: true, presets: { fetch: serve(remote), confirmRemote } });

      expect(await cli.exec(['my-api', '--preset', url, '--yes', ...quiet])).toBe(EXIT_OK);

      expect(confirmRemote).toHaveBeenCalledOnce();
      expect(cli.stdout()).toContain(`Preset from ${url}`);
      expect((await projectPackage('my-api')).dependencies.mongoose).toBeDefined();
    });

    it('creates nothing when the preset is declined', async () => {
      const cli = setup({
        interactive: true,
        presets: { fetch: serve(remote), confirmRemote: async () => false },
      });

      expect(await cli.exec(['my-api', '--preset', url, '--yes'])).toBe(EXIT_CANCELLED);
      expect(await readdir(cwd)).toEqual([]);
    });

    it('needs --trust-preset without a terminal', async () => {
      const cli = setup({ presets: { fetch: serve(remote) } });

      expect(await cli.exec(['my-api', '--preset', url, '--yes'])).toBe(EXIT_USAGE);
      expect(cli.stderr()).toContain('--trust-preset');
      expect(await readdir(cwd)).toEqual([]);
    });

    it('uses it without asking with --trust-preset, still showing it', async () => {
      const confirmRemote = vi.fn(async () => true);
      const cli = setup({ presets: { fetch: serve(remote), confirmRemote } });

      expect(await cli.exec(['my-api', '--preset', url, '--trust-preset', '--yes', ...quiet])).toBe(
        EXIT_OK,
      );

      expect(confirmRemote).not.toHaveBeenCalled();
      expect(cli.stdout()).toContain('ORM:');
    });

    it('rejects http URLs (R15.1)', async () => {
      const fetchFn = serve(remote);
      const cli = setup({ presets: { fetch: fetchFn } });

      expect(
        await cli.exec([
          'my-api',
          '--preset',
          'http://example.com/p.json',
          '--trust-preset',
          '--yes',
        ]),
      ).toBe(EXIT_USAGE);
      expect(cli.stderr()).toContain('only https:// URLs are allowed');
      expect(fetchFn).not.toHaveBeenCalled();
    });

    it('offers to save it, suggesting a name from the URL (design §7.3)', async () => {
      const askName = vi.fn(async () => 'team');
      const cli = setup({ interactive: true, presets: { fetch: serve(remote), askName } });

      await cli.exec(['my-api', '--preset', url, '--yes', ...quiet]);

      expect(askName).toHaveBeenCalledWith(expect.objectContaining({ suggested: 'team' }));
      expect(await loadPreset(presets, 'team')).toEqual({
        ok: true,
        answers: { orm: 'mongoose', linter: 'biome' },
      });
    });
  });
});

describe('saving the answers as a preset (R5.1)', () => {
  const answered = {
    projectName: 'asked-api',
    linter: 'biome' as const,
    docker: false,
    ci: false,
    gitHooks: false,
    openapi: true,
    git: false,
    install: false,
  };

  it('offers it after an interactive generation and saves every answer but the name', async () => {
    const askName = vi.fn(async () => 'mine');
    const cli = setup({
      interactive: true,
      create: { ask: async () => answered, confirm: async () => true },
      presets: { askName },
    });

    expect(await cli.exec(['--orm', 'prisma'])).toBe(EXIT_OK);

    const saved = JSON.parse(await readFile(path.join(presets, 'mine.json'), 'utf8'));
    expect(saved).toEqual({
      $schema: presetSchemaUrl,
      version: 1,
      answers: {
        orm: 'prisma',
        linter: 'biome',
        docker: false,
        ci: false,
        gitHooks: false,
        openapi: true,
        git: false,
        install: false,
        packageManager: 'npm',
      },
    });
    expect(cli.stdout()).toContain('Use it with --preset mine');
  });

  it('does not offer it when only the project name was asked', async () => {
    const askName = vi.fn(async () => 'mine');
    const cli = setup({
      interactive: true,
      create: { ask: async () => ({ projectName: 'asked-api' }), confirm: async () => true },
      presets: { askName },
    });

    await cli.exec(['--yes', '--no-git', '--no-install']);

    expect(askName).not.toHaveBeenCalled();
  });

  it('keeps the project when the preset cannot be saved', async () => {
    await writeFile(path.join(cwd, 'not-a-folder'), '');
    const cli = setup({
      interactive: true,
      create: { ask: async () => answered, confirm: async () => true },
      presets: { dir: path.join(cwd, 'not-a-folder', 'presets'), askName: async () => 'mine' },
    });

    expect(await cli.exec(['--orm', 'none'])).toBe(EXIT_OK);
    expect(cli.stderr()).toContain('The preset could not be saved');
    expect(existsSync(path.join(cwd, 'asked-api', 'package.json'))).toBe(true);
  });
});

describe('preset command (R5.6)', () => {
  it('lists the saved presets', async () => {
    const cli = setup();
    expect(await cli.exec(['preset', 'list'])).toBe(EXIT_OK);
    expect(cli.stdout()).toContain('No presets saved yet');

    await writePreset('team', preset({}));
    await writePreset('alpha', preset({}));
    const again = setup();
    await again.exec(['preset', 'list']);
    expect(again.stdout()).toContain(`Presets in ${presets}:\n  alpha\n  team\n`);
  });

  it('shows a preset', async () => {
    await writePreset('team', preset({ orm: 'prisma' }));
    const cli = setup();

    expect(await cli.exec(['preset', 'show', 'team'])).toBe(EXIT_OK);
    expect(cli.stdout()).toContain('"orm":"prisma"');
  });

  it('shows an invalid preset and says what is wrong', async () => {
    await writePreset('bad', preset({ orm: 'typeorm' }));
    const cli = setup();

    expect(await cli.exec(['preset', 'show', 'bad'])).toBe(EXIT_USAGE);
    expect(cli.stdout()).toContain('typeorm');
    expect(cli.stderr()).toContain('answers.orm');
  });

  it('removes a preset', async () => {
    await writePreset('team', preset({}));
    const cli = setup();

    expect(await cli.exec(['preset', 'remove', 'team'])).toBe(EXIT_OK);
    expect(cli.stdout()).toContain('Preset "team" removed');
    expect(await listPresets(presets)).toEqual([]);
    expect(await cli.exec(['preset', 'remove', 'team'])).toBe(EXIT_USAGE);
  });

  it.each([[[]], [['nope']], [['show']], [['show', 'a', 'b']], [['list', 'x']]])(
    'shows the usage for %j',
    async (args) => {
      const cli = setup();

      expect(await cli.exec(['preset', ...args])).toBe(EXIT_USAGE);
      expect(cli.stderr()).toContain('preset <list | show <name> | remove <name>>');
    },
  );

  it('speaks the requested language', async () => {
    const cli = setup();

    await cli.exec(['preset', 'list', '--lang', 'es']);
    expect(cli.stdout()).toContain('Todavía no hay presets guardados');
  });
});
