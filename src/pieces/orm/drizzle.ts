import { editJson } from '../../engine/json.js';
import { deps } from '../../versions.js';
import { pieceFiles } from '../template-files.js';
import type { Piece } from '../types.js';
import { databaseAnchors, databaseDocLines, databaseEnv, postgresUrls } from './shared.js';

/** Drizzle with PostgreSQL through `pg` (R7, design §6.4). */
export const drizzlePiece: Piece = {
  id: 'drizzle',
  appliesWhen: (answers) => answers.orm === 'drizzle',
  files: pieceFiles('drizzle'),
  packageJson: () => ({
    dependencies: deps('drizzle-orm', 'pg'),
    devDependencies: deps('@types/pg', 'drizzle-kit'),
    scripts: {
      'db:generate': 'drizzle-kit generate',
      'db:migrate': 'drizzle-kit migrate',
      'db:studio': 'drizzle-kit studio',
    },
  }),
  env: (ctx) => databaseEnv(postgresUrls(ctx)),
  anchors: (ctx) => databaseAnchors(postgresUrls(ctx)),
  // drizzle-kit rewrites drizzle/meta/*.json in its own format on every `db:generate`,
  // so the migrations stay out of the formatter. They are committed, unlike gitignored output.
  edits: (ctx) =>
    ctx.answers.linter === 'biome'
      ? [
          {
            file: 'biome.json',
            update: (content) =>
              editJson(content, (biome) => {
                const files = biome.files as { includes: string[] };
                files.includes.push('!**/drizzle');
              }),
          },
        ]
      : [
          {
            file: '.prettierignore',
            update: (content) =>
              `${content.trimEnd()}\n# Migrations written by drizzle-kit\ndrizzle/\n`,
          },
        ],
  agentsDoc: ({ vars }) =>
    [
      '## Database (Drizzle + PostgreSQL)',
      '',
      ...databaseDocLines(),
      '- Tables live in `src/db/schema.ts`. Use `db()` from `src/db/client.ts` to get the client.',
      `- \`${vars.run} db:generate\`: create a migration in \`drizzle/\` after changing the schema.`,
      `- \`${vars.run} db:migrate\`: apply pending migrations.`,
      `- \`${vars.run} db:studio\`: browse the data.`,
    ].join('\n'),
};
