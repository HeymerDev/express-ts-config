import { type PackageJsonPatch, PlanConflictError } from './plan.js';

export type PackageJson = Record<string, unknown> & PackageJsonPatch;

const MAPS = ['dependencies', 'devDependencies', 'scripts'] as const;

function sortKeys(record: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

/**
 * Applies piece patches on top of the base `package.json` (design §5.5).
 * Two sources asking for different versions of a package, or different commands
 * for the same script, is a conflict: pieces must never override each other silently.
 * Dependencies are sorted alphabetically; scripts keep the order they were added.
 */
export function mergePackageJson(
  base: PackageJson,
  patches: readonly PackageJsonPatch[],
): PackageJson {
  const result: PackageJson = { ...base };

  for (const key of MAPS) {
    const merged: Record<string, string> = { ...(base[key] ?? {}) };
    for (const patch of patches) {
      for (const [name, value] of Object.entries(patch[key] ?? {})) {
        const current = merged[name];
        if (current !== undefined && current !== value) {
          throw new PlanConflictError(
            `package.json ${key}.${name} is set to both "${current}" and "${value}"`,
          );
        }
        merged[name] = value;
      }
    }
    if (Object.keys(merged).length > 0) {
      result[key] = key === 'scripts' ? merged : sortKeys(merged);
    }
  }

  const both = Object.keys(result.dependencies ?? {}).filter(
    (name) => result.devDependencies?.[name] !== undefined,
  );
  if (both.length > 0) {
    throw new PlanConflictError(
      `Packages in both dependencies and devDependencies: ${both.join(', ')}`,
    );
  }

  return result;
}

export function stringifyPackageJson(pkg: PackageJson): string {
  return `${JSON.stringify(pkg, null, 2)}\n`;
}
