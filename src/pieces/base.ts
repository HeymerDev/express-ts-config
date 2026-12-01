import type { EnvVar } from '../engine/plan.js';
import { renderTemplateDir } from '../engine/render.js';
import { templatesDir } from '../paths.js';
import { deps } from '../versions.js';
import type { Piece } from './types.js';

export const BASE_ENV: readonly EnvVar[] = [
  { name: 'NODE_ENV', example: 'development', comment: 'development | test | production' },
  { name: 'PORT', example: '3000', comment: 'Port the server listens on' },
  {
    name: 'LOG_LEVEL',
    example: 'info',
    comment: 'fatal | error | warn | info | debug | trace | silent',
  },
  {
    name: 'CORS_ORIGIN',
    example: '*',
    comment: 'Allowed origins, comma-separated (https://app.example.com), or * for any',
  },
  { name: 'RATE_LIMIT_WINDOW_MS', example: '60000', comment: 'Rate limit window in milliseconds' },
  { name: 'RATE_LIMIT_MAX', example: '100', comment: 'Requests allowed per client in each window' },
];

/** The minimal project every other piece builds on (R6). Always applied first. */
export const basePiece: Piece = {
  id: 'base',
  appliesWhen: () => true,
  files: (ctx) => renderTemplateDir(templatesDir('base'), ctx.vars),
  packageJson: () => ({
    dependencies: deps(
      'cors',
      'express',
      'express-rate-limit',
      'helmet',
      'pino',
      'pino-http',
      'zod',
    ),
    devDependencies: deps(
      '@types/cors',
      '@types/express',
      '@types/node',
      '@types/supertest',
      'pino-pretty',
      'supertest',
      'tsx',
      'typescript',
      'vitest',
    ),
  }),
  env: () => [...BASE_ENV],
};
