import { DataTypes } from 'sequelize';
import type { Migration } from '../migrate.js';

/** Creates the `__table__` table of `src/db/models/__kebab__.model.ts`. */
export const up: Migration['up'] = async (queryInterface) => {
  await queryInterface.createTable('__table__', {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    name: { type: DataTypes.TEXT, allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });
};

export const down: Migration['down'] = async (queryInterface) => {
  await queryInterface.dropTable('__table__');
};
