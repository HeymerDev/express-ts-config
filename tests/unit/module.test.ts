import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { META_FILE } from '../../src/brand.js';
import type { Orm } from '../../src/config/schema.js';
import { EXIT_GENERATION, EXIT_NOT_EMPTY, EXIT_OK, EXIT_USAGE } from '../../src/exit-codes.js';
import { CLI_SPEC_ENV } from '../../src/generate.js';
import {
  moduleNames,
  renderTokens,
  singularize,
  validateModuleName,
} from '../../src/module/names.js';
import { addNamedImport, migrationTimestamp } from '../../src/module/plan.js';
import { findProject } from '../../src/module/project.js';
import { setupCli } from './cli-harness.js';

describe('module names', () => {
  it('derives every variant from the kebab-case name', () => {
    expect(moduleNames('order-items')).toEqual({
      kebab: 'order-items',
      plural: 'orderItems',
      Plural: 'OrderItems',
      singular: 'orderItem',
      Singular: 'OrderItem',
      table: 'order_items',
    });
    expect(moduleNames('products').Singular).toBe('Product');
  });

  it('guesses the singular of common English plurals', () => {
    expect(singularize('categories')).toBe('category');
    expect(singularize('boxes')).toBe('box');
    expect(singularize('addresses')).toBe('address');
    expect(singularize('users')).toBe('user');
    expect(singularize('people')).toBe('person');
    expect(singularize('status')).toBe('status');
    expect(singularize('days')).toBe('day');
  });

  it('takes the singular from --singular when given', () => {
    const names = moduleNames('staff-members', 'staff-member');
    expect(names.Singular).toBe('StaffMember');
    expect(moduleNames('sheep', 'sheep-item').singular).toBe('sheepItem');
  });

  it('rejects names that are not kebab-case or clash with the code', () => {
    for (const name of [
      'Products',
      'order_items',
      '1products',
      'products-',
      'a--b',
      '',
      'x'.repeat(51),
    ]) {
      expect(validateModuleName(name), name).toEqual(['invalid']);
    }
    expect(validateModuleName('products', 'Product')).toEqual(['invalid']);
    expect(validateModuleName('dates')).toEqual(['reserved']);
    expect(validateModuleName('routers')).toEqual(['reserved']);
    expect(validateModuleName('classes')).toEqual(['reserved']);
    expect(validateModuleName('order-items')).toEqual([]);
    expect(validateModuleName('v2-items')).toEqual([]);
  });

  it('replaces the tokens and fails on an unknown one', () => {
    const tokens = { __kebab__: 'a', __Plural__: 'B' };
    expect(renderTokens('__kebab__/__Plural__Service', tokens)).toBe('a/BService');
    expect(() => renderTokens('__table__', tokens)).toThrow(/__table__/);
  });

  it('formats migration timestamps in UTC', () => {
    expect(migrationTimestamp(new Date('2026-01-02T03:04:05.678Z'))).toBe('20260102030405');
  });
});

describe('addNamedImport', () => {
  it('merges the names into an existing import, sorted', () => {
    const content = "import { text, pgTable } from 'drizzle-orm/pg-core';\n\nexport const a = 1;\n";
    expect(addNamedImport(content, 'drizzle-orm/pg-core', ['uuid', 'text'])).toBe(
      "import { pgTable, text, uuid } from 'drizzle-orm/pg-core';\n\nexport const a = 1;\n",
    );
  });

  it('adds the import after the other imports', () => {
    const content = "import { a } from 'a';\n\nexport const b = a;\n";
    expect(addNamedImport(content, 'b', ['x'])).toBe(
      "import { a } from 'a';\nimport { x } from 'b';\n\nexport const b = a;\n",
    );
  });

  it('adds the import after the comments at the top when there are no imports', () => {
    const content = '// One\n// Two\n\n// marker\n';
    expect(addNamedImport(content, 'b', ['y', 'x'])).toBe(
      "// One\n// Two\n\nimport { x, y } from 'b';\n\n// marker\n",
    );
    expect(addNamedImport('export {};\n', 'b', ['x'])).toBe(
      "import { x } from 'b';\n\nexport {};\n",
    );
  });
});

let cwd: string;
let presets: string;

beforeEach(async () => {
  cwd = await mkdtemp(path.join(os.tmpdir(), 'module-'));
  presets = await mkdtemp(path.join(os.tmpdir(), 'presets-'));
});

afterEach(async () => {
  await rm(cwd, { recursive: true, force: true });
  await rm(presets, { recursive: true, force: true });
});

async function createProject(orm: Orm, extra: string[] = ['--openapi']): Promise<string> {
  const cli = setupCli({ cwd, presets });
  const code = await cli.exec(['api', '--orm', orm, ...extra, '-y', '--no-git', '--no-install']);
  expect(code, cli.stderr()).toBe(EXIT_OK);
  return path.join(cwd, 'api');
}

const read = (dir: string, file: string) => readFile(path.join(dir, file), 'utf8');

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(dir, path.join(entry.parentPath, entry.name)).replaceAll('\\', '/'),
    )
    .sort();
}

describe('findProject', () => {
  it('finds the metadata file going up from a subfolder', async () => {
    const dir = await createProject('none', []);
    const found = await findProject(path.join(dir, 'src', 'modules'));

    expect(found).toMatchObject({
      ok: true,
      project: { root: dir, meta: { answers: { orm: 'none' } } },
    });
  });

  it('reports a folder outside a project and an invalid metadata file', async () => {
    expect(await findProject(cwd)).toEqual({ ok: false, problem: 'not-found' });

    await writeFile(path.join(cwd, META_FILE), '{"cliVersion": "1.0.0", "answers": {"orm": "x"}}');
    expect(await findProject(cwd)).toMatchObject({ ok: false, problem: 'invalid' });
  });
});

describe('generate module', () => {
  const generate = (dir: string, args: string[]) => {
    const cli = setupCli({ cwd: dir, presets });
    return { cli, done: cli.exec(['generate', ...args, '--lang', 'en']) };
  };

  it('creates the module with every layer and registers it (R11.1, R11.2)', async () => {
    const dir = await createProject('none');
    const before = await listFiles(dir);
    const { cli, done } = generate(path.join(dir, 'src'), ['module', 'order-items']);

    expect(await done, cli.stderr()).toBe(EXIT_OK);

    const added = (await listFiles(dir)).filter((file) => !before.includes(file));
    expect(added).toEqual(
      [
        'controller',
        'docs',
        'memory-repository',
        'repository',
        'routes',
        'schemas',
        'service',
        'test',
      ].map((part) => `src/modules/order-items/order-items.${part}.ts`),
    );

    expect(await read(dir, 'src/modules/index.ts')).toContain(
      [
        "import { orderItemsRouter } from './order-items/order-items.routes.js';",
        '// express-ts-config:module-imports',
      ].join('\n'),
    );
    expect(await read(dir, 'src/modules/index.ts')).toContain(
      "  ['/order-items', orderItemsRouter],\n  // express-ts-config:module-routes",
    );
    const openapi = await read(dir, 'src/docs/openapi.ts');
    expect(openapi).toContain(
      "import { registerOrderItemsDocs } from '../modules/order-items/order-items.docs.js';",
    );
    expect(openapi).toContain('    registerOrderItemsDocs,\n');

    const routes = await read(dir, 'src/modules/order-items/order-items.routes.ts');
    expect(routes).toContain('export function createOrderItemsRouter(');
    expect(routes).toContain("from './order-items.repository.js'");
    const repository = await read(dir, 'src/modules/order-items/order-items.repository.ts');
    expect(repository).toContain('TODO');
    expect(repository).toContain('createMemoryOrderItemsRepository()');

    expect(cli.stdout()).toContain('Module order-items created in src/modules/order-items/');
    expect(cli.stdout()).toContain('Replace src/modules/order-items/order-items.repository.ts');
    // Without node_modules the files cannot be formatted, so the command is shown.
    expect(cli.stderr()).toContain('prettier --write src/modules/order-items/');
  });

  // Creates five projects, so it gets more than the default 5 s.
  it('leaves no token in any file, for every ORM', { timeout: 30_000 }, async () => {
    for (const orm of ['prisma', 'drizzle', 'sequelize', 'mongoose', 'none'] as const) {
      await rm(path.join(cwd, 'api'), { recursive: true, force: true });
      const dir = await createProject(orm);
      const { cli, done } = generate(dir, ['module', 'people', '--singular', 'person']);
      expect(await done, `${orm}: ${cli.stderr()}`).toBe(EXIT_OK);

      for (const file of await listFiles(dir)) {
        if (file.includes('people') || file.endsWith('.ts') || file.endsWith('.prisma')) {
          const content = await read(dir, file);
          expect(content, `${orm} ${file}`).not.toMatch(/__[a-zA-Z]+__/);
        }
      }
      const service = await read(dir, 'src/modules/people/people.service.ts');
      expect(service).toContain('Promise<Person | undefined>');
    }
  });

  it('adds the Prisma model and updates the client', async () => {
    const dir = await createProject('prisma', []);
    const { cli, done } = generate(dir, ['module', 'order-items']);

    expect(await done, cli.stderr()).toBe(EXIT_OK);
    const schema = await read(dir, 'prisma/schema.prisma');
    expect(schema).toContain('model OrderItem {');
    expect(schema).toContain('@@map("order_items")\n}\n\n// express-ts-config:models');
    expect(await read(dir, 'src/modules/order-items/order-items.repository.ts')).toContain(
      'db().orderItem.findMany',
    );
    expect(cli.commands).toContain('npm run db:generate');
    expect(cli.stdout()).toContain('npm run db:migrate');
    expect(existsSync(path.join(dir, 'src/modules/order-items/order-items.docs.ts'))).toBe(false);
  });

  it('adds the Drizzle table and its import, removing the empty export', async () => {
    const dir = await createProject('drizzle', ['--package-manager', 'pnpm']);
    const first = generate(dir, ['module', 'products']);
    expect(await first.done).toBe(EXIT_OK);
    const second = generate(dir, ['module', 'order-items']);
    expect(await second.done).toBe(EXIT_OK);

    const schema = await read(dir, 'src/db/schema.ts');
    expect(schema).not.toContain('export {};');
    expect(schema.match(/from 'drizzle-orm\/pg-core'/g)).toHaveLength(1);
    expect(schema).toContain(
      "import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';",
    );
    expect(schema.indexOf('export const products')).toBeLessThan(
      schema.indexOf('export const orderItems'),
    );
    expect(second.cli.stdout()).toContain('pnpm db:generate, then pnpm db:migrate');
  });

  it('adds the Sequelize model, its registration and a migration', async () => {
    const dir = await createProject('sequelize', []);
    const { cli, done } = generate(dir, ['module', 'order-items']);

    expect(await done, cli.stderr()).toBe(EXIT_OK);
    expect(await read(dir, 'src/db/models/index.ts')).toContain(
      "import { OrderItemModel } from './order-items.model.js';",
    );
    expect(await read(dir, 'src/db/models/index.ts')).toContain('  OrderItemModel,\n');
    expect(await read(dir, 'src/db/models/order-items.model.ts')).toContain(
      "@Table({ tableName: 'order_items', underscored: true })",
    );
    const migration = await read(dir, 'src/db/migrations/20261209143005-create-order-items.ts');
    expect(migration).toContain("createTable('order_items'");
  });

  it('keeps the Mongoose model next to its repository', async () => {
    const dir = await createProject('mongoose', []);
    const { done } = generate(dir, ['module', 'order-items']);

    expect(await done).toBe(EXIT_OK);
    const repository = await read(dir, 'src/modules/order-items/order-items.repository.ts');
    expect(repository).toContain("mongoose.model(\n  'OrderItem',");
    expect(repository).toContain("collection: 'order_items'");
  });

  it('stops without changing anything when the module exists (R11.4)', async () => {
    const dir = await createProject('none');
    expect(await generate(dir, ['module', 'products']).done).toBe(EXIT_OK);
    const before = await read(dir, 'src/modules/index.ts');

    const again = generate(dir, ['module', 'products']);
    expect(await again.done).toBe(EXIT_NOT_EMPTY);
    expect(again.cli.stderr()).toContain('The module already exists: src/modules/products/');
    expect(await read(dir, 'src/modules/index.ts')).toBe(before);

    // The base module counts too.
    expect(await generate(dir, ['module', 'health']).done).toBe(EXIT_NOT_EMPTY);
  });

  it('does nothing outside a project (R11.5)', async () => {
    const { cli, done } = generate(cwd, ['module', 'products']);

    expect(await done).toBe(EXIT_USAGE);
    expect(cli.stderr()).toContain(`no ${META_FILE} was found`);
    expect(await readdir(cwd)).toEqual([]);
  });

  it('rejects invalid names and usage', async () => {
    const dir = await createProject('none', []);
    const invalid = generate(dir, ['module', 'Products']);
    expect(await invalid.done).toBe(EXIT_USAGE);
    expect(invalid.cli.stderr()).toContain('kebab-case');

    expect(await generate(dir, ['module', 'dates']).done).toBe(EXIT_USAGE);
    expect(await generate(dir, ['service', 'products']).done).toBe(EXIT_USAGE);
    expect(await generate(dir, ['module']).done).toBe(EXIT_USAGE);
    expect(await generate(dir, ['module', 'a', 'b']).done).toBe(EXIT_USAGE);
    expect(await generate(dir, ['module', 'a', '--nope']).done).toBe(EXIT_USAGE);

    const help = generate(dir, ['--help']);
    expect(await help.done).toBe(EXIT_OK);
    expect(help.cli.stdout()).toContain('generate module <name>');
  });

  it('stops when an anchor was removed, without writing anything', async () => {
    const dir = await createProject('none', []);
    await writeFile(
      path.join(dir, 'src/modules/index.ts'),
      (await read(dir, 'src/modules/index.ts')).replace(
        '  // express-ts-config:module-routes\n',
        '',
      ),
    );
    const { cli, done } = generate(dir, ['module', 'products']);

    expect(await done).toBe(EXIT_GENERATION);
    expect(cli.stderr()).toContain('express-ts-config:module-routes');
    expect(existsSync(path.join(dir, 'src/modules/products'))).toBe(false);
  });

  /** Installs a fake package with a `bin`, and no `node_modules/.bin`, like bun on Windows. */
  async function fakePackage(dir: string, pkg: string, bin: string | Record<string, string>) {
    const pkgDir = path.join(dir, 'node_modules', ...pkg.split('/'));
    await mkdir(pkgDir, { recursive: true });
    await writeFile(path.join(pkgDir, 'package.json'), JSON.stringify({ name: pkg, bin }));
  }

  it('formats the new files with Biome from its package, whatever the package manager', async () => {
    const dir = await createProject('none', ['--linter', 'biome']);
    await fakePackage(dir, '@biomejs/biome', { biome: 'bin/biome' });
    const { cli, done } = generate(dir, ['module', 'products']);

    expect(await done).toBe(EXIT_OK);
    const script = path.join('node_modules', '@biomejs', 'biome', 'bin', 'biome');
    const format = cli.commands.find((command) => command.startsWith(`node ${script} `));
    expect(format).toContain('check --write src/modules/products/products.controller.ts');
    expect(format).toContain('src/modules/index.ts');
    expect(cli.stderr()).toBe('');
  });

  it('formats the new files with Prettier, whose bin is a single path', async () => {
    const dir = await createProject('none', []);
    await fakePackage(dir, 'prettier', './bin/prettier.cjs');
    const { cli, done } = generate(dir, ['module', 'products']);

    expect(await done).toBe(EXIT_OK);
    const script = path.join('node_modules', 'prettier', 'bin', 'prettier.cjs');
    expect(cli.commands).toContainEqual(expect.stringMatching(/--write src\/modules\/products\//));
    expect(cli.commands.some((command) => command.startsWith(`node ${script} --write `))).toBe(
      true,
    );
    expect(cli.stderr()).toBe('');
  });
});

describe('the CLI in the generated project (D2)', () => {
  it('pins the CLI as a devDependency and adds the g script', async () => {
    const dir = await createProject('none', []);
    const pkg = JSON.parse(await read(dir, 'package.json'));

    expect(pkg.scripts.g).toBe('create-express-ts generate');
    expect(pkg.devDependencies['@heymerdev/create-express-ts']).toMatch(/^\d+\.\d+\.\d+/);
  });

  it(`uses ${CLI_SPEC_ENV} for the CLI's own E2E tests`, async () => {
    const cli = setupCli({ cwd, presets }, { env: { [CLI_SPEC_ENV]: 'file:../cli.tgz' } });
    expect(await cli.exec(['api', '-y', '--no-git', '--no-install'])).toBe(EXIT_OK);

    const pkg = JSON.parse(await read(path.join(cwd, 'api'), 'package.json'));
    expect(pkg.devDependencies['@heymerdev/create-express-ts']).toBe('file:../cli.tgz');
  });
});
