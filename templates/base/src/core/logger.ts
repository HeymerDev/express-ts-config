import { randomUUID } from 'node:crypto';
import { type Logger, pino } from 'pino';
import { pinoHttp } from 'pino-http';
import type { Env } from '../config/env.js';

/** JSON logs in production, readable logs in development (pino-pretty is a dev dependency). */
export function createLogger(env: Pick<Env, 'NODE_ENV' | 'LOG_LEVEL'>): Logger {
  if (env.NODE_ENV === 'development') {
    return pino({
      level: env.LOG_LEVEL,
      transport: { target: 'pino-pretty', options: { colorize: true } },
    });
  }
  return pino({ level: env.LOG_LEVEL });
}

/** Logs every request with a request id, taken from `x-request-id` or generated. */
export function requestLogger(logger: Logger) {
  return pinoHttp({
    logger,
    genReqId: (req, res) => {
      const header = req.headers['x-request-id'];
      const id = typeof header === 'string' && header.length > 0 ? header : randomUUID();
      res.setHeader('x-request-id', id);
      return id;
    },
  });
}
