# Requisitos — Generador de proyectos Express + TypeScript

> Estado: **borrador para revisión**
> Siguiente documento: `design.md` (se escribe cuando este esté aprobado)

## 1. Introducción

Cada vez que se inicia un proyecto con Express y TypeScript hay que configurar lo mismo a mano: TypeScript, linter, variables de entorno, manejo de errores, base de datos, Docker, CI… Esta herramienta es un CLI que deja esa configuración lista con un solo comando:

```bash
pnpm create <nombre-del-paquete> mi-api
npx <nombre-del-paquete> mi-api
```

### 1.1 Posicionamiento

Ya existen generadores (`express-generator`, `express-generator-typescript`, `typescript-express-starter`, `create-better-t-stack`). No competimos por tener más opciones, sino por enfoque: **solo Express + TypeScript**, apoyado en tres pilares:

1. **Tu configuración, guardada:** presets personales o de equipo para crear proyectos sin responder preguntas.
2. **No solo crea, también hace crecer el proyecto:** `generate module` y `add <pieza>` en proyectos ya creados.
3. **Listo para producción, sin código de ejemplo:** una base limpia con lo que otros generadores dejan como "coming soon".

### 1.2 Glosario

| Término | Significado |
|---|---|
| **CLI** | La herramienta que publicamos en npm. |
| **Proyecto generado** | El proyecto Express que el CLI crea en la máquina del usuario. |
| **Pieza** | Una parte opcional que se puede agregar (ORM, Docker, CI, OpenAPI, git hooks…). |
| **Preset** | Un archivo con las respuestas guardadas para crear proyectos sin preguntas. |
| **Módulo** | Una funcionalidad del proyecto generado (por ejemplo `products`) con su ruta, controlador, servicio, schema y test. |
| **Gestor de paquetes** | npm, pnpm, yarn o bun. |

## 2. Alcance

### 2.1 Dentro del alcance

| Funcionalidad | MVP | v1.1 |
|---|:---:|:---:|
| Crear proyecto (interactivo y por flags) | ✅ | |
| Presets (guardar, usar, listar, compartir por URL) | ✅ | |
| Base lista para producción | ✅ | |
| ORM: Prisma, Drizzle, Sequelize, Mongoose o ninguno | ✅ | |
| Base de datos: PostgreSQL y MongoDB | ✅ | |
| Base de datos: MySQL y SQLite | | ✅ |
| Docker y docker-compose | ✅ | |
| CI con GitHub Actions y git hooks | ✅ | |
| OpenAPI generado desde Zod | ✅ | |
| `generate module` | ✅ | |
| `add <pieza>` en proyectos existentes | | ✅ |
| `AGENTS.md` / `CLAUDE.md` en el proyecto generado | ✅ | |
| Interfaz en español e inglés | ✅ | |

### 2.2 Fuera del alcance

- Frontend, monorepos y aplicaciones full-stack.
- Otros frameworks (Fastify, Hono, NestJS, Koa).
- Código de ejemplo de negocio (CRUD de usuarios, autenticación de demo).
- Telemetría de cualquier tipo.

## 3. Requisitos

Formato de criterios: EARS (CUANDO / MIENTRAS / SI / DONDE … EL SISTEMA DEBERÁ …).

### R1. Crear un proyecto

**Historia:** Como desarrollador, quiero crear un proyecto Express + TypeScript con un comando, para no configurarlo a mano.

1. CUANDO el usuario ejecute el CLI con un nombre de proyecto, EL SISTEMA DEBERÁ crear una carpeta con ese nombre y generar el proyecto dentro.
2. CUANDO el usuario ejecute el CLI sin nombre de proyecto, EL SISTEMA DEBERÁ pedir el nombre.
3. CUANDO el usuario use `.` como nombre, EL SISTEMA DEBERÁ generar el proyecto en la carpeta actual y usar el nombre de esa carpeta.
4. SI el nombre no es un nombre de paquete npm válido, EL SISTEMA DEBERÁ indicar el motivo y pedir otro nombre.
5. SI la carpeta de destino existe y no está vacía, EL SISTEMA DEBERÁ detenerse sin escribir nada, salvo que el usuario pase `--force`.
6. CUANDO termine la generación, EL SISTEMA DEBERÁ mostrar los comandos exactos para empezar (por ejemplo `cd mi-api` y `pnpm dev`).
7. CUANDO termine la generación, el proyecto generado DEBERÁ arrancar con el comando de desarrollo sin modificaciones manuales (excepto completar variables de entorno de servicios externos).

### R2. Preguntas interactivas

**Historia:** Como desarrollador, quiero elegir las piezas de mi proyecto, para tener solo lo que necesito.

1. CUANDO el CLI se ejecute en modo interactivo, EL SISTEMA DEBERÁ preguntar, en este orden:
   1. Nombre del proyecto (si no se pasó).
   2. ORM: Prisma, Drizzle, Sequelize, Mongoose o ninguno.
   3. Linter y formateador: ESLint + Prettier o Biome.
   4. Docker: sí / no.
   5. CI con GitHub Actions: sí / no.
   6. Git hooks antes de cada commit: sí / no.
   7. Documentación OpenAPI: sí / no.
   8. Inicializar repositorio git: sí / no.
   9. Instalar dependencias ahora: sí / no.
2. CUANDO el usuario elija un ORM, EL SISTEMA DEBERÁ fijar la base de datos según la tabla de R7.2 sin preguntar, mientras haya una sola opción.
3. ANTES de generar, EL SISTEMA DEBERÁ mostrar un resumen de lo elegido y pedir confirmación.
4. CUANDO el usuario cancele (Ctrl+C) en cualquier pregunta, EL SISTEMA DEBERÁ salir sin dejar archivos creados.

### R3. Modo no interactivo

**Historia:** Como desarrollador (o agente de IA, o pipeline de CI), quiero crear proyectos sin preguntas, para automatizarlo.

1. EL SISTEMA DEBERÁ aceptar un flag por cada pregunta de R2 (por ejemplo `--orm prisma --linter biome --docker --no-ci`).
2. CUANDO se pase `--yes`, EL SISTEMA DEBERÁ usar los valores por defecto para todo lo que no se haya indicado con flags.
3. CUANDO se pasen flags para todas las preguntas, EL SISTEMA NO DEBERÁ hacer ninguna pregunta.
4. SI un flag tiene un valor no válido, EL SISTEMA DEBERÁ terminar con código de salida distinto de 0 y listar los valores permitidos.
5. CUANDO la salida estándar no sea una terminal interactiva y falten respuestas, EL SISTEMA DEBERÁ terminar con error indicando qué flags faltan, en lugar de quedarse esperando.

### R4. Gestor de paquetes

1. CUANDO el CLI se ejecute con `pnpm create`/`pnpm dlx`, `npx`/`npm create`, `yarn create` o `bunx`/`bun create`, EL SISTEMA DEBERÁ detectar ese gestor y usarlo para instalar dependencias y en los comandos mostrados.
2. DONDE el usuario pase `--package-manager <npm|pnpm|yarn|bun>`, EL SISTEMA DEBERÁ usar ese gestor sin importar cómo se ejecutó.
3. SI la instalación de dependencias falla, EL SISTEMA DEBERÁ conservar el proyecto generado, mostrar el error y el comando para reintentar la instalación.

### R5. Presets

**Historia:** Como desarrollador que siempre usa la misma configuración, quiero guardarla una vez y reutilizarla, para crear proyectos sin responder preguntas.

1. CUANDO termine una generación interactiva, EL SISTEMA DEBERÁ ofrecer guardar las respuestas como preset con un nombre.
2. EL SISTEMA DEBERÁ guardar los presets en la carpeta de configuración del usuario según el sistema operativo (por ejemplo `%APPDATA%` en Windows, `~/.config` en Linux).
3. CUANDO se pase `--preset <nombre>`, EL SISTEMA DEBERÁ usar las respuestas de ese preset y solo preguntar lo que el preset no defina.
4. CUANDO se pase `--preset <url>` (https), EL SISTEMA DEBERÁ descargar el preset, mostrar su contenido y pedir confirmación antes de usarlo.
5. DONDE se combinen `--preset` y flags, los flags DEBERÁN tener prioridad sobre el preset.
6. EL SISTEMA DEBERÁ ofrecer comandos para listar (`preset list`), ver (`preset show <nombre>`) y borrar (`preset remove <nombre>`) presets.
7. SI un preset tiene un formato inválido o una versión no compatible, EL SISTEMA DEBERÁ indicar qué campo falla y no generar nada.
8. Un preset DEBERÁ contener solo respuestas a las preguntas del CLI, nunca código ni comandos a ejecutar.

### R6. Base lista para producción

**Historia:** Como desarrollador, quiero que el proyecto generado tenga desde el inicio lo que necesita una API en producción, sin código de ejemplo que borrar.

1. El proyecto generado DEBERÁ usar Express 5, TypeScript en modo estricto y módulos ES.
2. El proyecto generado DEBERÁ incluir un único endpoint `GET /health` que responda el estado del servicio (y de la base de datos, si hay ORM).
3. CUANDO el proyecto arranque, DEBERÁ validar las variables de entorno con Zod y, SI falta alguna o es inválida, DEBERÁ terminar mostrando qué variable falla.
4. El proyecto generado DEBERÁ incluir `.env.example` con todas las variables documentadas, y el CLI DEBERÁ crear `.env` a partir de él.
5. El proyecto generado DEBERÁ tener un manejador de errores centralizado que devuelva respuestas JSON con formato consistente y no exponga detalles internos en producción.
6. Las rutas DEBERÁN validar entrada (body, params, query) con schemas de Zod.
7. El proyecto generado DEBERÁ registrar logs estructurados con pino (legibles en desarrollo, JSON en producción).
8. El proyecto generado DEBERÁ incluir helmet, cors configurable por variable de entorno y rate limiting.
9. CUANDO el proceso reciba SIGINT o SIGTERM, DEBERÁ dejar de aceptar conexiones, terminar las peticiones en curso, cerrar la conexión a la base de datos y salir.
10. El proyecto generado DEBERÁ incluir los scripts `dev`, `build`, `start`, `typecheck`, `lint`, `format` y `test`.
11. El proyecto generado DEBERÁ incluir Vitest con al menos un test del endpoint `/health`.
12. El proyecto generado NO DEBERÁ incluir código de ejemplo de negocio.

### R7. ORM y base de datos

**Historia:** Como desarrollador, quiero elegir mi ORM, para trabajar con el que conozco.

1. EL SISTEMA DEBERÁ ofrecer: Prisma, Drizzle, Sequelize (`sequelize-typescript`), Mongoose o ninguno.
2. Base de datos por ORM en el MVP:

   | ORM | Base de datos |
   |---|---|
   | Prisma | PostgreSQL |
   | Drizzle | PostgreSQL |
   | Sequelize | PostgreSQL |
   | Mongoose | MongoDB |

3. CUANDO se elija un ORM, el proyecto generado DEBERÁ incluir: la conexión configurada por `DATABASE_URL`, los scripts de migración del ORM (si el ORM los tiene) y el cierre de la conexión en el apagado (R6.9).
4. El acceso a datos DEBERÁ hacerse solo en la capa de repositorios, para que los servicios no dependan del ORM.
5. DONDE se elija Sequelize, el proyecto generado DEBERÁ:
   - activar `experimentalDecorators` en `tsconfig.json` solo en ese caso;
   - declarar el tipo de cada columna de forma explícita (por ejemplo `@Column(DataType.STRING)`), para no depender de metadatos de tipos que `tsx` no genera.
6. CUANDO se elija "ninguno", el proyecto generado NO DEBERÁ incluir dependencias ni archivos de base de datos.

### R8. Docker

1. DONDE se elija Docker, el proyecto generado DEBERÁ incluir un `Dockerfile` multi-stage que produzca una imagen de producción sin dependencias de desarrollo y que corra con un usuario no root.
2. DONDE se elija Docker y un ORM, el proyecto generado DEBERÁ incluir un `docker-compose.yml` con la base de datos correspondiente, de modo que el desarrollo funcione sin instalarla localmente.
3. El proyecto generado DEBERÁ incluir `.dockerignore`.

### R9. Calidad: linter, CI y git hooks

1. El proyecto generado DEBERÁ incluir la configuración del linter elegido (ESLint + Prettier o Biome) y el código generado DEBERÁ pasarlo sin errores.
2. DONDE se elija CI, el proyecto generado DEBERÁ incluir un workflow de GitHub Actions que ejecute instalación, typecheck, lint, test y build con el gestor de paquetes elegido.
3. DONDE se elijan git hooks, el proyecto generado DEBERÁ ejecutar el linter sobre los archivos modificados antes de cada commit.

### R10. Documentación OpenAPI

1. DONDE se elija OpenAPI, el proyecto generado DEBERÁ generar la especificación a partir de los schemas de Zod de las rutas, sin escribirla a mano.
2. DONDE se elija OpenAPI, el proyecto generado DEBERÁ servir la documentación en `/docs` solo cuando no esté en producción, salvo que una variable de entorno lo habilite.

### R11. Generar módulos

**Historia:** Como desarrollador, quiero crear una funcionalidad nueva con un comando, para no copiar y pegar archivos.

1. CUANDO el usuario ejecute `generate module <nombre>` dentro de un proyecto generado, EL SISTEMA DEBERÁ crear la ruta, el controlador, el servicio, el repositorio, los schemas de Zod y un archivo de test del módulo.
2. CUANDO se genere un módulo, EL SISTEMA DEBERÁ registrarlo en el punto de registro de módulos del proyecto sin modificar otro código.
3. CUANDO el proyecto tenga ORM, el repositorio generado DEBERÁ usar ese ORM; SI no tiene, DEBERÁ ser un repositorio en memoria marcado como pendiente.
4. SI el módulo ya existe, EL SISTEMA DEBERÁ detenerse sin sobrescribir nada.
5. SI el comando se ejecuta fuera de un proyecto generado por el CLI, EL SISTEMA DEBERÁ indicarlo y no hacer nada.
6. Tras generar el módulo, el proyecto DEBERÁ seguir pasando typecheck, lint y test.

### R12. Agregar piezas a un proyecto existente (v1.1)

1. CUANDO el usuario ejecute `add <pieza>` dentro de un proyecto generado, EL SISTEMA DEBERÁ agregar esa pieza (ORM, Docker, CI, git hooks, OpenAPI) igual que si se hubiera elegido al crear el proyecto.
2. SI la pieza ya está instalada, EL SISTEMA DEBERÁ indicarlo y no hacer cambios.
3. SI hay cambios sin commit en el repositorio git, EL SISTEMA DEBERÁ advertirlo y pedir confirmación antes de modificar archivos.
4. ANTES de modificar archivos, EL SISTEMA DEBERÁ mostrar la lista de archivos que creará o cambiará.

### R13. Contexto para agentes de IA

1. El proyecto generado DEBERÁ incluir un `AGENTS.md` que describa la arquitectura, las convenciones, los comandos y cómo crear módulos.
2. El proyecto generado DEBERÁ incluir un `CLAUDE.md` que remita a `AGENTS.md`, para no duplicar contenido.

### R14. Idioma

1. EL SISTEMA DEBERÁ mostrar sus mensajes en español o inglés según el idioma del sistema operativo, con inglés por defecto.
2. DONDE se pase `--lang <es|en>`, EL SISTEMA DEBERÁ usar ese idioma.
3. El código y los comentarios del proyecto generado DEBERÁN estar en inglés.

### R15. Privacidad y seguridad

1. EL SISTEMA NO DEBERÁ enviar telemetría ni hacer peticiones de red, salvo la instalación de dependencias y la descarga de presets por URL pedida por el usuario.
2. El proyecto generado DEBERÁ incluir `.env` en `.gitignore`.
3. CUANDO el CLI cree `.env`, DEBERÁ generar valores aleatorios para los secretos que lo requieran, en lugar de dejar valores de ejemplo.

### R16. Robustez del CLI

1. SI la generación falla a mitad de camino, EL SISTEMA DEBERÁ borrar los archivos que creó (salvo en una carpeta que ya existía con `--force`) y mostrar el error.
2. EL SISTEMA DEBERÁ ofrecer `--help` y `--version`.
3. EL SISTEMA DEBERÁ terminar con código 0 si todo salió bien y distinto de 0 si hubo error.

## 4. Requisitos no funcionales

| ID | Requisito |
|---|---|
| NF1 | El CLI y el proyecto generado DEBERÁN funcionar con Node.js 22 y 24 (versiones LTS). |
| NF2 | El CLI DEBERÁ funcionar en Windows, macOS y Linux. |
| NF3 | Sin contar la instalación de dependencias, generar un proyecto DEBERÁ tardar menos de 5 segundos. |
| NF4 | El CI del CLI DEBERÁ generar todas las combinaciones del MVP y verificar que cada proyecto pase typecheck, lint, test y build. |
| NF5 | El CLI DEBERÁ tener pocas dependencias, para que `npx` / `pnpm dlx` lo descargue rápido. |
| NF6 | Cada pieza DEBERÁ poder agregarse o quitarse de las plantillas sin tocar el código de las demás. |
| NF7 | Licencia MIT. |

## 5. Decisiones abiertas

| # | Decisión | Propuesta |
|---|---|---|
| D1 | Nombre del paquete en npm | Debe empezar por `create-` para funcionar con `pnpm create`. `create-express-ts` está ocupado; propuesta: `@<tu-usuario-npm>/create-express-ts`, o un nombre propio que verifiquemos libre. |
| D2 | Nombre del binario para `generate` / `add` dentro del proyecto | El mismo paquete, ejecutado con `pnpm dlx` / `npx`, o un script en `package.json` del proyecto generado. Se decide en `design.md`. |
| D3 | Runner de tests | Vitest fijo en el MVP (sin elegir Jest). |
| D4 | Migración a Sequelize v7 | Cuando salga versión estable, ya que trae los decoradores incluidos. |
