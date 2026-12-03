/** Line width used by the generated project's formatters (Prettier and Biome). */
const LINE_WIDTH = 100;
const INDENT = '  ';

function isPrimitive(value: unknown): boolean {
  return value === null || typeof value !== 'object';
}

/**
 * Formats JSON the way Prettier and Biome do, so generated files pass `lint` as they are:
 * objects one key per line, and arrays of plain values on one line while they fit.
 */
export function formatJson(value: unknown): string {
  return `${format(value, '', 0)}\n`;
}

/** `column` is where the value starts on its line, to know if an array fits. */
function format(value: unknown, indent: string, column: number): string {
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    const inline = `[${value.map((item) => JSON.stringify(item)).join(', ')}]`;
    // +1 for the comma that may follow.
    if (value.every(isPrimitive) && column + inline.length + 1 <= LINE_WIDTH) return inline;
    const inner = indent + INDENT;
    const items = value.map((item) => inner + format(item, inner, inner.length));
    return `[\n${items.join(',\n')}\n${indent}]`;
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) return '{}';
    const inner = indent + INDENT;
    const lines = entries.map(([key, item]) => {
      const prefix = `${inner}${JSON.stringify(key)}: `;
      return prefix + format(item, inner, prefix.length);
    });
    return `{\n${lines.join(',\n')}\n${indent}}`;
  }

  return JSON.stringify(value);
}

/** Parses a JSON file, lets `edit` change it and formats it again. */
export function editJson(content: string, edit: (data: Record<string, unknown>) => void): string {
  const data = JSON.parse(content) as Record<string, unknown>;
  edit(data);
  return formatJson(data);
}
