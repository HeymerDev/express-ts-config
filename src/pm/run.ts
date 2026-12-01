import { spawn } from 'node:child_process';

export interface RunOptions {
  cwd: string;
  /** `inherit` shows the output (installs); `ignore` keeps it quiet (git checks). */
  stdio: 'inherit' | 'ignore';
}

/** Runs a command and resolves with its exit code; -1 when it could not be started. */
export type CommandRunner = (
  command: string,
  args: string[],
  options: RunOptions,
) => Promise<number>;

export const spawnCommand: CommandRunner = (command, args, options) =>
  new Promise((resolve) => {
    // On Windows npm, pnpm and yarn are .cmd shims that need a shell.
    // Commands and arguments here are fixed by the CLI, never user input.
    const child = spawn(command, args, {
      cwd: options.cwd,
      stdio: options.stdio,
      shell: process.platform === 'win32',
    });
    child.on('error', () => resolve(-1));
    child.on('close', (code) => resolve(code ?? -1));
  });
