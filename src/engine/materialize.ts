import { renderEnvExample } from './env.js';
import { mergePackageJson, type PackageJson, stringifyPackageJson } from './package-json.js';
import { type Plan, PlanConflictError } from './plan.js';

/**
 * Turns a plan into the final list of files: applies the package.json patches to the
 * `package.json` in the plan and writes `.env.example` from the collected variables.
 */
export function materializePlan(plan: Plan): Map<string, string> {
  const files = plan.files();

  const patches = plan.packageJsonPatches();
  const pkgSource = files.get('package.json');
  if (pkgSource !== undefined) {
    const base = JSON.parse(pkgSource) as PackageJson;
    files.set('package.json', stringifyPackageJson(mergePackageJson(base, patches)));
  } else if (patches.length > 0) {
    throw new PlanConflictError('package.json patches were added but the plan has no package.json');
  }

  const env = plan.env();
  if (env.length > 0) {
    if (files.has('.env.example')) {
      throw new PlanConflictError(
        '.env.example is generated from the env variables; do not add it as a file',
      );
    }
    files.set('.env.example', renderEnvExample(env));
  }

  return new Map([...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}
