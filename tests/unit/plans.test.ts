import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { type Answers, LINTERS, ORMS } from '../../src/config/schema.js';
import { generateProject } from '../../src/generate.js';

/**
 * Task 11.1 (design §12): the plan of all 160 combinations of the MVP
 * (5 ORMs × 2 linters × docker, ci, gitHooks, openapi).
 *
 * Each file of the projects gets its own snapshot with every distinct content it can have,
 * and the combinations that produce it. A template change shows up only in the snapshot
 * of that file. Update them with `pnpm test -u` and review the diff.
 */

const SNAPSHOTS = path.join(import.meta.dirname, '__snapshots__', 'plans');

const DIMENSIONS = {
  orm: ORMS,
  linter: LINTERS,
  docker: [false, true],
  ci: [false, true],
  gitHooks: [false, true],
  openapi: [false, true],
} as const;

type Dimension = keyof typeof DIMENSIONS;
type Combination = Pick<Answers, Dimension>;

const KEYS = Object.keys(DIMENSIONS) as Dimension[];

function combinations(): Combination[] {
  let result: Record<string, unknown>[] = [{}];
  for (const key of KEYS) {
    result = result.flatMap((partial) =>
      DIMENSIONS[key].map((value: unknown) => ({ ...partial, [key]: value })),
    );
  }
  return result as Combination[];
}

const ALL = combinations();

const label = (c: Combination) => KEYS.map((key) => `${key}=${String(c[key])}`).join(' ');

/**
 * Describes a set of combinations: "every combination", a product of values such as
 * "orm=prisma|drizzle openapi=true", or the list of combinations when it is not a product.
 */
function describeSet(set: readonly Combination[]): string {
  if (set.length === ALL.length) return 'every combination';
  const values = KEYS.map(
    (key) => [key, [...new Set(set.map((c) => c[key]))]] as [Dimension, unknown[]],
  );
  const product = values.reduce((size, [, vals]) => size * vals.length, 1);
  if (product === set.length) {
    return values
      .filter(([key, vals]) => vals.length < DIMENSIONS[key].length)
      .map(([key, vals]) => `${key}=${vals.map(String).join('|')}`)
      .join(' ');
  }
  return set.map(label).join('\n  ');
}

interface Variant {
  content: string;
  combinations: Combination[];
}

/** Every file of every plan, grouped by path and then by content. */
async function collectVariants(): Promise<Map<string, Variant[]>> {
  const byPath = new Map<string, Variant[]>();
  const add = (file: string, content: string, combination: Combination) => {
    const variants = byPath.get(file) ?? [];
    const same = variants.find((variant) => variant.content === content);
    if (same) same.combinations.push(combination);
    else variants.push({ content, combinations: [combination] });
    byPath.set(file, variants);
  };

  for (const combination of ALL) {
    const answers: Answers = {
      ...combination,
      projectName: 'my-api',
      git: true,
      install: true,
      packageManager: 'pnpm',
    };
    // A fixed version, so releases do not change every snapshot.
    const project = await generateProject(answers, { cliVersion: '1.0.0' });
    for (const [file, content] of project.files) {
      if (file === 'AGENTS.md') {
        for (const [part, text] of agentsParts(content)) add(part, text, combination);
      } else {
        add(file, content, combination);
      }
    }
    // What the plan does besides the files.
    const steps = {
      env: project.env,
      afterInstall: project.afterInstall,
      nextSteps: project.nextSteps,
    };
    add('(plan steps)', `${JSON.stringify(steps, null, 2)}\n`, combination);
  }
  return new Map([...byPath].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

/**
 * AGENTS.md joins one section per piece, so it is split by `## ` heading: each section is
 * snapshotted on its own, plus the order of the headings.
 */
function agentsParts(content: string): [string, string][] {
  const parts: [string, string][] = [];
  const headings: string[] = [];
  let name = 'AGENTS.md > (top)';
  let lines: string[] = [];
  const flush = () => {
    if (lines.length > 0) parts.push([name, `${lines.join('\n').replace(/\n+$/, '')}\n`]);
  };
  for (const line of content.split('\n')) {
    if (line.startsWith('## ')) {
      flush();
      headings.push(line);
      name = `AGENTS.md > ${line.slice(3)}`;
      lines = [];
    }
    lines.push(line);
  }
  flush();
  parts.push(['AGENTS.md > (sections)', `${headings.join('\n')}\n`]);
  return parts;
}

const snapshotName = (file: string) =>
  `${file
    .replace(/^\./, '_')
    .replaceAll('/', '__')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-+$/, '')}.txt`;

function renderFile(file: string, variants: readonly Variant[]): string {
  const fence = '`'.repeat(4);
  return [
    `# ${file}`,
    '',
    `${variants.length} variant(s)`,
    ...variants.flatMap((variant, index) => [
      '',
      `## Variant ${index + 1} (${variant.combinations.length} of ${ALL.length})`,
      '',
      `When: ${describeSet(variant.combinations)}`,
      '',
      fence,
      variant.content.replace(/\n$/, ''),
      fence,
    ]),
    '',
  ].join('\n');
}

function renderIndex(byPath: ReadonlyMap<string, Variant[]>): string {
  return [
    `# Plans of the ${ALL.length} combinations`,
    '',
    ...[...byPath].map(([file, variants]) => {
      const present = variants.flatMap((variant) => variant.combinations);
      return `${file}: ${variants.length} variant(s), in ${describeSet(present)}`;
    }),
    '',
  ].join('\n');
}

describe('plans of every combination (design §12)', async () => {
  const byPath = await collectVariants();

  it('covers the 160 combinations of the MVP', () => {
    expect(ALL).toHaveLength(160);
    expect(new Set(ALL.map(label)).size).toBe(160);
  });

  it('lists every file and where it appears', async () => {
    await expect(renderIndex(byPath)).toMatchFileSnapshot(path.join(SNAPSHOTS, 'index.txt'));
  });

  it.each([...byPath.keys()])('%s', async (file) => {
    const variants = byPath.get(file) ?? [];
    await expect(renderFile(file, variants)).toMatchFileSnapshot(
      path.join(SNAPSHOTS, snapshotName(file)),
    );
  });

  it('has no snapshot of a file that is no longer generated', async () => {
    const expected = new Set(['index.txt', ...[...byPath.keys()].map(snapshotName)]);
    const existing = await readdir(SNAPSHOTS).catch(() => []);
    const stale = existing.filter((name) => !expected.has(name));
    expect(stale, `Delete these files from ${SNAPSHOTS}`).toEqual([]);
  });
});
