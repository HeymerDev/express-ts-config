import { describe, expect, it } from 'vitest';
import { detectPackageManager } from '../../src/pm/detect.js';

describe('detectPackageManager (R4.1)', () => {
  it.each([
    ['pnpm/11.5.1 npm/? node/v22.17.0 win32 x64', 'pnpm'],
    ['npm/10.9.2 node/v22.17.0 linux x64 workspaces/false', 'npm'],
    ['yarn/4.9.1 npm/? node/v22.17.0 darwin arm64', 'yarn'],
    ['bun/1.3.0 npm/? node/v24.3.0 linux x64', 'bun'],
  ])('detects %s', (userAgent, expected) => {
    expect(detectPackageManager(userAgent)).toBe(expected);
  });

  it.each([undefined, '', 'deno/2.4.0', 'cnpm/9.0.0 node/v22'])(
    'returns undefined for %j',
    (userAgent) => {
      expect(detectPackageManager(userAgent)).toBeUndefined();
    },
  );
});
