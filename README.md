# express-ts-config

CLI to scaffold production-ready Express + TypeScript APIs in one command — choose your ORM, save your setup as a preset, and generate modules as your project grows.

> **Status:** in development. Not published on npm yet.

## Specs

The project follows spec-driven development (documents in Spanish):

- [Requirements](specs/requirements.md)
- [Design](specs/design.md)
- [Tasks](specs/tasks.md)

## Development

Requires Node.js 22 or later and pnpm.

```bash
pnpm install
pnpm build
node dist/index.js --help
```

| Script           | Description                                      |
| ---------------- | ------------------------------------------------ |
| `pnpm build`     | Bundle the CLI into `dist/`                      |
| `pnpm dev`       | Rebuild on changes                               |
| `pnpm typecheck` | Type-check with `tsc`                            |
| `pnpm lint`      | Lint and check formatting with Biome             |
| `pnpm format`    | Format with Biome                                |
| `pnpm test`      | Run tests with Vitest                            |
| `pnpm test:e2e`  | Build, generate a project and test it end to end |

## License

[MIT](LICENSE)
