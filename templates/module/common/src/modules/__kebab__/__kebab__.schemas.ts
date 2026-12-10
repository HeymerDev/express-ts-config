import { z } from 'zod';
import type { RequestSchemas } from '../../core/validate.js';

/** A __singular__ as the repository returns it. Add fields here, in the schemas and in the database. */
export interface __Singular__ {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

/** A __singular__ as the API sends it: dates become ISO strings in JSON. */
export const __Singular__Schema = z.object({
  id: z.uuid(),
  name: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const Create__Singular__Schema = z.object({
  name: z.string().trim().min(1).max(200),
});

/** Only the fields sent are changed. `exactOptional()` keeps `undefined` out of the type. */
export const Update__Singular__Schema = z.object({
  name: Create__Singular__Schema.shape.name.exactOptional(),
});

export const __Singular__IdSchema = z.object({
  id: z.uuid(),
});

export type Create__Singular__Input = z.infer<typeof Create__Singular__Schema>;
export type Update__Singular__Input = z.infer<typeof Update__Singular__Schema>;

/** What `validate()` checks on each route. */
export const __plural__Requests = {
  get: { params: __Singular__IdSchema },
  create: { body: Create__Singular__Schema },
  update: { params: __Singular__IdSchema, body: Update__Singular__Schema },
  remove: { params: __Singular__IdSchema },
} satisfies Record<string, RequestSchemas>;
