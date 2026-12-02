import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { parseEnv } from '../../config/env.js';
import { resources } from '../../core/lifecycle.js';
import { createLogger } from '../../core/logger.js';

const env = parseEnv({ NODE_ENV: 'test', LOG_LEVEL: 'silent', CORS_ORIGIN: '*' });
const app = createApp({ env, logger: createLogger(env) });

describe('GET /health', () => {
  const initialResources = [...resources];

  afterEach(() => {
    resources.splice(0, resources.length, ...initialResources);
  });

  it('reports the service as healthy', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok' });
    expect(response.headers['x-request-id']).toBeTypeOf('string');
  });

  it('answers 503 when a resource is not healthy', async () => {
    resources.push({ name: 'fake-db', check: () => Promise.resolve(false) });

    const response = await request(app).get('/health');

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ status: 'error', checks: { 'fake-db': 'error' } });
  });
});

describe('unknown routes', () => {
  it('answer 404 with the JSON error format', async () => {
    const response = await request(app).get('/nope');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route GET /nope not found' },
    });
  });
});
