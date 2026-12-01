import cors from 'cors';
import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import type { Env } from '../config/env.js';

type SecurityEnv = Pick<Env, 'CORS_ORIGIN' | 'RATE_LIMIT_WINDOW_MS' | 'RATE_LIMIT_MAX'>;

export function corsOrigins(value: string): '*' | string[] {
  if (value.trim() === '*') return '*';
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

/** Security headers, CORS and rate limiting, configured from the environment. */
export function security(env: SecurityEnv): RequestHandler[] {
  return [
    helmet(),
    cors({ origin: corsOrigins(env.CORS_ORIGIN) }),
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    }),
  ];
}
