# express-ts-config

[![CI](https://github.com/HeymerDev/express-ts-config/actions/workflows/ci.yml/badge.svg)](https://github.com/HeymerDev/express-ts-config/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**English** · [Español](README.es.md)

CLI to scaffold production-ready Express + TypeScript APIs in one command. Choose your ORM, linter and tooling piece by piece, save your setup as a preset, and generate modules as your project grows.

> **Status:** not published on npm yet. Version 1.0.0 is coming soon.

## Quick start

```bash
npm create @heymerdev/express-ts@latest my-api
pnpm create @heymerdev/express-ts my-api
yarn create @heymerdev/express-ts my-api
bun create @heymerdev/express-ts my-api
```

It asks a few questions, shows a summary and creates the project. It uses the package manager you ran it with (or the one in `--package-manager`).

Without questions, for scripts and CI:

```bash
npx @heymerdev/create-express-ts my-api --orm prisma --linter biome --openapi --yes
```

With `npm create`, put the flags after `--`: `npm create @heymerdev/express-ts@latest my-api -- --orm prisma --yes`.

Requires Node.js 22.13 or later.

## What you choose

Each piece is independent: any combination works, and all 160 are tested.

| Question                                           | Flag               | Options                                                                     | Default with `--yes` |
| -------------------------------------------------- | ------------------ | --------------------------------------------------------------------------- | -------------------- |
| ORM                                                | `--orm`            | `prisma`, `drizzle`, `sequelize` (PostgreSQL), `mongoose` (MongoDB), `none` | `none`               |
| Linter and formatter                               | `--linter`         | `eslint-prettier`, `biome`                                                  | `eslint-prettier`    |
| Dockerfile and docker-compose                      | `--[no-]docker`    |                                                                             | yes                  |
| GitHub Actions workflow                            | `--[no-]ci`        |                                                                             | yes                  |
| Git hooks (lint before each commit, with Lefthook) | `--[no-]git-hooks` |                                                                             | yes                  |
| OpenAPI docs with Swagger UI at `/docs`            | `--[no-]openapi`   |                                                                             | no                   |
| Initialize a git repository                        | `--[no-]git`       |                                                                             | yes                  |
| Install dependencies                               | `--[no-]install`   |                                                                             | yes                  |

Other flags: `--package-manager <npm|pnpm|yarn|bun>`, `--preset <name|url>`, `--trust-preset`, `--force` (write into a folder that is not empty), `--lang <es|en>` and `--help`.

## What every project includes

- **Express 5 and TypeScript** in strict mode with ES modules (`nodenext`). `tsx` in development, `tsc` for the build.
- **Environment variables validated with Zod** at startup: the server refuses to start with a clear message when one is missing or invalid. `.env.example` lists them all.
- **Security:** `helmet`, CORS and rate limiting, configured through the environment.
- **Logs with pino** (pretty in development, JSON in production) and a request ID on each request.
- **Errors:** error classes (`NotFoundError`, `ValidationError`...) and one JSON shape for every error response. Internal details are never sent in production.
- **Validation** of `params`, `query` and `body` with Zod schemas.
- **Lifecycle:** resources like the database start before listening, are checked by `GET /health` and close in order on `SIGTERM`/`SIGINT`.
- **Tests with Vitest and Supertest**, already passing.
- **`AGENTS.md`** (and `CLAUDE.md` pointing to it) with the commands, architecture and conventions, so AI coding agents follow the same rules.

Depending on your answers:

| Piece     | What it adds                                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Prisma 7  | `prisma/schema.prisma`, client with the `pg` adapter, `db:generate`, `db:migrate`, `db:deploy`, `db:studio`                                 |
| Drizzle   | `src/db/schema.ts`, `drizzle.config.ts`, `db:generate`, `db:migrate`, `db:studio`                                                           |
| Sequelize | `sequelize-typescript` models, migrations with umzug, `db:migrate`, `db:migrate:undo`                                                       |
| Mongoose  | Connection to MongoDB; models live next to their repository                                                                                 |
| Docker    | Multi-stage `Dockerfile` (runs as `node`, without development dependencies, with a health check) and `docker-compose.yml` with the database |
| CI        | `.github/workflows/ci.yml`: type check, lint, test and build, with a database service when needed                                           |
| Git hooks | `lefthook.yml` that lints the staged files                                                                                                  |
| OpenAPI   | OpenAPI 3.1 document built from the Zod schemas, Swagger UI at `/docs` (off in production unless `OPENAPI_ENABLED=true`)                    |

### Project structure

```
src/
├─ server.ts        # Entry point: env, resources, listen, graceful shutdown
├─ app.ts           # createApp(): middlewares, modules, error handling
├─ config/env.ts    # Environment variables, validated with Zod
├─ core/            # Errors, validation, logging, security, lifecycle
├─ db/              # Database client (with an ORM)
├─ docs/            # OpenAPI document and Swagger UI (with OpenAPI)
├─ test/app.ts      # createTestApp() for tests
└─ modules/
   ├─ index.ts      # Registry of modules: [path, router]
   └─ health/       # One folder per feature
```

## Generate modules

Inside a project created by the CLI:

```bash
pnpm g module products
```

(`npm run g module products`, `yarn g module products` or `bun run g module products` with other package managers.)

It creates `src/modules/products/` with routes, controller, service, repository, Zod schemas and tests, and registers the module in `src/modules/index.ts`. Nothing else in your code changes.

- The **repository uses your ORM**: a Prisma model, a Drizzle table, a Sequelize model with its migration, or a Mongoose model. Without an ORM it is an in-memory repository marked as pending.
- With OpenAPI, it also documents the routes in `products.docs.ts`.
- The tests run with an in-memory repository, so `test` passes without a database.
- Names are plural kebab-case (`order-items`). The singular is guessed (`categories` → `category`); set it when it cannot be: `pnpm g module people --singular person`.
- If the module already exists, it stops without changing anything.

The project pins the CLI version that created it as a dev dependency, so modules always match the templates of your project.

## Presets

At the end of an interactive run, the CLI offers to save your answers as a preset. Reuse it with:

```bash
npx @heymerdev/create-express-ts my-next-api --preset work
```

A preset can also come from an https URL, for example one shared by your team. The CLI shows its content and asks for confirmation (`--trust-preset` skips the question in scripts).

```bash
npx @heymerdev/create-express-ts my-api --preset https://example.com/team-preset.json
```

Flags always win over the preset. Manage saved presets with:

```bash
npx @heymerdev/create-express-ts preset list
npx @heymerdev/create-express-ts preset show work
npx @heymerdev/create-express-ts preset remove work
```

They are JSON files in `%APPDATA%\express-ts-config\presets\` (Windows), `~/Library/Application Support/express-ts-config/presets/` (macOS) or `~/.config/express-ts-config/presets/` (Linux), with a [JSON Schema](schema/preset.json) for editor completion:

```json
{
  "$schema": "https://unpkg.com/@heymerdev/create-express-ts@1/schema/preset.json",
  "version": 1,
  "answers": { "orm": "prisma", "linter": "biome", "docker": true, "openapi": true }
}
```

## Exit codes

| Code | Meaning                                                                                |
| ---- | -------------------------------------------------------------------------------------- |
| 0    | Done. A failed install is only a warning, because the project was created.             |
| 1    | Usage error: invalid flag or name, or missing answers without an interactive terminal. |
| 2    | The folder is not empty (use `--force`), or the module already exists.                 |
| 3    | Generation failed. Whatever was written has been rolled back.                          |
| 130  | Cancelled.                                                                             |

## Privacy

The CLI sends no telemetry. It only uses the network to install dependencies and to download a preset from a URL you give. Projects with OpenAPI turn off the Scarf analytics of `swagger-ui-express`.

## How it compares

A comparison with other Express generators, based on their READMEs in December 2026:

|                        | This CLI                                     | [express-generator](https://github.com/expressjs/generator) | [express-generator-typescript](https://github.com/seanpmaxwell/express-generator-typescript) | [typescript-express-starter](https://github.com/ljlm0402/typescript-express-starter) |
| ---------------------- | -------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Language               | TypeScript                                   | JavaScript                                                  | TypeScript                                                                                   | TypeScript                                                                           |
| ORM                    | Prisma, Drizzle, Sequelize, Mongoose or none | —                                                           | — (by design)                                                                                | Drizzle (others coming soon)                                                         |
| Linter                 | ESLint + Prettier or Biome                   | —                                                           | ESLint + Prettier                                                                            | Biome, ESLint + Prettier or Oxlint                                                   |
| Docker                 | Optional                                     | —                                                           | —                                                                                            | Optional                                                                             |
| CI workflow            | Optional                                     | —                                                           | —                                                                                            | In progress                                                                          |
| Git hooks              | Optional                                     | —                                                           | —                                                                                            | In progress                                                                          |
| OpenAPI                | Optional                                     | —                                                           | —                                                                                            | In progress                                                                          |
| Tests                  | Vitest + Supertest                           | —                                                           | Node test runner                                                                             | Jest or Vitest                                                                       |
| Saved presets          | Yes, also from a URL                         | —                                                           | —                                                                                            | Built-in profiles                                                                    |
| Generate modules later | Yes, using your ORM                          | —                                                           | —                                                                                            | —                                                                                    |

— means not offered or not documented. Each one has its strengths: express-generator includes view engines, and typescript-express-starter lets you choose the bundler and the test runner.

## Development

The project follows spec-driven development (documents in Spanish): [requirements](specs/requirements.md), [design](specs/design.md) and [tasks](specs/tasks.md).

Requires Node.js 22 or later and pnpm.

```bash
pnpm install
pnpm build
node dist/index.js --help
```

| Script           | Description                                                                      |
| ---------------- | -------------------------------------------------------------------------------- |
| `pnpm build`     | Bundle the CLI into `dist/`                                                      |
| `pnpm dev`       | Rebuild on changes                                                               |
| `pnpm typecheck` | Type-check with `tsc`                                                            |
| `pnpm lint`      | Lint and check formatting with Biome                                             |
| `pnpm format`    | Format with Biome                                                                |
| `pnpm test`      | Unit tests, and the plan snapshots of all 160 combinations (`-u` to update them) |
| `pnpm test:e2e`  | Build the CLI, generate projects, install them and run their checks              |
| `pnpm schema`    | Regenerate `schema/preset.json`                                                  |

The E2E tests that need a database use `E2E_POSTGRES_URL` and `E2E_MONGO_URL`, and are skipped without them. `E2E_FULL=1` runs the 10 ORM × linter combinations, and `E2E_DOCKER=1` builds the generated Docker image.

## License

[MIT](LICENSE)
