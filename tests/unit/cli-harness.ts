import { vi } from 'vitest';
import { type Io, type RunOptions, run } from '../../src/cli.js';
import type { CommandRunner } from '../../src/pm/run.js';
import { plainUi } from '../../src/ui.js';

export interface HarnessDirs {
  /** Where projects are created. */
  cwd: string;
  /** Presets folder, so tests never touch the user's real config folder. */
  presets: string;
}

/**
 * Runs the CLI in memory: output is captured, commands (git, install) are recorded
 * instead of run, presets live in a temp folder and there is no network.
 */
export function setupCli(dirs: HarnessDirs, overrides: Partial<RunOptions> = {}) {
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
    cwd: dirs.cwd,
    env: {},
    locale: 'en-US',
    interactive: false,
    ui: plainUi(io),
    ...overrides,
    create: { run: runner, ...overrides.create },
    generate: { run: runner, now: () => new Date('2026-12-09T14:30:05Z'), ...overrides.generate },
    presets: {
      dir: dirs.presets,
      fetch: () => Promise.reject(new Error('No network in unit tests')),
      confirmRemote: async () => true,
      askName: async () => undefined,
      ...overrides.presets,
    },
  };
  return {
    exec: (argv: string[]) => run(argv, options),
    stdout: () => out.join(''),
    stderr: () => err.join(''),
    commands,
  };
}
