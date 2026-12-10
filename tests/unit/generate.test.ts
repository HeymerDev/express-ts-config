import { describe, expect, it } from 'vitest';
import type { Answers } from '../../src/config/schema.js';
import { generateProject } from '../../src/generate.js';

const answers: Answers = {
  projectName: 'my-api',
  orm: 'none',
  linter: 'eslint-prettier',
  docker: false,
  ci: false,
  gitHooks: false,
  openapi: false,
  git: false,
  install: false,
  packageManager: 'pnpm',
};

describe('generateProject (base)', async () => {
  const project = await generateProject(answers, { cliVersion: '1.2.3' });
  const file = (name: string) => project.files.get(name) ?? '';

  it('generates the base files', () => {
    expect([...project.files.keys()]).toEqual([
      '.env.example',
      '.express-ts-config.json',
      '.gitattributes',
      '.gitignore',
      '.prettierignore',
      '.prettierrc',
      'AGENTS.md',
      'CLAUDE.md',
      'eslint.config.js',
      'package.json',
      'pnpm-workspace.yaml',
      'src/app.ts',
      'src/config/env.ts',
      'src/core/error-handler.ts',
      'src/core/errors.ts',
      'src/core/lifecycle.ts',
      'src/core/logger.ts',
      'src/core/security.ts',
      'src/core/validate.ts',
      'src/modules/health/health.routes.ts',
      'src/modules/health/health.schemas.ts',
      'src/modules/health/health.test.ts',
      'src/modules/index.ts',
      'src/server.ts',
      'src/test/app.ts',
      'tsconfig.build.json',
      'tsconfig.json',
      'vitest.config.ts',
    ]);
  });

  it('leaves no template variable unrendered', () => {
    for (const [name, content] of project.files) {
      expect(content, name).not.toMatch(/\{\{\s*\w+\s*\}\}/);
    }
  });

  it('writes the package.json with the name, scripts and dependencies (R6.10)', () => {
    const pkg = JSON.parse(file('package.json'));

    expect(pkg.name).toBe('my-api');
    expect(pkg.type).toBe('module');
    expect(Object.keys(pkg.scripts)).toEqual([
      'dev',
      'build',
      'start',
      'typecheck',
      'test',
      'lint',
      'format',
      'g',
    ]);
    expect(pkg.dependencies.express).toMatch(/^\^5\./);
    expect(Object.keys(pkg.dependencies)).toEqual([
      'cors',
      'express',
      'express-rate-limit',
      'helmet',
      'pino',
      'pino-http',
      'zod',
    ]);
    expect(pkg.devDependencies.vitest).toBeDefined();
  });

  it('documents every base variable in .env.example (R6.4)', () => {
    for (const name of [
      'NODE_ENV',
      'PORT',
      'LOG_LEVEL',
      'CORS_ORIGIN',
      'RATE_LIMIT_WINDOW_MS',
      'RATE_LIMIT_MAX',
    ]) {
      expect(file('.env.example')).toMatch(new RegExp(`^${name}=`, 'm'));
    }
    expect(project.env.map((variable) => variable.name)).toContain('CORS_ORIGIN');
  });

  it('keeps every anchor marker for later inserts (design §5.3)', () => {
    expect(file('src/modules/index.ts')).toContain('// express-ts-config:module-imports');
    expect(file('src/modules/index.ts')).toContain('  // express-ts-config:module-routes');
    expect(file('src/app.ts')).toContain('// express-ts-config:app-routes');
    expect(file('src/config/env.ts')).toContain('// express-ts-config:env-schema');
    expect(file('src/core/lifecycle.ts')).toContain('// express-ts-config:lifecycle-resources');
    expect(file('src/test/app.ts')).toContain('  // express-ts-config:test-env');
    expect(file('.gitignore')).toContain('# express-ts-config:gitignore');
    expect(file('eslint.config.js')).toContain('      // express-ts-config:eslint-ignores');
    expect(file('AGENTS.md')).toContain('<!-- express-ts-config:agents-sections -->');
  });

  it('uses the package manager in AGENTS.md (R13)', () => {
    expect(file('AGENTS.md')).toContain('`pnpm dev`');
    expect(file('CLAUDE.md')).toBe('@AGENTS.md\n');
  });

  it('writes the project metadata without one-off answers (design §5.8)', () => {
    expect(JSON.parse(file('.express-ts-config.json'))).toEqual({
      cliVersion: '1.2.3',
      answers: {
        orm: 'none',
        linter: 'eslint-prettier',
        docker: false,
        ci: false,
        gitHooks: false,
        openapi: false,
        packageManager: 'pnpm',
      },
    });
  });

  it('ignores .env in git (R15.2)', () => {
    expect(file('.gitignore')).toMatch(/^\.env$/m);
    expect(file('.gitignore')).toMatch(/^!\.env\.example$/m);
  });

  it('includes no business example code (R6.12)', () => {
    const modules = [...project.files.keys()].filter((name) => name.startsWith('src/modules/'));
    expect(modules).toEqual([
      'src/modules/health/health.routes.ts',
      'src/modules/health/health.schemas.ts',
      'src/modules/health/health.test.ts',
      'src/modules/index.ts',
    ]);
  });
});

describe('generateProject with pieces', () => {
  it('adds the AGENTS.md section of each applied piece', async () => {
    const project = await generateProject(answers, {
      cliVersion: '1.0.0',
      pieces: [{ id: 'docs', appliesWhen: () => true, agentsDoc: () => '## Extra\n\nText.' }],
    });

    expect(project.files.get('AGENTS.md')).toContain(
      '## Extra\n\nText.\n\n<!-- express-ts-config:agents-sections -->',
    );
  });
});
