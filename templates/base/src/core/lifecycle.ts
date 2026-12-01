// {{cliId}}:lifecycle-imports

/** Something the app connects to, like a database. */
export interface Resource {
  name: string;
  start?(): Promise<void>;
  stop?(): Promise<void>;
  /** Resolves to true when the resource is healthy. Used by `GET /health`. */
  check?(): Promise<boolean>;
}

export const resources: Resource[] = [
  // {{cliId}}:lifecycle-resources
];

/** Starts every resource in order. */
export async function startResources(): Promise<void> {
  for (const resource of resources) {
    await resource.start?.();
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
    resources
      .filter((resource) => resource.check)
      .map(async (resource): Promise<[string, CheckStatus]> => {
        try {
          return [resource.name, (await resource.check?.()) ? 'ok' : 'error'];
        } catch {
          return [resource.name, 'error'];
        }
      }),
  );
  return Object.fromEntries(entries);
}
