import pkg from '../package.json' with { type: 'json' };
import { type FlagError, parseFlags, peekLang } from './config/flags.js';
import { helpText } from './help.js';
import { detectLang, type Messages, messages, systemLocale } from './i18n/index.js';

export const EXIT_OK = 0;
export const EXIT_USAGE = 1;

export interface Io {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

export interface RunOptions {
  io?: Io;
  env?: Readonly<Record<string, string | undefined>>;
  locale?: string | undefined;
}

const processIo: Io = {
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
};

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

export function run(argv: readonly string[], options: RunOptions = {}): number {
  const io = options.io ?? processIo;
  const result = parseFlags(argv);
  const lang = detectLang({
    flag: result.ok ? result.flags.lang : peekLang(argv),
    env: options.env ?? process.env,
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

  // The create command arrives in task 4; until then every other call shows the help.
  io.stdout(helpText(m, bin, version));
  return EXIT_OK;
}
