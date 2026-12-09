import type { OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';
import { HealthResponseSchema } from './health.schemas.js';

// The `id` makes the schema a reusable component: `#/components/schemas/HealthResponse`.
const HealthResponse = HealthResponseSchema.meta({ id: 'HealthResponse' });

export function registerHealthDocs(registry: OpenAPIRegistry): void {
  const content = { 'application/json': { schema: HealthResponse } };

  registry.registerPath({
    method: 'get',
    path: '/health',
    tags: ['health'],
    summary: 'Health of the service and its resources',
    responses: {
      200: { description: 'Every resource is healthy', content },
      503: { description: 'At least one resource is not healthy', content },
    },
  });
}
