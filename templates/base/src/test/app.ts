import type { Express } from 'express';
import { createApp } from '../app.js';
import { parseEnv } from '../config/env.js';
import { createLogger } from '../core/logger.js';

/** A valid environment for tests, with silent logs. Not loaded from `.env`. */
export const testEnv = parseEnv({
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  CORS_ORIGIN: '*',
  // {{cliId}}:test-env
});

/** The app as tests use it. Resources (the database, ...) are not started. */
export function createTestApp(): Express {
  return createApp({ env: testEnv, logger: createLogger(testEnv) });
}
