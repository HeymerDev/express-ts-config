import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { startResources, stopResources } from './core/lifecycle.js';
import { createLogger } from './core/logger.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

const env = loadEnv();
const logger = createLogger(env);

try {
  await startResources(env);
} catch (error) {
  logger.fatal({ err: error }, 'Could not start the resources (database, ...)');
  await stopResources().catch(() => undefined);
  logger.flush();
  process.exit(1);
}

const app = createApp({ env, logger });
const server = app.listen(env.PORT, (error) => {
  if (error) {
    logger.fatal({ err: error }, 'Could not start the server');
    process.exit(1);
  }
  logger.info(`Server listening on http://localhost:${env.PORT}`);
});

let shuttingDown = false;

/**
 * Stops accepting connections, lets requests in progress finish, closes resources
 * and exits. Forces the exit if it takes longer than SHUTDOWN_TIMEOUT_MS.
 */
function shutdown(signal: NodeJS.Signals): void {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down');

  const timeout = setTimeout(() => {
    logger.error('Shutdown took too long, forcing exit');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  timeout.unref();

  server.close((closeError) => {
    if (closeError) logger.error({ err: closeError }, 'Error closing the server');
    void finishShutdown(closeError ? 1 : 0, timeout);
  });
  server.closeIdleConnections();
}

async function finishShutdown(initialExitCode: number, timeout: NodeJS.Timeout): Promise<void> {
  let exitCode = initialExitCode;
  try {
    await stopResources();
  } catch (error) {
    logger.error({ err: error }, 'Error stopping resources');
    exitCode = 1;
  }
  clearTimeout(timeout);
  logger.info('Shutdown complete');
  logger.flush();
  process.exit(exitCode);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
