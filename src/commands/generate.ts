import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { META_FILE } from '../brand.js';
import type { Linter } from '../config/schema.js';
import { AnchorError } from '../engine/anchors.js';
import { writeFiles } from '../engine/write.js';
import { EXIT_GENERATION, EXIT_NOT_EMPTY, EXIT_OK, EXIT_USAGE } from '../exit-codes.js';
import type { Messages } from '../i18n/index.js';
import type { Io } from '../io.js';
import { moduleNames, validateModuleName } from '../module/names.js';
import { ModuleExistsError, ModuleFileMissingError, planModule } from '../module/plan.js';
import { findProject } from '../module/project.js';
import { execPrefix, runCommand } from '../pm/commands.js';
import type { CommandRunner } from '../pm/run.js';

export interface GenerateDeps {
  m: Messages;
  io: Io;
  cwd: string;
  bin: string;
  run: CommandRunner;
  now?: () => Date;
}

/** The project's own formatter, from its `node_modules`, on the given files only. */
function formatter(linter: Linter): { pkg: string; binary: string; args: string[] } {
  return linter === 'biome'
    ? { pkg: '@biomejs/biome', binary: 'biome', args: ['check', '--write'] }
    : { pkg: 'prettier', binary: 'prettier', args: ['--write'] };
}

/**
 * Script of a package's binary, relative to the project (`node_modules/prettier/bin/prettier.cjs`),
 * or undefined when the package is not installed. It runs with `node`, because the shims in
 * `node_modules/.bin` differ between package managers (bun on Windows only creates `.exe`).
 */
export async function packageBinScript(
  root: string,
  pkg: string,
  binary: string,
): Promise<string | undefined> {
  const dir = path.join('node_modules', ...pkg.split('/'));
  let manifest: { bin?: string | Record<string, string> };
  try {
    manifest = JSON.parse(await readFile(path.join(root, dir, 'package.json'), 'utf8'));
  } catch {
    return undefined;
  }
  const script = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.[binary];
  return script === undefined ? undefined : path.join(dir, script);
}

/** `generate module <name> [--singular <name>]` (R11, design §8). */
export async function generateCommand(
  args: readonly string[],
  deps: GenerateDeps,
): Promise<number> {
  const { m, io } = deps;

  let parsed: { values: { singular?: string; help?: boolean }; positionals: string[] };
  try {
    parsed = parseArgs({
      args: [...args],
      allowPositionals: true,
      strict: true,
      options: {
        singular: { type: 'string' },
        lang: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    io.stderr(`${(error as Error).message}\n\n${m.generate.usage(deps.bin)}\n`);
    return EXIT_USAGE;
  }
  if (parsed.values.help) {
    io.stdout(`${m.generate.usage(deps.bin)}\n`);
    return EXIT_OK;
  }

  const [kind, name, ...rest] = parsed.positionals;
  if (kind !== 'module' || name === undefined || rest.length > 0) {
    io.stderr(`${m.generate.usage(deps.bin)}\n`);
    return EXIT_USAGE;
  }
  const { singular } = parsed.values;
  const problems = validateModuleName(name, singular);
  if (problems.includes('invalid')) {
    io.stderr(
      `${m.generate.invalidName(singular !== undefined ? `${name}, ${singular}` : name)}\n`,
    );
    return EXIT_USAGE;
  }
  if (problems.includes('reserved')) {
    io.stderr(`${m.generate.reservedName(name)}\n`);
    return EXIT_USAGE;
  }

  const found = await findProject(deps.cwd);
  if (!found.ok) {
    io.stderr(
      `${found.problem === 'not-found' ? m.generate.notInProject(META_FILE) : m.generate.invalidProject(found.file, found.message)}\n`,
    );
    return EXIT_USAGE;
  }
  const { project } = found;
  const names = moduleNames(name, singular);
  const moduleDir = `src/modules/${names.kebab}`;

  let plan: Awaited<ReturnType<typeof planModule>>;
  try {
    plan = await planModule(project, names, { now: deps.now?.() ?? new Date() });
  } catch (error) {
    if (error instanceof ModuleExistsError) {
      io.stderr(`${m.generate.exists(error.paths)}\n`);
      return EXIT_NOT_EMPTY;
    }
    if (error instanceof ModuleFileMissingError) {
      io.stderr(`${m.generate.missingFile(error.file)}\n`);
      return EXIT_GENERATION;
    }
    if (error instanceof AnchorError) {
      io.stderr(`${m.generate.anchorProblem(error.message)}\n`);
      return EXIT_GENERATION;
    }
    throw error;
  }

  try {
    // Existing files are only the ones the module is registered in; new ones were checked.
    await writeFiles(new Map([...plan.created, ...plan.modified]), {
      targetDir: project.root,
      overwrite: true,
    });
  } catch (error) {
    io.stderr(`${m.generate.failed((error as Error).message)}\n`);
    return EXIT_GENERATION;
  }

  const { answers } = project.meta;
  const pm = answers.packageManager;
  const created = [...plan.created.keys()];
  const modified = [...plan.modified.keys()];
  io.stdout(
    [
      m.generate.done(names.kebab, moduleDir),
      '',
      `${m.generate.created}:`,
      ...created.map((file) => `  + ${file}`),
      `${m.generate.modified}:`,
      ...modified.map((file) => `  ~ ${file}`),
      '',
    ].join('\n'),
  );

  // Names change line lengths, so the files are formatted with the project's own tools.
  const tool = formatter(answers.linter);
  const files = [...created, ...modified].filter((file) => !file.endsWith('.prisma'));
  const script = await packageBinScript(project.root, tool.pkg, tool.binary);
  const formatted =
    script !== undefined &&
    (await deps.run('node', [script, ...tool.args, ...files], {
      cwd: project.root,
      stdio: 'ignore',
    })) === 0;
  if (!formatted) {
    const command = `${execPrefix(pm)} ${tool.binary} ${tool.args.join(' ')} ${files.join(' ')}`;
    io.stderr(`${m.generate.formatFailed(command)}\n`);
  }

  if (answers.orm === 'prisma') {
    // The repository uses the model's type, which exists once the client is generated.
    io.stdout(`${m.generate.prismaGenerate}\n`);
    const [command = pm, ...commandArgs] = runCommand(pm, 'db:generate').split(' ');
    const code = await deps.run(command, commandArgs, { cwd: project.root, stdio: 'ignore' });
    if (code !== 0)
      io.stderr(`${m.generate.prismaGenerateFailed(runCommand(pm, 'db:generate'))}\n`);
  }

  const steps: string[] = [];
  const run = (script: string) => runCommand(pm, script);
  switch (answers.orm) {
    case 'prisma':
      steps.push(m.generate.steps.prisma(run('db:migrate')));
      break;
    case 'drizzle':
      steps.push(m.generate.steps.drizzle(run('db:generate'), run('db:migrate')));
      break;
    case 'sequelize':
      steps.push(m.generate.steps.sequelize(run('db:migrate')));
      break;
    case 'none':
      steps.push(m.generate.steps.none(`${moduleDir}/${names.kebab}.repository.ts`));
      break;
    case 'mongoose':
      break;
  }
  steps.push(m.generate.steps.fields(moduleDir));
  io.stdout(`\n${m.generate.nextSteps}:\n${steps.map((step) => `  - ${step}`).join('\n')}\n`);
  return EXIT_OK;
}
