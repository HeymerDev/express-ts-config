import { marker } from '../engine/anchors.js';
import { frozenInstallCommand, LOCKFILES, productionInstallCommand } from '../pm/commands.js';
import { TOOLS } from '../versions.js';
import {
  type Database,
  databaseName,
  databaseOf,
  POSTGRES_PASSWORD,
  POSTGRES_USER,
} from './orm/shared.js';
import type { Ctx, Piece } from './types.js';

/** The Node.js image tag, taken from the `NODE_VERSION` build argument. */
const NODE_VERSION = `\${NODE_VERSION}-slim`;

/** Files the install step needs, besides package.json. */
const INSTALL_FILES = {
  npm: [LOCKFILES.npm],
  pnpm: [LOCKFILES.pnpm, 'pnpm-workspace.yaml'],
  yarn: [LOCKFILES.yarn, '.yarnrc.yml'],
  bun: [LOCKFILES.bun],
} as const;

/** Lines that install the package manager in the image. npm comes with Node.js. */
const SETUP = {
  npm: [],
  pnpm: [`RUN npm install --global pnpm@${TOOLS.pnpm}`],
  yarn: [
    'ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0',
    `RUN npm install --global corepack@latest && corepack enable && corepack install --global yarn@${TOOLS.yarn}`,
  ],
  bun: [`RUN npm install --global bun@${TOOLS.bun}`],
} as const;

const HEALTHCHECK = [
  'node',
  '-e',
  "fetch('http://localhost:' + (process.env.PORT ?? 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))",
];

/**
 * Multi-stage build (R8.1): one stage installs everything and compiles, another installs
 * only production dependencies, and the final image gets both results and runs as `node`.
 */
export function dockerfile(ctx: Ctx): string {
  const pm = ctx.answers.packageManager;
  const copyInstallFiles = `COPY ${['package.json', ...INSTALL_FILES[pm]].join(' ')} ./`;
  const setup = SETUP[pm];

  return [
    `# Production image. Build: docker build -t ${ctx.answers.projectName.replace(/^@/, '')} .`,
    `# Run with the variables of .env: docker run --env-file .env -p 3000:3000 <image>`,
    '',
    `ARG NODE_VERSION=${TOOLS.dockerNode}`,
    '',
    `FROM node:${NODE_VERSION} AS base`,
    'WORKDIR /app',
    ...setup,
    '',
    '# Every dependency, to compile',
    'FROM base AS deps',
    copyInstallFiles,
    `RUN ${frozenInstallCommand(pm)}`,
    '',
    '# TypeScript compiled to dist/',
    'FROM deps AS build',
    'COPY . .',
    `# ${marker('docker-build')}`,
    `RUN ${ctx.vars.run} build`,
    '',
    '# Production dependencies only',
    'FROM base AS prod-deps',
    copyInstallFiles,
    `RUN ${productionInstallCommand(pm)}`,
    '',
    '# Final image: production dependencies and compiled code, run by the non-root "node" user',
    `FROM node:${NODE_VERSION}`,
    'ENV NODE_ENV=production',
    'ENV PORT=3000',
    'WORKDIR /app',
    'COPY --chown=node:node package.json ./',
    'COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules',
    'COPY --from=build --chown=node:node /app/dist ./dist',
    'USER node',
    'EXPOSE 3000',
    `HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD [${HEALTHCHECK.map((part) => JSON.stringify(part)).join(', ')}]`,
    'CMD ["node", "dist/server.js"]',
    '',
  ].join('\n');
}

export function dockerignore(): string {
  return [
    '# Left out of the Docker build context',
    'node_modules',
    'dist',
    'coverage',
    '*.log',
    '.git',
    '.github',
    '.env',
    '.env.*',
    '!.env.example',
    'Dockerfile',
    '.dockerignore',
    'docker-compose.yml',
    `# ${marker('dockerignore')}`,
    '',
  ].join('\n');
}

/** A local database for development (R8.2), with a volume and a health check. */
export function dockerCompose(database: Database, name: string): string {
  const service =
    database === 'postgres'
      ? [
          `    image: ${TOOLS.postgresImage}`,
          '    environment:',
          `      POSTGRES_USER: ${POSTGRES_USER}`,
          `      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}`,
          `      POSTGRES_DB: ${name}`,
          '    ports:',
          "      - '5432:5432'",
          '    volumes:',
          '      - db-data:/var/lib/postgresql',
          '    healthcheck:',
          `      test: ['CMD-SHELL', 'pg_isready -U ${POSTGRES_USER} -d ${name}']`,
        ]
      : [
          `    image: ${TOOLS.mongoImage}`,
          '    ports:',
          "      - '27017:27017'",
          '    volumes:',
          '      - db-data:/data/db',
          '    healthcheck:',
          "      test: ['CMD', 'mongosh', '--quiet', '--eval', 'db.runCommand({ ping: 1 })']",
        ];

  return [
    '# Local database for development. Start it with: docker compose up -d',
    'services:',
    '  db:',
    ...service,
    '      interval: 5s',
    '      timeout: 5s',
    '      retries: 10',
    '',
    'volumes:',
    '  db-data:',
    '',
  ].join('\n');
}

/** Production image and, with an ORM, a local database (R8). */
export const dockerPiece: Piece = {
  id: 'docker',
  appliesWhen: (answers) => answers.docker,
  files: (ctx) => {
    const database = databaseOf(ctx.answers.orm);
    return {
      Dockerfile: dockerfile(ctx),
      '.dockerignore': dockerignore(),
      ...(database
        ? {
            'docker-compose.yml': dockerCompose(database, databaseName(ctx.answers.projectName)),
          }
        : {}),
    };
  },
  nextSteps: (ctx) => (databaseOf(ctx.answers.orm) ? ['docker compose up -d'] : []),
  agentsDoc: (ctx) =>
    [
      '## Docker',
      '',
      '- `Dockerfile` builds the production image: it compiles in one stage and the final image only has the production dependencies and `dist/`. It runs as the non-root `node` user.',
      '- Pass the environment at run time (`docker run --env-file .env ...`); `.env` is never copied into the image.',
      ...(databaseOf(ctx.answers.orm)
        ? [
            '- `docker compose up -d` starts the local database that `DATABASE_URL` in `.env.example` points to. `docker compose down` stops it; add `-v` to delete its data.',
          ]
        : []),
      '- When you add files the build does not need, list them in `.dockerignore`.',
    ].join('\n'),
};
