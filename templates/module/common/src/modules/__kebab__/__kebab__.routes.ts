import { Router } from 'express';
import { validate } from '../../core/validate.js';
import { create__Plural__Controller } from './__kebab__.controller.js';
import { __plural__Repository } from './__kebab__.repository.js';
import { __plural__Requests as requests } from './__kebab__.schemas.js';
import { type __Plural__Repository, create__Plural__Service } from './__kebab__.service.js';

/** Routes of /__kebab__. Tests pass an in-memory repository. */
export function create__Plural__Router(
  repository: __Plural__Repository = __plural__Repository,
): Router {
  const controller = create__Plural__Controller(create__Plural__Service(repository));

  return Router()
    .get('/', controller.list)
    .post('/', validate(requests.create), controller.create)
    .get('/:id', validate(requests.get), controller.get)
    .patch('/:id', validate(requests.update), controller.update)
    .delete('/:id', validate(requests.remove), controller.remove);
}

export const __plural__Router = create__Plural__Router();
