import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createEnvFile,
  randomSecret,
  renderEnv,
  renderEnvExample,
} from '../../../src/engine/env.js';
import type { EnvVar } from '../../../src/engine/plan.js';

const vars: EnvVar[] = [
  { name: 'PORT', example: '3000', comment: 'Port the server listens on' },
  { name: 'NODE_ENV', example: 'development' },
  { name: 'JWT_SECRET', example: 'unused', comment: 'Signs tokens\nKeep it private', secret: true },
];

describe('renderEnvExample (R6.4)', () => {
  it('documents every variable and leaves secrets empty', () => {
    expect(renderEnvExample(vars)).toBe(
      [
        '# Port the server listens on',
        'PORT=3000',
        '',
        'NODE_ENV=development',
        '',
        '# Signs tokens',
        '# Keep it private',
        'JWT_SECRET=',
        '',
      ].join('\n'),
    );
  });

  it('is empty without variables', () => {
    expect(renderEnvExample([])).toBe('');
  });
});

describe('renderEnv (R15.3)', () => {
  it('uses the examples and a random value for each secret', () => {
    const content = renderEnv(vars, () => 'RANDOM');

    expect(content).toContain('PORT=3000');
    expect(content).toContain('JWT_SECRET=RANDOM');
  });

  it('generates long, different secrets', () => {
    const a = randomSecret();
    const b = randomSecret();

    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
  });
});

describe('createEnvFile', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'env-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('creates .env', async () => {
    expect(await createEnvFile(dir, vars, () => 'S')).toBe('created');
    expect(await readFile(path.join(dir, '.env'), 'utf8')).toContain('JWT_SECRET=S');
  });

  it('never overwrites an existing .env', async () => {
    await writeFile(path.join(dir, '.env'), 'MINE=1\n');

    expect(await createEnvFile(dir, vars)).toBe('exists');
    expect(await readFile(path.join(dir, '.env'), 'utf8')).toBe('MINE=1\n');
  });
});
