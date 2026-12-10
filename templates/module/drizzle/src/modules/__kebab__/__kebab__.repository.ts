import { asc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { __plural__ } from '../../db/schema.js';
import type { __Plural__Repository } from './__kebab__.service.js';

/** __Plural__ in PostgreSQL through Drizzle (table `__plural__` in `src/db/schema.ts`). */
export const __plural__Repository: __Plural__Repository = {
  list: () => db().select().from(__plural__).orderBy(asc(__plural__.createdAt)),

  findById: async (id) => {
    const [item] = await db().select().from(__plural__).where(eq(__plural__.id, id));
    return item;
  },

  create: async (input) => {
    const [item] = await db().insert(__plural__).values(input).returning();
    if (!item) throw new Error('The insert returned no row');
    return item;
  },

  update: async (id, input) => {
    const [item] = await db()
      .update(__plural__)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(__plural__.id, id))
      .returning();
    return item;
  },

  remove: async (id) => {
    const deleted = await db()
      .delete(__plural__)
      .where(eq(__plural__.id, id))
      .returning({ id: __plural__.id });
    return deleted.length > 0;
  },
};
