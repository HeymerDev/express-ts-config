import type { Messages } from './types.js';

export const en: Messages = {
  description: 'Scaffold production-ready Express + TypeScript APIs in one command.',
  help: {
    usage: 'Usage',
    arguments: 'Arguments',
    options: 'Options',
    commands: 'Commands',
    presetCommand: 'Manage the saved presets',
    generateCommand: 'Add a module to a project created with this CLI',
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
  prompts: {
    intro: 'New Express + TypeScript project',
    questions: {
      projectName: 'Project name',
      orm: 'Which ORM do you want to use?',
      linter: 'Which linter and formatter?',
      docker: 'Add Docker (Dockerfile and docker-compose)?',
      ci: 'Add a GitHub Actions CI workflow?',
      gitHooks: 'Run the linter before each commit (git hooks)?',
      openapi: 'Add OpenAPI documentation at /docs?',
      git: 'Initialize a git repository?',
      install: 'Install dependencies now?',
    },
    projectNamePlaceholder: 'my-api',
    ormLabels: {
      prisma: 'Prisma (PostgreSQL)',
      drizzle: 'Drizzle (PostgreSQL)',
      sequelize: 'Sequelize (PostgreSQL)',
      mongoose: 'Mongoose (MongoDB)',
      none: 'None',
    },
    linterLabels: {
      'eslint-prettier': 'ESLint + Prettier',
      biome: 'Biome',
    },
    summaryTitle: 'Summary',
    summaryLabels: {
      projectName: 'Name',
      orm: 'ORM',
      linter: 'Linter',
      docker: 'Docker',
      ci: 'CI',
      gitHooks: 'Git hooks',
      openapi: 'OpenAPI',
      git: 'Git',
      install: 'Install',
      packageManager: 'Package manager',
    },
    yes: 'yes',
    no: 'no',
    confirm: 'Create the project?',
    cancelled: 'Cancelled. No files were created.',
  },
  create: {
    notEmpty: (dir) =>
      `The folder "${dir}" is not empty. Use another name, or --force to write into it.`,
    writing: (dir) => `Creating the project in ${dir}`,
    written: (count) => `${count} files created`,
    overwritten: (files) => `Overwritten (--force): ${files.join(', ')}`,
    writeFailed: (message) =>
      `The project could not be created; nothing was left behind.\n${message}`,
    envCreated: '.env created from .env.example',
    envExists: '.env already exists; it was not changed',
    gitInit: 'Git repository initialized',
    gitInsideRepo: 'The folder is already inside a git repository; skipped git init',
    gitFailed: 'Could not initialize git (is it installed?). You can run "git init" later.',
    installing: (command) => `Installing dependencies (${command})...`,
    installFailed: (command) =>
      `Dependencies could not be installed. The project is ready; retry with:\n  ${command}`,
    running: (command) => `Running ${command}...`,
    scriptFailed: (command) =>
      `"${command}" failed. The project is ready; retry with:\n  ${command}`,
    done: 'Project created',
    nextSteps: 'Next steps',
  },
  preset: {
    invalidName: (name) =>
      `"${name}" is not a valid preset name: use lowercase letters, numbers and hyphens.`,
    notFound: (name, dir) =>
      `Preset "${name}" not found in ${dir}. Run "preset list" to see the saved presets.`,
    invalid: (source, issues) =>
      [
        `The preset ${source} is not valid. Nothing was created:`,
        ...issues.map((i) => `  - ${i}`),
      ].join('\n'),
    notJson: (source, message) => `The preset ${source} is not valid JSON: ${message}`,
    unsupportedVersion: (source, version, supported) =>
      `The preset ${source} has format version ${version}, but this CLI supports up to version ${supported}. Update the CLI to use it.`,
    downloadFailed: (url, reason) => `Could not download the preset from ${url}: ${reason}`,
    reasons: {
      notHttps: 'only https:// URLs are allowed',
      insecureRedirect: 'it redirects to a URL that is not https',
      timeout: (seconds) => `no answer after ${seconds} seconds`,
      tooLarge: (kb) => `it is larger than ${kb} KB`,
      httpStatus: (status) => `the server answered ${status}`,
    },
    remoteTitle: (url) => `Preset from ${url}`,
    confirmRemote: 'Use this preset?',
    remoteNeedsTrust:
      'A preset from a URL has to be confirmed. Run in a terminal, or pass --trust-preset if you trust it.',
    declined: 'Preset not used. No files were created.',
    offerSave: 'Save these answers as a preset, to reuse them with --preset?',
    offerSaveRemote: 'Save this preset, to use it again by name?',
    namePrompt: 'Preset name',
    overwrite: (name) => `A preset named "${name}" already exists. Replace it?`,
    saved: (name, file) => `Preset saved in ${file}. Use it with --preset ${name}`,
    saveFailed: (message) => `The preset could not be saved: ${message}`,
    usage: (bin) => `Usage: ${bin} preset <list | show <name> | remove <name>>`,
    listEmpty: (dir) => `No presets saved yet (${dir}).`,
    listTitle: (dir) => `Presets in ${dir}:`,
    removed: (name) => `Preset "${name}" removed.`,
  },
  generate: {
    usage: (bin) =>
      [
        `Usage: ${bin} generate module <name> [--singular <name>]`,
        '',
        '  <name>             Module name in kebab-case and plural: products, order-items',
        '  --singular <name>  Singular when it cannot be guessed: people → person',
      ].join('\n'),
    invalidName: (name) =>
      `"${name}" is not a valid module name: use kebab-case (lowercase letters, numbers and hyphens, starting with a letter), like order-items.`,
    reservedName: (name) =>
      `"${name}" cannot be a module name because it clashes with a JavaScript word or a type the module uses. Choose another name.`,
    notInProject: (file) =>
      `This is not a project created with this CLI: no ${file} was found in this folder or above it. Nothing was changed.`,
    invalidProject: (file, message) => `${file} is not valid (${message}). Nothing was changed.`,
    exists: (paths) => `The module already exists: ${paths.join(', ')}. Nothing was changed.`,
    missingFile: (file) =>
      `${file} does not exist, so the module cannot be registered. Nothing was changed.`,
    anchorProblem: (message) => `${message}\nNothing was changed.`,
    failed: (message) =>
      `The module could not be written: ${message}\nThe changes were rolled back.`,
    done: (name, dir) => `Module ${name} created in ${dir}/`,
    created: 'Created',
    modified: 'Modified',
    formatFailed: (command) =>
      `The new files could not be formatted. Run "${command}" after installing the dependencies.`,
    prismaGenerate: 'Updating the Prisma client...',
    prismaGenerateFailed: (command) =>
      `The Prisma client could not be updated. Run "${command}" before the type check.`,
    nextSteps: 'Next steps',
    steps: {
      prisma: (migrate) => `Create the table in the database: ${migrate}`,
      drizzle: (generate, migrate) =>
        `Create the migration and apply it: ${generate}, then ${migrate}`,
      sequelize: (migrate) => `Create the table in the database: ${migrate}`,
      none: (file) =>
        `The project has no database: the data is kept in memory. Replace ${file} when you add one.`,
      fields: (dir) => `Add your fields to the schemas and the repository in ${dir}/`,
    },
  },
  errors: {
    helpHint: 'Run with --help to see the available options.',
    invalidAnswers: (issues) => ['Invalid answers:', ...issues.map((i) => `  - ${i}`)].join('\n'),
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
