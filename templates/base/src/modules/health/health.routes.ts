import { Router } from 'express';
import { checkResources } from '../../core/lifecycle.js';

export const healthRouter = Router();

/** 200 when every resource is healthy, 503 otherwise. */
healthRouter.get('/', async (_req, res) => {
  const checks = await checkResources();
  const healthy = Object.values(checks).every((status) => status === 'ok');

  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'error',
    uptime: Math.round(process.uptime()),
    checks,
  });
});
