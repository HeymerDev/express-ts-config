import type { Answers } from '../config/schema.js';
import { ciPiece } from './ci.js';
import { dockerPiece } from './docker.js';
import { gitHooksPiece } from './git-hooks.js';
import { biomePiece } from './linter/biome.js';
import { eslintPrettierPiece } from './linter/eslint-prettier.js';
import { openapiPiece } from './openapi.js';
import { drizzlePiece } from './orm/drizzle.js';
import { mongoosePiece } from './orm/mongoose.js';
import { prismaPiece } from './orm/prisma.js';
import { sequelizePiece } from './orm/sequelize.js';
import { pnpmPiece } from './pm/pnpm.js';
import { yarnPiece } from './pm/yarn.js';
import type { Piece } from './types.js';

/**
 * Every optional piece, in the order they are applied after the base.
 * Tooling goes first, because the ORM pieces insert into its files.
 */
export const PIECES: readonly Piece[] = [
  pnpmPiece,
  yarnPiece,
  eslintPrettierPiece,
  biomePiece,
  dockerPiece,
  ciPiece,
  gitHooksPiece,
  openapiPiece,
  prismaPiece,
  drizzlePiece,
  sequelizePiece,
  mongoosePiece,
];

export function piecesFor(answers: Answers, pieces: readonly Piece[] = PIECES): Piece[] {
  return pieces.filter((piece) => piece.appliesWhen(answers));
}
