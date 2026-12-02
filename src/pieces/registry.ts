import type { Answers } from '../config/schema.js';
import { biomePiece } from './linter/biome.js';
import { eslintPrettierPiece } from './linter/eslint-prettier.js';
import type { Piece } from './types.js';

/** Every optional piece, in the order they are applied after the base. */
export const PIECES: readonly Piece[] = [eslintPrettierPiece, biomePiece];

export function piecesFor(answers: Answers, pieces: readonly Piece[] = PIECES): Piece[] {
  return pieces.filter((piece) => piece.appliesWhen(answers));
}
