import { META_FILE } from '../brand.js';
import type { Answers } from '../config/schema.js';

/** Answers that describe the project; `projectName`, `git` and `install` are one-off. */
export type ProjectAnswers = Omit<Answers, 'projectName' | 'git' | 'install'>;

export interface ProjectMeta {
  cliVersion: string;
  answers: ProjectAnswers;
}

export { META_FILE };

export function projectMeta(answers: Answers, cliVersion: string): ProjectMeta {
  const { projectName: _name, git: _git, install: _install, ...project } = answers;
  return { cliVersion, answers: project };
}

export function stringifyMeta(meta: ProjectMeta): string {
  return `${JSON.stringify(meta, null, 2)}\n`;
}
