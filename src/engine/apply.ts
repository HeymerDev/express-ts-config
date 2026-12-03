import type { Ctx, Piece } from '../pieces/types.js';
import { applyAnchors } from './anchors.js';
import type { Plan } from './plan.js';

/**
 * Adds a piece to the plan: its files first, then package.json, env, anchors and edits,
 * so anchors and edits can target files the same piece creates.
 */
export async function applyPiece(plan: Plan, piece: Piece, ctx: Ctx): Promise<void> {
  const files = (await piece.files?.(ctx)) ?? {};
  for (const [filePath, content] of Object.entries(files)) {
    plan.addFile(filePath, content);
  }

  const patch = piece.packageJson?.(ctx);
  if (patch) plan.addPackageJson(patch);

  for (const variable of piece.env?.(ctx) ?? []) plan.addEnv(variable);

  applyAnchors(plan, piece.anchors?.(ctx) ?? []);

  for (const edit of piece.edits?.(ctx) ?? []) {
    plan.updateFile(edit.file, edit.update);
  }
}
