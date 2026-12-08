import type { Answers } from '../config/schema.js';
import type { AnchorInsert } from '../engine/anchors.js';
import type { EnvVar, PackageJsonPatch } from '../engine/plan.js';

/** Data every piece receives (design §5.2). */
export interface Ctx {
  answers: Answers;
  /** Variables available to templates as `{{name}}`. */
  vars: Record<string, string>;
}

/** A change to a file already in the plan that has no anchor, such as `tsconfig.json`. */
export interface FileEdit {
  file: string;
  update: (content: string) => string;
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
  /** Edits applied after the anchors. Prefer anchors when the file has one. */
  edits?(ctx: Ctx): FileEdit[];
  /** `package.json` scripts to run after installing dependencies (design §5.7). */
  afterInstall?(ctx: Ctx): string[];
  /** Commands for the "next steps" message, shown before starting the dev server (R1.6). */
  nextSteps?(ctx: Ctx): string[];
  /** Section appended to the generated AGENTS.md (R13). */
  agentsDoc?(ctx: Ctx): string;
}
