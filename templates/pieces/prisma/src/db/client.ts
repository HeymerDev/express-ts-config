import { PrismaPg } from '@prisma/adapter-pg';
import type { Resource } from '../core/lifecycle.js';
import { PrismaClient } from '../generated/prisma/client.js';

let client: PrismaClient | undefined;

/** The Prisma client. Use it only in repositories, after the `database` resource started. */
export function db(): PrismaClient {
  if (!client) throw new Error('The database is not connected');
  return client;
}

/** Connects on start, disconnects on shutdown and answers the `db` health check. */
export const database: Resource = {
  name: 'db',
  start: async (env) => {
    client = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });
    await client.$queryRaw`SELECT 1`;
  },
  stop: async () => {
    await client?.$disconnect();
    client = undefined;
  },
  check: async () => {
    await db().$queryRaw`SELECT 1`;
    return true;
  },
};
