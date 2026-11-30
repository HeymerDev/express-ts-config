import { parseArgs } from 'node:util';
import pkg from '../package.json' with { type: 'json' };

export const EXIT_OK = 0;
export const EXIT_USAGE = 1;

export interface Io {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

const processIo: Io = {
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
};

export const version: string = pkg.version;

export function helpText(): string {
  return [
    `${pkg.name} v${version}`,
    '',
    pkg.description,
    '',
    'Usage:',
    `  ${pkg.name} [options]`,
    '',
    'Options:',
    '  -h, --help     Show this help',
    '  -v, --version  Show the version',
    '',
  ].join('\n');
}

export function run(argv: readonly string[], io: Io = processIo): number {
  let values: { help?: boolean; version?: boolean };

  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
      allowPositionals: true,
      strict: true,
    }));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    io.stderr(`${message}\n\nRun with --help to see the available options.\n`);
    return EXIT_USAGE;
  }

  if (values.version) {
    io.stdout(`${version}\n`);
    return EXIT_OK;
  }

  io.stdout(helpText());
  return EXIT_OK;
}
