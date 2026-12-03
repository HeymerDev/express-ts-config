import type { Env } from '../config/env.js';
// {{cliId}}:lifecycle-imports

/** Something the app connects to, like a database. */
export interface Resource {
  name: string;
  start?: (env: Env) => Promise<void>;
  stop?: () => Promise<void>;
  /** Resolves to true when the resource is healthy. Used by `GET /health`. */
  check?: () => Promise<boolean>;
}

export const resources: Resource[] = [
  // {{cliId}}:lifecycle-resources
];

/** Starts every resource in order. */
export async function startResources(env: Env): Promise<void> {
  for (const resource of resources) {
    await resource.start?.(env);
  }
}

/** Stops every resource in reverse order. */
export async function stopResources(): Promise<void> {
  for (const resource of [...resources].reverse()) {
    await resource.stop?.();
  }
}

export type CheckStatus = 'ok' | 'error';

/** Runs every health check. A check that throws counts as an error. */
export async function checkResources(): Promise<Record<string, CheckStatus>> {
  const entries = await Promise.all(
    resources.flatMap(({ name, check }) =>
      check === undefined
        ? []
        : [
            (async (): Promise<[string, CheckStatus]> => {
              try {
                return [name, (await check()) ? 'ok' : 'error'];
              } catch {
                return [name, 'error'];
              }
            })(),
          ],
    ),
  );
  return Object.fromEntries(entries);
}
