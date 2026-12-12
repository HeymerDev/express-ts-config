import { parseArgs } from 'node:util';
import * as clack from '@clack/prompts';
import pkg from '../package.json' with { type: 'json' };
import { type CreateDeps, create, type PresetDeps } from './commands/create.js';
import { generateCommand } from './commands/generate.js';
import { presetCommand } from './commands/preset.js';
import { type FlagError, parseFlags, peekLang } from './config/flags.js';
import { EXIT_OK, EXIT_USAGE } from './exit-codes.js';
import { helpText } from './help.js';
import { detectLang, type Messages, messages, systemLocale } from './i18n/index.js';
import { type Io, processIo } from './io.js';
import { type CommandRunner, spawnCommand } from './pm/run.js';
import { presetsDir } from './presets/store.js';
import { confirmCreate, createAsk, summary } from './prompts/create.js';
import { askPresetName, confirmRemotePreset } from './prompts/preset.js';
import { plainUi, terminalUi, type Ui } from './ui.js';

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
  /** Output of the commands. Defaults to styled output in a terminal, plain lines otherwise. */
  ui?: Ui;
  /** Overrides for tests: the presets folder, `fetch` and the preset questions. */
  presets?: Partial<PresetDeps>;
  /** Overrides for tests of `generate`: how commands run and the current time. */
  generate?: { run?: CommandRunner; now?: () => Date };
}

export const version: string = pkg.version;
export const packageName: string = pkg.name;
/**
 * How the usage texts run the CLI. The package is scoped, so its name is not a command;
 * `npx` works anywhere and, inside a generated project, runs the version pinned there (D2).
 */
export const bin = `npx ${packageName}`;

/** JSON Schema of the preset format, published with the package (design §7.1). */
export const presetSchemaUrl = `https://unpkg.com/${packageName}@${version.split('.')[0]}/schema/preset.json`;

/** First arguments that run a subcommand instead of creating a project. */
const PRESET_COMMAND = 'preset';
const GENERATE_COMMAND = 'generate';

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
  const dir = options.presets?.dir ?? presetsDir({ env });

  if (argv[0] === PRESET_COMMAND) {
    return runPresetCommand(argv.slice(1), { io, env, locale: options.locale, dir });
  }
  if (argv[0] === GENERATE_COMMAND) {
    const args = argv.slice(1);
    const m = messages(
      detectLang({ flag: peekLang(args), env, intlLocale: options.locale ?? systemLocale() }),
    );
    return generateCommand(args, {
      m,
      io,
      cwd: options.cwd ?? process.cwd(),
      bin,
      run: options.generate?.run ?? spawnCommand,
      ...(options.generate?.now ? { now: options.generate.now } : {}),
    });
  }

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
    io.stdout(helpText(m, bin, version, packageName));
    return EXIT_OK;
  }

  const interactive = options.interactive ?? Boolean(process.stdin.isTTY && process.stdout.isTTY);

  return create(result.flags, {
    m,
    io,
    ui: options.ui ?? (interactive ? terminalUi() : plainUi(io)),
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
    presets: {
      dir,
      schemaUrl: presetSchemaUrl,
      fetch: options.presets?.fetch ?? fetch,
      confirmRemote: options.presets?.confirmRemote ?? (() => confirmRemotePreset(m)),
      askName: options.presets?.askName ?? ((input) => askPresetName(m, input)),
    },
  });
}

/** `preset list | show <name> | remove <name>`, with `--lang` and `--help`. */
async function runPresetCommand(
  args: readonly string[],
  options: {
    io: Io;
    env: Readonly<Record<string, string | undefined>>;
    locale: string | undefined;
    dir: string;
  },
): Promise<number> {
  const { io } = options;
  const m = messages(
    detectLang({
      flag: peekLang(args),
      env: options.env,
      intlLocale: options.locale ?? systemLocale(),
    }),
  );

  let parsed: { values: { lang?: string; help?: boolean }; positionals: string[] };
  try {
    parsed = parseArgs({
      args: [...args],
      allowPositionals: true,
      strict: true,
      options: { lang: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    io.stderr(`${message}\n\n${m.preset.usage(bin)}\n`);
    return EXIT_USAGE;
  }

  if (parsed.values.help) {
    io.stdout(`${m.preset.usage(bin)}\n`);
    return EXIT_OK;
  }
  return presetCommand(parsed.positionals, { m, io, dir: options.dir, bin });
}
