import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { META_FILE } from '../brand.js';
import { Answers } from '../config/schema.js';
import type { ProjectMeta } from '../project/meta.js';

const ProjectMetaFile = z.object({
  cliVersion: z.string(),
  // Unknown keys are allowed: a newer CLI may have added answers.
  answers: Answers.omit({ projectName: true, git: true, install: true }).loose(),
});

export interface FoundProject {
  /** Folder that holds the metadata file. */
  root: string;
  meta: ProjectMeta;
}

export type FindProjectResult =
  | { ok: true; project: FoundProject }
  | { ok: false; problem: 'not-found' }
  | { ok: false; problem: 'invalid'; file: string; message: string };

/**
 * Finds the project created by the CLI that contains `cwd`: the closest folder, going up,
 * with the metadata file (design §8, R11.5).
 */
export async function findProject(cwd: string): Promise<FindProjectResult> {
  let dir = path.resolve(cwd);
  for (;;) {
    const file = path.join(dir, META_FILE);
    let text: string | undefined;
    try {
      text = await readFile(file, 'utf8');
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT' && code !== 'ENOTDIR') throw error;
    }

    if (text !== undefined) {
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch (error) {
        return { ok: false, problem: 'invalid', file, message: (error as Error).message };
      }
      const result = ProjectMetaFile.safeParse(json);
      if (!result.success) {
        const message = result.error.issues
          .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
          .join('; ');
        return { ok: false, problem: 'invalid', file, message };
      }
      return { ok: true, project: { root: dir, meta: result.data } };
    }

    const parent = path.dirname(dir);
    if (parent === dir) return { ok: false, problem: 'not-found' };
    dir = parent;
  }
}
