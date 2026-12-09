import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { createOpenApiDocument } from './openapi.js';

/** Swagger UI at `/docs` and the raw document at `/docs/openapi.json`. */
export function docsRouter(): Router {
  const document = createOpenApiDocument();
  const router = Router();

  router.get('/openapi.json', (_req, res) => {
    res.json(document);
  });

  // The page loads its assets with relative URLs, so `/docs` must end with a slash.
  router.get('/', (req, res, next) => {
    const [path = ''] = req.originalUrl.split('?');
    if (path.endsWith('/')) {
      next();
      return;
    }
    res.redirect(301, `${req.baseUrl}/`);
  });

  router.use('/', swaggerUi.serveFiles(document), swaggerUi.setup(document));

  return router;
}
