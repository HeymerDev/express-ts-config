import { NotFoundError } from '../../core/errors.js';
import type {
  __Singular__,
  Create__Singular__Input,
  Update__Singular__Input,
} from './__kebab__.schemas.js';

/** Data access the service needs. `__kebab__.repository.ts` implements it. */
export interface __Plural__Repository {
  list(): Promise<__Singular__[]>;
  findById(id: string): Promise<__Singular__ | undefined>;
  create(input: Create__Singular__Input): Promise<__Singular__>;
  /** Resolves to undefined when there is no __singular__ with that id. */
  update(id: string, input: Update__Singular__Input): Promise<__Singular__ | undefined>;
  /** Resolves to false when there is no __singular__ with that id. */
  remove(id: string): Promise<boolean>;
}

const notFound = (id: string) => new NotFoundError(`__Singular__ ${id} not found`);

/** Business logic of __kebab__. */
export function create__Plural__Service(repository: __Plural__Repository) {
  return {
    list: () => repository.list(),

    get: async (id: string): Promise<__Singular__> => {
      const item = await repository.findById(id);
      if (!item) throw notFound(id);
      return item;
    },

    create: (input: Create__Singular__Input) => repository.create(input),

    update: async (id: string, input: Update__Singular__Input): Promise<__Singular__> => {
      const item = await repository.update(id, input);
      if (!item) throw notFound(id);
      return item;
    },

    remove: async (id: string): Promise<void> => {
      if (!(await repository.remove(id))) throw notFound(id);
    },
  };
}

export type __Plural__Service = ReturnType<typeof create__Plural__Service>;
