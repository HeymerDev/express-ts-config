# {{projectName}}

REST API built with Express 5 and TypeScript (strict, ES modules).

## Commands

| Command             | What it does                            |
| ------------------- | --------------------------------------- |
| `{{run}} dev`       | Start the server with reload on changes |
| `{{run}} test`      | Run the tests (Vitest)                  |
| `{{run}} typecheck` | Type-check with `tsc`                   |
| `{{run}} build`     | Compile to `dist/`                      |
| `{{run}} start`     | Run the compiled server                 |

Run `{{run}} typecheck` and `{{run}} test` before considering a change done.

## Architecture

The code is organized by module: each feature keeps all its layers in its own folder.

```
src/
├─ server.ts          # Entry point: loads env, starts resources, listens, graceful shutdown
├─ app.ts             # createApp(): middlewares, modules, error handling
├─ config/env.ts      # Environment variables, validated with Zod at startup
├─ core/              # Shared infrastructure (errors, validation, logging, security, lifecycle)
└─ modules/
   ├─ index.ts        # Registry of modules: [path, router]
   └─ <module>/       # One folder per feature
```

A module named `products` has these files:

| File                     | Responsibility                                            |
| ------------------------ | --------------------------------------------------------- |
| `products.routes.ts`     | Routes and `validate()` middleware                        |
| `products.controller.ts` | Reads the request, calls the service, writes the response |
| `products.service.ts`    | Business logic                                            |
| `products.repository.ts` | Data access; the only layer that talks to the database    |
| `products.schemas.ts`    | Zod schemas for input and output                          |
| `products.test.ts`       | Tests with Supertest                                      |

Register a new module in `src/modules/index.ts`.

## Conventions

- **Imports:** relative imports end in `.js` (required by `"module": "nodenext"`), even for `.ts` files.
- **Validation:** validate `params`, `query` and `body` with `validate({ ... })` from `core/validate.ts`. In Express 5 `req.query` is read-only, so read parsed values with `validated(res, schemas)`, never from `req`.
- **Errors:** throw the classes in `core/errors.ts` (`NotFoundError`, `ValidationError`, ...). Every error response has the shape `{ "error": { "code", "message", "details"? } }`. Express 5 forwards errors thrown in async handlers, so no `try/catch` is needed just to call `next`.
- **Environment:** add every new variable to the schema in `config/env.ts` and to `.env.example`. Never read `process.env` elsewhere.
- **Logging:** use `req.log` inside requests and the `logger` passed to `createApp()` elsewhere. Never use `console.log`.
- **Resources:** anything with a connection (database, cache, queue) is a `Resource` in `core/lifecycle.ts`, so it is started, health-checked and closed on shutdown.
- **Markers:** comments like `// {{cliId}}:module-routes` are insertion points used by the project generator. Keep them.

<!-- {{cliId}}:agents-sections -->
