import 'reflect-metadata';
import { Sequelize } from 'sequelize-typescript';
import type { Resource } from '../core/lifecycle.js';
import { models } from './models/index.js';

/** Creates a Sequelize instance with every model registered. */
export function createSequelize(url: string): Sequelize {
  return new Sequelize(url, { dialect: 'postgres', models, logging: false });
}

let sequelize: Sequelize | undefined;

/** The Sequelize instance, for transactions and raw queries. Use it only in repositories. */
export function db(): Sequelize {
  if (!sequelize) throw new Error('The database is not connected');
  return sequelize;
}

/** Connects on start, closes the connections on shutdown and answers the `db` health check. */
export const database: Resource = {
  name: 'db',
  start: async (env) => {
    sequelize = createSequelize(env.DATABASE_URL);
    await sequelize.authenticate();
  },
  stop: async () => {
    await sequelize?.close();
    sequelize = undefined;
  },
  check: async () => {
    await db().authenticate();
    return true;
  },
};
