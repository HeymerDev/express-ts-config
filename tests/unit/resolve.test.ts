import { describe, expect, it, vi } from 'vitest';
import { DEFAULTS } from '../../src/config/defaults.js';
import { type AskFn, resolveAnswers } from '../../src/config/resolve.js';
import type { Answers } from '../../src/config/schema.js';

const complete: Answers = {
  projectName: 'my-api',
  orm: 'prisma',
  linter: 'biome',
  docker: false,
  ci: false,
  gitHooks: false,
  openapi: true,
  git: false,
  install: false,
  packageManager: 'pnpm',
};

describe('resolveAnswers', () => {
  it('uses the flags when they answer everything, without asking (R3.3)', async () => {
    const ask = vi.fn<AskFn>();

    const result = await resolveAnswers({ flags: complete, yes: false, interactive: true, ask });

    expect(result).toEqual({ ok: true, answers: complete });
    expect(ask).not.toHaveBeenCalled();
  });

  it('gives flags priority over the preset (R5.5)', async () => {
    const result = await resolveAnswers({
      flags: { projectName: 'my-api', orm: 'drizzle', docker: true },
      preset: { orm: 'prisma', linter: 'biome', docker: false, packageManager: 'yarn' },
      yes: true,
      interactive: false,
    });

    expect(result).toMatchObject({
      ok: true,
      answers: { orm: 'drizzle', docker: true, linter: 'biome', packageManager: 'yarn' },
    });
  });

  it('gives the preset priority over the defaults', async () => {
    const result = await resolveAnswers({
      flags: { projectName: 'my-api' },
      preset: { openapi: true, ci: false },
      yes: true,
      interactive: false,
    });

    expect(result).toMatchObject({ ok: true, answers: { openapi: true, ci: false } });
  });

  it('fills everything else with the defaults when --yes is passed (R3.2)', async () => {
    const result = await resolveAnswers({
      flags: { projectName: 'my-api' },
      yes: true,
      interactive: false,
    });

    expect(result).toEqual({
      ok: true,
      answers: { projectName: 'my-api', packageManager: 'npm', ...DEFAULTS },
    });
  });

  it('asks only for the missing keys, in order (R2.1)', async () => {
    const ask = vi.fn<AskFn>(async () => ({
      linter: 'biome',
      ci: true,
      gitHooks: true,
      openapi: false,
      git: true,
      install: true,
    }));

    const result = await resolveAnswers({
      flags: { projectName: 'my-api', orm: 'none', docker: false },
      yes: false,
      interactive: true,
      ask,
    });

    expect(ask).toHaveBeenCalledOnce();
    expect(ask.mock.calls[0]?.[0]).toEqual([
      'linter',
      'ci',
      'gitHooks',
      'openapi',
      'git',
      'install',
    ]);
    expect(result).toMatchObject({ ok: true, answers: { linter: 'biome', docker: false } });
  });

  it('asks for the project name even with --yes when it is missing (R1.2)', async () => {
    const ask = vi.fn<AskFn>(async () => ({ projectName: 'asked-api' }));

    const result = await resolveAnswers({ flags: {}, yes: true, interactive: true, ask });

    expect(ask.mock.calls[0]?.[0]).toEqual(['projectName']);
    expect(result).toMatchObject({ ok: true, answers: { projectName: 'asked-api' } });
  });

  it('fails listing the missing keys when there is no terminal (R3.5)', async () => {
    const ask = vi.fn<AskFn>();

    const result = await resolveAnswers({
      flags: { projectName: 'my-api', orm: 'none' },
      yes: false,
      interactive: false,
      ask,
    });

    expect(ask).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: false,
      error: {
        kind: 'missing',
        keys: ['linter', 'docker', 'ci', 'gitHooks', 'openapi', 'git', 'install'],
      },
    });
  });

  it('fails when --yes is used without a project name and no terminal', async () => {
    const result = await resolveAnswers({ flags: {}, yes: true, interactive: false });

    expect(result).toEqual({ ok: false, error: { kind: 'missing', keys: ['projectName'] } });
  });

  it('fails when the questions leave keys unanswered', async () => {
    const result = await resolveAnswers({
      flags: { projectName: 'my-api' },
      yes: false,
      interactive: true,
      ask: async () => ({ orm: 'none' }),
    });

    expect(result).toMatchObject({ ok: false, error: { kind: 'missing' } });
  });

  describe('package manager (R4)', () => {
    const base = { flags: { projectName: 'my-api' }, yes: true, interactive: false };

    it('uses the detected one by default', async () => {
      const result = await resolveAnswers({ ...base, detectedPackageManager: 'bun' });
      expect(result).toMatchObject({ ok: true, answers: { packageManager: 'bun' } });
    });

    it('prefers --package-manager over the detected one (R4.2)', async () => {
      const result = await resolveAnswers({
        ...base,
        flags: { ...base.flags, packageManager: 'yarn' },
        detectedPackageManager: 'pnpm',
      });
      expect(result).toMatchObject({ ok: true, answers: { packageManager: 'yarn' } });
    });

    it('prefers the preset over the detected one', async () => {
      const result = await resolveAnswers({
        ...base,
        preset: { packageManager: 'pnpm' },
        detectedPackageManager: 'npm',
      });
      expect(result).toMatchObject({ ok: true, answers: { packageManager: 'pnpm' } });
    });

    it('falls back to npm', async () => {
      const result = await resolveAnswers(base);
      expect(result).toMatchObject({ ok: true, answers: { packageManager: 'npm' } });
    });
  });

  it('rejects an invalid project name (R1.4)', async () => {
    const result = await resolveAnswers({
      flags: { projectName: 'My Api' },
      yes: true,
      interactive: false,
    });

    expect(result).toMatchObject({
      ok: false,
      error: { kind: 'invalid', issues: [{ key: 'projectName' }] },
    });
  });
});
