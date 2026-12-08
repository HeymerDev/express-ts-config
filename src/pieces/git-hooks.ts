import { execPrefix } from '../pm/commands.js';
import { deps } from '../versions.js';
import { allowBuilds } from './pm/pnpm.js';
import type { Ctx, Piece } from './types.js';

/**
 * Pre-commit hook that checks only the staged files with the chosen linter (R9.3).
 * It checks and does not fix: fixing would also stage the parts of a file that were
 * left out of the commit on purpose.
 */
export function lefthookConfig(ctx: Ctx): string {
  const exec = execPrefix(ctx.answers.packageManager);
  const jobs =
    ctx.answers.linter === 'biome'
      ? [
          '    - name: biome',
          `      run: ${exec} biome check --no-errors-on-unmatched --files-ignore-unknown=true {staged_files}`,
        ]
      : [
          '    - name: eslint',
          "      glob: '*.{js,ts}'",
          `      run: ${exec} eslint --no-warn-ignored {staged_files}`,
          '    - name: prettier',
          `      run: ${exec} prettier --check --ignore-unknown {staged_files}`,
        ];

  return [
    '# Git hooks: https://lefthook.dev',
    '# Installed with the dependencies. Skip them once with: git commit --no-verify',
    'pre-commit:',
    '  jobs:',
    ...jobs,
    '',
  ].join('\n');
}

/** Lefthook: one dependency, works on Windows and needs no lint-staged (design §6.5). */
export const gitHooksPiece: Piece = {
  id: 'git-hooks',
  appliesWhen: (answers) => answers.gitHooks,
  files: (ctx) => ({ 'lefthook.yml': lefthookConfig(ctx) }),
  packageJson: () => ({ devDependencies: deps('lefthook') }),
  // Lefthook installs the hooks from its own install script.
  anchors: (ctx) => allowBuilds(ctx, ['lefthook']),
  agentsDoc: ({ answers, vars }) =>
    [
      '## Git hooks',
      '',
      `- Before each commit, Lefthook checks the staged files with the linter (\`lefthook.yml\`). If it fails, fix the problems (\`${vars.run} format\` fixes the formatting) and commit again.`,
      `- The hooks are installed with the dependencies. If they are missing, run \`${execPrefix(answers.packageManager)} lefthook install\`.`,
      '- Do not skip them with `--no-verify` to get a change in.',
    ].join('\n'),
};
