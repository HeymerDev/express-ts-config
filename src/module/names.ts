/** Names of a module, derived from the kebab-case name given to `generate module` (§8). */
export interface ModuleNames {
  /** `order-items`: folder, file names and route path. */
  kebab: string;
  /** `orderItems`: prefix of values (`orderItemsRouter`). */
  plural: string;
  /** `OrderItems`: prefix of types (`OrderItemsService`). */
  Plural: string;
  /** `orderItem`. */
  singular: string;
  /** `OrderItem`: the entity type and the ORM model. */
  Singular: string;
  /** `order_items`: database table or collection. */
  table: string;
}

export type ModuleNameProblem = 'invalid' | 'reserved';

const KEBAB = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/** Plurals that the suffix rules get wrong. */
const IRREGULAR: Readonly<Record<string, string>> = {
  people: 'person',
  children: 'child',
  men: 'man',
  women: 'woman',
  mice: 'mouse',
  statuses: 'status',
  data: 'data',
};

/**
 * Names that would clash with what the module's code uses: the entity type is
 * `<Singular>` and the code uses these globals and imports.
 */
const RESERVED_TYPES = new Set([
  'Array',
  'Boolean',
  'Buffer',
  'Column',
  'DataType',
  'Date',
  'Error',
  'Express',
  'Function',
  'Map',
  'Model',
  'Number',
  'Object',
  'Promise',
  'Record',
  'Request',
  'Response',
  'Router',
  'Schema',
  'Set',
  'String',
  'Symbol',
  'Table',
]);

/** Words that cannot be a variable name (Drizzle exports each table as `<plural>`). */
const RESERVED_WORDS = new Set(
  (
    'await break case catch class const continue debugger default delete do else enum export ' +
    'extends false finally for function if implements import in instanceof interface let new ' +
    'null package private protected public return static super switch this throw true try ' +
    'typeof var void while with yield'
  ).split(' '),
);

/** Singular of an English word: `categories` → `category`, `boxes` → `box`, `users` → `user`. */
export function singularize(word: string): string {
  const irregular = IRREGULAR[word];
  if (irregular) return irregular;
  if (/[^aeiou]ies$/.test(word)) return `${word.slice(0, -3)}y`;
  if (/(?:ss|x|z|ch|sh)es$/.test(word)) return word.slice(0, -2);
  // `status`, `analysis` and `address` are already singular.
  if (/(?:us|is|ss)$/.test(word)) return word;
  if (/s$/.test(word)) return word.slice(0, -1);
  return word;
}

const pascal = (parts: readonly string[]) =>
  parts.map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('');
const camel = (parts: readonly string[]) => {
  const joined = pascal(parts);
  return joined.charAt(0).toLowerCase() + joined.slice(1);
};

/**
 * Derives every name of a module. The singular comes from the last word, unless given
 * (`generate module people --singular person`).
 */
export function moduleNames(kebab: string, singularOverride?: string): ModuleNames {
  const parts = kebab.split('-');
  const last = parts.at(-1) ?? kebab;
  const singularParts = singularOverride
    ? singularOverride.split('-')
    : [...parts.slice(0, -1), singularize(last)];
  return {
    kebab,
    plural: camel(parts),
    Plural: pascal(parts),
    singular: camel(singularParts),
    Singular: pascal(singularParts),
    table: parts.join('_'),
  };
}

/** Problems with a module name, or an empty list when it is valid. */
export function validateModuleName(kebab: string, singular?: string): ModuleNameProblem[] {
  if (kebab.length > 50 || !KEBAB.test(kebab)) return ['invalid'];
  if (singular !== undefined && (singular.length > 50 || !KEBAB.test(singular))) {
    return ['invalid'];
  }
  const names = moduleNames(kebab, singular);
  if (
    RESERVED_TYPES.has(names.Singular) ||
    RESERVED_TYPES.has(names.Plural) ||
    RESERVED_WORDS.has(names.plural) ||
    RESERVED_WORDS.has(names.singular)
  ) {
    return ['reserved'];
  }
  return [];
}

/** Values for the `__token__` placeholders of `templates/module/`. */
export function moduleTokens(names: ModuleNames): Record<string, string> {
  return {
    __kebab__: names.kebab,
    __plural__: names.plural,
    __Plural__: names.Plural,
    __singular__: names.singular,
    __Singular__: names.Singular,
    __table__: names.table,
  };
}

/**
 * Replaces the `__token__` placeholders in a module template or path. Module templates use
 * them because they are valid identifiers, so the templates stay valid TypeScript.
 */
export function renderTokens(content: string, tokens: Readonly<Record<string, string>>): string {
  return content.replace(
    /__(?:kebab|plural|Plural|singular|Singular|table|timestamp)__/g,
    (token) => {
      const value = tokens[token];
      if (value === undefined) throw new Error(`Unknown module token ${token}`);
      return value;
    },
  );
}
