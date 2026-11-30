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

describe('run', () => {
  it.each(['--version', '-v'])('prints the package version with %s', (flag) => {
    const { io, stdout, stderr } = captureIo();

    expect(run([flag], io)).toBe(EXIT_OK);
    expect(stdout()).toBe(`${pkg.version}\n`);
    expect(stderr()).toBe('');
  });

  it.each(['--help', '-h'])('prints usage with %s', (flag) => {
    const { io, stdout } = captureIo();

    expect(run([flag], io)).toBe(EXIT_OK);
    expect(stdout()).toContain('Usage:');
    expect(stdout()).toContain('--version');
  });

  it('prints usage when called without arguments', () => {
    const { io, stdout } = captureIo();

    expect(run([], io)).toBe(EXIT_OK);
    expect(stdout()).toContain('Usage:');
  });

  it('fails with a usage error on an unknown flag', () => {
    const { io, stdout, stderr } = captureIo();

    expect(run(['--nope'], io)).toBe(EXIT_USAGE);
    expect(stdout()).toBe('');
    expect(stderr()).toContain('--nope');
    expect(stderr()).toContain('--help');
  });
});
