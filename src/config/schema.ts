import { z } from 'zod';
import { validateProjectName } from './project-name.js';

export const ORMS = ['prisma', 'drizzle', 'sequelize', 'mongoose', 'none'] as const;
export const LINTERS = ['eslint-prettier', 'biome'] as const;
export const PACKAGE_MANAGERS = ['npm', 'pnpm', 'yarn', 'bun'] as const;

export type Orm = (typeof ORMS)[number];
export type Linter = (typeof LINTERS)[number];
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

export const Answers = z
  .object({
    projectName: z
      .string()
      .refine((name) => validateProjectName(name).length === 0, 'Invalid package name'),
    orm: z.enum(ORMS),
    linter: z.enum(LINTERS),
    docker: z.boolean(),
    ci: z.boolean(),
    gitHooks: z.boolean(),
    openapi: z.boolean(),
    git: z.boolean(),
    install: z.boolean(),
    packageManager: z.enum(PACKAGE_MANAGERS),
  })
  .strict();

export type Answers = z.infer<typeof Answers>;
export type AnswerKey = keyof Answers;

/**
 * Keys asked interactively, in order (R2.1).
 * `packageManager` is never asked: it is detected or passed as a flag (R4).
 */
export const ASK_ORDER = [
  'projectName',
  'orm',
  'linter',
  'docker',
  'ci',
  'gitHooks',
  'openapi',
  'git',
  'install',
] as const satisfies readonly AnswerKey[];

export function isPackageManager(value: unknown): value is PackageManager {
  return (PACKAGE_MANAGERS as readonly unknown[]).includes(value);
}
