import { mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { TestProject } from 'vitest/node';
import { execOk } from './helpers.js';

declare module 'vitest' {
  export interface ProvidedContext {
    /** `file:` spec of the packed CLI, used as the devDependency of generated projects. */
    cliSpec: string;
  }
}

/**
 * Generated projects depend on the CLI that created them (D2). It is not published yet,
 * so the E2E tests pack it once and the projects install it from the tarball.
 */
export default async function setup(project: TestProject) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'e2e-cli-pack-'));
  await execOk('pnpm', ['pack', '--pack-destination', dir], { cwd: process.cwd() });
  const [tarball] = (await readdir(dir)).filter((file) => file.endsWith('.tgz'));
  if (!tarball) throw new Error(`pnpm pack did not write a tarball in ${dir}`);

  project.provide('cliSpec', `file:${path.join(dir, tarball).replaceAll('\\', '/')}`);
  return () => rm(dir, { recursive: true, force: true });
}
