import { __Singular__Model } from '../../db/models/__kebab__.model.js';
import type { __Singular__ } from './__kebab__.schemas.js';
import type { __Plural__Repository } from './__kebab__.service.js';

const plain = (model: __Singular__Model): __Singular__ => model.get({ plain: true });

/** __Plural__ in PostgreSQL through Sequelize (`src/db/models/__kebab__.model.ts`). */
export const __plural__Repository: __Plural__Repository = {
  list: async () => {
    const items = await __Singular__Model.findAll({ order: [['createdAt', 'ASC']] });
    return items.map(plain);
  },

  findById: async (id) => {
    const item = await __Singular__Model.findByPk(id);
    return item ? plain(item) : undefined;
  },

  create: async (input) => plain(await __Singular__Model.create(input)),

  update: async (id, input) => {
    const item = await __Singular__Model.findByPk(id);
    if (!item) return undefined;
    return plain(await item.update(input));
  },

  remove: async (id) => (await __Singular__Model.destroy({ where: { id } })) > 0,
};
