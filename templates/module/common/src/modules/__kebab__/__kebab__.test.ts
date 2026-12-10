import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from '../../test/app.js';
import { createMemory__Plural__Repository } from './__kebab__.memory-repository.js';
import { create__Plural__Router } from './__kebab__.routes.js';

// The routes run with an in-memory repository, so these tests need no database.
let app: ReturnType<typeof createTestApp>;

beforeEach(() => {
  app = createTestApp({
    modules: [['/__kebab__', create__Plural__Router(createMemory__Plural__Repository())]],
  });
});

describe('/__kebab__', () => {
  it('creates a __singular__ and lists it', async () => {
    const created = await request(app).post('/__kebab__').send({ name: 'First' });

    expect(created.status).toBe(201);
    expect(created.body).toHaveProperty('id');
    expect(created.body).toMatchObject({ name: 'First' });

    const list = await request(app).get('/__kebab__');
    expect(list.status).toBe(200);
    expect(list.body).toEqual([created.body]);
  });

  it('gets, updates and deletes a __singular__', async () => {
    const created = (await request(app).post('/__kebab__').send({ name: 'First' })).body as {
      id: string;
    };
    const url = `/__kebab__/${created.id}`;

    expect((await request(app).get(url)).body).toEqual(created);

    const updated = await request(app).patch(url).send({ name: 'Renamed' });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ id: created.id, name: 'Renamed' });

    expect((await request(app).delete(url)).status).toBe(204);
    expect((await request(app).get(url)).status).toBe(404);
  });

  it('answers 404 for a __singular__ that does not exist', async () => {
    const response = await request(app).get(`/__kebab__/${randomUUID()}`);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  it('validates the body and the id', async () => {
    const invalidBody = await request(app).post('/__kebab__').send({ name: '' });
    expect(invalidBody.status).toBe(400);
    expect(invalidBody.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });

    const invalidId = await request(app).get('/__kebab__/not-an-id');
    expect(invalidId.status).toBe(400);
  });
});
