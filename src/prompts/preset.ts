import * as clack from '@clack/prompts';
import type { Messages } from '../i18n/index.js';
import { isValidPresetName } from '../presets/store.js';
import { CancelledError } from './create.js';

function unlessCancelled<T>(value: T): Exclude<T, symbol> {
  if (clack.isCancel(value)) throw new CancelledError();
  return value as Exclude<T, symbol>;
}

export async function confirmRemotePreset(m: Messages): Promise<boolean> {
  return unlessCancelled(
    await clack.confirm({ message: m.preset.confirmRemote, initialValue: false }),
  );
}

export interface SaveQuestion {
  /** First question: whether to save at all. */
  question: string;
  suggested?: string | undefined;
  exists: (name: string) => Promise<boolean>;
}

/**
 * Asks whether to save a preset and under which name (R5.1). Resolves to undefined
 * when the user says no or declines to replace an existing preset.
 */
export async function askPresetName(m: Messages, input: SaveQuestion): Promise<string | undefined> {
  const save = unlessCancelled(
    await clack.confirm({ message: input.question, initialValue: false }),
  );
  if (!save) return undefined;

  const name = unlessCancelled(
    await clack.text({
      message: m.preset.namePrompt,
      ...(input.suggested ? { placeholder: input.suggested, defaultValue: input.suggested } : {}),
      validate: (value) => {
        const candidate = value || input.suggested || '';
        return isValidPresetName(candidate) ? undefined : m.preset.invalidName(candidate);
      },
    }),
  );
  if (await input.exists(name)) {
    const replace = unlessCancelled(
      await clack.confirm({ message: m.preset.overwrite(name), initialValue: false }),
    );
    if (!replace) return undefined;
  }
  return name;
}
