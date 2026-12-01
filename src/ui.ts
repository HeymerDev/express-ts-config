import * as clack from '@clack/prompts';
import pc from 'picocolors';
import type { Io } from './io.js';

/** Progress output of a command: styled in a terminal, plain lines otherwise. */
export interface Ui {
  intro(title: string): void;
  step(message: string): void;
  success(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  note(body: string, title: string): void;
  outro(message: string): void;
}

/** Plain lines for pipes, CI logs and tests. */
export function plainUi(io: Io): Ui {
  return {
    intro: (title) => io.stdout(`${title}\n`),
    step: (message) => io.stdout(`- ${message}\n`),
    success: (message) => io.stdout(`✔ ${message}\n`),
    warn: (message) => io.stderr(`! ${message}\n`),
    error: (message) => io.stderr(`✖ ${message}\n`),
    note: (body, title) => io.stdout(`\n${title}:\n${body.replace(/^/gm, '  ')}\n\n`),
    outro: (message) => io.stdout(`${message}\n`),
  };
}

/** Styled output for interactive terminals, matching the prompts. */
export function terminalUi(): Ui {
  return {
    intro: (title) => clack.intro(pc.inverse(` ${title} `)),
    step: (message) => clack.log.step(message),
    success: (message) => clack.log.success(message),
    warn: (message) => clack.log.warn(message),
    error: (message) => clack.log.error(message),
    note: (body, title) => clack.note(body, title),
    outro: (message) => clack.outro(message),
  };
}
