import type { PackageManager } from '../config/schema.js';

/** Prefix to run a package.json script: `npm run dev`, `pnpm dev`, `yarn dev`, `bun run dev`. */
export function runPrefix(pm: PackageManager): string {
  return pm === 'npm' || pm === 'bun' ? `${pm} run` : pm;
}

export function runCommand(pm: PackageManager, script: string): string {
  return `${runPrefix(pm)} ${script}`;
}

export function installCommand(pm: PackageManager): string {
  return `${pm} install`;
}
