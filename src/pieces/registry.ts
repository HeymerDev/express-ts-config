import type { Answers } from '../config/schema.js';
import { biomePiece } from './linter/biome.js';
import { eslintPrettierPiece } from './linter/eslint-prettier.js';
import { drizzlePiece } from './orm/drizzle.js';
import { mongoosePiece } from './orm/mongoose.js';
import { prismaPiece } from './orm/prisma.js';
import { sequelizePiece } from './orm/sequelize.js';
import { pnpmPiece } from './pm/pnpm.js';
import type { Piece } from './types.js';

/**
 * Every optional piece, in the order they are applied after the base.
 * Tooling goes first, because ORM pieces may insert into its config files.
 */
export const PIECES: readonly Piece[] = [
  pnpmPiece,
  eslintPrettierPiece,
  biomePiece,
  prismaPiece,
  drizzlePiece,
  sequelizePiece,
  mongoosePiece,
];

export function piecesFor(answers: Answers, pieces: readonly Piece[] = PIECES): Piece[] {
  return pieces.filter((piece) => piece.appliesWhen(answers));
}
