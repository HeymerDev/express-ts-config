import { OpenAPIRegistry, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { registerHealthDocs } from '../modules/health/health.docs.js';
// {{cliId}}:openapi-imports

/**
 * Builds the OpenAPI 3.1 document from the Zod schemas of every module.
 * Each module documents its routes in `<module>.docs.ts` and is listed here.
 */
export function createOpenApiDocument() {
  const registry = new OpenAPIRegistry();
  const moduleDocs: Array<(registry: OpenAPIRegistry) => void> = [
    registerHealthDocs,
    // {{cliId}}:openapi-modules
  ];
  for (const register of moduleDocs) {
    register(registry);
  }

  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: '3.1.0',
    info: { title: '{{projectName}}', version: '0.1.0' },
  });
}
