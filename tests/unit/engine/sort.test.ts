import { describe, expect, it } from 'vitest';
import { compareNames, sortNamedImports } from '../../../src/engine/sort.js';

describe('compareNames', () => {
  it('orders names like Biome', () => {
    // The order Biome 2.6 produces for these names.
    const biomeOrder = [
      '_x',
      'apple',
      'CreateProductSchema',
      'createProductsService',
      'Product',
      'ProductIdSchema',
      'ProductSchema',
      'ProductsRepository',
      'product2',
      'product10',
      'T',
      'Zeta',
    ];

    expect([...biomeOrder].reverse().sort(compareNames)).toEqual(biomeOrder);
  });
});

describe('sortNamedImports', () => {
  it('sorts the names of each import, keeping a single line', () => {
    const code = "import { ProductSchema, type T, CreateProductSchema } from './x.js';\n";

    expect(sortNamedImports(code)).toBe(
      "import { CreateProductSchema, ProductSchema, type T } from './x.js';\n",
    );
  });

  it('keeps one name per line', () => {
    const code = [
      'import type {',
      '  Product,',
      '  CreateProductInput,',
      '  UpdateProductInput,',
      "} from './products.schemas.js';",
      '',
    ].join('\n');

    expect(sortNamedImports(code)).toBe(
      [
        'import type {',
        '  CreateProductInput,',
        '  Product,',
        '  UpdateProductInput,',
        "} from './products.schemas.js';",
        '',
      ].join('\n'),
    );
  });

  it('sorts by the local name, like Biome', () => {
    const code = "import { type ModuleList, modules as allModules, b as a } from './x.js';\n";

    expect(sortNamedImports(code)).toBe(
      "import { b as a, modules as allModules, type ModuleList } from './x.js';\n",
    );
  });

  it('leaves default and namespace imports alone', () => {
    const code = "import express from 'express';\nimport * as z from 'zod';\n";

    expect(sortNamedImports(code)).toBe(code);
  });
});
