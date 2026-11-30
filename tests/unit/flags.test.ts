import { describe, expect, it } from 'vitest';
import { parseFlags, peekLang } from '../../src/config/flags.js';

describe('peekLang', () => {
  it.each([
    [['--lang', 'es'], 'es'],
    [['--orm', 'x', '--lang=en'], 'en'],
    [['--nope', '--lang', 'es'], 'es'],
    [['--lang', 'fr'], undefined],
    [['--lang'], undefined],
    [[], undefined],
  ])('finds the language in %j', (argv, expected) => {
    expect(peekLang(argv)).toBe(expected);
  });
});

function ok(argv: string[]) {
  const result = parseFlags(argv);
  if (!result.ok) throw new Error(`Expected success, got ${JSON.stringify(result.error)}`);
  return result.flags;
}

describe('parseFlags', () => {
  it('returns no answers and false options when nothing is passed', () => {
    expect(ok([])).toEqual({
      answers: {},
      yes: false,
      force: false,
      trustPreset: false,
      help: false,
      version: false,
    });
  });

  it('reads the project name from the positional argument', () => {
    expect(ok(['my-api']).projectInput).toBe('my-api');
    expect(ok(['.']).projectInput).toBe('.');
  });

  it('reads every answer flag (R3.1)', () => {
    const flags = ok([
      '--orm',
      'prisma',
      '--linter=biome',
      '--docker',
      '--no-ci',
      '--git-hooks',
      '--no-openapi',
      '--no-git',
      '--install',
      '--package-manager',
      'pnpm',
    ]);

    expect(flags.answers).toEqual({
      orm: 'prisma',
      linter: 'biome',
      docker: true,
      ci: false,
      gitHooks: true,
      openapi: false,
      git: false,
      install: true,
      packageManager: 'pnpm',
    });
  });

  it('does not include answers for flags that were not passed', () => {
    expect(ok(['--no-docker']).answers).toEqual({ docker: false });
  });

  it('reads CLI options', () => {
    const flags = ok([
      '-y',
      '--force',
      '--preset',
      'team',
      '--trust-preset',
      '--lang',
      'es',
      '-h',
      '-v',
    ]);

    expect(flags).toMatchObject({
      yes: true,
      force: true,
      preset: 'team',
      trustPreset: true,
      lang: 'es',
      help: true,
      version: true,
    });
  });

  it.each([
    ['--orm', 'typeorm', ['prisma', 'drizzle', 'sequelize', 'mongoose', 'none']],
    ['--linter', 'tslint', ['eslint-prettier', 'biome']],
    ['--package-manager', 'deno', ['npm', 'pnpm', 'yarn', 'bun']],
    ['--lang', 'fr', ['es', 'en']],
  ])('rejects %s %s and lists the allowed values (R3.4)', (flag, value, allowed) => {
    expect(parseFlags([flag, value])).toEqual({
      ok: false,
      error: { kind: 'invalid-value', flag, value, allowed },
    });
  });

  it('rejects unknown flags', () => {
    const result = parseFlags(['--nope']);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe('parse');
  });

  it('rejects a string flag without a value', () => {
    const result = parseFlags(['--orm']);
    expect(result.ok).toBe(false);
  });

  it('rejects more than one positional argument', () => {
    expect(parseFlags(['my', 'api'])).toEqual({
      ok: false,
      error: { kind: 'too-many-positionals', values: ['my', 'api'] },
    });
  });
});
