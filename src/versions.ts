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
  typescript: '^7.0.2',
  vitest: '^5.1.2',
} as const satisfies Record<string, string>;

export type PackageName = keyof typeof VERSIONS;

/** Builds a dependency map from the version table: `deps('express', 'zod')`. */
export function deps(...names: PackageName[]): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, VERSIONS[name]]));
}
