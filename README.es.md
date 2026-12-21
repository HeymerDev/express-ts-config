<div align="center">

<a href="https://github.com/HeymerDev/express-ts-config">
  <img src="https://raw.githubusercontent.com/HeymerDev/express-ts-config/main/.github/assets/banner.es.png" alt="express-ts-config: Express + TypeScript, a tu manera" width="100%">
</a>

<h3>Crea APIs Express + TypeScript listas para producción con un solo comando.</h3>

<p>Elige tu ORM, tu linter y tus herramientas pieza por pieza, guarda tu configuración como preset<br>y genera módulos a medida que crece el proyecto.</p>

<p>
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/npm/v/@heymerdev/create-express-ts?style=flat-square&color=8b5cf6&label=npm" alt="Versión en npm"></a>
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/npm/dm/@heymerdev/create-express-ts?style=flat-square&color=3178c6" alt="Descargas por mes"></a>
  <a href="https://npm-stat.com/charts.html?package=%40heymerdev%2Fcreate-express-ts"><img src="https://img.shields.io/npm/dt/@heymerdev/create-express-ts?style=flat-square&color=3178c6" alt="Descargas totales"></a>
  <a href="https://github.com/HeymerDev/express-ts-config/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/HeymerDev/express-ts-config/ci.yml?branch=main&style=flat-square&label=CI" alt="CI"></a>
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/node/v/@heymerdev/create-express-ts?style=flat-square&color=417e38" alt="Versión de Node"></a>
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/npm/unpacked-size/@heymerdev/create-express-ts?style=flat-square&label=size" alt="Tamaño del paquete"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/@heymerdev/create-express-ts?style=flat-square" alt="Licencia"></a>
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript estricto">
  <a href="https://github.com/HeymerDev/express-ts-config/stargazers"><img src="https://img.shields.io/github/stars/HeymerDev/express-ts-config?style=flat-square&logo=github&color=e3b341" alt="Estrellas en GitHub"></a>
</p>

<p>
  <a href="#-inicio-rápido"><b>Inicio rápido</b></a> ·
  <a href="#-qué-eliges"><b>Opciones</b></a> ·
  <a href="#-generar-módulos"><b>Módulos</b></a> ·
  <a href="#-presets"><b>Presets</b></a> ·
  <a href="#-comparación"><b>Comparación</b></a> ·
  <a href="README.md"><b>English</b></a>
</p>

</div>

> 🧪 **Versión de prueba:** la `0.0.0` está en npm para probarla antes de la versión estable `1.0.0`. Si algo falla o te falta algo, [abre un issue](https://github.com/HeymerDev/express-ts-config/issues).

## 💡 Por qué existe

Cada proyecto nuevo de Express + TypeScript empezaba igual: configurando todo a mano. Los generadores que existían ya traían un linter o una estructura de carpetas elegidos. Este CLI te deja **elegir cada pieza**, genera código que puedes leer y que es tuyo, y te sigue ayudando después del primer día con `generate module`.

## 🚀 Inicio rápido

```bash
npm create @heymerdev/express-ts@latest mi-api
pnpm create @heymerdev/express-ts mi-api
yarn create @heymerdev/express-ts mi-api
bun create @heymerdev/express-ts mi-api
```

Hace unas pocas preguntas, muestra un resumen y crea el proyecto con el gestor de paquetes con el que lo ejecutaste (o el de `--package-manager`).

<p align="center">
  <img src="https://raw.githubusercontent.com/HeymerDev/express-ts-config/main/.github/assets/demo.es.png" alt="Crear un proyecto y generar un módulo en la terminal" width="100%">
</p>

Sin preguntas, para scripts y CI:

```bash
npx @heymerdev/create-express-ts mi-api --orm prisma --linter biome --openapi --yes
```

Con `npm create`, los flags van después de `--`: `npm create @heymerdev/express-ts@latest mi-api -- --orm prisma --yes`. En PowerShell, ponlo entre comillas (`'--'`), porque PowerShell elimina el `--` suelto antes de que llegue a npm.

Necesita Node.js 22.18 o posterior.

## 🧩 Qué eliges

Cada pieza es independiente: cualquier combinación funciona, y las 160 están probadas.

| Pregunta                                                 | Flag               | Opciones                                                                    | Por defecto con `--yes` |
| -------------------------------------------------------- | ------------------ | --------------------------------------------------------------------------- | ----------------------- |
| 🗄️ ORM                                                   | `--orm`            | `prisma`, `drizzle`, `sequelize` (PostgreSQL), `mongoose` (MongoDB), `none` | `none`                  |
| 🧹 Linter y formateador                                  | `--linter`         | `eslint-prettier`, `biome`                                                  | `eslint-prettier`       |
| 🐳 Dockerfile y docker-compose                           | `--[no-]docker`    |                                                                             | sí                      |
| ⚙️ Workflow de GitHub Actions                            | `--[no-]ci`        |                                                                             | sí                      |
| 🪝 Git hooks (linter antes de cada commit, con Lefthook) | `--[no-]git-hooks` |                                                                             | sí                      |
| 📄 Documentación OpenAPI con Swagger UI en `/docs`       | `--[no-]openapi`   |                                                                             | no                      |
| 🌱 Inicializar un repositorio git                        | `--[no-]git`       |                                                                             | sí                      |
| 📦 Instalar dependencias                                 | `--[no-]install`   |                                                                             | sí                      |

Otros flags: `--package-manager <npm|pnpm|yarn|bun>`, `--preset <nombre|url>`, `--trust-preset`, `--force` (escribir en una carpeta que no está vacía), `--lang <es|en>` y `--help`.

## ✨ Qué incluye cada proyecto

|                               |                                                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| ⚡ **Express 5 + TypeScript** | Modo estricto, módulos ES (`nodenext`), `tsx` en desarrollo y `tsc` para el build                                                         |
| 🔐 **Entorno validado**       | Variables revisadas con Zod al arrancar; si falta una, el servidor no arranca y lo dice claramente                                        |
| 🛡️ **Seguridad**              | `helmet`, CORS y límite de peticiones, configurables desde el entorno                                                                     |
| 📝 **Logs**                   | pino, legibles en desarrollo y JSON en producción, con un ID en cada petición                                                             |
| 🚨 **Errores**                | Clases de error (`NotFoundError`, `ValidationError`...) y una sola forma JSON para todos los errores; sin detalles internos en producción |
| ✅ **Validación**             | `params`, `query` y `body` validados con schemas de Zod                                                                                   |
| 🔄 **Ciclo de vida**          | Recursos como la base de datos arrancan antes de escuchar, se revisan en `GET /health` y se cierran en orden con `SIGTERM`                |
| 🧪 **Tests**                  | Vitest y Supertest, que ya pasan                                                                                                          |
| 🤖 **Listo para IA**          | `AGENTS.md` (y `CLAUDE.md`) con los comandos, la arquitectura y las convenciones, para que los agentes sigan las mismas reglas            |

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

<details>
<summary><b>Estructura del proyecto</b></summary>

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

</details>

## 🧱 Generar módulos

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

## 💾 Presets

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

<details>
<summary><b>Dónde se guardan y su formato</b></summary>

Son archivos JSON en `%APPDATA%\express-ts-config\presets\` (Windows), `~/Library/Application Support/express-ts-config/presets/` (macOS) o `~/.config/express-ts-config/presets/` (Linux), con un [JSON Schema](schema/preset.json) para el autocompletado del editor:

```json
{
  "$schema": "https://unpkg.com/@heymerdev/create-express-ts@1/schema/preset.json",
  "version": 1,
  "answers": { "orm": "prisma", "linter": "biome", "docker": true, "openapi": true }
}
```

</details>

## 🔢 Códigos de salida

| Código | Significado                                                                              |
| ------ | ---------------------------------------------------------------------------------------- |
| 0      | Listo. Si la instalación falla es solo una advertencia, porque el proyecto sí se creó.   |
| 1      | Error de uso: flag o nombre no válido, o faltan respuestas sin una terminal interactiva. |
| 2      | La carpeta no está vacía (usa `--force`), o el módulo ya existe.                         |
| 3      | Falló la generación. Lo que se había escrito se revirtió.                                |
| 130    | Cancelado.                                                                               |

## 🔒 Privacidad

El CLI no envía telemetría. Solo usa la red para instalar dependencias y para descargar un preset desde una URL que tú indicas. Los proyectos con OpenAPI desactivan las estadísticas de Scarf de `swagger-ui-express`.

## 🆚 Comparación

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

## 🧭 Hoja de ruta

- [x] `0.0.0`: versión de prueba en npm
- [ ] `1.0.0`: primera versión estable, publicada desde CI con la _provenance_ de npm
- [ ] `add <pieza>`: agregar Docker, CI, OpenAPI... a un proyecto existente
- [ ] MySQL y SQLite para los ORMs de SQL

## 📈 Estadísticas

<p align="center">
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/npm/dw/@heymerdev/create-express-ts?style=for-the-badge&label=descargas%2Fsemana&color=3178c6" alt="Descargas por semana"></a>
  <a href="https://www.npmjs.com/package/@heymerdev/create-express-ts"><img src="https://img.shields.io/npm/dm/@heymerdev/create-express-ts?style=for-the-badge&label=descargas%2Fmes&color=6d5dfc" alt="Descargas por mes"></a>
  <a href="https://npm-stat.com/charts.html?package=%40heymerdev%2Fcreate-express-ts"><img src="https://img.shields.io/npm/dt/@heymerdev/create-express-ts?style=for-the-badge&label=descargas%20totales&color=a855f7" alt="Descargas totales"></a>
</p>

<p align="center">
  <a href="https://star-history.com/#HeymerDev/express-ts-config&Date">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=HeymerDev/express-ts-config&type=Date&theme=dark">
      <img src="https://api.star-history.com/svg?repos=HeymerDev/express-ts-config&type=Date" alt="Historial de estrellas" width="600">
    </picture>
  </a>
</p>

## 🤝 Contribuir

Los issues y las ideas son bienvenidos. El proyecto sigue un desarrollo guiado por especificaciones: [requisitos](specs/requirements.md), [diseño](specs/design.md) y [tareas](specs/tasks.md).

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
| `pnpm changeset` | Describe un cambio para la próxima versión (ver [diseño §15](specs/design.md))          |

Los E2E que necesitan base de datos usan `E2E_POSTGRES_URL` y `E2E_MONGO_URL`, y se omiten sin ellas. `E2E_FULL=1` ejecuta las 10 combinaciones ORM × linter, y `E2E_DOCKER=1` construye la imagen Docker generada.

## 📄 Licencia

[MIT](LICENSE) © HeymerDev

<div align="center">
  <sub>Si te ahorra tiempo, una ⭐ en GitHub ayuda mucho.</sub>
</div>
