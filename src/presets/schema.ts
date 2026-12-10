import { z } from 'zod';
import { Answers } from '../config/schema.js';

/** Newest preset format this CLI understands (design §7.1). */
export const PRESET_VERSION = 1;

/**
 * Answers a preset can hold: any answer except the project name, which belongs to each
 * project. Only data: an unknown field is an error, so a preset can never carry
 * scripts or commands (R5.8).
 */
export const PresetAnswers = Answers.omit({ projectName: true }).partial().strict();
export type PresetAnswers = z.infer<typeof PresetAnswers>;

export const PresetFile = z
  .object({
    $schema: z.string().optional(),
    version: z.number().int().positive(),
    answers: PresetAnswers,
  })
  .strict();
export type PresetFile = z.infer<typeof PresetFile>;

export type PresetProblem =
  | { kind: 'not-json'; message: string }
  | { kind: 'unsupported-version'; version: number }
  | { kind: 'invalid'; issues: string[] };

export type PresetParseResult =
  | { ok: true; answers: PresetAnswers }
  | { ok: false; problem: PresetProblem };

/** Validates the text of a preset file, saying which field fails (R5.7). */
export function parsePreset(text: string): PresetParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return {
      ok: false,
      problem: {
        kind: 'not-json',
        message: error instanceof Error ? error.message : String(error),
      },
    };
  }

  // Checked first: a newer format may fail the schema for reasons a newer CLI understands.
  const version = (data as { version?: unknown } | null)?.version;
  if (typeof version === 'number' && Number.isInteger(version) && version > PRESET_VERSION) {
    return { ok: false, problem: { kind: 'unsupported-version', version } };
  }

  const parsed = PresetFile.safeParse(data);
  if (!parsed.success) {
    return {
      ok: false,
      problem: {
        kind: 'invalid',
        issues: parsed.error.issues.map((issue) =>
          issue.path.length > 0 ? `${issue.path.join('.')}: ${issue.message}` : issue.message,
        ),
      },
    };
  }
  return { ok: true, answers: parsed.data.answers };
}

/** The answers worth saving: everything but the project name, in the order of the schema. */
export function presetFromAnswers(answers: Answers): PresetAnswers {
  const { projectName: _, ...rest } = answers;
  return rest;
}

/** JSON Schema of the preset file, published as `schema/preset.json` for editors. */
export function presetJsonSchema(): Record<string, unknown> {
  return {
    ...z.toJSONSchema(PresetFile, { target: 'draft-2020-12', io: 'input' }),
    title: 'Preset',
    description: 'Saved answers for creating Express + TypeScript projects without questions.',
  };
}
