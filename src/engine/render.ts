import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export class TemplateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TemplateError';
  }
}

const VARIABLE = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g;

/**
 * Replaces `{{name}}` with `vars.name` (design §5.4). There are no conditionals:
 * optional content lives in pieces. Unknown variables are an error, never left as-is.
 */
export function renderTemplate(
  content: string,
  vars: Readonly<Record<string, string>>,
  source = 'template',
): string {
  return content.replace(VARIABLE, (_match, name: string) => {
    const value = vars[name];
    if (value === undefined) {
      throw new TemplateError(`Unknown template variable {{${name}}} in ${source}`);
    }
    return value;
  });
}

/**
 * Files npm strips or treats specially when publishing are stored with another name
 * in `templates/` and renamed when generated (design §5.4).
 */
const SPECIAL_NAMES: Readonly<Record<string, string>> = {
  _gitignore: '.gitignore',
  _npmrc: '.npmrc',
  '_env.example': '.env.example',
  // A biome.json inside the CLI repo would be read as a second root config by Biome.
  '_biome.json': 'biome.json',
};

export function outputPath(templatePath: string): string {
  const posix = templatePath.replaceAll('\\', '/');
  const slash = posix.lastIndexOf('/');
  const dir = posix.slice(0, slash + 1);
  const base = posix.slice(slash + 1);
  return dir + (SPECIAL_NAMES[base] ?? base);
}

/** Reads every file under `dir`, keyed by its relative POSIX path. */
export async function loadTemplateDir(dir: string): Promise<Record<string, string>> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const files: Record<string, string> = {};
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const absolute = path.join(entry.parentPath, entry.name);
    const relative = path.relative(dir, absolute).split(path.sep).join('/');
    files[relative] = await readFile(absolute, 'utf8');
  }
  return files;
}

/** Loads a template folder, renders every file and applies the special names. */
export async function renderTemplateDir(
  dir: string,
  vars: Readonly<Record<string, string>>,
): Promise<Record<string, string>> {
  const templates = await loadTemplateDir(dir);
  return Object.fromEntries(
    Object.entries(templates).map(([relative, content]) => [
      outputPath(relative),
      renderTemplate(content, vars, relative),
    ]),
  );
}
