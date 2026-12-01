import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WriteAbortedError, WriteConflictError, writeFiles } from '../../../src/engine/write.js';

const project = new Map([
  ['package.json', '{}\n'],
  ['src/app.ts', 'app\n'],
  ['src/core/errors.ts', 'errors\n'],
]);

/** The second path is inside a "folder" that is actually a file, so writing it fails. */
const failsHalfway = new Map([
  ['package.json', '{}\n'],
  ['src/app.ts', 'app\n'],
  ['src/app.ts/broken.ts', 'never written\n'],
]);

let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), 'write-'));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function tree(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'),
    )
    .sort();
}

describe('writeFiles into a new folder', () => {
  it('writes every file and leaves no temp folder', async () => {
    const target = path.join(root, 'my-api');
    const written: string[] = [];

    const result = await writeFiles(project, {
      targetDir: target,
      onFileWritten: (file) => written.push(file),
    });

    expect(result).toEqual({
      mode: 'new',
      written: ['package.json', 'src/app.ts', 'src/core/errors.ts'],
      overwritten: [],
    });
    expect(written).toEqual(result.written);
    expect(await tree(target)).toEqual(['package.json', 'src/app.ts', 'src/core/errors.ts']);
    expect(await readFile(path.join(target, 'src/app.ts'), 'utf8')).toBe('app\n');
    expect(await readdir(root)).toEqual(['my-api']);
  });

  it('creates missing parent folders', async () => {
    const target = path.join(root, 'nested', 'deeper', 'my-api');

    await writeFiles(project, { targetDir: target });

    expect(await tree(target)).toHaveLength(3);
  });

  it('leaves nothing behind when a write fails halfway (R16.1)', async () => {
    const target = path.join(root, 'my-api');

    await expect(writeFiles(failsHalfway, { targetDir: target })).rejects.toThrow();

    expect(await readdir(root)).toEqual([]);
  });

  it('rolls back when aborted halfway (R2.4)', async () => {
    const target = path.join(root, 'my-api');
    const controller = new AbortController();

    await expect(
      writeFiles(project, {
        targetDir: target,
        signal: controller.signal,
        onFileWritten: () => controller.abort(),
      }),
    ).rejects.toThrow(WriteAbortedError);

    expect(await readdir(root)).toEqual([]);
  });

  it('does nothing when already aborted', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      writeFiles(project, { targetDir: path.join(root, 'x'), signal: controller.signal }),
    ).rejects.toThrow(WriteAbortedError);
    expect(await readdir(root)).toEqual([]);
  });
});

describe('writeFiles into an existing folder', () => {
  it('writes into an empty folder in place', async () => {
    const result = await writeFiles(project, { targetDir: root });

    expect(result.mode).toBe('existing');
    expect(await tree(root)).toEqual(['package.json', 'src/app.ts', 'src/core/errors.ts']);
  });

  it('refuses to overwrite without --force and writes nothing (R1.5)', async () => {
    await writeFile(path.join(root, 'package.json'), 'mine\n');

    await expect(writeFiles(project, { targetDir: root })).rejects.toThrow(
      new WriteConflictError(['package.json']),
    );
    expect(await tree(root)).toEqual(['package.json']);
    expect(await readFile(path.join(root, 'package.json'), 'utf8')).toBe('mine\n');
  });

  it('overwrites with --force and reports the overwritten files', async () => {
    await writeFile(path.join(root, 'package.json'), 'mine\n');
    await writeFile(path.join(root, 'notes.txt'), 'keep\n');

    const result = await writeFiles(project, { targetDir: root, overwrite: true });

    expect(result.overwritten).toEqual(['package.json']);
    expect(await readFile(path.join(root, 'package.json'), 'utf8')).toBe('{}\n');
    expect(await readFile(path.join(root, 'notes.txt'), 'utf8')).toBe('keep\n');
  });

  it('restores the folder exactly as it was when a write fails (R16.1)', async () => {
    await writeFile(path.join(root, 'package.json'), 'mine\n');
    await mkdir(path.join(root, 'src'));
    await writeFile(path.join(root, 'src', 'existing.ts'), 'keep\n');

    await expect(writeFiles(failsHalfway, { targetDir: root, overwrite: true })).rejects.toThrow();

    expect(await tree(root)).toEqual(['package.json', 'src/existing.ts']);
    expect(await readFile(path.join(root, 'package.json'), 'utf8')).toBe('mine\n');
    expect(await readFile(path.join(root, 'src', 'existing.ts'), 'utf8')).toBe('keep\n');
  });

  it('removes the folders it created when aborted', async () => {
    const controller = new AbortController();
    let count = 0;

    await expect(
      writeFiles(project, {
        targetDir: root,
        signal: controller.signal,
        onFileWritten: () => {
          count++;
          if (count === 2) controller.abort();
        },
      }),
    ).rejects.toThrow(WriteAbortedError);

    expect(await readdir(root)).toEqual([]);
  });
});
