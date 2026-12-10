/**
 * Orders names like Biome's import sorting: at the first difference, letters that differ
 * only in case put the uppercase one first; anything else compares ignoring case, with
 * runs of digits compared as numbers (`a9` before `a10`).
 */
export function compareNames(a: string, b: string): number {
  const left = chunks(a);
  const right = chunks(b);
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    const x = left[i] as string;
    const y = right[i] as string;
    if (x === y) continue;
    if (isDigits(x) && isDigits(y)) {
      const difference = Number(x) - Number(y);
      if (difference !== 0) return difference;
      continue;
    }
    if (x.toLowerCase() === y.toLowerCase()) return x < y ? -1 : 1;
    return x.toLowerCase() < y.toLowerCase() ? -1 : 1;
  }
  return left.length - right.length;
}

/** Splits into runs of digits and single other characters. */
function chunks(value: string): string[] {
  return value.match(/\d+|\D/g) ?? [];
}

function isDigits(value: string): boolean {
  return /^\d/.test(value);
}

/** Rank of a module specifier: protocols (`node:`), packages, then relative paths. */
function importRank(source: string): number {
  if (/^[a-z]+:/.test(source)) return 0;
  if (!source.startsWith('.') && !source.startsWith('/')) return 1;
  return 2;
}

/**
 * Orders module specifiers like Biome: protocols, packages, then relative paths from the
 * farthest (`../../`) to the nearest (`./`), each compared by path segment without the
 * extension.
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
    const order = compareNames(left[i] as string, right[i] as string);
    if (order !== 0) return order;
  }
  // `./a/b.js` goes before `./a.js`.
  return right.length - left.length;
}

const NAMED_IMPORT = /^(import\s+(?:type\s+)?\{)([^}]*)(\}\s+from\s+['"][^'"]+['"];?)$/gm;

/**
 * Sorts the names inside every `import { ... }` like Biome, keeping the layout (one line
 * or one name per line). Needed for code from templates whose names depend on input.
 */
export function sortNamedImports(code: string): string {
  return code.replace(NAMED_IMPORT, (_match, start: string, body: string, end: string) => {
    const names = body
      .split(',')
      .map((name) => name.trim())
      .filter((name) => name.length > 0);
    // Biome compares the local name: `b as a` sorts as `a`.
    const key = (name: string) =>
      name
        .replace(/^type\s+/, '')
        .split(/\s+as\s+/)
        .at(-1) ?? name;
    names.sort((a, b) => compareNames(key(a), key(b)));

    if (!body.includes('\n')) return `${start} ${names.join(', ')} ${end}`;
    const indent = /\n([ \t]*)\S/.exec(body)?.[1] ?? '  ';
    return `${start}\n${names.map((name) => `${indent}${name},`).join('\n')}\n${end}`;
  });
}
