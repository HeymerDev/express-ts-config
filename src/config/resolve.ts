import { DEFAULTS, FALLBACK_PACKAGE_MANAGER } from './defaults.js';
import { type AnswerKey, Answers, ASK_ORDER, type PackageManager } from './schema.js';

export type PartialAnswers = Partial<Answers>;

/** Partial answers where a key may also be present with `undefined` (as Zod's `.partial()` makes them). */
export type LooseAnswers = { [K in keyof Answers]?: Answers[K] | undefined };

/** Asks the user for the given keys, in order, and returns their answers (R2). */
export type AskFn = (keys: AnswerKey[], known: PartialAnswers) => Promise<PartialAnswers>;

export interface ResolveInput {
  /** Answers from flags, including `projectName` from the positional argument. */
  flags: PartialAnswers;
  /** Answers from a preset; never contains `projectName` (design §7.1). */
  preset?: Omit<LooseAnswers, 'projectName'> | undefined;
  /** `--yes`: fill anything missing with the defaults. */
  yes: boolean;
  /** Whether there is a terminal to ask questions in. */
  interactive: boolean;
  /** Package manager that launched the CLI, if known (R4.1). */
  detectedPackageManager?: PackageManager | undefined;
  ask?: AskFn | undefined;
}

export type ResolveError =
  | { kind: 'missing'; keys: AnswerKey[] }
  | { kind: 'invalid'; issues: { key: string; message: string }[] };

export type ResolveResult = { ok: true; answers: Answers } | { ok: false; error: ResolveError };

function withoutUndefined<T extends object>(
  value: T,
): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as {
    [K in keyof T]?: Exclude<T[K], undefined>;
  };
}

/**
 * Resolves the final answers with the priority `flags > preset > questions > defaults`
 * (design §4.3). Only the keys still missing are asked or defaulted.
 */
export async function resolveAnswers(input: ResolveInput): Promise<ResolveResult> {
  let answers: PartialAnswers = {
    ...withoutUndefined(input.preset ?? {}),
    ...withoutUndefined(input.flags),
  };

  // The package manager is never asked: preset/flag win, then detection, then npm.
  answers.packageManager ??= input.detectedPackageManager ?? FALLBACK_PACKAGE_MANAGER;

  if (input.yes) {
    answers = { ...DEFAULTS, ...answers };
  }

  const missing = ASK_ORDER.filter((key) => answers[key] === undefined);
  if (missing.length > 0) {
    if (!input.interactive || !input.ask) {
      return { ok: false, error: { kind: 'missing', keys: missing } };
    }
    const asked = await input.ask(missing, answers);
    answers = { ...answers, ...withoutUndefined(asked) };

    const stillMissing = ASK_ORDER.filter((key) => answers[key] === undefined);
    if (stillMissing.length > 0) {
      return { ok: false, error: { kind: 'missing', keys: stillMissing } };
    }
  }

  const parsed = Answers.safeParse(answers);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        kind: 'invalid',
        issues: parsed.error.issues.map((issue) => ({
          key: issue.path.join('.'),
          message: issue.message,
        })),
      },
    };
  }
  return { ok: true, answers: parsed.data };
}
