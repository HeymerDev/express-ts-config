import path from 'node:path';

export type NameProblem =
  | 'empty'
  | 'too-long'
  | 'uppercase'
  | 'leading-dot-or-underscore'
  | 'spaces'
  | 'invalid-chars'
  | 'reserved';

const MAX_LENGTH = 214;
const RESERVED = new Set(['node_modules', 'favicon.ico']);
const SAFE_PART = /^[A-Za-z0-9._-]+$/;
const SCOPED = /^@([^/]+)\/([^/]+)$/;

/**
 * Validates a name against the npm rules for new packages (R1.4).
 * Returns every problem found; an empty array means the name is valid.
 */
export function validateProjectName(name: string): NameProblem[] {
  if (name.length === 0) return ['empty'];

  const problems = new Set<NameProblem>();
  if (name.length > MAX_LENGTH) problems.add('too-long');
  if (name !== name.toLowerCase()) problems.add('uppercase');
  if (/^[._]/.test(name)) problems.add('leading-dot-or-underscore');
  if (/\s/.test(name)) problems.add('spaces');
  if (RESERVED.has(name.toLowerCase())) problems.add('reserved');

  const scoped = SCOPED.exec(name);
  const parts = scoped ? [scoped[1] ?? '', scoped[2] ?? ''] : [name];
  if (name.startsWith('@') && !scoped) problems.add('invalid-chars');
  for (const part of parts) {
    if (!/\s/.test(part) && !SAFE_PART.test(part)) problems.add('invalid-chars');
  }

  return [...problems];
}

export interface ProjectTarget {
  /** Package name written to package.json. */
  name: string;
  /** Absolute path of the folder the project is generated in. */
  dir: string;
  /** True when generating into the current folder (`.`). */
  inPlace: boolean;
}

/**
 * Turns the positional argument into a package name and a target folder (R1.1, R1.3).
 * A scoped name like `@acme/api` is generated in a folder named `api`.
 */
export function projectTarget(input: string, cwd: string): ProjectTarget {
  if (input === '.') {
    return { name: path.basename(cwd), dir: cwd, inPlace: true };
  }
  const scoped = SCOPED.exec(input);
  const folder = scoped?.[2] ?? input;
  return { name: input, dir: path.resolve(cwd, folder), inPlace: false };
}
