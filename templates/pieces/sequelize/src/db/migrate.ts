import { pathToFileURL } from 'node:url';
import type { QueryInterface } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';
import { loadEnv } from '../config/env.js';
import { createSequelize } from './client.js';

/** What every file in `src/db/migrations/` exports. */
export interface Migration {
  up: (queryInterface: QueryInterface) => Promise<void>;
  down: (queryInterface: QueryInterface) => Promise<void>;
}

const env = loadEnv();
const sequelize = createSequelize(env.DATABASE_URL);

const migrator = new Umzug({
  migrations: {
    glob: ['migrations/*.{ts,js}', { cwd: import.meta.dirname, ignore: ['**/*.d.ts'] }],
    resolve: ({ name, path: file, context }) => {
      const load = async () => (await import(pathToFileURL(file ?? name).href)) as Migration;
      return {
        // Without the extension, so a migration has the same name from src/ and dist/.
        name: name.replace(/\.(ts|js)$/, ''),
        up: async () => (await load()).up(context),
        down: async () => (await load()).down(context),
      };
    },
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
});

try {
  if (process.argv[2] === 'down') {
    await migrator.down();
  } else {
    await migrator.up();
  }
} finally {
  await sequelize.close();
}
