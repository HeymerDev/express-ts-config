import { randomUUID } from 'node:crypto';
import type { __Singular__ } from './__kebab__.schemas.js';
import type { __Plural__Repository } from './__kebab__.service.js';

/** __Plural__ kept in memory: for tests, and lost on restart. */
export function createMemory__Plural__Repository(): __Plural__Repository {
  const items = new Map<string, __Singular__>();

  return {
    list: () => Promise.resolve([...items.values()]),

    findById: (id) => Promise.resolve(items.get(id)),

    create: (input) => {
      const now = new Date();
      const item: __Singular__ = { id: randomUUID(), ...input, createdAt: now, updatedAt: now };
      items.set(item.id, item);
      return Promise.resolve(item);
    },

    update: (id, input) => {
      const current = items.get(id);
      if (!current) return Promise.resolve(undefined);
      const item: __Singular__ = { ...current, ...input, updatedAt: new Date() };
      items.set(id, item);
      return Promise.resolve(item);
    },

    remove: (id) => Promise.resolve(items.delete(id)),
  };
}
