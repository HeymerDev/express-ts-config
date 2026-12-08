import { deps } from '../../versions.js';
import { allowBuilds } from '../pm/pnpm.js';
import { pieceFiles } from '../template-files.js';
import type { Piece } from '../types.js';
import { databaseAnchors, databaseDocLines, databaseEnv, postgresUrls } from './shared.js';

/** Prisma with PostgreSQL through the `pg` driver adapter (R7, design §6.4). */
export const prismaPiece: Piece = {
  id: 'prisma',
  appliesWhen: (answers) => answers.orm === 'prisma',
  files: pieceFiles('prisma'),
  packageJson: () => ({
    dependencies: deps('@prisma/adapter-pg', '@prisma/client'),
    devDependencies: deps('prisma'),
    scripts: {
      'db:generate': 'prisma generate',
      'db:migrate': 'prisma migrate dev',
      'db:deploy': 'prisma migrate deploy',
      'db:studio': 'prisma studio',
    },
  }),
  env: (ctx) => databaseEnv(postgresUrls(ctx)),
  anchors: (ctx) => [
    ...databaseAnchors(postgresUrls(ctx)),
    // The engines Prisma Migrate uses are downloaded by an install script.
    ...allowBuilds(ctx, ['@prisma/engines', 'prisma']),
    // The generated client is rebuilt from the schema, so it is not committed.
    { file: '.gitignore', anchor: 'gitignore', content: '# Prisma client\nsrc/generated/\n' },
    ...(ctx.answers.linter === 'eslint-prettier'
      ? [{ file: 'eslint.config.js', anchor: 'eslint-ignores', content: "'src/generated/'," }]
      : []),
    // The image and CI generate the client before compiling, like a fresh clone must.
    ...(ctx.answers.docker
      ? [
          {
            file: 'Dockerfile',
            anchor: 'docker-build',
            content: `RUN ${ctx.vars.run} db:generate`,
          },
          { file: '.dockerignore', anchor: 'dockerignore', content: 'src/generated' },
        ]
      : []),
    ...(ctx.answers.ci
      ? [
          {
            file: '.github/workflows/ci.yml',
            anchor: 'ci-steps',
            content: `- run: ${ctx.vars.run} db:generate`,
          },
        ]
      : []),
  ],
  afterInstall: () => ['db:generate'],
  agentsDoc: ({ vars }) =>
    [
      '## Database (Prisma + PostgreSQL)',
      '',
      ...databaseDocLines(),
      '- Models live in `prisma/schema.prisma`. Use `db()` from `src/db/client.ts` to get the client.',
      `- \`${vars.run} db:migrate\`: create and apply a migration after changing the schema (development).`,
      `- \`${vars.run} db:deploy\`: apply pending migrations (production).`,
      `- \`${vars.run} db:generate\`: regenerate the client in \`src/generated/prisma/\` (not committed). Run it after cloning and after every \`db:migrate\`: Prisma 7 does not regenerate it by itself.`,
      `- \`${vars.run} db:studio\`: browse the data.`,
    ].join('\n'),
};
