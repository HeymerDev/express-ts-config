import type { NameProblem } from '../config/project-name.js';
import type { AnswerKey, Linter, Orm } from '../config/schema.js';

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
  prompts: {
    intro: string;
    questions: Record<Exclude<AnswerKey, 'packageManager'>, string>;
    projectNamePlaceholder: string;
    ormLabels: Record<Orm, string>;
    linterLabels: Record<Linter, string>;
    summaryTitle: string;
    summaryLabels: Record<AnswerKey, string>;
    yes: string;
    no: string;
    confirm: string;
    cancelled: string;
  };
  create: {
    notEmpty: (dir: string) => string;
    writing: (dir: string) => string;
    written: (count: number) => string;
    overwritten: (files: readonly string[]) => string;
    writeFailed: (message: string) => string;
    envCreated: string;
    envExists: string;
    gitInit: string;
    gitInsideRepo: string;
    gitFailed: string;
    installing: (command: string) => string;
    installFailed: (command: string) => string;
    running: (command: string) => string;
    scriptFailed: (command: string) => string;
    done: string;
    nextSteps: string;
  };
  errors: {
    helpHint: string;
    invalidValue: (flag: string, value: string, allowed: readonly string[]) => string;
    tooManyPositionals: (values: readonly string[]) => string;
    missingAnswers: (flags: readonly string[]) => string;
    invalidName: (name: string, problems: readonly string[]) => string;
    nameProblems: Record<NameProblem, string>;
    invalidAnswers: (issues: readonly string[]) => string;
  };
}
