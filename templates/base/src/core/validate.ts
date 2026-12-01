import type { RequestHandler, Response } from 'express';
import type { z } from 'zod';
import { ValidationError } from './errors.js';

export interface RequestSchemas {
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
}

export type Validated<S extends RequestSchemas> = {
  [K in keyof S]: S[K] extends z.ZodType ? z.output<S[K]> : never;
};

const LOCATIONS = ['params', 'query', 'body'] as const;

/**
 * Validates `params`, `query` and `body` with Zod. In Express 5 `req.query` is read-only,
 * so the parsed values are stored in `res.locals.validated`; read them with `validated()`.
 */
export function validate(schemas: RequestSchemas): RequestHandler {
  return (req, res, next) => {
    const output: Record<string, unknown> = {};
    const issues: { location: string; path: string; message: string }[] = [];

    for (const location of LOCATIONS) {
      const schema = schemas[location];
      if (!schema) continue;
      const result = schema.safeParse(req[location]);
      if (result.success) {
        output[location] = result.data;
      } else {
        for (const issue of result.error.issues) {
          issues.push({ location, path: issue.path.map(String).join('.'), message: issue.message });
        }
      }
    }

    if (issues.length > 0) {
      next(new ValidationError(issues));
      return;
    }
    res.locals.validated = output;
    next();
  };
}

/** Typed access to the values parsed by `validate(schemas)`. */
export function validated<S extends RequestSchemas>(res: Response, _schemas: S): Validated<S> {
  return res.locals.validated as Validated<S>;
}
