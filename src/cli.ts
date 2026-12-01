import * as clack from '@clack/prompts';
import pkg from '../package.json' with { type: 'json' };
import { type CreateDeps, create } from './commands/create.js';
import { type FlagError, parseFlags, peekLang } from './config/flags.js';
import { EXIT_OK, EXIT_USAGE } from './exit-codes.js';
import { helpText } from './help.js';
import { detectLang, type Messages, messages, systemLocale } from './i18n/index.js';
import { type Io, processIo } from './io.js';
import { spawnCommand } from './pm/run.js';
import { confirmCreate, createAsk, summary } from './prompts/create.js';
import { plainUi, terminalUi } from './ui.js';

export { EXIT_OK, EXIT_USAGE } from './exit-codes.js';
export type { Io } from './io.js';

export interface RunOptions {
  io?: Io;
  env?: Readonly<Record<string, string | undefined>>;
  locale?: string | undefined;
  cwd?: string;
  /** Whether questions can be asked. Defaults to stdin and stdout being terminals. */
  interactive?: boolean;
  /** Overrides for tests. */
  create?: Partial<Pick<CreateDeps, 'ask' | 'confirm' | 'run'>>;
}

export const version: string = pkg.version;
export const bin: string = pkg.name;

export function formatFlagError(m: Messages, error: FlagError): string {
  switch (error.kind) {
    case 'parse':
      return error.message;
    case 'invalid-value':
      return m.errors.invalidValue(error.flag, error.value, error.allowed);
    case 'too-many-positionals':
      return m.errors.tooManyPositionals(error.values);
  }
}

export async function run(argv: readonly string[], options: RunOptions = {}): Promise<number> {
  const io = options.io ?? processIo;
  const env = options.env ?? process.env;
  const result = parseFlags(argv);
  const lang = detectLang({
    flag: result.ok ? result.flags.lang : peekLang(argv),
    env,
    intlLocale: options.locale ?? systemLocale(),
  });
  const m = messages(lang);

  if (!result.ok) {
    io.stderr(`${formatFlagError(m, result.error)}\n\n${m.errors.helpHint}\n`);
    return EXIT_USAGE;
  }
  if (result.flags.version) {
    io.stdout(`${version}\n`);
    return EXIT_OK;
  }
  if (result.flags.help) {
    io.stdout(helpText(m, bin, version));
    return EXIT_OK;
  }

  const interactive = options.interactive ?? Boolean(process.stdin.isTTY && process.stdout.isTTY);

  return create(result.flags, {
    m,
    io,
    ui: interactive ? terminalUi() : plainUi(io),
    cwd: options.cwd ?? process.cwd(),
    env,
    interactive,
    cliVersion: version,
    ask: options.create?.ask ?? createAsk(m),
    confirm:
      options.create?.confirm ??
      (async (answers) => {
        clack.note(summary(answers, m), m.prompts.summaryTitle);
        return confirmCreate(m);
      }),
    run: options.create?.run ?? spawnCommand,
  });
}
