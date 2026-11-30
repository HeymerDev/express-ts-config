import type { Answers } from './schema.js';

/**
 * Values used with `--yes` for anything not given by flags or a preset (design §4.2).
 * `projectName` has no default and `packageManager` defaults to the detected one.
 */
export const DEFAULTS = {
  orm: 'none',
  linter: 'eslint-prettier',
  docker: true,
  ci: true,
  gitHooks: true,
  openapi: false,
  git: true,
  install: true,
} as const satisfies Omit<Answers, 'projectName' | 'packageManager'>;

export const FALLBACK_PACKAGE_MANAGER = 'npm' as const;
