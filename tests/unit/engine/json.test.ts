import { describe, expect, it } from 'vitest';
import { editJson, formatJson } from '../../../src/engine/json.js';

describe('formatJson', () => {
  it('puts one key per line and short arrays of values on one line', () => {
    expect(formatJson({ a: 1, list: ['x', 'y'], nested: { b: true }, empty: {}, none: [] })).toBe(
      [
        '{',
        '  "a": 1,',
        '  "list": ["x", "y"],',
        '  "nested": {',
        '    "b": true',
        '  },',
        '  "empty": {},',
        '  "none": []',
        '}',
        '',
      ].join('\n'),
    );
  });

  it('breaks an array that does not fit in 100 columns, one item per line', () => {
    const long = Array.from({ length: 12 }, (_, i) => `item-number-${i}`);
    const lines = formatJson({ long }).split('\n');

    expect(lines[1]).toBe('  "long": [');
    expect(lines[2]).toBe('    "item-number-0",');
    expect(lines.every((line) => line.length <= 100)).toBe(true);
  });

  it('breaks arrays of objects', () => {
    expect(formatJson([{ a: 1 }])).toBe('[\n  {\n    "a": 1\n  }\n]\n');
  });
});

describe('editJson', () => {
  it('parses, edits and formats again', () => {
    const result = editJson('{"compilerOptions":{"strict":true},"include":["src"]}', (json) => {
      (json.compilerOptions as Record<string, unknown>).experimentalDecorators = true;
    });

    expect(JSON.parse(result)).toEqual({
      compilerOptions: { strict: true, experimentalDecorators: true },
      include: ['src'],
    });
    expect(result).toContain('  "include": ["src"]\n');
  });
});
