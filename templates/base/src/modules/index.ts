import type { Router } from 'express';
import { healthRouter } from './health/health.routes.js';
// {{cliId}}:module-imports

/** Every module of the API, mounted by `createApp()` as `[path, router]`. */
export const modules: Array<[path: string, router: Router]> = [
  ['/health', healthRouter],
  // {{cliId}}:module-routes
];
