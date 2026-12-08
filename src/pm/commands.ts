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

/** Prefix to run a binary from the dependencies: `npx eslint`, `pnpm exec eslint`... */
export function execPrefix(pm: PackageManager): string {
  return { npm: 'npx', pnpm: 'pnpm exec', yarn: 'yarn', bun: 'bunx' }[pm];
}

/** Lockfile written by each package manager. */
export const LOCKFILES: Readonly<Record<PackageManager, string>> = {
  npm: 'package-lock.json',
  pnpm: 'pnpm-lock.yaml',
  yarn: 'yarn.lock',
  bun: 'bun.lock',
};

/** Installs exactly what the lockfile says, failing if it is out of date (CI, Docker). */
export function frozenInstallCommand(pm: PackageManager): string {
  return {
    npm: 'npm ci',
    pnpm: 'pnpm install --frozen-lockfile',
    yarn: 'yarn install --immutable',
    bun: 'bun install --frozen-lockfile',
  }[pm];
}

/** Like `frozenInstallCommand`, without development dependencies (production images). */
export function productionInstallCommand(pm: PackageManager): string {
  return {
    npm: 'npm ci --omit=dev',
    pnpm: 'pnpm install --frozen-lockfile --prod',
    yarn: 'yarn workspaces focus --all --production',
    bun: 'bun install --frozen-lockfile --production',
  }[pm];
}
