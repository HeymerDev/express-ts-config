import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { CLI_ID } from '../brand.js';
import {
  PRESET_VERSION,
  type PresetAnswers,
  type PresetFile,
  type PresetParseResult,
  parsePreset,
} from './schema.js';

export interface PresetsDirInput {
  env: Readonly<Record<string, string | undefined>>;
  platform?: NodeJS.Platform;
  home?: string;
}

/** Folder of the saved presets in the user's config folder, by OS (design §7.2). */
export function presetsDir({ env, platform = process.platform, home }: PresetsDirInput): string {
  const homeDir = home ?? os.homedir();
  const join = platform === 'win32' ? path.win32.join : path.posix.join;
  let configDir: string;
  if (platform === 'win32') {
    configDir = env.APPDATA || join(homeDir, 'AppData', 'Roaming');
  } else if (platform === 'darwin') {
    configDir = join(homeDir, 'Library', 'Application Support');
  } else {
    configDir = env.XDG_CONFIG_HOME || join(homeDir, '.config');
  }
  return join(configDir, CLI_ID, 'presets');
}

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Lowercase letters, numbers and single hyphens, so the name is a safe file name. */
export function isValidPresetName(name: string): boolean {
  return name.length <= 64 && NAME.test(name);
}

function presetPath(dir: string, name: string): string {
  if (!isValidPresetName(name)) throw new Error(`Invalid preset name: ${name}`);
  return path.join(dir, `${name}.json`);
}

/** Names of the saved presets, sorted. An empty list when the folder does not exist. */
export async function listPresets(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir);
    return entries
      .filter((entry) => entry.endsWith('.json'))
      .map((entry) => entry.slice(0, -'.json'.length))
      .filter(isValidPresetName)
      .sort();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

/** Raw text of a saved preset, or undefined when it does not exist. */
export async function readPresetText(dir: string, name: string): Promise<string | undefined> {
  try {
    return await readFile(presetPath(dir, name), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

export type LoadResult = PresetParseResult | { ok: false; problem: { kind: 'not-found' } };

export async function loadPreset(dir: string, name: string): Promise<LoadResult> {
  const text = await readPresetText(dir, name);
  if (text === undefined) return { ok: false, problem: { kind: 'not-found' } };
  return parsePreset(text);
}

export async function presetExists(dir: string, name: string): Promise<boolean> {
  return (await readPresetText(dir, name)) !== undefined;
}

/** Saves (or replaces) a preset. `schemaUrl` lets editors validate the file. */
export async function savePreset(
  dir: string,
  name: string,
  answers: PresetAnswers,
  schemaUrl?: string,
): Promise<string> {
  const file: PresetFile = {
    ...(schemaUrl ? { $schema: schemaUrl } : {}),
    version: PRESET_VERSION,
    answers,
  };
  const target = presetPath(dir, name);
  await mkdir(dir, { recursive: true });
  await writeFile(target, `${JSON.stringify(file, null, 2)}\n`);
  return target;
}

/** Deletes a preset. Resolves to false when it did not exist. */
export async function removePreset(dir: string, name: string): Promise<boolean> {
  if (!(await presetExists(dir, name))) return false;
  await rm(presetPath(dir, name));
  return true;
}
