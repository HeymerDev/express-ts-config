import type { Messages } from './types.js';

export const en: Messages = {
  description: 'Scaffold production-ready Express + TypeScript APIs in one command.',
  help: {
    usage: 'Usage',
    arguments: 'Arguments',
    options: 'Options',
    projectName: 'Folder and package name ("." = current folder)',
    orm: 'ORM to use',
    linter: 'Linter and formatter',
    docker: 'Dockerfile and docker-compose',
    ci: 'GitHub Actions workflow',
    gitHooks: 'Run the linter before each commit',
    openapi: 'OpenAPI docs at /docs',
    git: 'Initialize a git repository',
    install: 'Install dependencies',
    packageManager: 'Package manager (detected by default)',
    preset: 'Use a saved preset or one from an https URL',
    trustPreset: 'Do not ask to confirm a preset from a URL',
    yes: 'Use defaults for anything not specified',
    force: 'Write into a folder that is not empty',
    lang: 'Language of the CLI',
    help: 'Show this help',
    version: 'Show the version',
  },
  errors: {
    helpHint: 'Run with --help to see the available options.',
    invalidValue: (flag, value, allowed) =>
      `Invalid value "${value}" for ${flag}. Allowed values: ${allowed.join(', ')}.`,
    tooManyPositionals: (values) => `Expected a single project name, got: ${values.join(' ')}`,
    missingAnswers: (flags) =>
      [
        'Some answers are missing and there is no interactive terminal to ask them.',
        'Pass these flags, or use --yes to accept the defaults:',
        ...flags.map((flag) => `  ${flag}`),
      ].join('\n'),
    invalidName: (name, problems) =>
      [`"${name}" is not a valid package name:`, ...problems.map((p) => `  - ${p}`)].join('\n'),
    nameProblems: {
      empty: 'it cannot be empty',
      'too-long': 'it cannot be longer than 214 characters',
      uppercase: 'it cannot contain uppercase letters',
      'leading-dot-or-underscore': 'it cannot start with a dot or an underscore',
      spaces: 'it cannot contain spaces',
      'invalid-chars': 'it can only contain letters, numbers, "-", "." and "_"',
      reserved: 'it is a reserved name',
    },
  },
};
