import path from 'node:path';

export class UnsafePathError extends Error {
  constructor(readonly path: string) {
    super(`Unsafe path in plan: "${path}" must be relative and stay inside the project`);
    this.name = 'UnsafePathError';
  }
}

/**
 * Normalizes a plan path to a relative POSIX path (`src/app.ts`) and rejects absolute
 * paths or paths that escape the project with `..`.
 */
export function normalizePlanPath(input: string): string {
  const posix = input.replaceAll('\\', '/');
  if (posix.startsWith('/') || /^[a-zA-Z]:/.test(posix)) throw new UnsafePathError(input);

  const normalized = path.posix.normalize(posix).replace(/^\.\//, '');
  if (normalized === '.' || normalized === '' || normalized.startsWith('../')) {
    throw new UnsafePathError(input);
  }
  if (normalized === '..') throw new UnsafePathError(input);
  return normalized;
}
