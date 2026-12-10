import * as clack from '@clack/prompts';
import { DEFAULTS } from '../config/defaults.js';
import { validateProjectName } from '../config/project-name.js';
import type { AskFn, LooseAnswers, PartialAnswers } from '../config/resolve.js';
import { type AnswerKey, type Answers, LINTERS, ORMS } from '../config/schema.js';
import type { Messages } from '../i18n/index.js';

export class CancelledError extends Error {
  constructor() {
    super('Cancelled by the user');
    this.name = 'CancelledError';
  }
}

function unlessCancelled<T>(value: T): Exclude<T, symbol> {
  if (clack.isCancel(value)) throw new CancelledError();
  return value as Exclude<T, symbol>;
}

async function askOne(key: AnswerKey, m: Messages): Promise<PartialAnswers> {
  const message = key === 'packageManager' ? key : m.prompts.questions[key];

  switch (key) {
    case 'projectName': {
      const value = await clack.text({
        message,
        placeholder: m.prompts.projectNamePlaceholder,
        validate: (input) => {
          const problems = validateProjectName(input ?? '');
          return problems.length === 0
            ? undefined
            : problems.map((problem) => m.errors.nameProblems[problem]).join(', ');
        },
      });
      return { projectName: unlessCancelled(value) };
    }
    case 'orm': {
      const value = await clack.select({
        message,
        initialValue: DEFAULTS.orm,
        options: ORMS.map((orm) => ({ value: orm, label: m.prompts.ormLabels[orm] })),
      });
      return { orm: unlessCancelled(value) };
    }
    case 'linter': {
      const value = await clack.select({
        message,
        initialValue: DEFAULTS.linter,
        options: LINTERS.map((linter) => ({
          value: linter,
          label: m.prompts.linterLabels[linter],
        })),
      });
      return { linter: unlessCancelled(value) };
    }
    case 'packageManager':
      // Never asked: detected or passed as a flag (R4).
      return {};
    default: {
      const value = await clack.confirm({ message, initialValue: DEFAULTS[key] });
      return { [key]: unlessCancelled(value) };
    }
  }
}

/** Asks the missing answers one by one, in the order of R2.1. Ctrl+C throws `CancelledError`. */
export function createAsk(m: Messages): AskFn {
  return async (keys) => {
    let answers: PartialAnswers = {};
    for (const key of keys) {
      answers = { ...answers, ...(await askOne(key, m)) };
    }
    return answers;
  };
}

const SWITCHES = ['docker', 'ci', 'gitHooks', 'openapi', 'git', 'install'] as const;

/** `label: value` rows for the answers that are set, in the order of the summary. */
export function answerRows(answers: LooseAnswers, m: Messages): string {
  const labels = m.prompts.summaryLabels;
  const yesNo = (value: boolean) => (value ? m.prompts.yes : m.prompts.no);
  const rows: [string, string | undefined][] = [
    [labels.projectName, answers.projectName],
    [labels.orm, answers.orm && m.prompts.ormLabels[answers.orm]],
    [labels.linter, answers.linter && m.prompts.linterLabels[answers.linter]],
    ...SWITCHES.map((key): [string, string | undefined] => {
      const value = answers[key];
      return [labels[key], value === undefined ? undefined : yesNo(value)];
    }),
    [labels.packageManager, answers.packageManager],
  ];
  const set = rows.filter((row): row is [string, string] => row[1] !== undefined);
  const width = Math.max(0, ...set.map(([label]) => label.length)) + 2;
  return set.map(([label, value]) => `${`${label}:`.padEnd(width)}${value}`).join('\n');
}

/** Summary shown before generating (R2.3). */
export function summary(answers: Answers, m: Messages): string {
  return answerRows(answers, m);
}

export async function confirmCreate(m: Messages): Promise<boolean> {
  return unlessCancelled(await clack.confirm({ message: m.prompts.confirm, initialValue: true }));
}
