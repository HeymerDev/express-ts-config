import type { NameProblem } from '../config/project-name.js';

export interface Messages {
  description: string;
  help: {
    usage: string;
    arguments: string;
    options: string;
    projectName: string;
    orm: string;
    linter: string;
    docker: string;
    ci: string;
    gitHooks: string;
    openapi: string;
    git: string;
    install: string;
    packageManager: string;
    preset: string;
    trustPreset: string;
    yes: string;
    force: string;
    lang: string;
    help: string;
    version: string;
  };
  errors: {
    helpHint: string;
    invalidValue: (flag: string, value: string, allowed: readonly string[]) => string;
    tooManyPositionals: (values: readonly string[]) => string;
    missingAnswers: (flags: readonly string[]) => string;
    invalidName: (name: string, problems: readonly string[]) => string;
    nameProblems: Record<NameProblem, string>;
  };
}
