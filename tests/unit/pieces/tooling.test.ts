import { describe, expect, it } from 'vitest';
import type { Answers } from '../../../src/config/schema.js';
import { generateProject } from '../../../src/generate.js';

const base: Answers = {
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

async function generate(overrides: Partial<Answers>) {
  const project = await generateProject({ ...base, ...overrides }, { cliVersion: '1.0.0' });
  const file = (name: string) => project.files.get(name) ?? '';
  const pkg = JSON.parse(file('package.json'));
  return { project, file, pkg };
}

describe('Docker piece (R8, task 7.1)', () => {
  it('is not generated without --docker', async () => {
    const { project } = await generate({ docker: false, orm: 'prisma' });

    for (const name of ['Dockerfile', '.dockerignore', 'docker-compose.yml']) {
      expect(project.files.has(name), name).toBe(false);
    }
  });

  it('builds in stages and runs as the non-root node user (R8.1)', async () => {
    const { file } = await generate({ docker: true });
    const dockerfile = file('Dockerfile');

    expect(dockerfile).toContain('ARG NODE_VERSION=26');
    expect(dockerfile.match(/^FROM /gm)).toHaveLength(5);
    expect(dockerfile).toContain('RUN pnpm install --frozen-lockfile --prod');
    expect(dockerfile).toContain('RUN pnpm build');
    expect(dockerfile).toMatch(/^USER node$/m);
    expect(dockerfile).toContain('CMD ["node", "dist/server.js"]');
    expect(dockerfile).toContain('/health');
    // The final stage gets no source code and no development dependencies.
    const final = dockerfile.slice(dockerfile.lastIndexOf('\nFROM '));
    expect(final).not.toContain('COPY . .');
    expect(final).toContain('--from=prod-deps');
  });

  it.each([
    ['npm', 'COPY package.json package-lock.json ./', 'RUN npm ci --omit=dev', undefined],
    ['pnpm', 'pnpm-lock.yaml pnpm-workspace.yaml', 'RUN pnpm install', 'pnpm@11'],
    ['yarn', 'yarn.lock .yarnrc.yml', 'yarn workspaces focus --all --production', 'yarn@4'],
    ['bun', 'COPY package.json bun.lock ./', 'bun install --frozen-lockfile --production', 'bun@1'],
  ] as const)('uses %s to install', async (packageManager, copy, install, setup) => {
    const dockerfile = (await generate({ docker: true, packageManager })).file('Dockerfile');

    expect(dockerfile).toContain(copy);
    expect(dockerfile).toContain(install);
    if (setup) expect(dockerfile).toContain(setup);
    else expect(dockerfile).not.toContain('npm install --global');
  });

  it('keeps secrets and build output out of the image (R8.3)', async () => {
    const { file } = await generate({ docker: true });

    for (const line of ['node_modules', 'dist', '.git', '.env', '.env.*', '!.env.example']) {
      expect(file('.dockerignore')).toMatch(new RegExp(`^${line.replace(/[.*]/g, '\\$&')}$`, 'm'));
    }
  });

  it('adds docker-compose.yml with PostgreSQL only when there is an ORM (R8.2)', async () => {
    expect((await generate({ docker: true })).project.files.has('docker-compose.yml')).toBe(false);

    const { file, project } = await generate({ docker: true, orm: 'drizzle' });
    const compose = file('docker-compose.yml');
    expect(compose).toContain('image: postgres:18-alpine');
    expect(compose).toContain('POSTGRES_DB: my_api');
    expect(compose).toContain('- db-data:/var/lib/postgresql');
    expect(compose).toContain('healthcheck:');
    // The same database .env.example points to.
    expect(file('.env.example')).toContain('postgres:postgres@localhost:5432/my_api');
    expect(project.nextSteps).toEqual(['docker compose up -d']);
  });

  it('adds MongoDB with Mongoose', async () => {
    const compose = (await generate({ docker: true, orm: 'mongoose' })).file('docker-compose.yml');

    expect(compose).toContain('image: mongo:8');
    expect(compose).toContain("- '27017:27017'");
    expect(compose).toContain('- db-data:/data/db');
  });

  it('generates the Prisma client before compiling', async () => {
    const { file } = await generate({ docker: true, orm: 'prisma' });

    expect(file('Dockerfile')).toContain(
      'RUN pnpm db:generate\n# express-ts-config:docker-build\nRUN pnpm build',
    );
    expect(file('.dockerignore')).toMatch(/^src\/generated$/m);
  });
});

describe('CI piece (R9.2, task 7.2)', () => {
  const workflow = '.github/workflows/ci.yml';

  it('is not generated without --ci', async () => {
    expect((await generate({ ci: false })).project.files.has(workflow)).toBe(false);
  });

  it('installs, type-checks, lints, tests and builds on every LTS', async () => {
    const ci = (await generate({ ci: true })).file(workflow);

    expect(ci).toContain('node: [22, 24, 26]');
    expect(ci).toContain(`node-version: \${{ matrix.node }}`);
    const steps = [...ci.matchAll(/- run: (.+)/g)].map((match) => match[1]);
    expect(steps).toEqual([
      'pnpm install --frozen-lockfile',
      'pnpm typecheck',
      'pnpm lint',
      'pnpm test',
      'pnpm build',
    ]);
    expect(ci).not.toContain('services:');
  });

  it.each([
    ['npm', 'cache: npm', 'npm ci'],
    ['pnpm', 'uses: pnpm/action-setup@v4', 'pnpm install --frozen-lockfile'],
    ['yarn', 'corepack install --global yarn@4', 'yarn install --immutable'],
    ['bun', 'uses: oven-sh/setup-bun@v2', 'bun install --frozen-lockfile'],
  ] as const)('uses %s', async (packageManager, setup, install) => {
    const ci = (await generate({ ci: true, packageManager })).file(workflow);

    expect(ci).toContain(setup);
    expect(ci).toContain(`- run: ${install}`);
  });

  it('starts a database service that matches the tests environment', async () => {
    const postgres = await generate({ ci: true, orm: 'sequelize' });
    expect(postgres.file(workflow)).toContain('POSTGRES_DB: test');
    expect(postgres.file('src/test/app.ts')).toContain('localhost:5432/test');

    const mongo = await generate({ ci: true, orm: 'mongoose' });
    expect(mongo.file(workflow)).toContain('image: mongo:8');
  });

  it('generates the Prisma client before type-checking', async () => {
    const ci = (await generate({ ci: true, orm: 'prisma' })).file(workflow);

    expect(ci).toContain(
      '- run: pnpm install --frozen-lockfile\n      - run: pnpm db:generate\n      # express-ts-config:ci-steps\n      - run: pnpm typecheck',
    );
  });
});

describe('git hooks piece (R9.3, task 7.3)', () => {
  it('is not generated without --git-hooks', async () => {
    const { project, pkg } = await generate({ gitHooks: false });

    expect(project.files.has('lefthook.yml')).toBe(false);
    expect(pkg.devDependencies.lefthook).toBeUndefined();
  });

  it('checks the staged files with ESLint and Prettier', async () => {
    const { file, pkg } = await generate({ gitHooks: true });

    expect(pkg.devDependencies.lefthook).toBeDefined();
    expect(file('lefthook.yml')).toContain(
      'run: pnpm exec eslint --no-warn-ignored {staged_files}',
    );
    expect(file('lefthook.yml')).toContain(
      'run: pnpm exec prettier --check --ignore-unknown {staged_files}',
    );
  });

  it('checks the staged files with Biome', async () => {
    const { file } = await generate({ gitHooks: true, linter: 'biome', packageManager: 'npm' });

    expect(file('lefthook.yml')).toContain('run: npx biome check --no-errors-on-unmatched');
    expect(file('lefthook.yml')).not.toContain('eslint');
  });

  it('lets pnpm run the Lefthook install script that installs the hooks', async () => {
    const { file } = await generate({ gitHooks: true });

    expect(file('pnpm-workspace.yaml')).toContain('  lefthook: true\n');
  });
});

describe('yarn piece', () => {
  it('installs into node_modules', async () => {
    const { file } = await generate({ packageManager: 'yarn' });

    expect(file('.yarnrc.yml')).toContain('nodeLinker: node-modules');
  });
});

describe('OpenAPI piece (R10, task 8.1)', () => {
  it('is not generated without --openapi', async () => {
    const { project, file, pkg } = await generate({ openapi: false });

    expect(project.files.has('src/docs/openapi.ts')).toBe(false);
    expect(project.files.has('src/modules/health/health.docs.ts')).toBe(false);
    expect(file('src/app.ts')).not.toContain('docs');
    expect(file('src/config/env.ts')).not.toContain('OPENAPI_ENABLED');
    expect(pkg.dependencies['swagger-ui-express']).toBeUndefined();
  });

  it('documents /health from its Zod schema (R10.1)', async () => {
    const { file, pkg } = await generate({ openapi: true });

    expect(pkg.dependencies['@asteasolutions/zod-to-openapi']).toBeDefined();
    expect(pkg.dependencies['swagger-ui-express']).toBeDefined();
    expect(pkg.devDependencies['@types/swagger-ui-express']).toBeDefined();
    expect(file('src/modules/health/health.docs.ts')).toContain(
      "import { HealthResponseSchema } from './health.schemas.js';",
    );
    expect(file('src/docs/openapi.ts')).toContain("title: 'my-api'");
    expect(file('src/docs/openapi.ts')).toContain('// express-ts-config:openapi-modules');
    expect(file('src/docs/docs.test.ts')).toContain("'/health'");
  });

  it('serves /docs outside production or with OPENAPI_ENABLED (R10.2)', async () => {
    const { file } = await generate({ openapi: true });
    const app = file('src/app.ts');

    expect(app).toContain("import { docsRouter } from './docs/docs.router.js';");
    expect(app).toContain(
      "  if (env.NODE_ENV !== 'production' || env.OPENAPI_ENABLED) {\n    app.use('/docs', docsRouter());\n  }\n  // express-ts-config:app-routes",
    );
    // The docs go before the 404 handler, so they are reachable.
    expect(app.indexOf("app.use('/docs'")).toBeLessThan(app.indexOf('notFoundHandler)'));
    expect(file('src/config/env.ts')).toContain('OPENAPI_ENABLED: z.stringbool().default(false),');
    expect(file('.env.example')).toContain('OPENAPI_ENABLED=false');
  });

  it('documents the convention in AGENTS.md', async () => {
    const { file } = await generate({ openapi: true });

    expect(file('AGENTS.md')).toContain('## API docs (OpenAPI)');
  });
});

describe('OpenAPI piece: Scarf analytics', () => {
  it('blocks the Scarf install script with pnpm, without failing the install', async () => {
    const { file } = await generate({ openapi: true });

    expect(file('pnpm-workspace.yaml')).toContain("  '@scarf/scarf': false\n");
  });

  it('turns Scarf off in package.json for the other package managers', async () => {
    const { pkg } = await generate({ openapi: true, packageManager: 'npm' });

    expect(pkg.scarfSettings).toEqual({ enabled: false });
  });
});
