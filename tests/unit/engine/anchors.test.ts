import { describe, expect, it } from 'vitest';
import { AnchorError, applyAnchors, insertAtAnchor } from '../../../src/engine/anchors.js';
import { Plan } from '../../../src/engine/plan.js';
import { compareImportSources } from '../../../src/engine/sort.js';

const modules = [
  "import { healthRouter } from './health/health.routes.js';",
  '// express-ts-config:module-imports',
  '',
  'export const modules = [',
  "  ['/health', healthRouter],",
  '  // express-ts-config:module-routes',
  '];',
  '',
].join('\n');

describe('insertAtAnchor (design §5.3)', () => {
  it('inserts before the marker with its indentation and keeps the marker', () => {
    const result = insertAtAnchor(modules, 'module-routes', "['/products', productsRouter],");

    expect(result).toBe(
      [
        "import { healthRouter } from './health/health.routes.js';",
        '// express-ts-config:module-imports',
        '',
        'export const modules = [',
        "  ['/health', healthRouter],",
        "  ['/products', productsRouter],",
        '  // express-ts-config:module-routes',
        '];',
        '',
      ].join('\n'),
    );
  });

  it('indents every line of a multi-line snippet and keeps blank lines empty', () => {
    const source = 'function stop() {\n    // express-ts-config:lifecycle-stop\n}\n';
    const result = insertAtAnchor(
      source,
      'lifecycle-stop',
      'await db.close();\n\nlog("closed");\n',
    );

    expect(result).toBe(
      'function stop() {\n    await db.close();\n\n    log("closed");\n    // express-ts-config:lifecycle-stop\n}\n',
    );
  });

  it('is idempotent', () => {
    const once = insertAtAnchor(modules, 'module-routes', "['/products', productsRouter],");
    const twice = insertAtAnchor(once, 'module-routes', "['/products', productsRouter],");

    expect(twice).toBe(once);
  });

  it('keeps CRLF line endings', () => {
    const source = 'a\r\n// express-ts-config:x\r\nb\r\n';

    expect(insertAtAnchor(source, 'x', 'new')).toBe('a\r\nnew\r\n// express-ts-config:x\r\nb\r\n');
  });

  it.each([
    ['# express-ts-config:services', 'services'],
    ['/* express-ts-config:styles */', 'styles'],
    ['<!-- express-ts-config:docs -->', 'docs'],
  ])('supports the comment style of %s', (line, anchor) => {
    expect(insertAtAnchor(`${line}\n`, anchor, 'x')).toBe(`x\n${line}\n`);
  });

  it('does not match a longer anchor name with the same prefix', () => {
    const source = '// express-ts-config:module-routes-extra\n';

    expect(() => insertAtAnchor(source, 'module-routes', 'x', 'src/modules/index.ts')).toThrow(
      AnchorError,
    );
  });

  it('fails with instructions when the marker is missing', () => {
    expect(() =>
      insertAtAnchor('const a = 1;\n', 'module-routes', 'x', 'src/modules/index.ts'),
    ).toThrowError(/not found in src\/modules\/index\.ts[\s\S]*express-ts-config:module-routes/);
  });

  it('fails when the marker appears twice', () => {
    const source = '// express-ts-config:x\n// express-ts-config:x\n';

    expect(() => insertAtAnchor(source, 'x', 'y')).toThrowError(/more than once/);
  });

  it('ignores the marker text when it is not in a comment', () => {
    const source = "const s = 'express-ts-config:x';\n";

    expect(() => insertAtAnchor(source, 'x', 'y')).toThrow(AnchorError);
  });
});

describe('applyAnchors', () => {
  it('applies inserts to files in the plan', () => {
    const plan = new Plan();
    plan.addFile('src/modules/index.ts', modules);

    applyAnchors(plan, [
      {
        file: 'src/modules/index.ts',
        anchor: 'module-imports',
        content: "import { productsRouter } from './products/products.routes.js';",
      },
    ]);

    expect(plan.getFile('src/modules/index.ts')).toContain(
      "import { productsRouter } from './products/products.routes.js';\n// express-ts-config:module-imports",
    );
  });

  it('fails when the target file is not in the plan', () => {
    expect(() =>
      applyAnchors(new Plan(), [{ file: 'src/app.ts', anchor: 'app-routes', content: 'x' }]),
    ).toThrow(AnchorError);
  });
});

describe('import anchors', () => {
  it('sorts module specifiers like Biome', () => {
    // The order Biome 2.6 produces for these specifiers.
    const biomeOrder = [
      'node:fs',
      '@scope/x',
      'express',
      'zod',
      '../../q.js',
      '../a.js',
      './a/b.js',
      './a.js',
      './a-b.js',
      './a9.js',
      './a10.js',
      './B.js',
      './c.js',
      './z.js',
    ];
    const shuffled = [...biomeOrder].reverse();

    expect(shuffled.sort(compareImportSources)).toEqual(biomeOrder);
  });

  it('puts an import at its sorted place in the block above the marker', () => {
    const content = [
      "import express from 'express';",
      "import { a } from './core/a.js';",
      "import { m } from './modules/index.js';",
      '// express-ts-config:app-imports',
      '',
      'export const app = express();',
    ].join('\n');

    const result = insertAtAnchor(
      content,
      'app-imports',
      "import { d } from './docs/docs.js';\nimport { z } from './zeta.js';",
    );

    expect(result.split('\n').slice(0, 6)).toEqual([
      "import express from 'express';",
      "import { a } from './core/a.js';",
      "import { d } from './docs/docs.js';",
      "import { m } from './modules/index.js';",
      "import { z } from './zeta.js';",
      '// express-ts-config:app-imports',
    ]);
    // Inserting again changes nothing.
    expect(insertAtAnchor(result, 'app-imports', "import { d } from './docs/docs.js';")).toBe(
      result,
    );
  });
});
