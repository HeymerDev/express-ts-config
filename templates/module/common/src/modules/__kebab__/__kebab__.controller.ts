import type { Request, Response } from 'express';
import { validated } from '../../core/validate.js';
import { __plural__Requests as requests } from './__kebab__.schemas.js';
import type { __Plural__Service } from './__kebab__.service.js';

/** Reads the request, calls the service and writes the response. */
export function create__Plural__Controller(service: __Plural__Service) {
  return {
    list: async (_req: Request, res: Response) => {
      res.json(await service.list());
    },

    get: async (_req: Request, res: Response) => {
      const { params } = validated(res, requests.get);
      res.json(await service.get(params.id));
    },

    create: async (_req: Request, res: Response) => {
      const { body } = validated(res, requests.create);
      res.status(201).json(await service.create(body));
    },

    update: async (_req: Request, res: Response) => {
      const { params, body } = validated(res, requests.update);
      res.json(await service.update(params.id, body));
    },

    remove: async (_req: Request, res: Response) => {
      const { params } = validated(res, requests.remove);
      await service.remove(params.id);
      res.status(204).end();
    },
  };
}
