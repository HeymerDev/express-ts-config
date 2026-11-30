import { parseArgs } from 'node:util';
import { LANGS, type Lang } from '../i18n/index.js';
import { type AnswerKey, type Answers, LINTERS, ORMS, PACKAGE_MANAGERS } from './schema.js';

/** Flags without the project name, which comes from the positional argument. */
export type FlagAnswers = Partial<Omit<Answers, 'projectName'>>;

export interface ParsedFlags {
  answers: FlagAnswers;
  /** Raw positional argument (`my-api`, `@acme/api` or `.`). */
  projectInput?: string;
  preset?: string;
  lang?: Lang;
  yes: boolean;
  force: boolean;
  trustPreset: boolean;
  help: boolean;
  version: boolean;
}

export type FlagError =
  | { kind: 'parse'; message: string }
  | { kind: 'invalid-value'; flag: string; value: string; allowed: readonly string[] }
  | { kind: 'too-many-positionals'; values: string[] };

export type FlagResult = { ok: true; flags: ParsedFlags } | { ok: false; error: FlagError };

/** How to provide each answer from the command line, used in error messages (R3.5). */
export const FLAG_FOR: Record<AnswerKey, string> = {
  projectName: '<project-name>',
  orm: `--orm <${ORMS.join('|')}>`,
  linter: `--linter <${LINTERS.join('|')}>`,
  docker: '--docker | --no-docker',
  ci: '--ci | --no-ci',
  gitHooks: '--git-hooks | --no-git-hooks',
  openapi: '--openapi | --no-openapi',
  git: '--git | --no-git',
  install: '--install | --no-install',
  packageManager: `--package-manager <${PACKAGE_MANAGERS.join('|')}>`,
};

class InvalidValue extends Error {
  constructor(
    readonly flag: string,
    readonly value: string,
    readonly allowed: readonly string[],
  ) {
    super(`Invalid value for ${flag}`);
  }
}

function oneOf<const T extends readonly string[]>(
  flag: string,
  value: string | undefined,
  allowed: T,
): T[number] | undefined {
  if (value === undefined) return undefined;
  if ((allowed as readonly string[]).includes(value)) return value;
  throw new InvalidValue(flag, value, allowed);
}

/** Copies only the defined values, so unset flags never override a preset or a default. */
function defined<T extends object>(input: { [K in keyof T]: T[K] | undefined }): Partial<T> {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}

/**
 * Finds a valid `--lang` in argv without parsing the rest, so errors in other flags
 * can still be reported in the requested language.
 */
export function peekLang(argv: readonly string[]): Lang | undefined {
  let found: Lang | undefined;
  argv.forEach((arg, index) => {
    const value = arg.startsWith('--lang=') ? arg.slice('--lang='.length) : undefined;
    const candidate = arg === '--lang' ? argv[index + 1] : value;
    if ((LANGS as readonly (string | undefined)[]).includes(candidate)) {
      found = candidate as Lang;
    }
  });
  return found;
}

/** Parses argv into answers and CLI options (R3.1, R3.4). Never prints or exits. */
export function parseFlags(argv: readonly string[]): FlagResult {
  let parsed: ReturnType<typeof parse>;
  try {
    parsed = parse(argv);
  } catch (error) {
    return {
      ok: false,
      error: { kind: 'parse', message: error instanceof Error ? error.message : String(error) },
    };
  }

  const { values, positionals } = parsed;
  if (positionals.length > 1) {
    return { ok: false, error: { kind: 'too-many-positionals', values: positionals } };
  }

  try {
    const answers = defined<FlagAnswers>({
      orm: oneOf('--orm', values.orm, ORMS),
      linter: oneOf('--linter', values.linter, LINTERS),
      packageManager: oneOf('--package-manager', values['package-manager'], PACKAGE_MANAGERS),
      docker: values.docker,
      ci: values.ci,
      gitHooks: values['git-hooks'],
      openapi: values.openapi,
      git: values.git,
      install: values.install,
    });
    const lang = oneOf('--lang', values.lang, LANGS);

    const flags: ParsedFlags = {
      answers,
      yes: values.yes ?? false,
      force: values.force ?? false,
      trustPreset: values['trust-preset'] ?? false,
      help: values.help ?? false,
      version: values.version ?? false,
    };
    if (positionals[0] !== undefined) flags.projectInput = positionals[0];
    if (values.preset !== undefined) flags.preset = values.preset;
    if (lang !== undefined) flags.lang = lang;

    return { ok: true, flags };
  } catch (error) {
    if (error instanceof InvalidValue) {
      return {
        ok: false,
        error: {
          kind: 'invalid-value',
          flag: error.flag,
          value: error.value,
          allowed: error.allowed,
        },
      };
    }
    throw error;
  }
}

function parse(argv: readonly string[]) {
  return parseArgs({
    args: [...argv],
    allowPositionals: true,
    allowNegative: true,
    strict: true,
    options: {
      orm: { type: 'string' },
      linter: { type: 'string' },
      docker: { type: 'boolean' },
      ci: { type: 'boolean' },
      'git-hooks': { type: 'boolean' },
      openapi: { type: 'boolean' },
      git: { type: 'boolean' },
      install: { type: 'boolean' },
      'package-manager': { type: 'string' },
      preset: { type: 'string' },
      'trust-preset': { type: 'boolean' },
      yes: { type: 'boolean', short: 'y' },
      force: { type: 'boolean' },
      lang: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  });
}
