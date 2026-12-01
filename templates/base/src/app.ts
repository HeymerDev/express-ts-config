import express, { type Express } from 'express';
import type { Logger } from 'pino';
import type { Env } from './config/env.js';
import { errorHandler, notFoundHandler } from './core/error-handler.js';
import { requestLogger } from './core/logger.js';
import { security } from './core/security.js';
import { modules } from './modules/index.js';
// {{cliId}}:app-imports

export interface AppDeps {
  env: Env;
  logger: Logger;
}

export function createApp({ env, logger }: AppDeps): Express {
  const app = express();

  app.use(requestLogger(logger));
  app.use(...security(env));
  app.use(express.json({ limit: '1mb' }));
  // {{cliId}}:app-middlewares

  for (const [path, router] of modules) {
    app.use(path, router);
  }
  // {{cliId}}:app-routes

  app.use(notFoundHandler);
  app.use(errorHandler({ isProduction: env.NODE_ENV === 'production' }));

  return app;
}
