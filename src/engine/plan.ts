import { normalizePlanPath } from './paths.js';

/** An environment variable needed by the generated project (R6.4). */
export interface EnvVar {
  name: string;
  /** Value written to `.env.example` (and to `.env`, unless it is a secret). */
  example: string;
  comment?: string;
  /** When true, `.env` gets a random value instead of the example (R15.3). */
  secret?: boolean;
}

export interface PackageJsonPatch {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
}

export class PlanConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PlanConflictError';
  }
}

/**
 * Everything the generator will produce, kept in memory until it is written (design §5.1):
 * files, `package.json` patches and environment variables.
 */
export class Plan {
  readonly #files = new Map<string, string>();
  readonly #patches: PackageJsonPatch[] = [];
  readonly #env = new Map<string, EnvVar>();

  /** Adds a new file. Fails if another file already uses that path. */
  addFile(filePath: string, content: string): void {
    const key = normalizePlanPath(filePath);
    if (this.#files.has(key)) {
      throw new PlanConflictError(`Two sources write the same file: ${key}`);
    }
    this.#files.set(key, content);
  }

  /** Replaces the content of a file that is already in the plan. */
  updateFile(filePath: string, update: (content: string) => string): void {
    const key = normalizePlanPath(filePath);
    const current = this.#files.get(key);
    if (current === undefined) {
      throw new PlanConflictError(`Cannot update a file that is not in the plan: ${key}`);
    }
    this.#files.set(key, update(current));
  }

  hasFile(filePath: string): boolean {
    return this.#files.has(normalizePlanPath(filePath));
  }

  getFile(filePath: string): string | undefined {
    return this.#files.get(normalizePlanPath(filePath));
  }

  /** Files sorted by path, so the output is stable for snapshots. */
  files(): Map<string, string> {
    return new Map([...this.#files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  }

  addPackageJson(patch: PackageJsonPatch): void {
    this.#patches.push(patch);
  }

  packageJsonPatches(): readonly PackageJsonPatch[] {
    return this.#patches;
  }

  /** Adds an environment variable. The same name twice is only allowed if it is identical. */
  addEnv(variable: EnvVar): void {
    const existing = this.#env.get(variable.name);
    if (existing && JSON.stringify(existing) !== JSON.stringify(variable)) {
      throw new PlanConflictError(`Environment variable ${variable.name} is defined twice`);
    }
    this.#env.set(variable.name, variable);
  }

  /** Environment variables in the order they were added. */
  env(): EnvVar[] {
    return [...this.#env.values()];
  }
}
