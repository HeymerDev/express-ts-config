import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import type { Env } from '../config/env.js';
import { createLogger } from '../core/logger.js';
import { createTestApp, testEnv } from '../test/app.js';
import { createOpenApiDocument } from './openapi.js';

/** The app with some environment values changed. */
function appWith(overrides: Partial<Env>) {
  const env = { ...testEnv, ...overrides };
  return createApp({ env, logger: createLogger(env) });
}

describe('OpenAPI document', () => {
  it('documents GET /health from its Zod schema', () => {
    const document = createOpenApiDocument();

    expect(document.paths?.['/health']?.get?.responses).toHaveProperty('200');
    expect(document.components?.schemas).toHaveProperty('HealthResponse');
  });
});

describe('GET /docs', () => {
  const app = createTestApp();

  it('serves the document as JSON', async () => {
    const response = await request(app).get('/docs/openapi.json');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty(['paths', '/health', 'get']);
  });

  it('serves Swagger UI', async () => {
    const response = await request(app).get('/docs/');

    expect(response.status).toBe(200);
    expect(response.text).toContain('swagger-ui');
  });

  it('adds the trailing slash the page needs', async () => {
    const response = await request(app).get('/docs');

    expect(response.status).toBe(301);
    expect(response.headers.location).toBe('/docs/');
  });

  it('is off in production', async () => {
    const response = await request(appWith({ NODE_ENV: 'production' })).get('/docs/openapi.json');

    expect(response.status).toBe(404);
  });

  it('can be turned on in production with OPENAPI_ENABLED', async () => {
    const app = appWith({ NODE_ENV: 'production', OPENAPI_ENABLED: true });
    const response = await request(app).get('/docs/openapi.json');

    expect(response.status).toBe(200);
  });
});
