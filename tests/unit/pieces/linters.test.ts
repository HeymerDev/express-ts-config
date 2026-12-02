import { describe, expect, it } from 'vitest';
import type { Answers, Linter } from '../../../src/config/schema.js';
import { generateProject } from '../../../src/generate.js';

function answers(linter: Linter): Answers {
  return {
    projectName: 'my-api',
    orm: 'none',
    linter,
    docker: false,
    ci: false,
    gitHooks: false,
    openapi: false,
    git: false,
    install: false,
    packageManager: 'npm',
  };
}

async function generate(linter: Linter) {
  const project = await generateProject(answers(linter), { cliVersion: '1.0.0' });
  const pkg = JSON.parse(project.files.get('package.json') ?? '{}');
  return { files: project.files, pkg };
}

describe('linter pieces (R9.1)', () => {
  it('ESLint + Prettier: config files, scripts and dev dependencies', async () => {
    const { files, pkg } = await generate('eslint-prettier');

    expect(files.has('eslint.config.js')).toBe(true);
    expect(files.has('.prettierrc')).toBe(true);
    expect(files.has('.prettierignore')).toBe(true);
    expect(files.has('biome.json')).toBe(false);
    expect(pkg.scripts.lint).toBe('eslint . && prettier --check .');
    expect(pkg.scripts.format).toBe('prettier --write .');
    expect(Object.keys(pkg.devDependencies)).toEqual(
      expect.arrayContaining(['eslint', 'typescript-eslint', 'prettier', 'eslint-config-prettier']),
    );
    expect(pkg.devDependencies['@biomejs/biome']).toBeUndefined();
  });

  it('ESLint uses type-aware rules and turns off the rules Prettier handles', async () => {
    const { files } = await generate('eslint-prettier');
    const config = files.get('eslint.config.js') ?? '';

    expect(config).toContain('tseslint.configs.recommendedTypeChecked');
    expect(config).toContain('projectService: true');
    expect(config.trimEnd()).toMatch(/prettier,\n\);$/);
  });

  it('Prettier ignores lockfiles and build output', async () => {
    const { files } = await generate('eslint-prettier');

    expect(files.get('.prettierignore')).toContain('pnpm-lock.yaml');
    expect(files.get('.prettierignore')).toContain('dist/');
  });

  it('Biome: biome.json renamed from _biome.json, scripts and dev dependency', async () => {
    const { files, pkg } = await generate('biome');

    expect(files.has('biome.json')).toBe(true);
    expect(files.has('_biome.json')).toBe(false);
    expect(files.has('eslint.config.js')).toBe(false);
    expect(files.has('.prettierrc')).toBe(false);
    expect(pkg.scripts.lint).toBe('biome check .');
    expect(pkg.scripts.format).toBe('biome check --write .');
    expect(Object.keys(pkg.devDependencies)).toContain('@biomejs/biome');
    expect(pkg.devDependencies.eslint).toBeUndefined();
  });

  it.each(['eslint-prettier', 'biome'] as const)(
    'adds a linting section to AGENTS.md with %s (R13)',
    async (linter) => {
      const { files } = await generate(linter);
      const agents = files.get('AGENTS.md') ?? '';

      expect(agents).toContain('## Linting and formatting');
      expect(agents).toContain('`npm run lint`');
      expect(agents.indexOf('## Linting')).toBeLessThan(
        agents.indexOf('<!-- express-ts-config:agents-sections -->'),
      );
    },
  );
});
