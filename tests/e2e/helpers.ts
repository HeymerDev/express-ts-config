import { type ChildProcess, spawn } from 'node:child_process';
import { createServer } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inject } from 'vitest';
import { CLI_SPEC_ENV } from '../../src/generate.js';

export const CLI = fileURLToPath(new URL('../../dist/index.js', import.meta.url));

export interface ExecResult {
  code: number;
  stdout: string;
  stderr: string;
}

/**
 * Environment for child processes without anything that could leak from the test runner.
 * Colors are off: CI runners set FORCE_COLOR, and ANSI codes would break the assertions
 * on the output (`Tests 3 passed`).
 */
export function cleanEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of Object.keys(env)) {
    if (
      key.startsWith('npm_') ||
      key === 'NODE_ENV' ||
      key === 'VITEST' ||
      key.startsWith('VITEST_') ||
      key === 'FORCE_COLOR'
    ) {
      delete env[key];
    }
  }
  // Generated projects install the packed CLI (see global-setup.ts).
  return { ...env, NO_COLOR: '1', ...packedCli(), ...extra };
}

/** `inject()` only works inside tests, not in the global setup that packs the CLI. */
function packedCli(): Record<string, string> {
  let cliSpec: string | undefined;
  try {
    cliSpec = inject('cliSpec');
  } catch {
    cliSpec = undefined;
  }
  return cliSpec ? { [CLI_SPEC_ENV]: cliSpec } : {};
}

/** Runs a command to completion. Uses a shell on Windows for .cmd shims (pnpm, npm). */
export function exec(
  command: string,
  args: string[],
  options: { cwd: string; env?: NodeJS.ProcessEnv },
): Promise<ExecResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env ?? cleanEnv(),
      // Shims like pnpm.cmd need a shell on Windows; absolute paths (node.exe) must not
      // use one, because paths with spaces ("C:\Program Files") would be split.
      shell: process.platform === 'win32' && !path.isAbsolute(command),
    });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code: code ?? -1, stdout, stderr }));
  });
}

/** Like `exec`, but fails with the full output when the exit code is not 0. */
export async function execOk(
  command: string,
  args: string[],
  options: { cwd: string; env?: NodeJS.ProcessEnv },
): Promise<ExecResult> {
  const result = await exec(command, args, options);
  if (result.code !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} exited with ${result.code}\n--- stdout\n${result.stdout}\n--- stderr\n${result.stderr}`,
    );
  }
  return result;
}

export function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, () => {
      const address = server.address();
      server.close(() => {
        if (address && typeof address === 'object') resolve(address.port);
        else reject(new Error('Could not get a free port'));
      });
    });
  });
}

export interface RunningProcess {
  child: ChildProcess;
  output: () => string;
  exited: Promise<number>;
}

/** Starts a long-running process and resolves once `ready` appears in its output. */
export function startUntil(
  command: string,
  args: string[],
  options: { cwd: string; env: NodeJS.ProcessEnv; ready: RegExp; timeoutMs?: number },
): Promise<RunningProcess> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: options.cwd, env: options.env });
    let output = '';
    const exited = new Promise<number>((done) => child.on('close', (code) => done(code ?? -1)));
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Timed out waiting for ${options.ready}\n${output}`));
    }, options.timeoutMs ?? 30_000);

    const onData = (chunk: Buffer) => {
      output += chunk.toString();
      if (options.ready.test(output)) {
        clearTimeout(timer);
        resolve({ child, output: () => output, exited });
      }
    };
    child.stdout?.on('data', onData);
    child.stderr?.on('data', onData);
    child.on('close', (code) => {
      clearTimeout(timer);
      reject(new Error(`Process exited with ${code} before being ready\n${output}`));
    });
  });
}

/**
 * Runs the CLI in `cwd`. Fails when a final step only warned (install or a post-install
 * script failed), because the CLI still exits with 0 in that case.
 */
export async function createProject(args: string[], cwd: string): Promise<ExecResult> {
  const result = await execOk(process.execPath, [CLI, ...args, '--lang', 'en'], { cwd });
  const output = result.stdout + result.stderr;
  if (/could not be installed|failed\. The project is ready/.test(output)) {
    throw new Error(`A final step failed:\n${output}`);
  }
  return result;
}
