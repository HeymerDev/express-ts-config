import { editJson } from '../../engine/json.js';
import { deps } from '../../versions.js';
import { pieceFiles } from '../template-files.js';
import type { Piece } from '../types.js';
import { databaseAnchors, databaseDocLines, databaseEnv, postgresUrls } from './shared.js';

/**
 * Sequelize 6 with `sequelize-typescript` and PostgreSQL, migrations with umzug
 * (R7, R7.5, design §6.4).
 */
export const sequelizePiece: Piece = {
  id: 'sequelize',
  appliesWhen: (answers) => answers.orm === 'sequelize',
  files: pieceFiles('sequelize'),
  packageJson: () => ({
    dependencies: deps(
      'pg',
      'pg-hstore',
      'reflect-metadata',
      'sequelize',
      'sequelize-typescript',
      'umzug',
    ),
    scripts: {
      'db:migrate': 'tsx src/db/migrate.ts up',
      'db:migrate:undo': 'tsx src/db/migrate.ts down',
    },
  }),
  env: (ctx) => databaseEnv(postgresUrls(ctx)),
  anchors: (ctx) => databaseAnchors(postgresUrls(ctx)),
  edits: () => [
    {
      // Only this piece uses decorators (R7.5).
      file: 'tsconfig.json',
      update: (content) =>
        editJson(content, (tsconfig) => {
          const options = tsconfig.compilerOptions as Record<string, unknown>;
          options.experimentalDecorators = true;
        }),
    },
  ],
  agentsDoc: ({ vars }) =>
    [
      '## Database (Sequelize + PostgreSQL)',
      '',
      ...databaseDocLines(),
      '- Models are classes with `sequelize-typescript` decorators in `src/db/models/`. Register each one in `src/db/models/index.ts`.',
      '- Always give the column type: `@Column(DataType.STRING)`, never a bare `@Column`. The dev server does not emit decorator metadata, so the type cannot be inferred.',
      '- Migrations live in `src/db/migrations/` and export `up` and `down` (see `Migration` in `src/db/migrate.ts`).',
      `- \`${vars.run} db:migrate\`: apply pending migrations. \`${vars.run} db:migrate:undo\`: revert the last one.`,
    ].join('\n'),
};
