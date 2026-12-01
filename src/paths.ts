import { fileURLToPath } from 'node:url';

/**
 * Folder with the templates. Both `src/paths.ts` and the bundled `dist/index.js` sit one
 * level below the package root, so the same relative URL works in tests and when published.
 */
export function templatesDir(...segments: string[]): string {
  return fileURLToPath(new URL(['../templates', ...segments].join('/'), import.meta.url));
}
