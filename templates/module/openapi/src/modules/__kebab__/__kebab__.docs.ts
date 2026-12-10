import type { OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';
import {
  __Singular__IdSchema,
  __Singular__Schema,
  Create__Singular__Schema,
  Update__Singular__Schema,
} from './__kebab__.schemas.js';

// The `id` makes the schema a reusable component: `#/components/schemas/__Singular__`.
const __Singular__ = __Singular__Schema.meta({ id: '__Singular__' });

const json = <T>(schema: T) => ({ content: { 'application/json': { schema } } });
const notFound = { description: '__Singular__ not found' };
const invalid = { description: 'The request is not valid' };

export function register__Plural__Docs(registry: OpenAPIRegistry): void {
  const tags = ['__kebab__'];

  registry.registerPath({
    method: 'get',
    path: '/__kebab__',
    tags,
    summary: 'List __plural__',
    responses: { 200: { description: 'Every __singular__', ...json(__Singular__.array()) } },
  });

  registry.registerPath({
    method: 'post',
    path: '/__kebab__',
    tags,
    summary: 'Create a __singular__',
    request: { body: json(Create__Singular__Schema) },
    responses: { 201: { description: 'Created', ...json(__Singular__) }, 400: invalid },
  });

  registry.registerPath({
    method: 'get',
    path: '/__kebab__/{id}',
    tags,
    summary: 'Get a __singular__',
    request: { params: __Singular__IdSchema },
    responses: { 200: { description: 'The __singular__', ...json(__Singular__) }, 404: notFound },
  });

  registry.registerPath({
    method: 'patch',
    path: '/__kebab__/{id}',
    tags,
    summary: 'Update a __singular__',
    request: { params: __Singular__IdSchema, body: json(Update__Singular__Schema) },
    responses: {
      200: { description: 'Updated', ...json(__Singular__) },
      400: invalid,
      404: notFound,
    },
  });

  registry.registerPath({
    method: 'delete',
    path: '/__kebab__/{id}',
    tags,
    summary: 'Delete a __singular__',
    request: { params: __Singular__IdSchema },
    responses: { 204: { description: 'Deleted' }, 404: notFound },
  });
}
