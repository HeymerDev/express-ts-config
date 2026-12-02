import { deps } from '../../versions.js';
import { pieceFiles } from '../template-files.js';
import type { Piece } from '../types.js';

/** ESLint (typescript-eslint, type-aware) for code quality and Prettier for formatting (R9.1). */
export const eslintPrettierPiece: Piece = {
  id: 'eslint-prettier',
  appliesWhen: (answers) => answers.linter === 'eslint-prettier',
  files: pieceFiles('eslint-prettier'),
  packageJson: () => ({
    devDependencies: deps(
      '@eslint/js',
      'eslint',
      'eslint-config-prettier',
      'globals',
      'prettier',
      'typescript-eslint',
    ),
    scripts: {
      lint: 'eslint . && prettier --check .',
      format: 'prettier --write .',
    },
  }),
  agentsDoc: ({ vars }) =>
    [
      '## Linting and formatting',
      '',
      `- \`${vars.run} lint\` checks the code with ESLint (typescript-eslint with type-aware rules) and the formatting with Prettier. Run it before considering a change done.`,
      `- \`${vars.run} format\` formats every file with Prettier.`,
      '- Configuration: `eslint.config.js`, `.prettierrc` and `.prettierignore`.',
      '- Do not disable rules inline unless there is no other way; explain why in a comment if you do.',
    ].join('\n'),
};
