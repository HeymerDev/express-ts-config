import mongoose from 'mongoose';
import type { Resource } from '../core/lifecycle.js';

/** Connects on start, disconnects on shutdown and answers the `db` health check. */
export const database: Resource = {
  name: 'db',
  start: async (env) => {
    // Fail in seconds, not after the 30 s default, when the database is not reachable.
    await mongoose.connect(env.DATABASE_URL, { serverSelectionTimeoutMS: 5_000 });
  },
  stop: async () => {
    await mongoose.disconnect();
  },
  check: async () => {
    const { db } = mongoose.connection;
    if (!db) return false;
    await db.admin().ping();
    return true;
  },
};
