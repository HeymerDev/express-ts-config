import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { FLAG_FOR, type ParsedFlags } from '../config/flags.js';
import { projectTarget, validateProjectName } from '../config/project-name.js';
import { type AskFn, resolveAnswers } from '../config/resolve.js';
import type { AnswerKey, Answers } from '../config/schema.js';
import { createEnvFile } from '../engine/env.js';
import { WriteAbortedError, withInterruptSignal, writeFiles } from '../engine/write.js';
import {
  EXIT_CANCELLED,
  EXIT_GENERATION,
  EXIT_NOT_EMPTY,
  EXIT_OK,
  EXIT_USAGE,
} from '../exit-codes.js';
import { CLI_SPEC_ENV, type GeneratedProject, generateProject } from '../generate.js';
import type { Messages } from '../i18n/index.js';
import type { Io } from '../io.js';
import { installCommand, runCommand } from '../pm/commands.js';
import { detectPackageManager } from '../pm/detect.js';
import type { CommandRunner } from '../pm/run.js';
import { presetProblemMessage } from '../presets/messages.js';
import {
  downloadPreset,
  type FetchFn,
  isPresetUrl,
  REMOTE_LIMITS,
  suggestedPresetName,
} from '../presets/remote.js';
import { type PresetAnswers, presetFromAnswers } from '../presets/schema.js';
import { isValidPresetName, loadPreset, presetExists, savePreset } from '../presets/store.js';
import { answerRows, CancelledError } from '../prompts/create.js';
import type { SaveQuestion } from '../prompts/preset.js';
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
  presets: PresetDeps;
}

export interface PresetDeps {
  /** Folder of the saved presets (design §7.2). */
  dir: string;
  /** `$schema` written in saved presets. */
  schemaUrl: string;
  fetch: FetchFn;
  /** Asks to use a preset downloaded from a URL, after it was shown (R5.4). */
  confirmRemote: () => Promise<boolean>;
  /** Asks whether to save a preset and its name; undefined to skip (R5.1). */
  askName: (input: SaveQuestion) => Promise<string | undefined>;
}

interface LoadedPreset {
  answers: PresetAnswers;
  /** Set for a preset downloaded from a URL. */
  url?: string;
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

  let introShown = false;
  const intro = () => {
    if (!introShown) ui.intro(m.prompts.intro);
    introShown = true;
  };

  const askedKeys: AnswerKey[] = [];
  let preset: LoadedPreset | undefined;
  let answers: Answers;
  try {
    if (flags.preset !== undefined) {
      const loaded = await loadPresetFlag(flags, deps, intro);
      if (typeof loaded === 'number') return loaded;
      preset = loaded;
    }

    const result = await resolveAnswers({
      flags: fromArg ? { ...flags.answers, projectName: fromArg.name } : flags.answers,
      preset: preset?.answers,
      yes: flags.yes,
      interactive: deps.interactive,
      detectedPackageManager: detectPackageManager(deps.env.npm_config_user_agent),
      ask: async (keys, known) => {
        intro();
        askedKeys.push(...keys);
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

    if (askedKeys.length > 0) {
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

  intro();
  ui.step(m.create.writing(shownDir));

  const cliSpec = deps.env[CLI_SPEC_ENV];
  const project = await generateProject(answers, {
    cliVersion: deps.cliVersion,
    ...(cliSpec ? { cliSpec } : {}),
  });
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
  if (deps.interactive) await offerToSavePreset(answers, askedKeys, preset, deps);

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

/**
 * Loads `--preset`: a saved preset by name, or one from an https URL that is shown and
 * confirmed before use (R5.3, R5.4). Resolves to an exit code when it cannot be used.
 */
async function loadPresetFlag(
  flags: ParsedFlags,
  deps: CreateDeps,
  intro: () => void,
): Promise<LoadedPreset | number> {
  const { m, io, ui } = deps;
  const value = flags.preset ?? '';

  if (!isPresetUrl(value)) {
    if (!isValidPresetName(value)) {
      io.stderr(`${m.preset.invalidName(value)}\n`);
      return EXIT_USAGE;
    }
    const loaded = await loadPreset(deps.presets.dir, value);
    if (!loaded.ok) {
      io.stderr(`${presetProblemMessage(m, value, loaded.problem, deps.presets.dir)}\n`);
      return EXIT_USAGE;
    }
    return { answers: loaded.answers };
  }

  const downloaded = await downloadPreset(value, deps.presets.fetch);
  if (!downloaded.ok) {
    const { problem } = downloaded;
    const reasons = m.preset.reasons;
    let message: string;
    switch (problem.kind) {
      case 'not-https':
        message = m.preset.downloadFailed(value, reasons.notHttps);
        break;
      case 'insecure-redirect':
        message = m.preset.downloadFailed(value, reasons.insecureRedirect);
        break;
      case 'timeout':
        message = m.preset.downloadFailed(value, reasons.timeout(REMOTE_LIMITS.timeoutMs / 1000));
        break;
      case 'too-large':
        message = m.preset.downloadFailed(value, reasons.tooLarge(REMOTE_LIMITS.maxBytes / 1024));
        break;
      case 'http-status':
        message = m.preset.downloadFailed(value, reasons.httpStatus(problem.status));
        break;
      case 'network':
        message = m.preset.downloadFailed(value, problem.message);
        break;
      default:
        message = presetProblemMessage(m, value, problem, deps.presets.dir);
    }
    io.stderr(`${message}\n`);
    return EXIT_USAGE;
  }

  // Shown always, so what was used stays in the output, even with --trust-preset.
  intro();
  ui.note(answerRows(downloaded.answers, m), m.preset.remoteTitle(value));
  if (!flags.trustPreset) {
    if (!deps.interactive) {
      io.stderr(`${m.preset.remoteNeedsTrust}\n`);
      return EXIT_USAGE;
    }
    if (!(await deps.presets.confirmRemote())) {
      ui.warn(m.preset.declined);
      return EXIT_CANCELLED;
    }
  }
  return { answers: downloaded.answers, url: value };
}

/**
 * After an interactive generation, offers to save the answers as a preset (R5.1), or to
 * keep a preset downloaded from a URL (design §7.3). Never fails the command.
 */
async function offerToSavePreset(
  answers: Answers,
  askedKeys: readonly AnswerKey[],
  preset: LoadedPreset | undefined,
  deps: CreateDeps,
): Promise<void> {
  const { m, ui } = deps;
  const askedChoices = askedKeys.some((key) => key !== 'projectName');
  if (!askedChoices && !preset?.url) return;

  const toSave = askedChoices ? presetFromAnswers(answers) : (preset?.answers ?? {});
  try {
    const name = await deps.presets.askName({
      question: askedChoices ? m.preset.offerSave : m.preset.offerSaveRemote,
      suggested: askedChoices ? undefined : suggestedPresetName(preset?.url ?? ''),
      exists: (candidate) => presetExists(deps.presets.dir, candidate),
    });
    if (name === undefined) return;
    const file = await savePreset(deps.presets.dir, name, toSave, deps.presets.schemaUrl);
    ui.success(m.preset.saved(name, file));
  } catch (error) {
    if (error instanceof CancelledError) return;
    ui.warn(m.preset.saveFailed(error instanceof Error ? error.message : String(error)));
  }
}
