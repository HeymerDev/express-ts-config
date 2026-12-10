import type { Router } from 'express';
import { healthRouter } from './health/health.routes.js';
// {{cliId}}:module-imports

export type ModuleList = Array<[path: string, router: Router]>;

/** Every module of the API, mounted by `createApp()` as `[path, router]`. */
export const modules: ModuleList = [
  ['/health', healthRouter],
  // {{cliId}}:module-routes
];
