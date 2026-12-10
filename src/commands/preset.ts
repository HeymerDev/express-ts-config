import { EXIT_OK, EXIT_USAGE } from '../exit-codes.js';
import type { Messages } from '../i18n/index.js';
import type { Io } from '../io.js';
import { presetProblemMessage } from '../presets/messages.js';
import { parsePreset } from '../presets/schema.js';
import { isValidPresetName, listPresets, readPresetText, removePreset } from '../presets/store.js';

export interface PresetCommandDeps {
  m: Messages;
  io: Io;
  /** Folder of the saved presets (design §7.2). */
  dir: string;
  bin: string;
}

/** `preset list | show <name> | remove <name>` (R5.6). */
export async function presetCommand(
  args: readonly string[],
  deps: PresetCommandDeps,
): Promise<number> {
  const { m, io, dir } = deps;
  const [action, name, ...rest] = args;

  if (action === 'list' && name === undefined) {
    const names = await listPresets(dir);
    if (names.length === 0) {
      io.stdout(`${m.preset.listEmpty(dir)}\n`);
    } else {
      io.stdout(`${m.preset.listTitle(dir)}\n${names.map((n) => `  ${n}`).join('\n')}\n`);
    }
    return EXIT_OK;
  }

  if ((action !== 'show' && action !== 'remove') || name === undefined || rest.length > 0) {
    io.stderr(`${m.preset.usage(deps.bin)}\n`);
    return EXIT_USAGE;
  }
  if (!isValidPresetName(name)) {
    io.stderr(`${m.preset.invalidName(name)}\n`);
    return EXIT_USAGE;
  }

  if (action === 'remove') {
    if (!(await removePreset(dir, name))) {
      io.stderr(`${m.preset.notFound(name, dir)}\n`);
      return EXIT_USAGE;
    }
    io.stdout(`${m.preset.removed(name)}\n`);
    return EXIT_OK;
  }

  const text = await readPresetText(dir, name);
  if (text === undefined) {
    io.stderr(`${m.preset.notFound(name, dir)}\n`);
    return EXIT_USAGE;
  }
  io.stdout(text.endsWith('\n') ? text : `${text}\n`);

  // Shown even when invalid, so it can be fixed, but the problem is reported.
  const parsed = parsePreset(text);
  if (!parsed.ok) {
    io.stderr(`${presetProblemMessage(m, name, parsed.problem, dir)}\n`);
    return EXIT_USAGE;
  }
  return EXIT_OK;
}
