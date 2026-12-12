# express-ts-config

[![CI](https://github.com/HeymerDev/express-ts-config/actions/workflows/ci.yml/badge.svg)](https://github.com/HeymerDev/express-ts-config/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[English](README.md) · **Español**

CLI para crear APIs Express + TypeScript listas para producción con un solo comando. Elige tu ORM, tu linter y tus herramientas pieza por pieza, guarda tu configuración como preset y genera módulos a medida que crece el proyecto.

> **Estado:** todavía no está publicado en npm. La versión 1.0.0 sale pronto.

## Inicio rápido

```bash
npm create @heymerdev/express-ts@latest mi-api
pnpm create @heymerdev/express-ts mi-api
yarn create @heymerdev/express-ts mi-api
bun create @heymerdev/express-ts mi-api
```

Hace unas pocas preguntas, muestra un resumen y crea el proyecto. Usa el gestor de paquetes con el que lo ejecutaste (o el de `--package-manager`).

Sin preguntas, para scripts y CI:

```bash
npx @heymerdev/create-express-ts mi-api --orm prisma --linter biome --openapi --yes
```

Con `npm create`, los flags van después de `--`: `npm create @heymerdev/express-ts@latest mi-api -- --orm prisma --yes`.

Necesita Node.js 22.13 o posterior.

## Qué eliges

Cada pieza es independiente: cualquier combinación funciona, y las 160 están probadas.

| Pregunta                                              | Flag               | Opciones                                                                    | Por defecto con `--yes` |
| ----------------------------------------------------- | ------------------ | --------------------------------------------------------------------------- | ----------------------- |
| ORM                                                   | `--orm`            | `prisma`, `drizzle`, `sequelize` (PostgreSQL), `mongoose` (MongoDB), `none` | `none`                  |
| Linter y formateador                                  | `--linter`         | `eslint-prettier`, `biome`                                                  | `eslint-prettier`       |
| Dockerfile y docker-compose                           | `--[no-]docker`    |                                                                             | sí                      |
| Workflow de GitHub Actions                            | `--[no-]ci`        |                                                                             | sí                      |
| Git hooks (linter antes de cada commit, con Lefthook) | `--[no-]git-hooks` |                                                                             | sí                      |
| Documentación OpenAPI con Swagger UI en `/docs`       | `--[no-]openapi`   |                                                                             | no                      |
| Inicializar un repositorio git                        | `--[no-]git`       |                                                                             | sí                      |
| Instalar dependencias                                 | `--[no-]install`   |                                                                             | sí                      |

Otros flags: `--package-manager <npm|pnpm|yarn|bun>`, `--preset <nombre|url>`, `--trust-preset`, `--force` (escribir en una carpeta que no está vacía), `--lang <es|en>` y `--help`.

## Qué incluye cada proyecto

- **Express 5 y TypeScript** en modo estricto con módulos ES (`nodenext`). `tsx` en desarrollo y `tsc` para el build.
- **Variables de entorno validadas con Zod** al arrancar: si falta una o no es válida, el servidor no arranca y lo dice claramente. `.env.example` las lista todas.
- **Seguridad:** `helmet`, CORS y límite de peticiones, configurables desde el entorno.
- **Logs con pino** (legibles en desarrollo, JSON en producción) y un ID en cada petición.
- **Errores:** clases de error (`NotFoundError`, `ValidationError`...) y una sola forma JSON para todas las respuestas de error. En producción nunca se envían detalles internos.
- **Validación** de `params`, `query` y `body` con schemas de Zod.
- **Ciclo de vida:** recursos como la base de datos arrancan antes de escuchar, se revisan en `GET /health` y se cierran en orden con `SIGTERM`/`SIGINT`.
- **Tests con Vitest y Supertest**, que ya pasan.
- **`AGENTS.md`** (y `CLAUDE.md`, que apunta a él) con los comandos, la arquitectura y las convenciones, para que los agentes de IA sigan las mismas reglas.

Según tus respuestas:

| Pieza     | Qué agrega                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Prisma 7  | `prisma/schema.prisma`, cliente con el adaptador `pg`, `db:generate`, `db:migrate`, `db:deploy`, `db:studio`                                |
| Drizzle   | `src/db/schema.ts`, `drizzle.config.ts`, `db:generate`, `db:migrate`, `db:studio`                                                           |
| Sequelize | Modelos con `sequelize-typescript`, migraciones con umzug, `db:migrate`, `db:migrate:undo`                                                  |
| Mongoose  | Conexión a MongoDB; los modelos viven junto a su repositorio                                                                                |
| Docker    | `Dockerfile` multi-etapa (corre como `node`, sin dependencias de desarrollo y con health check) y `docker-compose.yml` con la base de datos |
| CI        | `.github/workflows/ci.yml`: typecheck, lint, test y build, con un servicio de base de datos cuando hace falta                               |
| Git hooks | `lefthook.yml`, que revisa los archivos en stage                                                                                            |
| OpenAPI   | Documento OpenAPI 3.1 generado desde los schemas de Zod y Swagger UI en `/docs` (apagado en producción salvo con `OPENAPI_ENABLED=true`)    |

### Estructura del proyecto

```
src/
├─ server.ts        # Punto de entrada: entorno, recursos, escuchar, apagado ordenado
├─ app.ts           # createApp(): middlewares, módulos, manejo de errores
├─ config/env.ts    # Variables de entorno, validadas con Zod
├─ core/            # Errores, validación, logs, seguridad, ciclo de vida
├─ db/              # Cliente de la base de datos (con ORM)
├─ docs/            # Documento OpenAPI y Swagger UI (con OpenAPI)
├─ test/app.ts      # createTestApp() para los tests
└─ modules/
   ├─ index.ts      # Registro de módulos: [ruta, router]
   └─ health/       # Una carpeta por funcionalidad
```

## Generar módulos

Dentro de un proyecto creado por el CLI:

```bash
pnpm g module products
```

(`npm run g module products`, `yarn g module products` o `bun run g module products` con otros gestores.)

Crea `src/modules/products/` con rutas, controlador, servicio, repositorio, schemas de Zod y tests, y registra el módulo en `src/modules/index.ts`. No cambia nada más de tu código.

- El **repositorio usa tu ORM**: un modelo de Prisma, una tabla de Drizzle, un modelo de Sequelize con su migración o un modelo de Mongoose. Sin ORM es un repositorio en memoria marcado como pendiente.
- Con OpenAPI, también documenta las rutas en `products.docs.ts`.
- Los tests usan un repositorio en memoria, así `test` pasa sin base de datos.
- Los nombres van en plural y kebab-case (`order-items`). El singular se deduce (`categories` → `category`); indícalo cuando no se pueda: `pnpm g module people --singular person`.
- Si el módulo ya existe, se detiene sin cambiar nada.

El proyecto fija como dependencia de desarrollo la versión del CLI que lo creó, así los módulos siempre corresponden a las plantillas de tu proyecto.

## Presets

Al terminar una ejecución interactiva, el CLI ofrece guardar tus respuestas como preset. Úsalo de nuevo con:

```bash
npx @heymerdev/create-express-ts mi-siguiente-api --preset trabajo
```

Un preset también puede venir de una URL https, por ejemplo uno que comparte tu equipo. El CLI muestra su contenido y pide confirmación (`--trust-preset` omite la pregunta en scripts).

```bash
npx @heymerdev/create-express-ts mi-api --preset https://example.com/preset-del-equipo.json
```

Los flags siempre ganan sobre el preset. Para administrar los presets guardados:

```bash
npx @heymerdev/create-express-ts preset list
npx @heymerdev/create-express-ts preset show trabajo
npx @heymerdev/create-express-ts preset remove trabajo
```

Son archivos JSON en `%APPDATA%\express-ts-config\presets\` (Windows), `~/Library/Application Support/express-ts-config/presets/` (macOS) o `~/.config/express-ts-config/presets/` (Linux), con un [JSON Schema](schema/preset.json) para el autocompletado del editor:

```json
{
  "$schema": "https://unpkg.com/@heymerdev/create-express-ts@1/schema/preset.json",
  "version": 1,
  "answers": { "orm": "prisma", "linter": "biome", "docker": true, "openapi": true }
}
```

## Códigos de salida

| Código | Significado                                                                              |
| ------ | ---------------------------------------------------------------------------------------- |
| 0      | Listo. Si la instalación falla es solo una advertencia, porque el proyecto sí se creó.   |
| 1      | Error de uso: flag o nombre no válido, o faltan respuestas sin una terminal interactiva. |
| 2      | La carpeta no está vacía (usa `--force`), o el módulo ya existe.                         |
| 3      | Falló la generación. Lo que se había escrito se revirtió.                                |
| 130    | Cancelado.                                                                               |

## Privacidad

El CLI no envía telemetría. Solo usa la red para instalar dependencias y para descargar un preset desde una URL que tú indicas. Los proyectos con OpenAPI desactivan las estadísticas de Scarf de `swagger-ui-express`.

## Comparación

Comparación con otros generadores de Express, según sus README en diciembre de 2026:

|                         | Este CLI                                       | [express-generator](https://github.com/expressjs/generator) | [express-generator-typescript](https://github.com/seanpmaxwell/express-generator-typescript) | [typescript-express-starter](https://github.com/ljlm0402/typescript-express-starter) |
| ----------------------- | ---------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Lenguaje                | TypeScript                                     | JavaScript                                                  | TypeScript                                                                                   | TypeScript                                                                           |
| ORM                     | Prisma, Drizzle, Sequelize, Mongoose o ninguno | —                                                           | — (a propósito)                                                                              | Drizzle (otros próximamente)                                                         |
| Linter                  | ESLint + Prettier o Biome                      | —                                                           | ESLint + Prettier                                                                            | Biome, ESLint + Prettier u Oxlint                                                    |
| Docker                  | Opcional                                       | —                                                           | —                                                                                            | Opcional                                                                             |
| Workflow de CI          | Opcional                                       | —                                                           | —                                                                                            | En desarrollo                                                                        |
| Git hooks               | Opcional                                       | —                                                           | —                                                                                            | En desarrollo                                                                        |
| OpenAPI                 | Opcional                                       | —                                                           | —                                                                                            | En desarrollo                                                                        |
| Tests                   | Vitest + Supertest                             | —                                                           | Test runner de Node                                                                          | Jest o Vitest                                                                        |
| Presets guardados       | Sí, también desde una URL                      | —                                                           | —                                                                                            | Perfiles incluidos                                                                   |
| Generar módulos después | Sí, con tu ORM                                 | —                                                           | —                                                                                            | —                                                                                    |

— significa que no lo ofrece o no está documentado. Cada uno tiene sus puntos fuertes: express-generator incluye motores de vistas, y typescript-express-starter permite elegir el bundler y el test runner.

## Desarrollo

El proyecto sigue un desarrollo guiado por especificaciones: [requisitos](specs/requirements.md), [diseño](specs/design.md) y [tareas](specs/tasks.md).

Necesita Node.js 22 o posterior y pnpm.

```bash
pnpm install
pnpm build
node dist/index.js --help
```

| Script           | Descripción                                                                             |
| ---------------- | --------------------------------------------------------------------------------------- |
| `pnpm build`     | Empaqueta el CLI en `dist/`                                                             |
| `pnpm dev`       | Reconstruye al cambiar archivos                                                         |
| `pnpm typecheck` | Revisa los tipos con `tsc`                                                              |
| `pnpm lint`      | Linter y formato con Biome                                                              |
| `pnpm format`    | Formatea con Biome                                                                      |
| `pnpm test`      | Tests unitarios y snapshots del plan de las 160 combinaciones (`-u` para actualizarlos) |
| `pnpm test:e2e`  | Compila el CLI, genera proyectos, los instala y ejecuta sus revisiones                  |
| `pnpm schema`    | Regenera `schema/preset.json`                                                           |

Los E2E que necesitan base de datos usan `E2E_POSTGRES_URL` y `E2E_MONGO_URL`, y se omiten sin ellas. `E2E_FULL=1` ejecuta las 10 combinaciones ORM × linter, y `E2E_DOCKER=1` construye la imagen Docker generada.

## Licencia

[MIT](LICENSE)
