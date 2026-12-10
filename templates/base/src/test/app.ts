import type { Express } from 'express';
import { type AppDeps, createApp } from '../app.js';
import { parseEnv } from '../config/env.js';
import { createLogger } from '../core/logger.js';

/** A valid environment for tests, with silent logs. Not loaded from `.env`. */
export const testEnv = parseEnv({
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  CORS_ORIGIN: '*',
  // {{cliId}}:test-env
});

/**
 * The app as tests use it. Resources (the database, ...) are not started.
 * Pass `modules` to mount only some modules, for example with an in-memory repository.
 */
export function createTestApp(options: Pick<AppDeps, 'modules'> = {}): Express {
  return createApp({ env: testEnv, logger: createLogger(testEnv), ...options });
}
