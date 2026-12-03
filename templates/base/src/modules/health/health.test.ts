import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resources } from '../../core/lifecycle.js';
import { createTestApp } from '../../test/app.js';

const app = createTestApp();

describe('GET /health', () => {
  const registered = [...resources];

  // These tests use their own resources, so they do not need a real database.
  beforeEach(() => {
    resources.splice(0, resources.length);
  });

  afterEach(() => {
    resources.splice(0, resources.length, ...registered);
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
