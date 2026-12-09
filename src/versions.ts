/**
 * Versions of every dependency the generated project can get (design §5.5).
 * This is the only place to change them; the E2E tests run against exactly these.
 */
export const VERSIONS = {
  // Runtime
  cors: '^2.8.6',
  express: '^5.3.0',
  'express-rate-limit': '^8.7.5',
  helmet: '^8.3.0',
  pino: '^10.4.0',
  'pino-http': '^11.0.0',
  zod: '^4.6.7',

  // Development
  '@types/cors': '^2.8.19',
  '@types/express': '^5.0.6',
  '@types/node': '^22.20.7',
  '@types/supertest': '^7.2.1',
  'pino-pretty': '^13.2.0',
  supertest: '^7.3.2',
  tsx: '^4.23.15',
  // Pinned to 6.0.x: typescript-eslint and other tools that use the TypeScript API
  // support `>=4.8.4 <6.1.0`. TypeScript 7 (native) does not expose that API yet.
  typescript: '~6.0.3',
  vitest: '^5.1.2',

  // Linter: ESLint + Prettier
  '@eslint/js': '^10.0.1',
  eslint: '^10.16.0',
  'eslint-config-prettier': '^10.1.9',
  globals: '^17.15.0',
  prettier: '^3.10.1',
  'typescript-eslint': '^8.74.0',

  // Linter: Biome
  '@biomejs/biome': '^2.6.9',

  // ORM: Prisma. Kept on 7.x: npm's "latest" tag points to an 8.0 release candidate.
  '@prisma/adapter-pg': '^7.10.1',
  '@prisma/client': '^7.10.1',
  prisma: '^7.10.1',

  // ORM: Drizzle
  'drizzle-kit': '^0.31.11',
  'drizzle-orm': '^0.45.4',

  // ORM: Sequelize 6, because sequelize-typescript does not support Sequelize 7 (D4)
  'pg-hstore': '^2.3.4',
  'reflect-metadata': '^0.2.2',
  sequelize: '^6.37.8',
  'sequelize-typescript': '^2.1.6',
  umzug: '^3.8.3',

  // ORM: Mongoose
  mongoose: '^9.13.2',

  // PostgreSQL driver (Prisma adapter, Drizzle and Sequelize)
  '@types/pg': '^8.23.1',
  pg: '^8.23.1',

  // OpenAPI
  '@asteasolutions/zod-to-openapi': '^9.1.0',
  '@types/swagger-ui-express': '^4.1.8',
  'swagger-ui-express': '^5.0.1',

  // Git hooks
  lefthook: '^2.2.4',
} as const satisfies Record<string, string>;

export type PackageName = keyof typeof VERSIONS;

/** Builds a dependency map from the version table: `deps('express', 'zod')`. */
export function deps(...names: PackageName[]): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, VERSIONS[name]]));
}

/**
 * Versions of tools that are not dependencies: the Node.js and database images used by
 * Docker and CI, and the package managers installed there.
 */
export const TOOLS = {
  /** Node.js major versions tested in CI: every supported LTS. */
  ciNode: [22, 24, 26],
  /** Node.js major version of the Docker image: the newest LTS. */
  dockerNode: '26',
  postgresImage: 'postgres:18-alpine',
  mongoImage: 'mongo:8',
  pnpm: '11',
  yarn: '4',
  bun: '1',
} as const;
