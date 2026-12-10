import { writeFile } from 'node:fs/promises';
import { formatJson } from '../src/engine/json.js';
import { presetJsonSchema } from '../src/presets/schema.js';

/** Writes `schema/preset.json`. A unit test fails when it is out of date. */
const target = new URL('../schema/preset.json', import.meta.url);
await writeFile(target, formatJson(presetJsonSchema()));
console.log(`Written ${target.pathname}`);
