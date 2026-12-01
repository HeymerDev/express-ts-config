import { describe, expect, it } from 'vitest';
import type { Answers } from '../../../src/config/schema.js';
import { applyPiece } from '../../../src/engine/apply.js';
import { materializePlan } from '../../../src/engine/materialize.js';
import { Plan, PlanConflictError } from '../../../src/engine/plan.js';
import { piecesFor } from '../../../src/pieces/registry.js';
import type { Ctx, Piece } from '../../../src/pieces/types.js';

const answers: Answers = {
  projectName: 'my-api',
  orm: 'prisma',
  linter: 'biome',
  docker: true,
  ci: false,
  gitHooks: false,
  openapi: false,
  git: false,
  install: false,
  packageManager: 'pnpm',
};
const ctx: Ctx = { answers, vars: { projectName: 'my-api' } };

function basePlan(): Plan {
  const plan = new Plan();
  plan.addFile('package.json', JSON.stringify({ name: 'my-api', scripts: { dev: 'tsx' } }));
  plan.addFile(
    'src/config/env.ts',
    'export const env = {\n  // express-ts-config:env-schema\n};\n',
  );
  plan.addEnv({ name: 'PORT', example: '3000' });
  return plan;
}

const ormPiece: Piece = {
  id: 'orm-test',
  appliesWhen: (a) => a.orm !== 'none',
  files: () => ({ 'src/db/client.ts': 'export const db = {};\n' }),
  packageJson: () => ({ dependencies: { pg: '^8.0.0' }, scripts: { 'db:migrate': 'migrate' } }),
  env: () => [{ name: 'DATABASE_URL', example: 'postgres://localhost/db' }],
  anchors: () => [
    { file: 'src/config/env.ts', anchor: 'env-schema', content: 'DATABASE_URL: z.string(),' },
  ],
};

describe('applyPiece + materializePlan', () => {
  it('applies files, package.json, env and anchors of a piece', async () => {
    const plan = basePlan();
    await applyPiece(plan, ormPiece, ctx);

    const files = materializePlan(plan);

    expect([...files.keys()]).toEqual([
      '.env.example',
      'package.json',
      'src/config/env.ts',
      'src/db/client.ts',
    ]);
    expect(JSON.parse(files.get('package.json') ?? '')).toEqual({
      name: 'my-api',
      scripts: { dev: 'tsx', 'db:migrate': 'migrate' },
      dependencies: { pg: '^8.0.0' },
    });
    expect(files.get('src/config/env.ts')).toContain(
      '  DATABASE_URL: z.string(),\n  // express-ts-config:env-schema',
    );
    expect(files.get('.env.example')).toBe('PORT=3000\n\nDATABASE_URL=postgres://localhost/db\n');
  });

  it('fails when patches exist but there is no package.json', () => {
    const plan = new Plan();
    plan.addPackageJson({ scripts: { a: 'a' } });

    expect(() => materializePlan(plan)).toThrow(PlanConflictError);
  });

  it('fails when .env.example is added as a file and also generated', () => {
    const plan = new Plan();
    plan.addFile('.env.example', 'X=1\n');
    plan.addEnv({ name: 'PORT', example: '3000' });

    expect(() => materializePlan(plan)).toThrow(PlanConflictError);
  });
});

describe('piecesFor', () => {
  it('keeps only the pieces that apply, in order', () => {
    const always: Piece = { id: 'always', appliesWhen: () => true };
    const never: Piece = { id: 'never', appliesWhen: () => false };

    expect(piecesFor(answers, [always, never, ormPiece]).map((p) => p.id)).toEqual([
      'always',
      'orm-test',
    ]);
  });
});
