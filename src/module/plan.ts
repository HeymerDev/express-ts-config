import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import type { Orm } from '../config/schema.js';
import { insertAtAnchor } from '../engine/anchors.js';
import { loadTemplateDir } from '../engine/render.js';
import { compareNames, sortNamedImports } from '../engine/sort.js';
import { templatesDir } from '../paths.js';
import { type ModuleNames, moduleTokens, renderTokens } from './names.js';
import type { FoundProject } from './project.js';

/** Files to write for a new module (design §8). Paths are relative to the project. */
export interface ModulePlan {
  /** New files. */
  created: Map<string, string>;
  /** Existing files where the module is registered. */
  modified: Map<string, string>;
}

/** The module, or one of its files, already exists (R11.4). */
export class ModuleExistsError extends Error {
  constructor(readonly paths: readonly string[]) {
    super(`Already exists: ${paths.join(', ')}`);
    this.name = 'ModuleExistsError';
  }
}

/** A file the module has to be registered in is missing. */
export class ModuleFileMissingError extends Error {
  constructor(readonly file: string) {
    super(`Missing file: ${file}`);
    this.name = 'ModuleFileMissingError';
  }
}

/** `20261209143005`: prefix of migration files, so they run in creation order. */
export function migrationTimestamp(date: Date): string {
  return date.toISOString().replace(/\D/g, '').slice(0, 14);
}

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

/** Renders `templates/module/<folder>/`: tokens in paths and contents. */
async function renderModuleTemplates(
  folder: string,
  tokens: Readonly<Record<string, string>>,
): Promise<[string, string][]> {
  const templates = await loadTemplateDir(templatesDir('module', folder));
  return Object.entries(templates).map(([relative, content]) => {
    const rendered = renderTokens(content, tokens);
    // Names change the order of named imports, which Biome checks.
    return [
      renderTokens(relative, tokens),
      relative.endsWith('.ts') ? sortNamedImports(rendered) : rendered,
    ];
  });
}

interface Insert {
  file: string;
  anchor: string;
  content: string;
}

/** Where each ORM keeps its models: the module adds its own there. */
function ormInserts(orm: Orm, n: ModuleNames): Insert[] {
  switch (orm) {
    case 'prisma':
      return [
        {
          file: 'prisma/schema.prisma',
          anchor: 'models',
          content: [
            `model ${n.Singular} {`,
            '  id        String   @id @default(uuid()) @db.Uuid',
            '  name      String',
            '  createdAt DateTime @default(now()) @map("created_at")',
            '  updatedAt DateTime @updatedAt @map("updated_at")',
            '',
            `  @@map("${n.table}")`,
            '}',
            // Two: `insertAtAnchor` drops the last line break, and a blank line stays.
            '',
            '',
          ].join('\n'),
        },
      ];
    case 'drizzle':
      return [
        {
          file: 'src/db/schema.ts',
          anchor: 'tables',
          content: [
            `export const ${n.plural} = pgTable('${n.table}', {`,
            '  id: uuid().primaryKey().defaultRandom(),',
            '  name: text().notNull(),',
            "  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),",
            "  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),",
            '});',
            '',
            '',
          ].join('\n'),
        },
      ];
    case 'sequelize':
      return [
        {
          file: 'src/db/models/index.ts',
          anchor: 'model-imports',
          content: `import { ${n.Singular}Model } from './${n.kebab}.model.js';`,
        },
        { file: 'src/db/models/index.ts', anchor: 'models', content: `${n.Singular}Model,` },
      ];
    case 'mongoose':
    case 'none':
      return [];
  }
}

const NAMED_IMPORT_FROM = (source: string) =>
  new RegExp(
    `^import \\{([^}]*)\\} from '${source.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}';$`,
    'm',
  );

/**
 * Adds names to the `import { ... } from 'source'` of a file, or adds that import after
 * the other imports (or after the comments at the top when there are none).
 */
export function addNamedImport(content: string, source: string, names: readonly string[]): string {
  const existing = NAMED_IMPORT_FROM(source).exec(content);
  if (existing) {
    const current = (existing[1] ?? '')
      .split(',')
      .map((name) => name.trim())
      .filter((name) => name.length > 0);
    const all = [...new Set([...current, ...names])].sort(compareNames);
    return content.replace(existing[0], `import { ${all.join(', ')} } from '${source}';`);
  }

  const line = `import { ${[...names].sort(compareNames).join(', ')} } from '${source}';`;
  const lines = content.split('\n');
  const lastImport = lines.findLastIndex((text) => /^import\s/.test(text));
  if (lastImport !== -1) {
    lines.splice(lastImport + 1, 0, line);
    return lines.join('\n');
  }
  let header = 0;
  while (header < lines.length && (lines[header] as string).startsWith('//')) header++;
  if (header === 0) return [line, '', ...lines].join('\n');
  lines.splice(header, 0, '', line);
  return lines.join('\n');
}

/** Changes to an ORM file besides the anchor insert. */
function afterInserts(orm: Orm, file: string, content: string): string {
  if (orm === 'drizzle' && file === 'src/db/schema.ts') {
    const withImport = addNamedImport(content, 'drizzle-orm/pg-core', [
      'pgTable',
      'text',
      'timestamp',
      'uuid',
    ]);
    // The placeholder that kept the empty schema a module is no longer needed.
    return withImport.replace(/^export \{\};\r?\n?/m, '');
  }
  return content;
}

/**
 * Plans a new module: renders the module templates for the project's ORM (and OpenAPI)
 * and registers the module at the anchors of the existing files (R11.1–R11.3).
 */
export async function planModule(
  project: FoundProject,
  names: ModuleNames,
  options: { now: Date },
): Promise<ModulePlan> {
  const { orm, openapi } = project.meta.answers;
  const tokens = { ...moduleTokens(names), __timestamp__: migrationTimestamp(options.now) };

  const folders = ['common', orm, ...(openapi ? ['openapi'] : [])];
  const created = new Map<string, string>();
  for (const folder of folders) {
    for (const [file, content] of await renderModuleTemplates(folder, tokens)) {
      created.set(file, content);
    }
  }

  const moduleDir = `src/modules/${names.kebab}`;
  const taken: string[] = [];
  if (await exists(path.join(project.root, moduleDir))) taken.push(`${moduleDir}/`);
  for (const file of created.keys()) {
    if (!file.startsWith(`${moduleDir}/`) && (await exists(path.join(project.root, file)))) {
      taken.push(file);
    }
  }
  if (taken.length > 0) throw new ModuleExistsError(taken);

  const inserts: Insert[] = [
    {
      file: 'src/modules/index.ts',
      anchor: 'module-imports',
      content: `import { ${names.plural}Router } from './${names.kebab}/${names.kebab}.routes.js';`,
    },
    {
      file: 'src/modules/index.ts',
      anchor: 'module-routes',
      content: `['/${names.kebab}', ${names.plural}Router],`,
    },
    ...(openapi
      ? [
          {
            file: 'src/docs/openapi.ts',
            anchor: 'openapi-imports',
            content: `import { register${names.Plural}Docs } from '../modules/${names.kebab}/${names.kebab}.docs.js';`,
          },
          {
            file: 'src/docs/openapi.ts',
            anchor: 'openapi-modules',
            content: `register${names.Plural}Docs,`,
          },
        ]
      : []),
    ...ormInserts(orm, names),
  ];

  const modified = new Map<string, string>();
  for (const insert of inserts) {
    let content = modified.get(insert.file);
    if (content === undefined) {
      try {
        content = await readFile(path.join(project.root, insert.file), 'utf8');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
          throw new ModuleFileMissingError(insert.file);
        }
        throw error;
      }
    }
    modified.set(insert.file, insertAtAnchor(content, insert.anchor, insert.content, insert.file));
  }
  for (const [file, content] of modified) {
    modified.set(file, afterInserts(orm, file, content));
  }

  return { created, modified };
}
