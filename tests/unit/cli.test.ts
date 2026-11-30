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

const english = { env: {}, locale: 'en-US' };

describe('run', () => {
  it.each(['--version', '-v'])('prints the package version with %s', (flag) => {
    const { io, stdout, stderr } = captureIo();

    expect(run([flag], { io, ...english })).toBe(EXIT_OK);
    expect(stdout()).toBe(`${pkg.version}\n`);
    expect(stderr()).toBe('');
  });

  it.each(['--help', '-h'])('prints usage with %s', (flag) => {
    const { io, stdout } = captureIo();

    expect(run([flag], { io, ...english })).toBe(EXIT_OK);
    expect(stdout()).toContain('Usage:');
    expect(stdout()).toContain('--orm <prisma|drizzle|sequelize|mongoose|none>');
    expect(stdout()).toContain('--[no-]docker');
  });

  it('prints usage when called without arguments', () => {
    const { io, stdout } = captureIo();

    expect(run([], { io, ...english })).toBe(EXIT_OK);
    expect(stdout()).toContain('Usage:');
  });

  it('prints the help in Spanish with --lang es', () => {
    const { io, stdout } = captureIo();

    expect(run(['--help', '--lang', 'es'], { io, ...english })).toBe(EXIT_OK);
    expect(stdout()).toContain('Uso:');
    expect(stdout()).toContain('Opciones:');
  });

  it('prints the help in Spanish when the system locale is Spanish', () => {
    const { io, stdout } = captureIo();

    expect(run(['--help'], { io, env: { LANG: 'es_CO.UTF-8' }, locale: 'en-US' })).toBe(EXIT_OK);
    expect(stdout()).toContain('Uso:');
  });

  it('fails with a usage error on an unknown flag', () => {
    const { io, stdout, stderr } = captureIo();

    expect(run(['--nope'], { io, ...english })).toBe(EXIT_USAGE);
    expect(stdout()).toBe('');
    expect(stderr()).toContain('--nope');
    expect(stderr()).toContain('--help');
  });

  it('lists the allowed values when a flag value is invalid (R3.4)', () => {
    const { io, stderr } = captureIo();

    expect(run(['--orm', 'typeorm'], { io, ...english })).toBe(EXIT_USAGE);
    expect(stderr()).toContain('Invalid value "typeorm" for --orm');
    expect(stderr()).toContain('prisma, drizzle, sequelize, mongoose, none');
  });

  it('reports invalid values in Spanish', () => {
    const { io, stderr } = captureIo();

    expect(run(['--linter', 'tslint', '--lang', 'es'], { io, ...english })).toBe(EXIT_USAGE);
    expect(stderr()).toContain('Valor "tslint" no válido para --linter');
  });
});
