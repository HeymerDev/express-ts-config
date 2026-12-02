import { renderTemplateDir } from '../engine/render.js';
import { templatesDir } from '../paths.js';
import type { Ctx } from './types.js';

/** Renders `templates/pieces/<id>/` for a piece's `files()`. */
export function pieceFiles(id: string) {
  return (ctx: Ctx): Promise<Record<string, string>> =>
    renderTemplateDir(templatesDir('pieces', id), ctx.vars);
}
