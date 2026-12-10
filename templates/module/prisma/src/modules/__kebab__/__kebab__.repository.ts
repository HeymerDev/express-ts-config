import { db } from '../../db/client.js';
import type { __Plural__Repository } from './__kebab__.service.js';

/** __Plural__ in PostgreSQL through Prisma (model `__Singular__` in `prisma/schema.prisma`). */
export const __plural__Repository: __Plural__Repository = {
  list: () => db().__singular__.findMany({ orderBy: { createdAt: 'asc' } }),

  findById: async (id) => (await db().__singular__.findUnique({ where: { id } })) ?? undefined,

  create: (input) => db().__singular__.create({ data: input }),

  update: async (id, input) => {
    const [item] = await db().__singular__.updateManyAndReturn({ where: { id }, data: input });
    return item;
  },

  remove: async (id) => {
    const { count } = await db().__singular__.deleteMany({ where: { id } });
    return count > 0;
  },
};
