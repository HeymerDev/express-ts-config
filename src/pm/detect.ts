import { isPackageManager, type PackageManager } from '../config/schema.js';

/**
 * Detects the package manager that launched the CLI from `npm_config_user_agent` (R4.1),
 * e.g. `pnpm/11.5.1 npm/? node/v22.17.0 win32 x64`.
 */
export function detectPackageManager(userAgent: string | undefined): PackageManager | undefined {
  const name = userAgent?.trim().split(/\s+/)[0]?.split('/')[0];
  return isPackageManager(name) ? name : undefined;
}
