import { CLI_ID } from '../brand.js';
import type { Plan } from './plan.js';

/** Code to insert right before an anchor marker (design §5.3). */
export interface AnchorInsert {
  file: string;
  anchor: string;
  /** Code without indentation; it gets the marker's indentation. */
  content: string;
}

export class AnchorError extends Error {
  constructor(
    readonly file: string,
    readonly anchor: string,
    readonly reason: 'missing' | 'duplicate',
  ) {
    super(
      reason === 'missing'
        ? `Anchor "${anchor}" not found in ${file}. Add this line where new code should go:\n  // ${marker(anchor)}`
        : `Anchor "${anchor}" appears more than once in ${file}`,
    );
    this.name = 'AnchorError';
  }
}

/** Marker text, e.g. `express-ts-config:module-routes`. */
export function marker(anchor: string): string {
  return `${CLI_ID}:${anchor}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function markerLine(anchor: string): RegExp {
  // A comment line (`//`, `#`, `/*` or `<!--`) holding exactly this marker.
  return new RegExp(`^([ \\t]*)(?://|#|/\\*|<!--)[ \\t]*${escapeRegExp(marker(anchor))}(?![\\w-])`);
}

/**
 * Inserts `snippet` right before the anchor marker, with the marker's indentation.
 * The marker is kept so the anchor keeps working. Inserting the same snippet twice is a no-op.
 */
export function insertAtAnchor(
  content: string,
  anchor: string,
  snippet: string,
  file = 'file',
): string {
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  const lines = content.split(/\r?\n/);
  const pattern = markerLine(anchor);
  const matches = lines.flatMap((line, index) => (pattern.test(line) ? [index] : []));

  if (matches.length === 0) throw new AnchorError(file, anchor, 'missing');
  if (matches.length > 1) throw new AnchorError(file, anchor, 'duplicate');

  const index = matches[0] as number;
  const indent = pattern.exec(lines[index] as string)?.[1] ?? '';
  const block = snippet
    .replace(/\r?\n$/, '')
    .split(/\r?\n/)
    .map((line) => (line.trim() === '' ? '' : indent + line));

  if (containsBlock(lines, block)) return content;

  if (block.every((line) => IMPORT_LINE.test(line))) {
    return insertImports(lines, index, block).join(eol);
  }
  return [...lines.slice(0, index), ...block, ...lines.slice(index)].join(eol);
}

/** A single-line `import ... from '...';` statement. */
const IMPORT_LINE = /^\s*import\s.+\sfrom\s+(['"])(.+)\1;?\s*$/;

/**
 * Inserts import lines into the block of imports right above the marker, each at its
 * sorted place, so tools that sort imports (Biome) accept the result. Existing lines
 * are never moved.
 */
function insertImports(lines: readonly string[], markerIndex: number, imports: string[]): string[] {
  const result = [...lines];
  let end = markerIndex;
  for (const line of imports) {
    let start = end;
    while (start > 0 && IMPORT_LINE.test(result[start - 1] as string)) start--;

    let at = end;
    for (let i = start; i < end; i++) {
      if (compareImportSources(sourceOf(line), sourceOf(result[i] as string)) < 0) {
        at = i;
        break;
      }
    }
    result.splice(at, 0, line);
    end++;
  }
  return result;
}

function sourceOf(importLine: string): string {
  return IMPORT_LINE.exec(importLine)?.[2] ?? '';
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** Rank of a module specifier: protocols (`node:`), packages, then relative paths. */
function importRank(source: string): number {
  if (/^[a-z]+:/.test(source)) return 0;
  if (!source.startsWith('.') && !source.startsWith('/')) return 1;
  return 2;
}

/**
 * Orders module specifiers like Biome's import sorting: protocols, packages, then
 * relative paths from the farthest (`../../`) to the nearest (`./`), each compared by
 * path segment, ignoring case and the extension, with numbers in natural order.
 */
export function compareImportSources(a: string, b: string): number {
  const rank = importRank(a) - importRank(b);
  if (rank !== 0) return rank;

  const ups = (source: string) => source.match(/^(?:\.\.\/)*/)?.[0].length ?? 0;
  const distance = ups(b) - ups(a);
  if (distance !== 0) return distance;

  const segments = (source: string) =>
    source
      .replace(/^(?:\.\.?\/)+/, '')
      .replace(/\.[cm]?[jt]sx?$/, '')
      .split('/');
  const left = segments(a);
  const right = segments(b);
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const order = collator.compare(left[i] as string, right[i] as string);
    if (order !== 0) return order;
  }
  // `./a/b.js` goes before `./a.js`.
  return right.length - left.length;
}

function containsBlock(lines: readonly string[], block: readonly string[]): boolean {
  if (block.length === 0) return true;
  for (let start = 0; start + block.length <= lines.length; start++) {
    if (block.every((line, offset) => lines[start + offset] === line)) return true;
  }
  return false;
}

/** Applies anchor inserts to files already in the plan. */
export function applyAnchors(plan: Plan, inserts: readonly AnchorInsert[]): void {
  for (const insert of inserts) {
    if (!plan.hasFile(insert.file)) throw new AnchorError(insert.file, insert.anchor, 'missing');
    plan.updateFile(insert.file, (content) =>
      insertAtAnchor(content, insert.anchor, insert.content, insert.file),
    );
  }
}
