import type { AnchorInsert } from '../../engine/anchors.js';
import { pieceFiles } from '../template-files.js';
import type { Ctx, Piece } from '../types.js';

/**
 * `pnpm-workspace.yaml` with the dependencies allowed to run install scripts: pnpm 11
 * fails the install when a dependency with scripts is not listed there.
 */
export const pnpmPiece: Piece = {
  id: 'pnpm',
  appliesWhen: (answers) => answers.packageManager === 'pnpm',
  files: pieceFiles('pnpm'),
};

/**
 * Allows `packages` to run install scripts with pnpm, or with `allow: false` blocks them
 * without failing the install. Other package managers need nothing.
 */
export function allowBuilds(ctx: Ctx, packages: readonly string[], allow = true): AnchorInsert[] {
  if (ctx.answers.packageManager !== 'pnpm') return [];
  return [
    {
      file: 'pnpm-workspace.yaml',
      anchor: 'allow-builds',
      content: packages
        .map((name) => `${/^[\w-]+$/.test(name) ? name : `'${name}'`}: ${allow}`)
        .join('\n'),
    },
  ];
}
