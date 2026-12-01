import { describe, expect, it } from 'vitest';
import { normalizePlanPath, UnsafePathError } from '../../../src/engine/paths.js';
import { Plan, PlanConflictError } from '../../../src/engine/plan.js';

describe('normalizePlanPath', () => {
  it.each([
    ['src/app.ts', 'src/app.ts'],
    ['./src/app.ts', 'src/app.ts'],
    ['src\\core\\errors.ts', 'src/core/errors.ts'],
    ['src/../package.json', 'package.json'],
  ])('normalizes %s', (input, expected) => {
    expect(normalizePlanPath(input)).toBe(expected);
  });

  it.each(['/etc/passwd', 'C:\\Windows\\x', 'c:/x', '../outside', 'src/../../x', '.', ''])(
    'rejects %j',
    (input) => {
      expect(() => normalizePlanPath(input)).toThrow(UnsafePathError);
    },
  );
});

describe('Plan', () => {
  it('stores files under normalized paths and returns them sorted', () => {
    const plan = new Plan();
    plan.addFile('src\\b.ts', 'b');
    plan.addFile('./a.ts', 'a');

    expect([...plan.files()]).toEqual([
      ['a.ts', 'a'],
      ['src/b.ts', 'b'],
    ]);
    expect(plan.getFile('src/b.ts')).toBe('b');
    expect(plan.hasFile('a.ts')).toBe(true);
  });

  it('rejects two files with the same path', () => {
    const plan = new Plan();
    plan.addFile('src/app.ts', 'one');

    expect(() => plan.addFile('./src/app.ts', 'two')).toThrow(PlanConflictError);
  });

  it('updates existing files only', () => {
    const plan = new Plan();
    plan.addFile('a.ts', 'a');
    plan.updateFile('a.ts', (content) => `${content}!`);

    expect(plan.getFile('a.ts')).toBe('a!');
    expect(() => plan.updateFile('missing.ts', (c) => c)).toThrow(PlanConflictError);
  });

  it('keeps package.json patches in order', () => {
    const plan = new Plan();
    plan.addPackageJson({ scripts: { a: 'a' } });
    plan.addPackageJson({ scripts: { b: 'b' } });

    expect(plan.packageJsonPatches()).toEqual([{ scripts: { a: 'a' } }, { scripts: { b: 'b' } }]);
  });

  it('accepts the same env variable twice only if identical', () => {
    const plan = new Plan();
    plan.addEnv({ name: 'PORT', example: '3000' });
    plan.addEnv({ name: 'PORT', example: '3000' });

    expect(plan.env()).toEqual([{ name: 'PORT', example: '3000' }]);
    expect(() => plan.addEnv({ name: 'PORT', example: '8080' })).toThrow(PlanConflictError);
  });
});
