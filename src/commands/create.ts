import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { FLAG_FOR, type ParsedFlags } from '../config/flags.js';
import { projectTarget, validateProjectName } from '../config/project-name.js';
import { type AskFn, resolveAnswers } from '../config/resolve.js';
import type { Answers } from '../config/schema.js';
import { createEnvFile } from '../engine/env.js';
import { WriteAbortedError, withInterruptSignal, writeFiles } from '../engine/write.js';
import {
  EXIT_CANCELLED,
  EXIT_GENERATION,
  EXIT_NOT_EMPTY,
  EXIT_OK,
  EXIT_USAGE,
} from '../exit-codes.js';
import { type GeneratedProject, generateProject } from '../generate.js';
import type { Messages } from '../i18n/index.js';
import type { Io } from '../io.js';
import { installCommand, runCommand } from '../pm/commands.js';
import { detectPackageManager } from '../pm/detect.js';
import type { CommandRunner } from '../pm/run.js';
import { CancelledError } from '../prompts/create.js';
import type { Ui } from '../ui.js';

export interface CreateDeps {
  m: Messages;
  io: Io;
  ui: Ui;
  cwd: string;
  env: Readonly<Record<string, string | undefined>>;
  interactive: boolean;
  cliVersion: string;
  ask: AskFn;
  /** Shows the summary and asks to continue (R2.3). Only called after questions. */
  confirm: (answers: Answers) => Promise<boolean>;
  run: CommandRunner;
}

async function isNonEmptyDir(dir: string): Promise<boolean> {
  try {
    return (await readdir(dir)).length > 0;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') return false;
    if (code === 'ENOTDIR') return true;
    throw error;
  }
}

function quoteIfNeeded(value: string): string {
  return /\s/.test(value) ? `"${value}"` : value;
}

/** `create`: resolve answers, generate the project, write it and run the final steps (R1–R4). */
export async function create(flags: ParsedFlags, deps: CreateDeps): Promise<number> {
  const { m, ui } = deps;
  const fromArg = flags.projectInput ? projectTarget(flags.projectInput, deps.cwd) : undefined;

  let asked = false;
  let answers: Answers;
  try {
    const result = await resolveAnswers({
      flags: fromArg ? { ...flags.answers, projectName: fromArg.name } : flags.answers,
      yes: flags.yes,
      interactive: deps.interactive,
      detectedPackageManager: detectPackageManager(deps.env.npm_config_user_agent),
      ask: async (keys, known) => {
        if (!asked) ui.intro(m.prompts.intro);
        asked = true;
        return deps.ask(keys, known);
      },
    });

    if (!result.ok) {
      if (result.error.kind === 'missing') {
        deps.io.stderr(`${m.errors.missingAnswers(result.error.keys.map((k) => FLAG_FOR[k]))}\n`);
      } else if (result.error.issues.some((issue) => issue.key === 'projectName')) {
        const name = fromArg?.name ?? '';
        const problems = validateProjectName(name).map((p) => m.errors.nameProblems[p]);
        deps.io.stderr(`${m.errors.invalidName(name, problems)}\n`);
      } else {
        const issues = result.error.issues.map((issue) => `${issue.key}: ${issue.message}`);
        deps.io.stderr(`${m.errors.invalidAnswers(issues)}\n`);
      }
      return EXIT_USAGE;
    }
    answers = result.answers;

    if (asked) {
      if (!(await deps.confirm(answers))) throw new CancelledError();
    }
  } catch (error) {
    if (error instanceof CancelledError) {
      ui.warn(m.prompts.cancelled);
      return EXIT_CANCELLED;
    }
    throw error;
  }

  const target = fromArg ?? projectTarget(answers.projectName, deps.cwd);
  const shownDir = target.inPlace ? '.' : path.relative(deps.cwd, target.dir) || '.';

  if (!flags.force && (await isNonEmptyDir(target.dir))) {
    deps.io.stderr(`${m.create.notEmpty(shownDir)}\n`);
    return EXIT_NOT_EMPTY;
  }

  if (!asked) ui.intro(m.prompts.intro);
  ui.step(m.create.writing(shownDir));

  const project = await generateProject(answers, { cliVersion: deps.cliVersion });
  try {
    const written = await withInterruptSignal((signal) =>
      writeFiles(project.files, { targetDir: target.dir, overwrite: flags.force, signal }),
    );
    ui.success(m.create.written(written.written.length));
    if (written.overwritten.length > 0) ui.warn(m.create.overwritten(written.overwritten));
  } catch (error) {
    if (error instanceof WriteAbortedError) {
      ui.warn(m.prompts.cancelled);
      return EXIT_CANCELLED;
    }
    ui.error(m.create.writeFailed(error instanceof Error ? error.message : String(error)));
    return EXIT_GENERATION;
  }

  const installed = await finalSteps(answers, target.dir, project, deps);

  const pm = answers.packageManager;
  const steps = [
    ...(target.inPlace ? [] : [`cd ${quoteIfNeeded(shownDir)}`]),
    ...(installed
      ? []
      : [installCommand(pm), ...project.afterInstall.map((script) => runCommand(pm, script))]),
    ...project.nextSteps,
    runCommand(pm, 'dev'),
  ];
  ui.note(steps.join('\n'), m.create.nextSteps);
  ui.outro(m.create.done);
  return EXIT_OK;
}

/**
 * Steps after writing (design §5.7). A failure here never undoes the project.
 * Resolves to true when the dependencies were installed and the post-install scripts ran.
 */
async function finalSteps(
  answers: Answers,
  dir: string,
  project: GeneratedProject,
  deps: CreateDeps,
): Promise<boolean> {
  const { m, ui } = deps;

  const env = await createEnvFile(dir, project.env);
  ui.success(env === 'created' ? m.create.envCreated : m.create.envExists);

  if (answers.git) {
    const insideRepo =
      (await deps.run('git', ['rev-parse', '--is-inside-work-tree'], {
        cwd: dir,
        stdio: 'ignore',
      })) === 0;
    if (insideRepo) {
      ui.step(m.create.gitInsideRepo);
    } else if ((await deps.run('git', ['init'], { cwd: dir, stdio: 'ignore' })) === 0) {
      ui.success(m.create.gitInit);
    } else {
      ui.warn(m.create.gitFailed);
    }
  }

  if (!answers.install) return false;

  const pm = answers.packageManager;
  const command = installCommand(pm);
  ui.step(m.create.installing(command));
  if ((await deps.run(pm, ['install'], { cwd: dir, stdio: 'inherit' })) !== 0) {
    ui.warn(m.create.installFailed(command));
    return false;
  }

  for (const script of project.afterInstall) {
    const scriptCommand = runCommand(pm, script);
    ui.step(m.create.running(scriptCommand));
    if ((await deps.run(pm, ['run', script], { cwd: dir, stdio: 'inherit' })) !== 0) {
      ui.warn(m.create.scriptFailed(scriptCommand));
    }
  }
  return true;
}
