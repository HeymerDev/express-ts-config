import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, NotFoundError } from './errors.js';

/** Every error response has this shape. */
export interface ErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.path} not found`));
};

function clientStatus(error: unknown): number | undefined {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : undefined;
}

/**
 * Turns any error into a JSON response. Unexpected errors are logged and, in production,
 * answered with a generic message so internal details never leak.
 */
export function errorHandler({ isProduction }: { isProduction: boolean }): ErrorRequestHandler {
  return (error: unknown, req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }

    if (error instanceof AppError) {
      const body: ErrorBody = { error: { code: error.code, message: error.message } };
      if (error.details !== undefined) body.error.details = error.details;
      res.status(error.status).json(body);
      return;
    }

    // Errors from Express itself, like invalid JSON (400) or a body that is too large (413).
    const status = clientStatus(error);
    if (status !== undefined) {
      const message = error instanceof Error ? error.message : 'Bad request';
      res.status(status).json({ error: { code: 'BAD_REQUEST', message } } satisfies ErrorBody);
      return;
    }

    req.log.error({ err: error }, 'Unhandled error');
    const message =
      isProduction || !(error instanceof Error) ? 'Internal server error' : error.message;
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message } } satisfies ErrorBody);
  };
}
