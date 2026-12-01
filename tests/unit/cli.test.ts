import { describe, expect, it } from 'vitest';
import pkg from '../../package.json' with { type: 'json' };
import { EXIT_OK, EXIT_USAGE, type Io, run } from '../../src/cli.js';

function captureIo() {
  const out: string[] = [];
  const err: string[] = [];
  const io: Io = {
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
  };
  return { io, stdout: () => out.join(''), stderr: () => err.join('') };
}

const english = { env: {}, locale: 'en-US', interactive: false };

describe('run', () => {
  it.each(['--version', '-v'])('prints the package version with %s', async (flag) => {
    const { io, stdout, stderr } = captureIo();

    expect(await run([flag], { io, ...english })).toBe(EXIT_OK);
    expect(stdout()).toBe(`${pkg.version}\n`);
    expect(stderr()).toBe('');
  });

  it.each(['--help', '-h'])('prints usage with %s', async (flag) => {
    const { io, stdout } = captureIo();

    expect(await run([flag], { io, ...english })).toBe(EXIT_OK);
    expect(stdout()).toContain('Usage:');
    expect(stdout()).toContain('--orm <prisma|drizzle|sequelize|mongoose|none>');
    expect(stdout()).toContain('--[no-]docker');
  });

  it('prints the help in Spanish with --lang es', async () => {
    const { io, stdout } = captureIo();

    expect(await run(['--help', '--lang', 'es'], { io, ...english })).toBe(EXIT_OK);
    expect(stdout()).toContain('Uso:');
    expect(stdout()).toContain('Opciones:');
  });

  it('prints the help in Spanish when the system locale is Spanish', async () => {
    const { io, stdout } = captureIo();

    expect(
      await run(['--help'], { io, ...english, env: { LANG: 'es_CO.UTF-8' }, locale: 'en-US' }),
    ).toBe(EXIT_OK);
    expect(stdout()).toContain('Uso:');
  });

  it('fails with a usage error on an unknown flag', async () => {
    const { io, stdout, stderr } = captureIo();

    expect(await run(['--nope'], { io, ...english })).toBe(EXIT_USAGE);
    expect(stdout()).toBe('');
    expect(stderr()).toContain('--nope');
    expect(stderr()).toContain('--help');
  });

  it('lists the allowed values when a flag value is invalid (R3.4)', async () => {
    const { io, stderr } = captureIo();

    expect(await run(['--orm', 'typeorm'], { io, ...english })).toBe(EXIT_USAGE);
    expect(stderr()).toContain('Invalid value "typeorm" for --orm');
    expect(stderr()).toContain('prisma, drizzle, sequelize, mongoose, none');
  });

  it('reports invalid values in Spanish', async () => {
    const { io, stderr } = captureIo();

    expect(await run(['--linter', 'tslint', '--lang', 'es'], { io, ...english })).toBe(EXIT_USAGE);
    expect(stderr()).toContain('Valor "tslint" no válido para --linter');
  });

  it('runs create without arguments, asking for the missing answers (R1.2)', async () => {
    const { io, stderr } = captureIo();

    expect(await run([], { io, ...english })).toBe(EXIT_USAGE);
    expect(stderr()).toContain('<project-name>');
  });
});
