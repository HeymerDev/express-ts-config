import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  outputPath,
  renderTemplate,
  renderTemplateDir,
  TemplateError,
} from '../../../src/engine/render.js';

describe('renderTemplate', () => {
  it('replaces variables, with or without inner spaces', () => {
    expect(
      renderTemplate('name: {{projectName}} / {{ projectName }}', { projectName: 'api' }),
    ).toBe('name: api / api');
  });

  it('leaves text without variables untouched', () => {
    expect(renderTemplate('const a = { b: 1 };', {})).toBe('const a = { b: 1 };');
  });

  it('fails on unknown variables, naming the source', () => {
    expect(() => renderTemplate('{{missing}}', {}, 'src/app.ts')).toThrow(
      new TemplateError('Unknown template variable {{missing}} in src/app.ts'),
    );
  });
});

describe('outputPath', () => {
  it.each([
    ['_gitignore', '.gitignore'],
    ['_npmrc', '.npmrc'],
    ['_env.example', '.env.example'],
    ['_biome.json', 'biome.json'],
    ['sub/dir/_gitignore', 'sub/dir/.gitignore'],
    ['sub\\_gitignore', 'sub/.gitignore'],
    ['src/_internal.ts', 'src/_internal.ts'],
    ['__tests__/a.ts', '__tests__/a.ts'],
  ])('maps %s to %s', (input, expected) => {
    expect(outputPath(input)).toBe(expected);
  });
});

describe('renderTemplateDir', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'render-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('renders every file and renames special files', async () => {
    await mkdir(path.join(dir, 'src', 'core'), { recursive: true });
    await writeFile(path.join(dir, 'package.json'), '{ "name": "{{projectName}}" }');
    await writeFile(path.join(dir, '_gitignore'), 'node_modules/\n');
    await writeFile(path.join(dir, 'src', 'core', 'logger.ts'), '// {{projectName}}\n');

    expect(await renderTemplateDir(dir, { projectName: 'my-api' })).toEqual({
      'package.json': '{ "name": "my-api" }',
      '.gitignore': 'node_modules/\n',
      'src/core/logger.ts': '// my-api\n',
    });
  });
});
