# Diseño — Generador de proyectos Express + TypeScript

> Estado: **borrador para revisión**
> Basado en: `requirements.md` (aprobado)
> Siguiente documento: `tasks.md`

Nombres (decisión D1 de `requirements.md`):

| Qué | Nombre |
|---|---|
| Paquete de npm | `@heymerdev/create-express-ts`. Se usa con `npm create @heymerdev/express-ts`, `pnpm create @heymerdev/express-ts` o `npx @heymerdev/create-express-ts`. |
| Comando (`bin`) | `create-express-ts`: el que ejecuta el script `g` de los proyectos generados (D2). |
| Identificador interno (`CLI_ID` en `src/brand.ts`) | `express-ts-config`, como el repositorio: prefijo de los marcadores, archivo `.express-ts-config.json`, carpeta de presets y variables `EXPRESS_TS_CONFIG_*`. |

## 1. Visión general

El CLI tiene dos partes que conviene separar desde el principio:

1. **El CLI**: un paquete npm pequeño que recibe flags, hace preguntas, resuelve la configuración y escribe archivos.
2. **Las plantillas**: archivos reales del proyecto generado (`templates/`), organizados en una **base** y en **piezas**.

La idea central del diseño es que **crear un proyecto y agregar una pieza después (`add`) usan el mismo mecanismo**: una pieza sabe qué archivos crea, qué dependencias y scripts suma, qué variables de entorno necesita y en qué **puntos de anclaje** del código se inserta. Crear un proyecto es "aplicar la base y luego aplicar cada pieza elegida". Así se cumplen R12.1 y NF6 sin escribir el código dos veces.

```mermaid
flowchart LR
    A[argv] --> B[Resolver configuración<br/>flags > preset > preguntas > defaults]
    B --> C[Validar con Zod]
    C --> D[Plan en memoria<br/>base + piezas]
    D --> E[Escribir en carpeta temporal]
    E --> F[Mover a destino]
    F --> G[Pasos finales<br/>.env, git init, instalar]
    E -- error --> X[Borrar temporal]
```

## 2. Tecnología del CLI

| Necesidad | Decisión | Motivo |
|---|---|---|
| Lenguaje | TypeScript, ESM | Lo mismo que genera. |
| Build | `tsdown`, un solo archivo `dist/index.js` | Arranque rápido con `npx` (NF5). |
| Parseo de argumentos | `node:util` `parseArgs` | Viene con Node, cero dependencias. |
| Preguntas | `@clack/prompts` | Interfaz clara, cancelación con Ctrl+C (R2.4). |
| Colores | `picocolors` | Diminuto. |
| Validación de configuración y presets | `zod` | Mensajes por campo (R5.7) y el mismo lenguaje que el proyecto generado. |
| Copia de archivos, red, procesos | `node:fs/promises`, `fetch`, `node:child_process` | Sin dependencias extra. |
| Tests | Vitest | Igual que el proyecto generado. |

Total de dependencias en tiempo de ejecución: **3** (`@clack/prompts`, `picocolors`, `zod`).

## 3. Estructura del repositorio del CLI

```
.
├─ src/
│  ├─ index.ts              # bin: lee argv y despacha al comando
│  ├─ commands/
│  │  ├─ create.ts          # R1–R4, R16
│  │  ├─ generate.ts        # R11
│  │  ├─ add.ts             # R12 (v1.1)
│  │  └─ preset.ts          # R5.6: list | show | remove
│  ├─ config/
│  │  ├─ schema.ts          # Schema Zod de las respuestas (Answers)
│  │  ├─ defaults.ts        # Valores por defecto (--yes)
│  │  ├─ flags.ts           # argv → Partial<Answers>
│  │  └─ resolve.ts         # flags > preset > preguntas > defaults
│  ├─ prompts/{create,preset}.ts  # R2, R5
│  ├─ engine/
│  │  ├─ plan.ts            # Sistema de archivos virtual (Map<ruta, contenido>)
│  │  ├─ render.ts          # Sustitución de {{variables}}
│  │  ├─ anchors.ts         # Inserción en puntos de anclaje
│  │  ├─ package-json.ts    # Fusión de dependencias y scripts
│  │  ├─ env.ts             # .env.example / .env y secretos (R6.4, R15.3)
│  │  └─ write.ts           # Carpeta temporal, rename y rollback (R16.1)
│  ├─ pieces/
│  │  ├─ types.ts           # Interfaz Piece
│  │  ├─ registry.ts        # Lista de piezas y compatibilidades
│  │  ├─ orm/{prisma,drizzle,sequelize,mongoose}.ts
│  │  ├─ linter/{eslint-prettier,biome}.ts
│  │  ├─ docker.ts
│  │  ├─ ci.ts
│  │  ├─ git-hooks.ts
│  │  └─ openapi.ts
│  ├─ presets/
│  │  ├─ store.ts           # Carpeta de config por SO, leer/escribir/borrar
│  │  ├─ schema.ts          # Formato del preset (Zod) y su JSON Schema
│  │  ├─ messages.ts        # Mensaje de cada problema de un preset
│  │  └─ remote.ts          # Descarga por URL (R5.4)
│  ├─ pm/
│  │  ├─ detect.ts          # npm_config_user_agent (R4.1)
│  │  └─ install.ts         # Instalar y reportar errores (R4.3)
│  ├─ project/meta.ts       # Leer/escribir el archivo de metadatos del proyecto
│  └─ i18n/{index,es,en}.ts # R14
├─ templates/
│  ├─ base/                 # Proyecto mínimo, siempre se aplica
│  ├─ pieces/<id>/          # Archivos de cada pieza
│  └─ module/               # Plantillas para `generate module`: common/, openapi/, <orm>/
├─ tests/
│  ├─ unit/
│  ├─ snapshots/
│  └─ e2e/
├─ schema/preset.json      # JSON Schema de los presets (se publica)
├─ scripts/preset-schema.ts  # Genera schema/preset.json (`pnpm schema`)
└─ specs/
```

## 4. Modelo de configuración

### 4.1 Respuestas (`Answers`)

```ts
const Answers = z.object({
  projectName: z.string(),                         // validado como nombre npm (R1.4)
  orm: z.enum(['prisma', 'drizzle', 'sequelize', 'mongoose', 'none']),
  linter: z.enum(['eslint-prettier', 'biome']),
  docker: z.boolean(),
  ci: z.boolean(),
  gitHooks: z.boolean(),
  openapi: z.boolean(),
  git: z.boolean(),
  install: z.boolean(),
  packageManager: z.enum(['npm', 'pnpm', 'yarn', 'bun']),
});
```

La base de datos **no** es una respuesta: se deriva del ORM (R7.2). Cuando lleguen MySQL y SQLite (v1.1) se añadirá `database` como respuesta opcional.

### 4.2 Valores por defecto (`--yes`)

| Campo | Defecto |
|---|---|
| orm | `none` |
| linter | `eslint-prettier` |
| docker, ci, gitHooks, git, install | `true` |
| openapi | `false` |
| packageManager | el detectado (R4.1), o `npm` |

### 4.3 Orden de prioridad (R5.5)

```
flags  >  preset  >  respuestas interactivas  >  defaults
```

`resolve.ts` funciona así:
1. Convierte los flags en `Partial<Answers>`.
2. Si hay `--preset`, carga el preset y lo combina debajo de los flags.
3. Si es terminal interactiva, pregunta **solo** lo que falte. Si no lo es (R3.5) y falta algo sin `--yes`, termina con error y lista los flags que faltan.
4. Con `--yes`, rellena lo que falte con los defaults.
5. Valida el resultado con `Answers.parse`.

### 4.4 Flags

| Flag | Valor |
|---|---|
| `[nombre]` | Posicional; `.` = carpeta actual |
| `--orm` | `prisma \| drizzle \| sequelize \| mongoose \| none` |
| `--linter` | `eslint-prettier \| biome` |
| `--docker` / `--no-docker` | |
| `--ci` / `--no-ci` | |
| `--git-hooks` / `--no-git-hooks` | |
| `--openapi` / `--no-openapi` | |
| `--git` / `--no-git` | |
| `--install` / `--no-install` | |
| `--package-manager` | `npm \| pnpm \| yarn \| bun` |
| `--preset` | nombre o URL https |
| `--trust-preset` | No pedir confirmación de un preset por URL (§7.3) |
| `--yes`, `-y` | |
| `--force` | |
| `--lang` | `es \| en` |
| `--help`, `-h`, `--version`, `-v` | |

## 5. Motor de generación

### 5.1 Plan en memoria

Toda la generación se hace primero en memoria, en un `Plan` (un `Map<rutaRelativa, contenido>` más la lista de dependencias, scripts y variables de entorno). Ventajas:
- Los tests comparan el plan con snapshots sin tocar el disco (NF4).
- Si algo falla, no se escribió nada.
- `add` (v1.1) puede mostrar los archivos que creará o cambiará antes de escribir (R12.4).

### 5.2 Interfaz `Piece`

```ts
interface Piece {
  id: string;                                  // 'orm-prisma', 'docker', ...
  appliesWhen(a: Answers): boolean;
  files(ctx: Ctx): Record<string, string>;     // rutas → contenido (desde templates/pieces/<id>)
  packageJson?(ctx: Ctx): PackageJsonPatch;    // dependencies, devDependencies, scripts
  env?(ctx: Ctx): EnvVar[];                    // nombre, valor de ejemplo, comentario, ¿secreto?
  anchors?(ctx: Ctx): AnchorInsert[];          // código a insertar en puntos de anclaje
  edits?(ctx: Ctx): FileEdit[];                // cambios en archivos sin anclaje (p. ej. tsconfig.json)
  afterInstall?(ctx: Ctx): string[];           // scripts a ejecutar tras instalar (§5.7)
  nextSteps?(ctx: Ctx): string[];              // comandos extra en los siguientes pasos
  agentsDoc?(ctx: Ctx): string;                // sección para AGENTS.md (R13)
}
```

`edits` es para archivos JSON, que no admiten comentarios marcadores: se parsean, se cambian y se vuelven a formatear con el estilo de Prettier y Biome (`formatJson`), para que el proyecto pase `lint` tal cual.

`Ctx` contiene las `Answers`, el nombre del proyecto y el gestor de paquetes (para los comandos del CI y de AGENTS.md).

### 5.3 Puntos de anclaje

Los archivos de la base tienen comentarios marcadores en los lugares donde las piezas o `generate module` agregan código:

```ts
// src/modules/index.ts
import type { Router } from 'express';
import { healthRouter } from './health/health.routes.js';
// express-ts-config:module-imports

export const modules: Array<[path: string, router: Router]> = [
  ['/health', healthRouter],
  // express-ts-config:module-routes
];
```

Reglas:
- El código se inserta **justo antes** de la línea del marcador, con la misma indentación.
- Los marcadores **nunca** se borran, así `generate module` y `add` siguen funcionando más adelante.
- Si un marcador no está (porque el usuario lo borró), el comando se detiene e indica qué línea agregar a mano. Nunca adivina.
- La inserción es idempotente: si la línea ya existe, no se duplica.
- Los `import` se insertan en su lugar ordenado dentro del bloque de imports que hay sobre el marcador, con el mismo orden que Biome (protocolos como `node:`, paquetes, y rutas relativas de la más lejana a la más cercana; por segmento, sin distinguir mayúsculas y con números en orden natural). Biome ordena los imports aunque haya líneas en blanco o comentarios entre ellos, así que insertar justo antes del marcador rompería `lint`. Las líneas existentes nunca se mueven.

Marcadores previstos:

| Archivo | Marcador | Quién lo usa |
|---|---|---|
| `src/modules/index.ts` | `module-imports`, `module-routes` | `generate module` |
| `src/app.ts` | `app-imports`, `app-middlewares`, `app-routes` | OpenAPI (`/docs`) |
| `src/docs/openapi.ts` | `openapi-imports`, `openapi-modules` | `generate module` con OpenAPI: registra `<module>.docs.ts` |
| `src/config/env.ts` | `env-schema` | piezas ORM (`DATABASE_URL`), OpenAPI (`OPENAPI_ENABLED`) |
| `src/test/app.ts` | `test-env` | piezas ORM: valor de prueba de `DATABASE_URL` |
| `src/core/lifecycle.ts` | `lifecycle-imports`, `lifecycle-resources` | piezas ORM: cada una registra un `Resource` con `start`, `stop` y `check` |
| `pnpm-workspace.yaml` | `allow-builds` | piezas con dependencias que ejecutan scripts al instalar |
| `.gitignore` | `gitignore` | Prisma (cliente generado) |
| `Dockerfile` | `docker-build` | Prisma (`db:generate` antes de compilar) |
| `.dockerignore` | `dockerignore` | Prisma (cliente generado) |
| `.github/workflows/ci.yml` | `ci-steps` | Prisma (`db:generate` tras instalar) |
| `eslint.config.js` | `eslint-ignores` | Prisma (cliente generado) |
| `prisma/schema.prisma` | `models` | `generate module` |
| `src/db/schema.ts` (Drizzle) | `tables` | `generate module` |
| `src/db/models/index.ts` (Sequelize) | `model-imports`, `models` | `generate module` |
| `AGENTS.md` | `agents-sections` | sección `agentsDoc` de cada pieza (§6.6) |

El prefijo de los marcadores es `express-ts-config:` (constante `CLI_ID` en `src/brand.ts`). En las plantillas se escribe `{{cliId}}`, así cambiar el nombre (D1) solo toca ese archivo.

### 5.4 Plantillas y variables

- Las plantillas son archivos reales con su extensión verdadera (`app.ts`, `tsconfig.json`), para poder abrirlos, revisarlos y lintearlos.
- La única sintaxis es `{{variable}}` (por ejemplo `{{projectName}}`). **No hay condicionales en las plantillas**: lo opcional va en piezas.
- Archivos con nombre especial, porque npm los quita o los interpreta al publicar: `_gitignore` → `.gitignore`, `_npmrc` → `.npmrc`, `_env.example` → `.env.example`. También `_biome.json` → `biome.json`, porque Biome trataría un `biome.json` dentro del repositorio del CLI como una segunda configuración raíz.

### 5.5 `package.json` y versiones

- `templates/base/package.json` tiene lo mínimo y cada pieza agrega su parte con un *patch*.
- Las dependencias se ordenan alfabéticamente al final.
- Con pnpm, el proyecto incluye `pnpm-workspace.yaml` con `allowBuilds`: pnpm 11 falla la instalación si una dependencia con scripts de instalación no está aprobada. Ese archivo aprueba `esbuild` (lo usa `tsx`) y cada pieza agrega las suyas con el anclaje `allow-builds` (Prisma: `prisma` y `@prisma/engines`, Lefthook: `lefthook`). También puede bloquear una dependencia con `false`, sin que falle la instalación: OpenAPI bloquea `@scarf/scarf`.
- Con Yarn, el proyecto incluye `.yarnrc.yml` con `nodeLinker: node-modules`: con Plug'n'Play no hay `node_modules` que copiar a la imagen de Docker y algunas herramientas no funcionan.
- Las versiones de todas las dependencias del proyecto generado viven en **un solo archivo**, `src/versions.ts`. El CI prueba exactamente esas versiones (NF4); actualizarlas es cambiar ese archivo.

### 5.6 Escritura segura y rollback (R16.1)

1. **Carpeta nueva:** se escribe en una carpeta temporal hermana (`.<nombre>-tmp-<random>`) y, al terminar, se renombra a `<nombre>`. Como está en el mismo disco, el renombrado es atómico. Si algo falla, se borra la temporal.
2. **`.` o `--force` sobre carpeta existente:** se escribe directamente, pero se registra cada archivo creado; si algo falla, se borran **solo** esos archivos. La carpeta y los archivos que ya existían no se tocan. Con `--force`, los archivos sobrescritos se reportan al final.
3. Ctrl+C durante la escritura dispara el mismo rollback (R2.4).

### 5.7 Pasos finales

En este orden; cada uno es independiente y un fallo no deshace el proyecto ya escrito:
1. Crear `.env` desde `.env.example`, generando con `crypto.randomBytes` los valores de las variables marcadas como secreto (R15.3). El `.env` nunca se sobrescribe si ya existe.
2. `git init` y, si hay git hooks, instalarlos (después de instalar dependencias).
3. Instalar dependencias con el gestor elegido. Si falla, mostrar el error y el comando para reintentar (R4.3).
4. Si hay ORM con paso de generación (Prisma: `prisma generate`), ejecutarlo tras la instalación (scripts `afterInstall` de las piezas). Si no se instaló, esos scripts aparecen en los siguientes pasos.
5. Mostrar los siguientes pasos (R1.6): `cd`, levantar la base de datos con Docker si aplica, y `dev`.

No se hace commit inicial: el usuario decide.

### 5.8 Metadatos del proyecto

El proyecto generado incluye `.express-ts-config.json`:

```json
{
  "$schema": "https://unpkg.com/@heymerdev/create-express-ts@<versión>/schema/project.json",
  "cliVersion": "1.0.0",
  "answers": { "orm": "prisma", "linter": "biome", "docker": true, "...": "..." }
}
```

Sirve para que `generate` y `add` sepan qué ORM y linter usa el proyecto (R11.3), y para detectar si se ejecutan fuera de un proyecto generado (R11.5).

## 6. Proyecto generado

### 6.1 Estructura

Organización **por módulos** (cada funcionalidad tiene todas sus capas en su carpeta). Escala mejor que una estructura por capas y es la que permite `generate module`.

```
mi-api/
├─ src/
│  ├─ server.ts               # Punto de entrada: valida env, arranca, apagado ordenado
│  ├─ app.ts                  # createApp(): middlewares, módulos, errores
│  ├─ config/
│  │  └─ env.ts               # Schema Zod de variables de entorno (R6.3)
│  ├─ core/
│  │  ├─ errors.ts            # AppError, NotFoundError, ValidationError...
│  │  ├─ error-handler.ts     # Respuesta JSON uniforme (R6.5)
│  │  ├─ validate.ts          # Middleware de validación con Zod (R6.6)
│  │  ├─ logger.ts            # pino + pino-http (R6.7)
│  │  ├─ security.ts          # helmet, cors, rate limit (R6.8)
│  │  └─ lifecycle.ts         # start/stop/health de recursos (BD...)
│  ├─ db/                     # Solo con ORM
│  └─ modules/
│     ├─ index.ts             # Registro de módulos (anclajes)
│     └─ health/
│        ├─ health.routes.ts
│        └─ health.test.ts
├─ .env.example
├─ .gitignore
├─ .express-ts-config.json
├─ AGENTS.md
├─ CLAUDE.md
├─ package.json
├─ tsconfig.json
└─ vitest.config.ts
```

Un módulo generado (`generate module products`):

```
src/modules/products/
├─ products.routes.ts       # Rutas + validate()
├─ products.controller.ts   # req/res → servicio
├─ products.service.ts      # Lógica de negocio
├─ products.repository.ts   # Acceso a datos (único lugar con el ORM, R7.4)
├─ products.memory-repository.ts  # El mismo repositorio en memoria, para los tests
├─ products.schemas.ts      # Schemas Zod de entrada/salida
├─ products.docs.ts         # Solo con OpenAPI
└─ products.test.ts
```

### 6.2 TypeScript, ejecución y build

| Aspecto | Decisión | Motivo |
|---|---|---|
| Versión de TypeScript | `~6.0.x` | `typescript-eslint` y otras herramientas que usan la API de TypeScript soportan `<6.1.0`; TypeScript 7 (nativo) aún no expone esa API. El CLI en sí puede usar TypeScript 7. |
| Módulos | ESM, `"module": "nodenext"` | Estándar de Node. |
| Imports relativos | Con extensión `.js` | Es lo que exige `nodenext`; funciona igual en `tsx`, `tsc` y Vitest sin alias ni plugins. |
| Desarrollo | `tsx watch src/server.ts` | Rápido, sin build. |
| Build | `tsc -p tsconfig.build.json` → `dist/` | Sin bundler. `tsc` soporta decoradores con metadatos, así Sequelize no necesita un camino aparte. |
| Producción | `node dist/server.js` | |
| Typecheck | `tsc --noEmit` | |
| Strict | `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` | R6.1. |

### 6.3 Detalles de la base (R6)

- **Variables de entorno:** `env.ts` define `NODE_ENV`, `PORT`, `LOG_LEVEL`, `CORS_ORIGIN`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`. Las piezas añaden las suyas en el anclaje `env-schema`. Si la validación falla, se imprime cada variable con su error y el proceso termina con código 1.
- **Errores:** cada error de la API responde con `{ "error": { "code": "NOT_FOUND", "message": "...", "details"?: [...] } }`. En producción, los errores no controlados devuelven 500 con un mensaje genérico y el detalle solo va al log.
- **Validación:** `validate({ body, params, query })`. En Express 5 `req.query` es de solo lectura, así que los datos validados se guardan en `res.locals.validated` y se leen con un helper tipado.
- **Logs:** `pino-http` con `pino-pretty` solo en desarrollo; en producción, JSON. Cada petición lleva un `requestId`.
- **Seguridad:** `helmet()`; `cors` con `CORS_ORIGIN` (lista separada por comas); `express-rate-limit` configurado por variables de entorno.
- **Apagado ordenado:** ante SIGINT o SIGTERM: `server.close()`, `closeIdleConnections()`, esperar las peticiones en curso, `lifecycle.stop()` (cierra la BD) y salir. Si tarda más de 10 segundos, salida forzada con código 1.
- **`/health`:** `{ "status": "ok", "uptime": 123, "checks": { "db": "ok" } }`. Si algún check falla, responde 503.

### 6.4 Piezas ORM (R7)

Todas las piezas ORM aportan lo mismo:
- `DATABASE_URL` en el schema de env (`z.url()`), en `.env.example` y en el entorno de los tests (`src/test/app.ts`). Apunta a una base local llamada como el proyecto (`my-api` → `my_api`), la misma que usará el `docker-compose` si se eligió Docker.
- Un cliente en `src/db/client.ts` que exporta el recurso `database` (nombre `db`), inscrito en `lifecycle`: se conecta en `start(env)`, se cierra en `stop()` y responde el check de salud. El cliente se crea en `start`, no al importar el módulo, para que los tests y los scripts puedan importar el código sin conectarse ni leer `.env`. Los repositorios lo obtienen con `db()`, que falla con un mensaje claro si la base aún no está conectada.
- Si la base no responde al arrancar, el servidor registra el error y sale con código 1.
- Scripts del ORM en `package.json`.
- Plantillas de repositorio para `generate module` en `templates/module/<orm>/` (§8.1).

| ORM | Archivos | Scripts | Notas |
|---|---|---|---|
| Prisma 7 | `prisma/schema.prisma`, `prisma.config.ts`, `src/db/client.ts` | `db:generate`, `db:migrate`, `db:deploy`, `db:studio` | Generador `prisma-client` con salida en `src/generated/prisma/` (ignorada en git y en ESLint) y adaptador `@prisma/adapter-pg`. `prisma generate` en los pasos finales (§5.7). La URL va en `prisma.config.ts`, que carga `.env`. |
| Drizzle | `drizzle.config.ts`, `src/db/schema.ts`, `src/db/client.ts` | `db:generate`, `db:migrate`, `db:studio` | Driver `pg`; migraciones en `drizzle/`, fuera del formateador (`.prettierignore` o `files.includes` de Biome) porque `drizzle-kit` reescribe `drizzle/meta/*.json` con su propio formato. |
| Sequelize | `src/db/client.ts`, `src/db/models/index.ts`, `src/db/migrate.ts` | `db:migrate`, `db:migrate:undo` (umzug) | `sequelize-typescript` sobre Sequelize 6. Los modelos se registran en una lista explícita (cargar por ruta no funciona con ESM). Solo `experimentalDecorators`, y solo con esta pieza; sin `emitDecoratorMetadata`, porque `tsx` no emite metadatos y así desarrollo y producción se comportan igual. Por eso las columnas llevan siempre tipo explícito (`@Column(DataType.STRING)`, R7.5). Las migraciones se registran sin extensión, para que valgan igual desde `src/` (`.ts`) y desde `dist/` (`.js`). |
| Mongoose | `src/db/client.ts` | — | Sin migraciones. `serverSelectionTimeoutMS` de 5 s, para no esperar 30 s si la base no responde. |

Los archivos `*.config.ts` de la raíz están en el `include` del `tsconfig.json` base, así el typecheck y ESLint los cubren sin que cada pieza toque el `tsconfig`.

`generate module` con ORM crea además el modelo o la tabla del módulo en el lugar que corresponde a cada ORM (por ejemplo, un `model` en `schema.prisma` mediante un anclaje `express-ts-config:models`).

### 6.5 Otras piezas

| Pieza | Qué aporta |
|---|---|
| ESLint + Prettier | `eslint.config.js` (flat config, `typescript-eslint`), `.prettierrc`, scripts `lint` y `format`. |
| Biome | `biome.json`, scripts `lint` y `format`. |
| Docker | `Dockerfile` multi-stage generado según el gestor de paquetes: `deps` (todas las dependencias) → `build` (compila; Prisma genera antes su cliente) y `prod-deps` (solo producción) → imagen final `node:26-slim` (la LTS más nueva) con `dist/` y las dependencias de producción, usuario `node`, `HEALTHCHECK` contra `/health` y `CMD ["node", "dist/server.js"]` (node recibe SIGTERM directamente, así funciona el apagado ordenado). pnpm, Yarn y Bun se instalan en la imagen (Node.js ya no trae Corepack). `.dockerignore` deja fuera `node_modules`, `dist`, `.git` y los `.env`. Con ORM, `docker-compose.yml` con la BD (`postgres:18-alpine` o `mongo:8`, volumen y healthcheck), con las mismas credenciales y nombre de base que `.env.example`; `docker compose up -d` aparece en los siguientes pasos. |
| CI | `.github/workflows/ci.yml`: Node 22, 24 y 26 (todas las LTS), caché del gestor de paquetes, `install → typecheck → lint → test → build` con el gestor elegido. Con ORM, un servicio de BD llamado `test`, el mismo que usa `testEnv`, para los tests de integración. Prisma inserta `db:generate` tras la instalación con el anclaje `ci-steps`. |
| Git hooks | `lefthook.yml` con `pre-commit` que **revisa** (no corrige) los archivos en stage con el linter elegido: corregir y volver a agregar los archivos metería en el commit partes que se dejaron fuera a propósito. Lefthook es una sola dependencia, funciona en Windows y no necesita `lint-staged`. Los hooks los instala el script de instalación de Lefthook (con pnpm, aprobado en `allowBuilds`); en CI y en Docker no hace nada. |
| OpenAPI | `@asteasolutions/zod-to-openapi` (documento OpenAPI 3.1) + `swagger-ui-express`: Swagger UI en `/docs` y el documento en `/docs/openapi.json`, activo si `NODE_ENV !== 'production'` o si `OPENAPI_ENABLED=true` (`z.stringbool()`, R10.2). Cada módulo documenta sus rutas en `<module>.docs.ts` con `registry.registerPath()`, reusando los schemas de `<module>.schemas.ts`; `src/docs/openapi.ts` los lista. Para eso la base tiene `health.schemas.ts` con el schema de la respuesta de `/health`. Los componentes reutilizables usan `.meta({ id })` de Zod 4, sin `extendZodWithOpenApi` (que modifica el prototipo de Zod). `swagger-ui-dist` depende de Scarf, que envía analíticas al instalar: se bloquea en `allowBuilds` (pnpm) y con `scarfSettings.enabled: false` en `package.json` (npm, Yarn y Bun). |

### 6.6 AGENTS.md y CLAUDE.md (R13)

`AGENTS.md` se arma juntando una sección base (arquitectura, convenciones, comandos) con la sección `agentsDoc` de cada pieza aplicada. Así describe exactamente el proyecto generado y no uno genérico. `CLAUDE.md` contiene solo `@AGENTS.md`.

## 7. Presets (R5)

### 7.1 Formato

```json
{
  "$schema": "https://unpkg.com/@heymerdev/create-express-ts@1/schema/preset.json",
  "version": 1,
  "answers": {
    "orm": "prisma",
    "linter": "biome",
    "docker": true,
    "ci": true,
    "gitHooks": true,
    "openapi": true,
    "packageManager": "pnpm"
  }
}
```

- `answers` es `Answers` parcial, **sin** `projectName` (cada proyecto tiene el suyo).
- Solo datos: no hay campos para scripts ni comandos (R5.8). El schema es estricto: cualquier campo desconocido es un error.
- `version` permite migrar presets si el formato cambia; una versión mayor que la soportada da error (R5.7). Se revisa antes que el resto del schema, para que un preset nuevo dé "actualiza el CLI" y no una lista de campos desconocidos.
- Los errores nombran el campo que falla (`answers.orm: ...`) y no se genera nada.
- El JSON Schema del formato se publica en el paquete (`schema/preset.json`) y los presets guardados lo referencian en `$schema`, para tener autocompletado y validación en el editor. Se genera desde el schema Zod con `pnpm schema` (`z.toJSONSchema`); un test falla si el archivo quedó desactualizado.

Al guardar las respuestas de un `create` (R5.1) se guardan **todas menos `projectName`**, incluidos `git`, `install` y el gestor de paquetes: así, con `--preset <nombre> mi-api` no se pregunta nada. Se ofrece guardar solo si se preguntó algo además del nombre, al final (después de instalar y antes de los próximos pasos), y un fallo al guardar solo avisa: el proyecto ya está creado. Si el nombre ya existe, se pregunta si reemplazarlo.

### 7.2 Dónde se guardan

| SO | Carpeta |
|---|---|
| Windows | `%APPDATA%\express-ts-config\presets\` |
| macOS | `~/Library/Application Support/express-ts-config/presets/` |
| Linux | `$XDG_CONFIG_HOME/express-ts-config/presets/` o `~/.config/express-ts-config/presets/` |

Un archivo por preset: `<nombre>.json`. Nombres válidos: minúsculas, números y guiones simples, hasta 64 caracteres. Así el nombre es siempre un nombre de archivo seguro (`../x` se rechaza).

Comandos (R5.6): `npx @heymerdev/create-express-ts preset list`, `preset show <nombre>` (muestra el archivo tal cual y, si no es válido, dice qué falla) y `preset remove <nombre>`. Como `preset` es el primer argumento que activa el subcomando, no se puede crear un proyecto llamado `preset` pasándolo como nombre.

### 7.3 Presets por URL

- Un valor de `--preset` con esquema (`algo://`) es una URL; cualquier otro es un nombre.
- Solo `https://`, máximo 64 KB (por `content-length` y contando lo leído) y 10 segundos de timeout.
- Las redirecciones se siguen a mano (máximo 5) y cada destino tiene que ser `https://`: así nunca se hace una petición a una URL `http://`.
- Antes de usarlo, se muestra su contenido y se pide confirmación (R5.4). Con `--yes` también se pide, salvo que se pase `--trust-preset`. Sin terminal y sin `--trust-preset` termina con error. El contenido se muestra siempre, también con `--trust-preset`, para que quede en el log lo que se usó.
- Al terminar, ofrece guardarlo localmente para la próxima vez, sugiriendo el nombre desde la URL (`.../team.json` → `team`).

## 8. `generate module` (R11)

```bash
pnpm g module products     # script "g" del proyecto generado
```

Pasos:
1. Buscar `.express-ts-config.json` subiendo desde la carpeta actual; si no existe, error (R11.5).
2. Validar el nombre (kebab-case) y derivar las variantes (`products`, `Products`, `product`).
3. Si `src/modules/<nombre>/` existe, detenerse (R11.4).
4. Armar el plan con `templates/module/<orm>/` y las inserciones en los anclajes.
5. Escribir con la misma lógica de rollback (§5.6).
6. Formatear solo los archivos creados y modificados con el formateador del proyecto (`node_modules/.bin/prettier` o `biome check --write`): los nombres cambian el largo de las líneas. Si no está instalado, se muestra el comando para hacerlo después.
7. Con Prisma, ejecutar `db:generate`: el repositorio usa el tipo del modelo nuevo. Mostrar los siguientes pasos del ORM (migración).

### 8.1 Decisiones de implementación (tarea 10)

- **Nombres:** el nombre es kebab-case y plural (`order-items`, máx. 50). Se derivan `orderItems` (valores), `OrderItems` (tipos de la capa), `OrderItem` (entidad y modelo) y `order_items` (tabla o colección). El singular se deduce con reglas del inglés (`categories` → `category`, `boxes` → `box`, `people` → `person`); `--singular <nombre>` lo fija cuando no se puede deducir. Se rechazan palabras reservadas de JavaScript y nombres que chocan con tipos que usa el código (`Date`, `Router`, `Model`...).
- **Plantillas:** `templates/module/common/` (rutas, controlador, servicio, schemas, repositorio en memoria y test), `openapi/` (`<module>.docs.ts`) y `<orm>/` (repositorio y archivos del ORM). Las rutas de las plantillas reflejan las del proyecto (`src/modules/__kebab__/...`, `src/db/models/...`). Usan tokens `__kebab__`, `__plural__`, `__Plural__`, `__singular__`, `__Singular__`, `__table__` y `__timestamp__` en lugar de `{{...}}` porque son identificadores válidos: las plantillas siguen siendo TypeScript que Biome revisa en el repo del CLI. Tras reemplazarlos se reordenan los nombres de cada `import { ... }` como Biome (por nombre local).
- **Tests sin base de datos:** el servicio recibe el repositorio por parámetro (`create<Plural>Service(repository)`) y `create<Plural>Router(repository = <plural>Repository)` permite inyectarlo. `createApp()` y `createTestApp()` aceptan `modules`, y el test del módulo monta solo ese módulo con el repositorio en memoria. Así `test` pasa con cualquier ORM sin base levantada (R11.6); los tests contra la base real quedan para la tarea 11.
- **Actualización parcial:** el schema de actualización usa `exactOptional()` de Zod, para que el tipo no incluya `undefined` y se pueda pasar tal cual a Prisma, Drizzle y Sequelize con `exactOptionalPropertyTypes`.
- **Por ORM:**

| ORM | Archivos del módulo | Registro en el proyecto | Siguiente paso |
|---|---|---|---|
| Prisma | repositorio con `db().<singular>` (`updateManyAndReturn`, `deleteMany` para no depender de errores P2025) | `model` con `@@map` en `schema.prisma` (`models`) | `db:generate` automático; `db:migrate` |
| Drizzle | repositorio con `select/insert/update/delete ... returning` | tabla en `src/db/schema.ts` (`tables`), agrega los nombres a `import { ... } from 'drizzle-orm/pg-core'` y quita el `export {};` | `db:generate` y `db:migrate` |
| Sequelize | `src/db/models/<module>.model.ts`, migración `src/db/migrations/<fecha>-create-<module>.ts` | `model-imports` y `models` en `src/db/models/index.ts` | `db:migrate` |
| Mongoose | modelo dentro del repositorio, `_id` UUID (los ids se ven igual con todas las bases) | — | — |
| Ninguno | repositorio que usa el de memoria, con un `TODO` (R11.3) | — | reemplazarlo al agregar una base |

- **Errores:** fuera de un proyecto, código 1 (R11.5); módulo existente (su carpeta o un archivo del ORM), código 2 sin tocar nada (R11.4); anclaje o archivo faltante, código 3 sin escribir nada.
- **D2 en los E2E:** como el CLI aún no está publicado, los E2E lo empaquetan (`pnpm pack`, en el `globalSetup`) y la variable `EXPRESS_TS_CONFIG_CLI_SPEC` reemplaza la versión de la devDependency por `file:<tarball>`. Es solo para los tests del CLI.

### Decisión D2: cómo se ejecuta dentro del proyecto

El proyecto generado incluye el CLI como `devDependency` con versión fija y un script:

```json
"scripts": { "g": "create-express-ts generate" }
```

Motivo: las plantillas de módulos tienen que corresponder a la versión del CLI que creó el proyecto. Con `npx @heymerdev/create-express-ts@latest` un proyecto viejo podría recibir código de una plantilla nueva incompatible.

## 9. `add` (v1.1, R12)

Mismo flujo que §8, aplicando una `Piece` sobre el proyecto existente:
1. Leer `.express-ts-config.json`; si la pieza ya está en `answers`, decirlo y salir (R12.2).
2. Si `git status --porcelain` no está vacío, advertir y pedir confirmación (R12.3).
3. Armar el plan y mostrar los archivos a crear y modificar (R12.4).
4. Escribir, fusionar `package.json`, actualizar `.express-ts-config.json` y ofrecer instalar.

## 10. Idioma (R14)

- `i18n/es.ts` y `i18n/en.ts` exportan el mismo objeto de mensajes; TypeScript obliga a que tengan las mismas claves.
- Detección: `--lang` > `LC_ALL` / `LC_MESSAGES` / `LANG` > `Intl.DateTimeFormat().resolvedOptions().locale` > `en`. Cualquier variante `es-*` usa español.

## 11. Errores y códigos de salida (R16)

| Código | Cuándo |
|---|---|
| 0 | Todo bien. |
| 1 | Error de uso: flag inválido, nombre inválido, faltan flags sin terminal interactiva. |
| 2 | La carpeta destino no está vacía (sin `--force`), o el módulo de `generate module` ya existe. |
| 3 | Error durante la generación (ya se hizo rollback). |
| 130 | Cancelado por el usuario (Ctrl+C). |

La instalación fallida **no** cambia el código de salida a error, porque el proyecto sí quedó generado; se muestra como advertencia con el comando para reintentar.

## 12. Estrategia de pruebas (NF4)

| Nivel | Qué prueba | Cuándo corre |
|---|---|---|
| Unitarias | `resolve`, flags, anclajes, fusión de `package.json`, presets, detección del gestor | Cada push |
| Snapshot | El plan generado (lista de archivos y contenido) para **todas** las combinaciones del MVP | Cada push |
| E2E | Generar, instalar, `typecheck`, `lint`, `test` y `build` | Cada push (subconjunto) y diario (completo) |

Combinaciones: 5 ORMs × 2 linters × 2⁴ (docker, ci, hooks, openapi) = 160. Las 160 se cubren con snapshot (barato). Para E2E se usan 11:
- Las 10 combinaciones ORM × linter con todas las demás piezas activadas.
- 1 proyecto mínimo (`none`, todo desactivado).

Las 10 combinaciones están en `tests/e2e/combinations.e2e.test.ts` y corren con `E2E_FULL=1`; el proyecto mínimo, en `create.e2e.test.ts`.

Matriz del CI del CLI: Ubuntu y Windows × Node 22 y 24 para unitarias y snapshot (sin macOS: GitHub dejó de asignar máquinas macOS varios días seguidos, y lo único propio de macOS, la carpeta de presets, tiene un test unitario); E2E completo en Ubuntu; E2E mínimo en Windows. Los E2E con base de datos usan servicios de GitHub Actions (Postgres, MongoDB) y además prueban `generate module`.

### 12.1 Decisiones de implementación (tarea 11)

- **Snapshots (`tests/unit/plans.test.ts`):** genera el plan de las 160 combinaciones (`pnpm`, versión fija `1.0.0`) y guarda un snapshot por archivo en `tests/unit/__snapshots__/plans/`, con cada contenido distinto una sola vez y la condición que lo produce (`orm=none openapi=true`). `AGENTS.md` se guarda por sección (`## `), más el orden de sus secciones, porque junta una sección por pieza. Los pasos que no son archivos (variables de entorno, `afterInstall`, siguientes pasos) van en `(plan steps)`. `index.txt` lista cada archivo y cuándo aparece. Se actualizan con `pnpm test -u`; un test falla si queda el snapshot de un archivo que ya no se genera.
- **Cuándo corre cada E2E:**

| E2E | Push y PR | Diario y manual |
|---|---|---|
| Proyecto mínimo + `generate module` (`create`) | Ubuntu y Windows | Ubuntu y Windows |
| Cada ORM contra su base, con un módulo generado (`orms`) | Ubuntu | Ubuntu |
| Presets, sin red (`network`), tiempo de generación (`performance`), linters | Ubuntu y Windows | Ubuntu y Windows |
| 10 combinaciones ORM × linter con módulos (`combinations`) | — | Ubuntu |
| Imagen Docker (`docker`) | — | Ubuntu |

- **Bases en los E2E:** cada ORM usa una base propia con nombre aleatorio, creada y borrada por el test (`tests/e2e/databases.ts`, con `pg` como devDependency del repo del CLI; MongoDB se borra con el `mongoose` del proyecto). Así Prisma no encuentra tablas de otro ORM y las pruebas se pueden repetir. Tras `generate module` se ejecuta la migración del ORM y se prueba el CRUD contra la base.
- **Tiempo de generación (NF3):** `performance.e2e.test.ts` mide el CLI compilado de punta a punta (arranque de Node, plantillas, escritura y `git init`, sin instalar) con todas las piezas, para cada ORM, y falla si pasa de 5 s. Hoy tarda entre 0,6 y 0,9 s.
- **Sin red (R15.1):** `network.e2e.test.ts` ejecuta el CLI con un módulo precargado (`node --import`) que registra y bloquea toda conexión, consulta DNS y `fetch`. Crear cada ORM con todas las piezas, `generate module`, `preset list`, `--help` y `--version` no hacen ningún intento; con `--preset <url>` el único intento es esa URL. Un caso de control comprueba que el bloqueo detecta el acceso.

## 13. Trazabilidad

| Requisito | Sección |
|---|---|
| R1 Crear proyecto | §4.4, §5.6, §5.7 |
| R2 Preguntas | §4.3, `prompts/create.ts` |
| R3 No interactivo | §4.3, §4.4, §11 |
| R4 Gestor de paquetes | §5.7, `pm/` |
| R5 Presets | §7 |
| R6 Base producción | §6.1–§6.3 |
| R7 ORM | §6.4 |
| R8 Docker | §6.5 |
| R9 Calidad | §6.5 |
| R10 OpenAPI | §6.5 |
| R11 generate module | §8 |
| R12 add | §9 |
| R13 AGENTS.md | §6.6 |
| R14 Idioma | §10 |
| R15 Privacidad | §5.7, §7.3 |
| R16 Robustez | §5.6, §11 |
| NF1–NF7 | §2, §6.2, §12 |

## 14. Riesgos

| Riesgo | Mitigación |
|---|---|
| `sequelize-typescript` sin mantenimiento | Aislado en su pieza; plan de migrar a Sequelize 7 (D4). |
| Actualizaciones de dependencias que rompen plantillas | Versiones fijas en `versions.ts`, probadas por E2E; actualización controlada. |
| El usuario borra un marcador de anclaje | `generate`/`add` se detienen y explican qué línea falta; nunca editan a ciegas. |
| Diferencias de rutas y fin de línea en Windows | Rutas con `node:path`, `.gitattributes` con `* text=auto eol=lf` en el proyecto generado y en el repositorio del CLI, CI en Windows. |
| Tiempos largos de instalación en E2E | Caché del gestor en CI; E2E completo solo diario. |

## 15. Publicación (tarea 12)

- **Versiones y changelog con Changesets 3** (`@changesets/cli`, `.changeset/config.json` con `access: public`). Cada cambio que se publica lleva un archivo en `.changeset/` (`pnpm changeset`) con el tipo de cambio (patch, minor, major) y la nota del changelog.
- **Workflow `release.yml`**, basado en el ejemplo de *trusted publishing* de Changesets, con un job por paso para que solo el de publicar tenga `id-token: write`:
  - Hay changesets pendientes en `main` → abre o actualiza el pull request "Version Packages", que sube la versión y escribe `CHANGELOG.md`.
  - Se fusiona ese pull request → empaqueta y publica en npm.
- **Trusted publishing (OIDC):** npm confía en ese workflow, así que no hay tokens guardados en GitHub, y npm agrega la *provenance* (de qué commit y workflow salió el paquete). Necesita Node 22.14+ y npm 11.5.1+ (el workflow usa Node 24), y que `repository.url` de `package.json` coincida con el repositorio.
- **El paquete tiene que existir antes de configurar el trusted publisher**, así que la primera publicación es manual, de `0.0.0`. Esa versión sirve además para probar el paquete publicado (12.4) antes de la 1.0.0.
- `prepack` compila el CLI, así `npm publish` o `pnpm pack` nunca empaquetan sin `dist/`. El paquete pesa unos 60 KB (NF5).

Pasos para publicar la 1.0.0:

1. Publicar `0.0.0` a mano desde `main` actualizado: `npm login` y luego `npm publish` (el `publishConfig` ya lo hace público).
2. En npmjs.com, en la configuración del paquete, agregar el trusted publisher: GitHub Actions, dueño `HeymerDev`, repositorio `express-ts-config`, workflow `release.yml`. La configuración vence si no se publica con ella en 2 días, así que conviene hacerlo justo antes del paso 5.
3. En GitHub, *Settings → Actions → General*: activar "Allow GitHub Actions to create and approve pull requests".
4. Probar `0.0.0` con `npm`, `pnpm`, `yarn` y `bun create` en un entorno limpio (12.4).
5. Fusionar el pull request "Version Packages" que abrió el workflow con `.changeset/first-stable-release.md` (major: `0.0.0` → `1.0.0`). El workflow publica la 1.0.0 (12.5). Antes, quitar del README la nota de "todavía no está publicado".

## 16. Decisiones que quedan abiertas

| # | Decisión | Estado |
|---|---|---|
| D1 | Nombre del paquete | Resuelta: `@heymerdev/create-express-ts` (ver el inicio de este documento). |
| D2 | Cómo se ejecuta `generate` | Resuelta en §8: devDependency fija + script `g`. |
| D3 | Runner de tests | Vitest (resuelta). |
| D4 | Sequelize 7 | Cuando salga estable. |
