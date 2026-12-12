import type { PackageManager } from '../config/schema.js';
import { marker } from '../engine/anchors.js';
import { frozenInstallCommand, runCommand } from '../pm/commands.js';
import { TOOLS } from '../versions.js';
import {
  type Database,
  databaseOf,
  POSTGRES_PASSWORD,
  POSTGRES_USER,
  TEST_DATABASE,
} from './orm/shared.js';
import type { Ctx, Piece } from './types.js';

/** A GitHub Actions expression: `${{ matrix.node }}`. */
function expression(value: string): string {
  return `\${{ ${value} }}`;
}

/** Steps that make the package manager available, before `actions/setup-node`. */
const SETUP: Record<PackageManager, string[]> = {
  npm: [],
  pnpm: ['- uses: pnpm/action-setup@v6', '  with:', `    version: ${TOOLS.pnpm}`],
  yarn: [],
  bun: ['- uses: oven-sh/setup-bun@v2', '  with:', `    bun-version: ${TOOLS.bun}`],
};

/**
 * `actions/setup-node` with the package manager's cache. Yarn comes from Corepack, which
 * Node.js stopped bundling in version 25, so it is installed after Node.js and not cached.
 */
function setupNode(pm: PackageManager): string[] {
  return [
    '- uses: actions/setup-node@v5',
    '  with:',
    `    node-version: ${expression('matrix.node')}`,
    ...(pm === 'npm' || pm === 'pnpm' ? [`    cache: ${pm}`] : []),
    ...(pm === 'yarn'
      ? [
          `- run: npm install --global corepack@latest && corepack enable && corepack install --global yarn@${TOOLS.yarn}`,
        ]
      : []),
  ];
}

/** A database for integration tests, named like the one the tests' environment uses. */
function services(database: Database): string[] {
  const service =
    database === 'postgres'
      ? [
          'postgres:',
          `  image: ${TOOLS.postgresImage}`,
          '  env:',
          `    POSTGRES_USER: ${POSTGRES_USER}`,
          `    POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}`,
          `    POSTGRES_DB: ${TEST_DATABASE}`,
          '  ports:',
          '    - 5432:5432',
          '  options: >-',
          `    --health-cmd "pg_isready -U ${POSTGRES_USER}"`,
        ]
      : [
          'mongo:',
          `  image: ${TOOLS.mongoImage}`,
          '  ports:',
          '    - 27017:27017',
          '  options: >-',
          `    --health-cmd "mongosh --quiet --eval 'db.runCommand({ ping: 1 })'"`,
        ];
  return [
    'services:',
    ...[
      ...service,
      '    --health-interval 5s',
      '    --health-timeout 5s',
      '    --health-retries 10',
    ].map((line) => `  ${line}`),
  ];
}

const indent = (spaces: number, lines: readonly string[]) =>
  lines.map((line) => (line === '' ? '' : ' '.repeat(spaces) + line));

/** GitHub Actions: install, typecheck, lint, test and build on every LTS (R9.2). */
export function ciWorkflow(ctx: Ctx): string {
  const pm = ctx.answers.packageManager;
  const database = databaseOf(ctx.answers.orm);
  const run = (script: string) => `- run: ${runCommand(pm, script)}`;

  return [
    'name: CI',
    '',
    'on:',
    '  push:',
    '    branches: [main]',
    '  pull_request:',
    '',
    'concurrency:',
    `  group: ci-${expression('github.ref')}`,
    '  cancel-in-progress: true',
    '',
    'permissions:',
    '  contents: read',
    '',
    'jobs:',
    '  check:',
    `    name: Node ${expression('matrix.node')}`,
    '    runs-on: ubuntu-latest',
    '    strategy:',
    '      fail-fast: false',
    '      matrix:',
    `        node: [${TOOLS.ciNode.join(', ')}]`,
    ...indent(4, database ? services(database) : []),
    '    steps:',
    ...indent(6, [
      '- uses: actions/checkout@v5',
      '',
      ...(SETUP[pm].length > 0 ? [...SETUP[pm], ''] : []),
      ...setupNode(pm),
      '',
      `- run: ${frozenInstallCommand(pm)}`,
      `# ${marker('ci-steps')}`,
      run('typecheck'),
      run('lint'),
      run('test'),
      run('build'),
    ]),
    '',
  ].join('\n');
}

/** Continuous integration with GitHub Actions (R9.2). */
export const ciPiece: Piece = {
  id: 'ci',
  appliesWhen: (answers) => answers.ci,
  files: (ctx) => ({ '.github/workflows/ci.yml': ciWorkflow(ctx) }),
  agentsDoc: (ctx) =>
    [
      '## Continuous integration',
      '',
      `- \`.github/workflows/ci.yml\` runs install, typecheck, lint, test and build on Node.js ${TOOLS.ciNode.join(', ')} for every push to \`main\` and every pull request.`,
      ...(databaseOf(ctx.answers.orm)
        ? [
            '- The workflow starts a database service that matches `testEnv` in `src/test/app.ts`, so integration tests can connect to it.',
          ]
        : []),
      '- Keep it green: run the same commands locally before pushing.',
    ].join('\n'),
};
