import { createMemory__Plural__Repository } from './__kebab__.memory-repository.js';
import type { __Plural__Repository } from './__kebab__.service.js';

// TODO: the project has no database yet, so __plural__ are kept in memory and lost on
// restart. Replace this with a repository that uses your database.
export const __plural__Repository: __Plural__Repository = createMemory__Plural__Repository();
