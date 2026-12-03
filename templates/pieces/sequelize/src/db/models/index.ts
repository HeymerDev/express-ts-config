import type { ModelCtor } from 'sequelize-typescript';
// {{cliId}}:model-imports

/**
 * Every model of the app. A model that is not here is not registered.
 * Declare the type of each column (`@Column(DataType.STRING)`): the dev server does not
 * emit decorator metadata, so types cannot be inferred from the TypeScript types.
 */
export const models: ModelCtor[] = [
  // {{cliId}}:models
];
