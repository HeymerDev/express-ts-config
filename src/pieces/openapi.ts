import { editJson } from '../engine/json.js';
import { deps } from '../versions.js';
import { allowBuilds } from './pm/pnpm.js';
import { pieceFiles } from './template-files.js';
import type { Piece } from './types.js';

/**
 * OpenAPI document built from the Zod schemas of each module, with Swagger UI at `/docs`
 * (R10, design §6.5). Served outside production, or in production with `OPENAPI_ENABLED=true`.
 */
export const openapiPiece: Piece = {
  id: 'openapi',
  appliesWhen: (answers) => answers.openapi,
  files: pieceFiles('openapi'),
  packageJson: () => ({
    dependencies: deps('@asteasolutions/zod-to-openapi', 'swagger-ui-express'),
    devDependencies: deps('@types/swagger-ui-express'),
  }),
  env: () => [
    {
      name: 'OPENAPI_ENABLED',
      example: 'false',
      comment: 'Serve the API docs at /docs in production too. Always on in development.',
    },
  ],
  anchors: (ctx) => [
    // swagger-ui-dist depends on Scarf, whose install script sends usage analytics.
    ...allowBuilds(ctx, ['@scarf/scarf'], false),
    {
      file: 'src/config/env.ts',
      anchor: 'env-schema',
      content:
        '/** Serve the API docs at `/docs` in production too. */\nOPENAPI_ENABLED: z.stringbool().default(false),',
    },
    {
      file: 'src/app.ts',
      anchor: 'app-imports',
      content: "import { docsRouter } from './docs/docs.router.js';",
    },
    {
      file: 'src/app.ts',
      anchor: 'app-routes',
      content: [
        "if (env.NODE_ENV !== 'production' || env.OPENAPI_ENABLED) {",
        "  app.use('/docs', docsRouter());",
        '}',
      ].join('\n'),
    },
  ],
  edits: () => [
    {
      // Turns Scarf off for npm, Yarn and Bun, which run install scripts by default.
      file: 'package.json',
      update: (content) =>
        editJson(content, (pkg) => {
          pkg.scarfSettings = { enabled: false };
        }),
    },
  ],
  agentsDoc: () =>
    [
      '## API docs (OpenAPI)',
      '',
      '- Swagger UI is served at `/docs` and the document at `/docs/openapi.json`, outside production or with `OPENAPI_ENABLED=true`.',
      '- The document is generated from Zod schemas, never written by hand. Each module documents its routes in `<module>.docs.ts` with `registry.registerPath()`, reusing the schemas from `<module>.schemas.ts` that `validate()` uses.',
      '- Add each `register<Module>Docs` function to the list in `src/docs/openapi.ts`.',
    ].join('\n'),
};
