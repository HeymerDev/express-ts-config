import pkg from '../package.json' with { type: 'json' };
import { CLI_ID } from './brand.js';
import type { Answers } from './config/schema.js';
import { insertAtAnchor } from './engine/anchors.js';
import { applyPiece } from './engine/apply.js';
import { materializePlan } from './engine/materialize.js';
import { type EnvVar, Plan } from './engine/plan.js';
import { basePiece } from './pieces/base.js';
import { PIECES, piecesFor } from './pieces/registry.js';
import type { Ctx, Piece } from './pieces/types.js';
import { runPrefix } from './pm/commands.js';
import { META_FILE, projectMeta, stringifyMeta } from './project/meta.js';

/** Name of the CLI's binary, used by the `g` script. */
const CLI_BIN = Object.keys(pkg.bin)[0] ?? pkg.name;

/**
 * Only for the CLI's own E2E tests: the CLI is not published yet, so they point the
 * devDependency to a local tarball (`file:...`).
 */
export const CLI_SPEC_ENV = 'EXPRESS_TS_CONFIG_CLI_SPEC';

export interface GeneratedProject {
  files: Map<string, string>;
  /** Variables used to create `.env` after writing. */
  env: EnvVar[];
  /** `package.json` scripts to run after installing dependencies, in order. */
  afterInstall: string[];
  /** Extra commands for the next steps, shown before starting the dev server. */
  nextSteps: string[];
}

export function templateVars(answers: Answers): Record<string, string> {
  return {
    projectName: answers.projectName,
    packageManager: answers.packageManager,
    run: runPrefix(answers.packageManager),
    cliId: CLI_ID,
  };
}

/**
 * Builds the whole project in memory: base, then each piece that applies, then the
 * AGENTS.md sections and the metadata file (design §5).
 */
export async function generateProject(
  answers: Answers,
  options: {
    cliVersion: string;
    /** Version range of the CLI devDependency. Defaults to the exact `cliVersion` (D2). */
    cliSpec?: string;
    pieces?: readonly Piece[];
  },
): Promise<GeneratedProject> {
  const ctx: Ctx = { answers, vars: templateVars(answers) };
  const plan = new Plan();
  const pieces = [basePiece, ...piecesFor(answers, options.pieces ?? PIECES)];

  for (const piece of pieces) {
    await applyPiece(plan, piece, ctx);
  }

  const sections = pieces.flatMap((piece) => {
    const doc = piece.agentsDoc?.(ctx)?.trim();
    return doc ? [doc] : [];
  });
  if (sections.length > 0) {
    plan.updateFile('AGENTS.md', (content) =>
      // The trailing blank line keeps the marker separated, as Markdown formatters expect.
      insertAtAnchor(content, 'agents-sections', `${sections.join('\n\n')}\n\n`, 'AGENTS.md'),
    );
  }

  // The CLI that created the project generates its modules, so templates match (D2).
  plan.addPackageJson({
    devDependencies: { [pkg.name]: options.cliSpec ?? options.cliVersion },
    scripts: { g: `${CLI_BIN} generate` },
  });

  plan.addFile(META_FILE, stringifyMeta(projectMeta(answers, options.cliVersion)));

  return {
    files: materializePlan(plan),
    env: plan.env(),
    afterInstall: pieces.flatMap((piece) => piece.afterInstall?.(ctx) ?? []),
    nextSteps: pieces.flatMap((piece) => piece.nextSteps?.(ctx) ?? []),
  };
}
