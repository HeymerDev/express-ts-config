import { deps } from '../../versions.js';
import { pieceFiles } from '../template-files.js';
import type { Piece } from '../types.js';
import { databaseAnchors, databaseDocLines, databaseEnv, mongoUrls } from './shared.js';

/** Mongoose with MongoDB (R7, design §6.4). No migrations. */
export const mongoosePiece: Piece = {
  id: 'mongoose',
  appliesWhen: (answers) => answers.orm === 'mongoose',
  files: pieceFiles('mongoose'),
  packageJson: () => ({ dependencies: deps('mongoose') }),
  env: (ctx) => databaseEnv(mongoUrls(ctx)),
  anchors: (ctx) => databaseAnchors(mongoUrls(ctx)),
  agentsDoc: () =>
    [
      '## Database (Mongoose + MongoDB)',
      '',
      ...databaseDocLines(),
      '- Define each model with `mongoose.model()` next to the repository that uses it.',
      '- MongoDB has no migrations: schema changes are handled in code.',
    ].join('\n'),
};
