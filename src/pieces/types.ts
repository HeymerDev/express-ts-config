import type { Answers } from '../config/schema.js';
import type { AnchorInsert } from '../engine/anchors.js';
import type { EnvVar, PackageJsonPatch } from '../engine/plan.js';

/** Data every piece receives (design §5.2). */
export interface Ctx {
  answers: Answers;
  /** Variables available to templates as `{{name}}`. */
  vars: Record<string, string>;
}

/** An optional part of the generated project: ORM, linter, Docker, CI... (design §5.2). */
export interface Piece {
  id: string;
  appliesWhen(answers: Answers): boolean;
  /** Files to create, as path → content. */
  files?(ctx: Ctx): Record<string, string> | Promise<Record<string, string>>;
  packageJson?(ctx: Ctx): PackageJsonPatch;
  env?(ctx: Ctx): EnvVar[];
  anchors?(ctx: Ctx): AnchorInsert[];
  /** Section appended to the generated AGENTS.md (R13). */
  agentsDoc?(ctx: Ctx): string;
}
