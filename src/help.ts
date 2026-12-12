import { LINTERS, ORMS, PACKAGE_MANAGERS } from './config/schema.js';
import { LANGS, type Messages } from './i18n/index.js';

function table(rows: readonly (readonly [string, string])[]): string[] {
  const width = Math.max(...rows.map(([left]) => left.length)) + 2;
  return rows.map(([left, right]) => `  ${left.padEnd(width)}${right}`);
}

export function helpText(m: Messages, bin: string, version: string, name = bin): string {
  const h = m.help;
  return [
    `${name} v${version}`,
    '',
    m.description,
    '',
    `${h.usage}:`,
    `  ${bin} [project-name] [options]`,
    `  ${bin} preset <list | show <name> | remove <name>>`,
    `  ${bin} generate module <name>`,
    '',
    `${h.arguments}:`,
    ...table([['project-name', h.projectName]]),
    '',
    `${h.commands}:`,
    ...table([
      ['preset', h.presetCommand],
      ['generate', h.generateCommand],
    ]),
    '',
    `${h.options}:`,
    ...table([
      [`--orm <${ORMS.join('|')}>`, h.orm],
      [`--linter <${LINTERS.join('|')}>`, h.linter],
      ['--[no-]docker', h.docker],
      ['--[no-]ci', h.ci],
      ['--[no-]git-hooks', h.gitHooks],
      ['--[no-]openapi', h.openapi],
      ['--[no-]git', h.git],
      ['--[no-]install', h.install],
      [`--package-manager <${PACKAGE_MANAGERS.join('|')}>`, h.packageManager],
      ['--preset <name|url>', h.preset],
      ['--trust-preset', h.trustPreset],
      ['-y, --yes', h.yes],
      ['--force', h.force],
      [`--lang <${LANGS.join('|')}>`, h.lang],
      ['-h, --help', h.help],
      ['-v, --version', h.version],
    ]),
    '',
  ].join('\n');
}
