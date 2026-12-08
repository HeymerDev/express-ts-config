import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Io, type RunOptions, run } from '../../src/cli.js';
import type { AskFn } from '../../src/config/resolve.js';
import { EXIT_CANCELLED, EXIT_NOT_EMPTY, EXIT_OK, EXIT_USAGE } from '../../src/exit-codes.js';
import type { CommandRunner } from '../../src/pm/run.js';

let cwd: string;

beforeEach(async () => {
  cwd = await mkdtemp(path.join(os.tmpdir(), 'create-'));
});

afterEach(async () => {
  await rm(cwd, { recursive: true, force: true });
});

function setup(overrides: Partial<RunOptions> = {}) {
  const out: string[] = [];
  const err: string[] = [];
  const io: Io = { stdout: (t) => out.push(t), stderr: (t) => err.push(t) };
  const commands: string[] = [];
  const runner = vi.fn<CommandRunner>(async (command, args) => {
    commands.push([command, ...args].join(' '));
    return command === 'git' && args[0] === 'rev-parse' ? 128 : 0;
  });
  const options: RunOptions = {
    io,
    cwd,
    env: {},
    locale: 'en-US',
    interactive: false,
    ...overrides,
    create: { run: runner, ...overrides.create },
  };
  return {
    exec: (argv: string[]) => run(argv, options),
    stdout: () => out.join(''),
    stderr: () => err.join(''),
    commands,
  };
}

const quiet = ['--yes', '--no-git', '--no-install'];

describe('create', () => {
  it('generates a project with --yes (R1.1, R3.2)', async () => {
    const cli = setup();

    expect(await cli.exec(['my-api', ...quiet])).toBe(EXIT_OK);

    const dir = path.join(cwd, 'my-api');
    const pkg = JSON.parse(await readFile(path.join(dir, 'package.json'), 'utf8'));
    expect(pkg.name).toBe('my-api');
    expect(existsSync(path.join(dir, 'src', 'server.ts'))).toBe(true);
    expect(existsSync(path.join(dir, '.gitignore'))).toBe(true);
    expect(await readdir(cwd)).toEqual(['my-api']);
  });

  it('creates .env from .env.example (R6.4)', async () => {
    const cli = setup();

    await cli.exec(['my-api', ...quiet]);

    const env = await readFile(path.join(cwd, 'my-api', '.env'), 'utf8');
    expect(env).toContain('CORS_ORIGIN=*');
    expect(cli.stdout()).toContain('.env created');
  });

  it('shows the next steps with the package manager (R1.6)', async () => {
    const cli = setup({ env: { npm_config_user_agent: 'pnpm/11.5.1 npm/? node/v22.17.0' } });

    await cli.exec(['my-api', ...quiet]);

    expect(cli.stdout()).toContain('cd my-api\n  pnpm install\n  pnpm dev');
  });

  it('generates into the current folder with "." (R1.3)', async () => {
    const dir = path.join(cwd, 'current-api');
    await mkdir(dir);
    const cli = setup({ cwd: dir });

    expect(await cli.exec(['.', ...quiet])).toBe(EXIT_OK);

    const pkg = JSON.parse(await readFile(path.join(dir, 'package.json'), 'utf8'));
    expect(pkg.name).toBe('current-api');
    expect(cli.stdout()).not.toContain('cd ');
  });

  it('initializes git and installs dependencies with the detected manager (R4.1)', async () => {
    const cli = setup({ env: { npm_config_user_agent: 'yarn/4.9.1 npm/? node/v22.17.0' } });

    expect(await cli.exec(['my-api', '--yes'])).toBe(EXIT_OK);

    expect(cli.commands).toEqual([
      'git rev-parse --is-inside-work-tree',
      'git init',
      'yarn install',
    ]);
    expect(cli.stdout()).toContain('cd my-api\n  yarn dev');
  });

  it('skips git init inside an existing repository', async () => {
    const cli = setup({
      create: {
        run: async (command, args) => (command === 'git' && args[0] === 'rev-parse' ? 0 : 0),
      },
    });

    await cli.exec(['my-api', '--yes', '--no-install']);

    expect(cli.stdout()).toContain('already inside a git repository');
  });

  it('keeps the project and shows how to retry when the install fails (R4.3)', async () => {
    const cli = setup({
      create: { run: async (command) => (command === 'npm' ? 1 : 128) },
    });

    expect(await cli.exec(['my-api', '--yes', '--no-git'])).toBe(EXIT_OK);

    expect(existsSync(path.join(cwd, 'my-api', 'package.json'))).toBe(true);
    expect(cli.stderr()).toContain('retry with:\n  npm install');
  });

  it('runs the post-install scripts of the pieces after installing (design §5.7)', async () => {
    const cli = setup();

    expect(await cli.exec(['my-api', '--yes', '--no-git', '--orm', 'prisma'])).toBe(EXIT_OK);

    expect(cli.commands).toEqual(['npm install', 'npm run db:generate']);
    expect(cli.stdout()).toContain('Running npm run db:generate');
  });

  it('warns and keeps going when a post-install script fails', async () => {
    const cli = setup({ create: { run: async (_command, args) => (args[0] === 'run' ? 1 : 0) } });

    expect(await cli.exec(['my-api', '--yes', '--no-git', '--orm', 'prisma'])).toBe(EXIT_OK);

    expect(cli.stderr()).toContain('"npm run db:generate" failed');
    expect(cli.stdout()).toContain('cd my-api\n  docker compose up -d\n  npm run dev');
  });

  it('lists the post-install scripts in the next steps when not installing', async () => {
    const cli = setup();

    await cli.exec(['my-api', ...quiet, '--orm', 'prisma']);

    expect(cli.stdout()).toContain(
      'cd my-api\n  npm install\n  npm run db:generate\n  docker compose up -d\n  npm run dev',
    );
  });

  it('does not run post-install scripts when the install fails', async () => {
    const cli = setup({
      create: { run: async (_command, args) => (args[0] === 'install' ? 1 : 0) },
    });

    await cli.exec(['my-api', '--yes', '--no-git', '--orm', 'prisma']);

    expect(cli.stdout()).not.toContain('db:generate...');
    expect(cli.stdout()).toContain(
      'npm install\n  npm run db:generate\n  docker compose up -d\n  npm run dev',
    );
  });

  it('fails listing the flags to pass when answers are missing (R3.5)', async () => {
    const cli = setup();

    expect(await cli.exec(['my-api', '--orm', 'none'])).toBe(EXIT_USAGE);

    expect(cli.stderr()).toContain('--linter <eslint-prettier|biome>');
    expect(cli.stderr()).toContain('--docker | --no-docker');
    expect(cli.stderr()).not.toContain('--orm');
    expect(await readdir(cwd)).toEqual([]);
  });

  it('fails without a project name and no terminal (R1.2)', async () => {
    const cli = setup();

    expect(await cli.exec(['--yes'])).toBe(EXIT_USAGE);
    expect(cli.stderr()).toContain('<project-name>');
  });

  it('explains why a project name is invalid (R1.4)', async () => {
    const cli = setup();

    expect(await cli.exec(['My_Api', ...quiet])).toBe(EXIT_USAGE);
    expect(cli.stderr()).toContain('"My_Api" is not a valid package name');
    expect(cli.stderr()).toContain('uppercase');
  });

  it('refuses a folder that is not empty (R1.5)', async () => {
    await mkdir(path.join(cwd, 'my-api'));
    await writeFile(path.join(cwd, 'my-api', 'notes.txt'), 'mine');
    const cli = setup();

    expect(await cli.exec(['my-api', ...quiet])).toBe(EXIT_NOT_EMPTY);

    expect(cli.stderr()).toContain('is not empty');
    expect(await readdir(path.join(cwd, 'my-api'))).toEqual(['notes.txt']);
  });

  it('writes into a folder that is not empty with --force', async () => {
    await mkdir(path.join(cwd, 'my-api'));
    await writeFile(path.join(cwd, 'my-api', 'notes.txt'), 'mine');
    const cli = setup();

    expect(await cli.exec(['my-api', ...quiet, '--force'])).toBe(EXIT_OK);

    expect(await readFile(path.join(cwd, 'my-api', 'notes.txt'), 'utf8')).toBe('mine');
    expect(existsSync(path.join(cwd, 'my-api', 'package.json'))).toBe(true);
  });

  describe('interactive', () => {
    it('asks only what is missing, then confirms (R2.1, R2.3)', async () => {
      const ask = vi.fn<AskFn>(async () => ({
        projectName: 'asked-api',
        linter: 'biome',
        docker: false,
        ci: false,
        gitHooks: false,
        openapi: false,
        git: false,
        install: false,
      }));
      const confirm = vi.fn(async () => true);
      const cli = setup({ interactive: true, create: { ask, confirm } });

      expect(await cli.exec(['--orm', 'none'])).toBe(EXIT_OK);

      expect(ask.mock.calls[0]?.[0]).toEqual([
        'projectName',
        'linter',
        'docker',
        'ci',
        'gitHooks',
        'openapi',
        'git',
        'install',
      ]);
      expect(confirm).toHaveBeenCalledOnce();
      expect(existsSync(path.join(cwd, 'asked-api', 'package.json'))).toBe(true);
    });

    it('writes nothing when the summary is declined (R2.4)', async () => {
      const cli = setup({
        interactive: true,
        create: { ask: async () => ({ projectName: 'asked-api' }), confirm: async () => false },
      });

      expect(await cli.exec(['--yes'])).toBe(EXIT_CANCELLED);
      expect(await readdir(cwd)).toEqual([]);
    });

    it('does not ask or confirm when the flags answer everything (R3.3)', async () => {
      const ask = vi.fn<AskFn>();
      const confirm = vi.fn(async () => true);
      const cli = setup({ interactive: true, create: { ask, confirm } });

      expect(await cli.exec(['my-api', ...quiet])).toBe(EXIT_OK);

      expect(ask).not.toHaveBeenCalled();
      expect(confirm).not.toHaveBeenCalled();
    });
  });
});
