import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { normalizePlanPath } from './paths.js';

export class WriteConflictError extends Error {
  constructor(readonly files: readonly string[]) {
    super(`These files already exist: ${files.join(', ')}`);
    this.name = 'WriteConflictError';
  }
}

export class WriteAbortedError extends Error {
  constructor() {
    super('Writing was cancelled');
    this.name = 'WriteAbortedError';
  }
}

export interface WriteOptions {
  /** Absolute path of the project folder. */
  targetDir: string;
  /** Overwrite existing files (`--force`). Only used when the folder exists. */
  overwrite?: boolean;
  /** Aborting it stops the write and rolls back (R2.4). */
  signal?: AbortSignal;
  /** Called after each file is written. */
  onFileWritten?: (file: string) => void;
}

export interface WriteResult {
  /** `new`: written to a temp folder and renamed. `existing`: written in place. */
  mode: 'new' | 'existing';
  written: string[];
  /** Files that existed and were overwritten (`--force`). */
  overwritten: string[];
}

async function exists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

function checkAborted(signal: AbortSignal | undefined): void {
  if (signal?.aborted) throw new WriteAbortedError();
}

/** Windows can briefly lock a fresh folder (antivirus, indexer), so retry the rename. */
async function renameWithRetry(from: string, to: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(from, to);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (attempt >= 4 || (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES')) throw error;
      await new Promise((resolve) => setTimeout(resolve, 100 * (attempt + 1)));
    }
  }
}

/**
 * Writes the files with rollback on any failure (design §5.6):
 * - Folder does not exist: write into a sibling temp folder, then rename it. On failure the
 *   temp folder is removed, so nothing is left behind.
 * - Folder exists (`.` or `--force`): write in place, tracking what was created or
 *   overwritten. On failure created files and folders are removed and overwritten files
 *   restored; anything that was already there is left untouched.
 */
export async function writeFiles(
  files: ReadonlyMap<string, string>,
  options: WriteOptions,
): Promise<WriteResult> {
  const entries = [...files].map(([file, content]) => [normalizePlanPath(file), content] as const);
  checkAborted(options.signal);

  if (!(await exists(options.targetDir))) {
    return writeToNewFolder(entries, options);
  }
  return writeInPlace(entries, options);
}

async function writeToNewFolder(
  entries: readonly (readonly [string, string])[],
  options: WriteOptions,
): Promise<WriteResult> {
  const parent = path.dirname(options.targetDir);
  const temp = path.join(
    parent,
    `.${path.basename(options.targetDir)}-tmp-${randomBytes(4).toString('hex')}`,
  );

  await mkdir(parent, { recursive: true });
  try {
    await mkdir(temp);
    for (const [file, content] of entries) {
      checkAborted(options.signal);
      const absolute = path.join(temp, file);
      await mkdir(path.dirname(absolute), { recursive: true });
      await writeFile(absolute, content);
      options.onFileWritten?.(file);
    }
    checkAborted(options.signal);
    await renameWithRetry(temp, options.targetDir);
  } catch (error) {
    await rm(temp, { recursive: true, force: true });
    throw error;
  }

  return { mode: 'new', written: entries.map(([file]) => file), overwritten: [] };
}

async function writeInPlace(
  entries: readonly (readonly [string, string])[],
  options: WriteOptions,
): Promise<WriteResult> {
  const existing: string[] = [];
  for (const [file] of entries) {
    if (await exists(path.join(options.targetDir, file))) existing.push(file);
  }
  if (existing.length > 0 && !options.overwrite) {
    throw new WriteConflictError(existing);
  }

  const createdFiles: string[] = [];
  const createdDirs: string[] = [];
  const backups = new Map<string, Buffer>();

  try {
    for (const [file, content] of entries) {
      checkAborted(options.signal);
      const absolute = path.join(options.targetDir, file);

      const firstCreatedDir = await mkdir(path.dirname(absolute), { recursive: true });
      if (firstCreatedDir) createdDirs.push(firstCreatedDir);

      if (existing.includes(file)) {
        backups.set(absolute, await readFile(absolute));
      } else {
        createdFiles.push(absolute);
      }
      await writeFile(absolute, content);
      options.onFileWritten?.(file);
    }
  } catch (error) {
    await rollbackInPlace(createdFiles, createdDirs, backups);
    throw error;
  }

  return { mode: 'existing', written: entries.map(([file]) => file), overwritten: existing };
}

async function rollbackInPlace(
  createdFiles: readonly string[],
  createdDirs: readonly string[],
  backups: ReadonlyMap<string, Buffer>,
): Promise<void> {
  for (const [file, content] of backups) {
    await writeFile(file, content);
  }
  for (const file of createdFiles) {
    await rm(file, { force: true });
  }
  // Folders created by this write only contain files from this write.
  for (const dir of [...createdDirs].reverse()) {
    await rm(dir, { recursive: true, force: true });
  }
}

/**
 * Runs `task` with an AbortSignal that fires on Ctrl+C (R2.4), so a write in progress
 * rolls back instead of leaving half a project.
 */
export async function withInterruptSignal<T>(
  task: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  const onSigint = () => controller.abort();
  process.once('SIGINT', onSigint);
  try {
    return await task(controller.signal);
  } finally {
    process.off('SIGINT', onSigint);
  }
}
