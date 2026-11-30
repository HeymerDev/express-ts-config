import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { projectTarget, validateProjectName } from '../../src/config/project-name.js';

describe('validateProjectName (R1.4)', () => {
  it.each(['my-api', 'api', 'my.api', 'my_api', 'api2', '@acme/api', 'a'])('accepts %s', (name) => {
    expect(validateProjectName(name)).toEqual([]);
  });

  it.each([
    ['', ['empty']],
    ['My-Api', ['uppercase']],
    ['.api', ['leading-dot-or-underscore']],
    ['_api', ['leading-dot-or-underscore']],
    ['my api', ['spaces']],
    ['api!', ['invalid-chars']],
    ['api/v2', ['invalid-chars']],
    ['@acme', ['invalid-chars']],
    ['@acme/my~api', ['invalid-chars']],
    ['node_modules', ['reserved']],
    ['favicon.ico', ['reserved']],
    ['a'.repeat(215), ['too-long']],
  ])('rejects %j', (name, problems) => {
    expect(validateProjectName(name)).toEqual(problems);
  });

  it('reports several problems at once', () => {
    expect(validateProjectName('_My Api')).toEqual([
      'uppercase',
      'leading-dot-or-underscore',
      'spaces',
    ]);
  });
});

describe('projectTarget', () => {
  const cwd = path.resolve('/work/projects');

  it('creates a folder named after the project (R1.1)', () => {
    expect(projectTarget('my-api', cwd)).toEqual({
      name: 'my-api',
      dir: path.join(cwd, 'my-api'),
      inPlace: false,
    });
  });

  it('uses the current folder and its name with "." (R1.3)', () => {
    expect(projectTarget('.', cwd)).toEqual({ name: 'projects', dir: cwd, inPlace: true });
  });

  it('uses the unscoped part as the folder for scoped names', () => {
    expect(projectTarget('@acme/api', cwd)).toEqual({
      name: '@acme/api',
      dir: path.join(cwd, 'api'),
      inPlace: false,
    });
  });
});
