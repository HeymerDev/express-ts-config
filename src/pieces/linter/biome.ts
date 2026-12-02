import { deps } from '../../versions.js';
import { pieceFiles } from '../template-files.js';
import type { Piece } from '../types.js';

/** Biome: linter and formatter in one tool (R9.1). */
export const biomePiece: Piece = {
  id: 'biome',
  appliesWhen: (answers) => answers.linter === 'biome',
  files: pieceFiles('biome'),
  packageJson: () => ({
    devDependencies: deps('@biomejs/biome'),
    scripts: {
      lint: 'biome check .',
      format: 'biome check --write .',
    },
  }),
  agentsDoc: ({ vars }) =>
    [
      '## Linting and formatting',
      '',
      `- \`${vars.run} lint\` checks linting, formatting and import order with Biome. Run it before considering a change done.`,
      `- \`${vars.run} format\` applies the formatting and the safe fixes.`,
      '- Configuration: `biome.json`.',
      '- Do not disable rules inline unless there is no other way; explain why in a comment if you do.',
    ].join('\n'),
};
