import { describe, expect, it } from 'vitest';
import type { Answers, Linter, Orm } from '../../../src/config/schema.js';
import { generateProject } from '../../../src/generate.js';
import { databaseName } from '../../../src/pieces/orm/shared.js';

function answers(orm: Orm, linter: Linter = 'eslint-prettier'): Answers {
  return {
    projectName: 'my-api',
    orm,
    linter,
    docker: false,
    ci: false,
    gitHooks: false,
    openapi: false,
    git: false,
    install: false,
    packageManager: 'pnpm',
  };
}

async function generate(orm: Orm, linter?: Linter) {
  const project = await generateProject(answers(orm, linter), { cliVersion: '1.0.0' });
  const file = (name: string) => project.files.get(name) ?? '';
  const pkg = JSON.parse(file('package.json'));
  const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
  return { project, file, pkg, allDeps };
}

const WITH_ORM = ['prisma', 'drizzle', 'sequelize', 'mongoose'] as const;

describe('ORM pieces: common contract (task 6.1)', () => {
  it.each(WITH_ORM)(
    '%s: DATABASE_URL in the env schema, .env.example and test env',
    async (orm) => {
      const { project, file } = await generate(orm);

      expect(file('src/config/env.ts')).toContain(
        '  DATABASE_URL: z.url(),\n  // express-ts-config:env-schema',
      );
      expect(file('src/test/app.ts')).toMatch(/ {2}DATABASE_URL: '\w+:\/\/[^']+\/test',\n/);
      expect(project.env.find((variable) => variable.name === 'DATABASE_URL')?.secret).toBeFalsy();
      expect(file('.env.example')).toMatch(/^DATABASE_URL=\w+:\/\/.+\/my_api$/m);
    },
  );

  it.each(WITH_ORM)('%s: registers the database resource in the lifecycle', async (orm) => {
    const { file } = await generate(orm);
    const lifecycle = file('src/core/lifecycle.ts');

    expect(lifecycle).toContain("import { database } from '../db/client.js';");
    expect(lifecycle).toContain('  database,\n  // express-ts-config:lifecycle-resources');
    expect(file('src/db/client.ts')).toMatch(
      /export const database: Resource = \{\n {2}name: 'db',/,
    );
  });

  it.each(WITH_ORM)('%s: documents the database in AGENTS.md (R13)', async (orm) => {
    const { file } = await generate(orm);

    expect(file('AGENTS.md')).toMatch(/## Database \(\w+ \+ (PostgreSQL|MongoDB)\)/);
    expect(file('AGENTS.md')).toContain('Only repositories');
  });

  it('uses PostgreSQL for Prisma, Drizzle and Sequelize, and MongoDB for Mongoose (R7.2)', async () => {
    for (const orm of ['prisma', 'drizzle', 'sequelize'] as const) {
      expect((await generate(orm)).file('.env.example')).toContain(
        'DATABASE_URL=postgresql://postgres:postgres@localhost:5432/my_api',
      );
    }
    expect((await generate('mongoose')).file('.env.example')).toContain(
      'DATABASE_URL=mongodb://localhost:27017/my_api',
    );
  });

  it('none: no database dependency, file or variable (R7.6, task 6.6)', async () => {
    const { project, file, allDeps } = await generate('none');

    expect([...project.files.keys()].filter((name) => /(^|\/)(db|prisma)\b/.test(name))).toEqual(
      [],
    );
    for (const name of ['pg', 'prisma', '@prisma/client', 'drizzle-orm', 'sequelize', 'mongoose']) {
      expect(allDeps[name], name).toBeUndefined();
    }
    expect(file('.env.example')).not.toContain('DATABASE_URL');
    expect(file('src/core/lifecycle.ts')).not.toContain('db/client');
    expect(project.afterInstall).toEqual([]);
  });
});

describe('Prisma (task 6.2)', () => {
  it('adds the schema, config, client, scripts and dependencies', async () => {
    const { project, pkg } = await generate('prisma');

    for (const name of ['prisma/schema.prisma', 'prisma.config.ts', 'src/db/client.ts']) {
      expect(project.files.has(name), name).toBe(true);
    }
    expect(Object.keys(pkg.dependencies)).toEqual(
      expect.arrayContaining(['@prisma/client', '@prisma/adapter-pg']),
    );
    expect(pkg.devDependencies.prisma).toMatch(/^\^7\./);
    expect(pkg.scripts).toMatchObject({
      'db:generate': 'prisma generate',
      'db:migrate': 'prisma migrate dev',
      'db:deploy': 'prisma migrate deploy',
      'db:studio': 'prisma studio',
    });
  });

  it('generates the client after installing (design §5.7)', async () => {
    expect((await generate('prisma')).project.afterInstall).toEqual(['db:generate']);
  });

  it('keeps the generated client out of git and ESLint', async () => {
    const { file } = await generate('prisma');

    expect(file('.gitignore')).toMatch(/^src\/generated\/$/m);
    expect(file('eslint.config.js')).toContain("      'src/generated/',\n");
    expect(file('prisma/schema.prisma')).toContain(
      'output              = "../src/generated/prisma"',
    );
    expect(file('prisma/schema.prisma')).toContain('// express-ts-config:models');
  });

  it('works with Biome, which already follows .gitignore', async () => {
    const { project } = await generate('prisma', 'biome');

    expect(project.files.has('eslint.config.js')).toBe(false);
    expect(project.files.get('.gitignore')).toMatch(/^src\/generated\/$/m);
  });
});

describe('Drizzle (task 6.3)', () => {
  it('adds the config, schema, client, scripts and the pg driver', async () => {
    const { project, pkg } = await generate('drizzle');

    for (const name of ['drizzle.config.ts', 'src/db/schema.ts', 'src/db/client.ts']) {
      expect(project.files.has(name), name).toBe(true);
    }
    expect(Object.keys(pkg.dependencies)).toEqual(expect.arrayContaining(['drizzle-orm', 'pg']));
    expect(Object.keys(pkg.devDependencies)).toEqual(
      expect.arrayContaining(['drizzle-kit', '@types/pg']),
    );
    expect(pkg.scripts).toMatchObject({
      'db:generate': 'drizzle-kit generate',
      'db:migrate': 'drizzle-kit migrate',
      'db:studio': 'drizzle-kit studio',
    });
    expect(project.files.get('src/db/schema.ts')).toContain('// express-ts-config:tables');
  });

  // drizzle-kit writes drizzle/meta/*.json in its own format (found by the task 11 E2E).
  it('keeps the migrations out of the formatter of either linter', async () => {
    const prettier = await generate('drizzle', 'eslint-prettier');
    expect(prettier.project.files.get('.prettierignore')).toMatch(/^drizzle\/$/m);

    const biome = await generate('drizzle', 'biome');
    const config = JSON.parse(biome.project.files.get('biome.json') ?? '{}');
    expect(config.files.includes).toContain('!**/drizzle');
  });
});

describe('Sequelize (task 6.4)', () => {
  it('adds the client, models registry, umzug migrations and dependencies', async () => {
    const { project, pkg } = await generate('sequelize');

    for (const name of ['src/db/client.ts', 'src/db/models/index.ts', 'src/db/migrate.ts']) {
      expect(project.files.has(name), name).toBe(true);
    }
    expect(Object.keys(pkg.dependencies)).toEqual(
      expect.arrayContaining([
        'sequelize',
        'sequelize-typescript',
        'reflect-metadata',
        'pg',
        'pg-hstore',
        'umzug',
      ]),
    );
    expect(pkg.dependencies.sequelize).toMatch(/^\^6\./);
    expect(pkg.scripts).toMatchObject({
      'db:migrate': 'tsx src/db/migrate.ts up',
      'db:migrate:undo': 'tsx src/db/migrate.ts down',
    });
    expect(project.files.get('src/db/models/index.ts')).toContain('// express-ts-config:models');
  });

  it('turns on experimentalDecorators only with Sequelize (R7.5)', async () => {
    const tsconfig = async (orm: Orm) =>
      JSON.parse((await generate(orm)).file('tsconfig.json')).compilerOptions;

    expect((await tsconfig('sequelize')).experimentalDecorators).toBe(true);
    expect((await tsconfig('sequelize')).emitDecoratorMetadata).toBeUndefined();
    for (const orm of ['none', 'prisma', 'drizzle', 'mongoose'] as const) {
      expect((await tsconfig(orm)).experimentalDecorators, orm).toBeUndefined();
    }
  });

  it('keeps tsconfig.json formatted for Prettier and Biome', async () => {
    const { file } = await generate('sequelize');

    expect(file('tsconfig.json')).toContain('    "lib": ["es2023"],\n');
    expect(file('tsconfig.json')).toContain('    "experimentalDecorators": true\n');
  });
});

describe('Mongoose (task 6.5)', () => {
  it('adds the client and the dependency, without migrations', async () => {
    const { project, pkg } = await generate('mongoose');

    expect(project.files.has('src/db/client.ts')).toBe(true);
    expect(Object.keys(pkg.dependencies)).toContain('mongoose');
    expect(Object.keys(pkg.scripts).filter((name) => name.startsWith('db:'))).toEqual([]);
  });
});

describe('databaseName', () => {
  it('turns the project name into a safe database name', () => {
    expect(databaseName('my-api')).toBe('my_api');
    expect(databaseName('@acme/orders.api')).toBe('orders_api');
  });
});

describe('pnpm piece', () => {
  it('allows the install scripts pnpm 11 would otherwise refuse', async () => {
    const { file } = await generate('none');

    expect(file('pnpm-workspace.yaml')).toContain('allowBuilds:\n  esbuild: true\n');
  });

  it('adds the Prisma engines with Prisma', async () => {
    const { file } = await generate('prisma');

    expect(file('pnpm-workspace.yaml')).toContain("  '@prisma/engines': true\n  prisma: true\n");
  });

  it('is not generated for other package managers', async () => {
    const project = await generateProject(
      { ...answers('prisma'), packageManager: 'npm' },
      { cliVersion: '1.0.0' },
    );

    expect(project.files.has('pnpm-workspace.yaml')).toBe(false);
  });
});
