import type { Messages } from '../i18n/index.js';
import { PRESET_VERSION, type PresetProblem } from './schema.js';

/** Message for a preset that cannot be used; `source` is its name or URL. */
export function presetProblemMessage(
  m: Messages,
  source: string,
  problem: PresetProblem | { kind: 'not-found' },
  dir: string,
): string {
  switch (problem.kind) {
    case 'not-found':
      return m.preset.notFound(source, dir);
    case 'not-json':
      return m.preset.notJson(source, problem.message);
    case 'unsupported-version':
      return m.preset.unsupportedVersion(source, problem.version, PRESET_VERSION);
    case 'invalid':
      return m.preset.invalid(source, problem.issues);
  }
}
