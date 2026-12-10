/** Exit codes of the CLI (design §11). */
export const EXIT_OK = 0;
/** Invalid flag or name, or missing answers without an interactive terminal. */
export const EXIT_USAGE = 1;
/** The target folder is not empty and --force was not passed, or the module already exists. */
export const EXIT_NOT_EMPTY = 2;
/** Generation failed; whatever was written has been rolled back. */
export const EXIT_GENERATION = 3;
/** Cancelled by the user (Ctrl+C or declining the summary). */
export const EXIT_CANCELLED = 130;
