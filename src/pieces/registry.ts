import type { Answers } from '../config/schema.js';
import type { Piece } from './types.js';

/** Every piece, in the order they are applied. Pieces are added in tasks 5–8. */
export const PIECES: readonly Piece[] = [];

export function piecesFor(answers: Answers, pieces: readonly Piece[] = PIECES): Piece[] {
  return pieces.filter((piece) => piece.appliesWhen(answers));
}
