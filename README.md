<div align="center">

<a href="https://github.com/HeymerDev/express-ts-config">
  <img src="https://raw.githubusercontent.com/HeymerDev/express-ts-config/main/.github/assets/banner.png" alt="express-ts-config: Express + TypeScript, your way" width="100%">
</a>

<h3>Scaffold production-ready Express + TypeScript APIs in one command.</h3>

<p>Choose your ORM, linter and tooling piece by piece, save your setup as a preset,<br>and generate modules as your project grows.</p>

<p>
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/npm/v/@heymerdev/create-express-ts?style=flat-square&color=8b5cf6&label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/npm/dm/@heymerdev/create-express-ts?style=flat-square&color=3178c6" alt="Downloads per month"></a>
  <a href="https://npm-stat.com/charts.html?package=%40heymerdev%2Fcreate-express-ts"><img src="https://img.shields.io/npm/dt/@heymerdev/create-express-ts?style=flat-square&color=3178c6" alt="Total downloads"></a>
  <a href="https://github.com/HeymerDev/express-ts-config/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/HeymerDev/express-ts-config/ci.yml?branch=main&style=flat-square&label=CI" alt="CI"></a>
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/node/v/@heymerdev/create-express-ts?style=flat-square&color=417e38" alt="Node version"></a>
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/npm/unpacked-size/@heymerdev/create-express-ts?style=flat-square&label=size" alt="Package size"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/@heymerdev/create-express-ts?style=flat-square" alt="License"></a>
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript strict">
  <a href="https://github.com/HeymerDev/express-ts-config/stargazers"><img src="https://img.shields.io/github/stars/HeymerDev/express-ts-config?style=flat-square&logo=github&color=e3b341" alt="GitHub stars"></a>
</p>

<p>
  <a href="#-quick-start"><b>Quick start</b></a> ·
  <a href="#-what-you-choose"><b>Options</b></a> ·
  <a href="#-generate-modules"><b>Modules</b></a> ·
  <a href="#-presets"><b>Presets</b></a> ·
  <a href="#-how-it-compares"><b>Comparison</b></a> ·
  <a href="README.es.md"><b>Español</b></a>
</p>

</div>

> 🧪 **Preview release:** `0.0.0` is on npm to be tested before the stable `1.0.0`. If something breaks or is missing, please [open an issue](https://github.com/HeymerDev/express-ts-config/issues).

## 💡 Why it exists

Every new Express + TypeScript project started the same way: configuring everything by hand. The generators out there came with a linter or a folder structure already chosen. This CLI lets you **choose each piece**, generates code you can read and own, and keeps helping after day one with `generate module`.

## 🚀 Quick start

```bash
npm create @heymerdev/express-ts@latest my-api
pnpm create @heymerdev/express-ts my-api
yarn create @heymerdev/express-ts my-api
bun create @heymerdev/express-ts my-api
```

It asks a few questions, shows a summary and creates the project, using the package manager you ran it with (or the one in `--package-manager`).

<p align="center">
  <img src="https://raw.githubusercontent.com/HeymerDev/express-ts-config/main/.github/assets/demo.png" alt="Creating a project and generating a module in the terminal" width="100%">
</p>

Without questions, for scripts and CI:

```bash
npx @heymerdev/create-express-ts my-api --orm prisma --linter biome --openapi --yes
```

With `npm create`, put the flags after `--`: `npm create @heymerdev/express-ts@latest my-api -- --orm prisma --yes`. In PowerShell, quote it (`'--'`), because PowerShell drops a bare `--` before it reaches npm.

Requires Node.js 22.18 or later.

## 🧩 What you choose

Each piece is independent: any combination works, and all 160 are tested.

| Question                                              | Flag               | Options                                                                     | Default with `--yes` |
| ----------------------------------------------------- | ------------------ | --------------------------------------------------------------------------- | -------------------- |
| 🗄️ ORM                                                | `--orm`            | `prisma`, `drizzle`, `sequelize` (PostgreSQL), `mongoose` (MongoDB), `none` | `none`               |
| 🧹 Linter and formatter                               | `--linter`         | `eslint-prettier`, `biome`                                                  | `eslint-prettier`    |
| 🐳 Dockerfile and docker-compose                      | `--[no-]docker`    |                                                                             | yes                  |
| ⚙️ GitHub Actions workflow                            | `--[no-]ci`        |                                                                             | yes                  |
| 🪝 Git hooks (lint before each commit, with Lefthook) | `--[no-]git-hooks` |                                                                             | yes                  |
| 📄 OpenAPI docs with Swagger UI at `/docs`            | `--[no-]openapi`   |                                                                             | no                   |
| 🌱 Initialize a git repository                        | `--[no-]git`       |                                                                             | yes                  |
| 📦 Install dependencies                               | `--[no-]install`   |                                                                             | yes                  |

Other flags: `--package-manager <npm|pnpm|yarn|bun>`, `--preset <name|url>`, `--trust-preset`, `--force` (write into a folder that is not empty), `--lang <es|en>` and `--help`.

## ✨ What every project includes

|                               |                                                                                                                             |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| ⚡ **Express 5 + TypeScript** | Strict mode, ES modules (`nodenext`), `tsx` in development and `tsc` for the build                                          |
| 🔐 **Validated environment**  | Variables checked with Zod at startup; the server refuses to start with a clear message when one is missing                 |
| 🛡️ **Security**               | `helmet`, CORS and rate limiting, configured through the environment                                                        |
| 📝 **Logs**                   | pino, readable in development and JSON in production, with a request ID on each request                                     |
| 🚨 **Errors**                 | Error classes (`NotFoundError`, `ValidationError`...) and one JSON shape for every error; no internal details in production |
| ✅ **Validation**             | `params`, `query` and `body` validated with Zod schemas                                                                     |
| 🔄 **Lifecycle**              | Resources like the database start before listening, are checked by `GET /health` and close in order on `SIGTERM`            |
| 🧪 **Tests**                  | Vitest and Supertest, already passing                                                                                       |
| 🤖 **AI-ready**               | `AGENTS.md` (and `CLAUDE.md`) with the commands, architecture and conventions, so coding agents follow the same rules       |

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

<details>
<summary><b>Project structure</b></summary>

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

</details>

## 🧱 Generate modules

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

## 💾 Presets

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

<details>
<summary><b>Where presets live and their format</b></summary>

They are JSON files in `%APPDATA%\express-ts-config\presets\` (Windows), `~/Library/Application Support/express-ts-config/presets/` (macOS) or `~/.config/express-ts-config/presets/` (Linux), with a [JSON Schema](schema/preset.json) for editor completion:

```json
{
  "$schema": "https://unpkg.com/@heymerdev/create-express-ts@1/schema/preset.json",
  "version": 1,
  "answers": { "orm": "prisma", "linter": "biome", "docker": true, "openapi": true }
}
```

</details>

## 🔢 Exit codes

| Code | Meaning                                                                                |
| ---- | -------------------------------------------------------------------------------------- |
| 0    | Done. A failed install is only a warning, because the project was created.             |
| 1    | Usage error: invalid flag or name, or missing answers without an interactive terminal. |
| 2    | The folder is not empty (use `--force`), or the module already exists.                 |
| 3    | Generation failed. Whatever was written has been rolled back.                          |
| 130  | Cancelled.                                                                             |

## 🔒 Privacy

The CLI sends no telemetry. It only uses the network to install dependencies and to download a preset from a URL you give. Projects with OpenAPI turn off the Scarf analytics of `swagger-ui-express`.

## 🆚 How it compares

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

## 🧭 Roadmap

- [x] `0.0.0`: preview release on npm
- [ ] `1.0.0`: first stable release, published from CI with npm provenance
- [ ] `add <piece>`: add Docker, CI, OpenAPI... to an existing project
- [ ] MySQL and SQLite for the SQL ORMs

## 📈 Stats

<p align="center">
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/npm/dw/@heymerdev/create-express-ts?style=for-the-badge&label=downloads%2Fweek&color=3178c6" alt="Downloads per week"></a>
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/npm/dm/@heymerdev/create-express-ts?style=for-the-badge&label=downloads%2Fmonth&color=6d5dfc" alt="Downloads per month"></a>
  <a href="https://npm-stat.com/charts.html?package=%40heymerdev%2Fcreate-express-ts"><img src="https://img.shields.io/npm/dt/@heymerdev/create-express-ts?style=for-the-badge&label=total%20downloads&color=a855f7" alt="Total downloads"></a>
</p>

<p align="center">
  <a href="https://star-history.com/#HeymerDev/express-ts-config&Date">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=HeymerDev/express-ts-config&type=Date&theme=dark">
      <img src="https://api.star-history.com/svg?repos=HeymerDev/express-ts-config&type=Date" alt="Star history" width="600">
    </picture>
  </a>
</p>

## 🤝 Contributing

Issues and ideas are welcome. The project follows spec-driven development (documents in Spanish): [requirements](specs/requirements.md), [design](specs/design.md) and [tasks](specs/tasks.md).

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
| `pnpm changeset` | Describe a change for the next release (see [design §15](specs/design.md))       |

The E2E tests that need a database use `E2E_POSTGRES_URL` and `E2E_MONGO_URL`, and are skipped without them. `E2E_FULL=1` runs the 10 ORM × linter combinations, and `E2E_DOCKER=1` builds the generated Docker image.

## 📄 License

[MIT](LICENSE) © HeymerDev

<div align="center">
  <sub>If it saves you time, a ⭐ on GitHub helps a lot.</sub>
</div>
