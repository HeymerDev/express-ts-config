import { describe, expect, it } from 'vitest';
import { mergePackageJson, stringifyPackageJson } from '../../../src/engine/package-json.js';
import { PlanConflictError } from '../../../src/engine/plan.js';
import { deps, VERSIONS } from '../../../src/versions.js';

describe('mergePackageJson (design §5.5)', () => {
  const base = {
    name: 'my-api',
    type: 'module',
    scripts: { dev: 'tsx watch src/server.ts', build: 'tsc' },
    dependencies: { zod: '^4.0.0', express: '^5.0.0' },
  };

  it('adds dependencies sorted alphabetically and keeps the other fields', () => {
    const result = mergePackageJson(base, [
      { dependencies: { pino: '^10.0.0' }, devDependencies: { vitest: '^5.0.0' } },
      { devDependencies: { '@types/node': '^22.0.0' } },
    ]);

    expect(result.name).toBe('my-api');
    expect(result.type).toBe('module');
    expect(Object.keys(result.dependencies ?? {})).toEqual(['express', 'pino', 'zod']);
    expect(Object.keys(result.devDependencies ?? {})).toEqual(['@types/node', 'vitest']);
  });

  it('keeps the scripts in the order they were added', () => {
    const result = mergePackageJson(base, [{ scripts: { lint: 'biome check .' } }]);

    expect(Object.keys(result.scripts ?? {})).toEqual(['dev', 'build', 'lint']);
  });

  it('accepts the same package with the same version from two sources', () => {
    const result = mergePackageJson(base, [{ dependencies: { zod: '^4.0.0' } }]);

    expect(result.dependencies?.zod).toBe('^4.0.0');
  });

  it('rejects two versions of the same package', () => {
    expect(() => mergePackageJson(base, [{ dependencies: { zod: '^3.0.0' } }])).toThrowError(
      /dependencies\.zod is set to both "\^4\.0\.0" and "\^3\.0\.0"/,
    );
  });

  it('rejects two commands for the same script', () => {
    expect(() => mergePackageJson(base, [{ scripts: { build: 'tsup' } }])).toThrow(
      PlanConflictError,
    );
  });

  it('rejects a package in both dependencies and devDependencies', () => {
    expect(() => mergePackageJson(base, [{ devDependencies: { zod: '^4.0.0' } }])).toThrowError(
      /both dependencies and devDependencies: zod/,
    );
  });

  it('does not add empty sections', () => {
    expect(mergePackageJson({ name: 'x' }, [])).toEqual({ name: 'x' });
  });

  it('serializes with 2 spaces and a final newline', () => {
    expect(stringifyPackageJson({ name: 'x' })).toBe('{\n  "name": "x"\n}\n');
  });
});

describe('versions', () => {
  it('builds dependency maps from the version table', () => {
    expect(deps('express', 'zod')).toEqual({ express: VERSIONS.express, zod: VERSIONS.zod });
  });

  it('uses caret or tilde ranges for every package', () => {
    for (const version of Object.values(VERSIONS)) {
      expect(version).toMatch(/^[\^~]\d+\.\d+\.\d+$/);
    }
  });

  it('keeps TypeScript inside the range typescript-eslint supports', () => {
    expect(VERSIONS.typescript).toMatch(/^~6\.0\./);
  });
});
