import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { EnvVar } from './plan.js';

/** Value placed in `.env.example` for secrets; the real value only goes to `.env`. */
export const SECRET_PLACEHOLDER = '';

export function randomSecret(): string {
  return randomBytes(32).toString('base64url');
}

function render(vars: readonly EnvVar[], valueFor: (variable: EnvVar) => string): string {
  const blocks = vars.map((variable) => {
    const lines = variable.comment
      ? variable.comment.split(/\r?\n/).map((line) => `# ${line}`)
      : [];
    lines.push(`${variable.name}=${valueFor(variable)}`);
    return lines.join('\n');
  });
  return blocks.length === 0 ? '' : `${blocks.join('\n\n')}\n`;
}

/** `.env.example`: documents every variable, never contains secrets (R6.4). */
export function renderEnvExample(vars: readonly EnvVar[]): string {
  return render(vars, (variable) => (variable.secret ? SECRET_PLACEHOLDER : variable.example));
}

/** `.env`: same as the example, with a random value for each secret (R15.3). */
export function renderEnv(vars: readonly EnvVar[], secret: () => string = randomSecret): string {
  return render(vars, (variable) => (variable.secret ? secret() : variable.example));
}

/**
 * Creates `.env` in the project folder. An existing `.env` is never overwritten:
 * returns `'exists'` instead.
 */
export async function createEnvFile(
  dir: string,
  vars: readonly EnvVar[],
  secret: () => string = randomSecret,
): Promise<'created' | 'exists'> {
  try {
    await writeFile(path.join(dir, '.env'), renderEnv(vars, secret), { flag: 'wx' });
    return 'created';
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return 'exists';
    throw error;
  }
}
