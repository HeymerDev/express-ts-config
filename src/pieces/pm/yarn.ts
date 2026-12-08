import { pieceFiles } from '../template-files.js';
import type { Piece } from '../types.js';

/** `.yarnrc.yml` so Yarn installs into node_modules instead of using Plug'n'Play. */
export const yarnPiece: Piece = {
  id: 'yarn',
  appliesWhen: (answers) => answers.packageManager === 'yarn',
  files: pieceFiles('yarn'),
};
