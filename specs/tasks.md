# Tareas — Generador de proyectos Express + TypeScript

> Estado: **borrador para revisión**
> Basado en: `requirements.md` y `design.md` (aprobados)

## Cómo trabajamos

- Las tareas van en orden: cada una deja el repositorio funcionando y con los tests pasando.
- Cada tarea indica los requisitos (R/NF) y las secciones del diseño (§) que cubre, y un criterio de **Listo cuando** verificable.
- Al terminar una tarea: se ejecutan typecheck, lint y tests, se muestra el resultado y **se hace commit solo cuando el usuario lo aprueba**. Un commit por tarea, con mensaje en formato Conventional Commits.
- Si durante una tarea algo obliga a cambiar el diseño, se actualiza primero `design.md` y se pide aprobación.

**Hitos:**

| Hito | Tareas | Resultado |
|---|---|---|
| H1 | 1–4 | `create` genera un proyecto mínimo que arranca |
| H2 | 5–8 | Todas las piezas del MVP |
| H3 | 9–10 | Presets y `generate module` |
| H4 | 11–12 | Pruebas completas y publicación del MVP |
| v1.1 | 13–14 | `add` y nuevas bases de datos |

---

## Fase 0 — Repositorio del CLI

### 1. Preparar el repositorio
- [ ] 1.1 `.gitattributes` con `* text=auto eol=lf` y renormalizar los archivos existentes.
- [ ] 1.2 `.gitignore`, `LICENSE` (MIT) y `README.md` mínimo.
- [ ] 1.3 `package.json` del CLI: `type: module`, `bin`, `files`, `engines: { node: ">=22" }`, scripts `build`, `dev`, `typecheck`, `lint`, `test`.
- [ ] 1.4 TypeScript estricto, `tsdown` (salida `dist/index.js` con shebang), Vitest y linter del propio repositorio.
- [ ] 1.5 Workflow de CI del CLI: Ubuntu, Windows y macOS × Node 22 y 24, ejecutando typecheck, lint, test y build.
- [ ] 1.6 `src/index.ts` con `--help` y `--version`.

_Cubre:_ NF1, NF2, NF5, NF7, R16.2 · §2, §3, §14
_Listo cuando:_ `node dist/index.js --version` imprime la versión y el CI pasa en los 6 entornos.

---

## Fase 1 — Configuración

### 2. Respuestas, flags, idioma y resolución
- [ ] 2.1 `i18n/`: objeto de mensajes `en` y `es` con las mismas claves tipadas; detección `--lang` > variables `LC_*`/`LANG` > `Intl` > `en`.
- [ ] 2.2 `config/schema.ts`: schema `Answers` y validación de nombre de paquete npm (incluye `.`).
- [ ] 2.3 `config/defaults.ts`: valores de `--yes`.
- [ ] 2.4 `config/flags.ts`: `parseArgs` → `Partial<Answers>`, incluidos los `--no-*`; un valor inválido lista los valores permitidos.
- [ ] 2.5 `pm/detect.ts`: gestor desde `npm_config_user_agent`, con `--package-manager` como prioridad.
- [ ] 2.6 `config/resolve.ts`: flags > preset > preguntas > defaults; sin terminal interactiva y sin `--yes`, error con la lista de flags que faltan.
- [ ] 2.7 Tests unitarios de todo lo anterior.

_Cubre:_ R1.4, R3.1–R3.5, R4.1, R4.2, R14.1, R14.2 · §4, §10, §11
_Listo cuando:_ los tests cubren cada regla de prioridad, cada flag y los dos idiomas.

---

## Fase 2 — Motor

### 3. Plan, plantillas, anclajes y escritura
- [ ] 3.1 `engine/plan.ts`: sistema de archivos virtual, más dependencias, scripts y variables de entorno acumuladas.
- [ ] 3.2 `engine/render.ts`: sustitución de `{{variable}}` (error si una variable no existe) y renombrado `_gitignore`, `_npmrc`, `_env.example`.
- [ ] 3.3 `engine/anchors.ts`: insertar antes del marcador con su indentación, idempotente, error claro si falta el marcador.
- [ ] 3.4 `engine/package-json.ts`: fusión de patches con dependencias ordenadas; `src/versions.ts` como única fuente de versiones.
- [ ] 3.5 `engine/env.ts`: armar `.env.example` y crear `.env` con secretos aleatorios, sin sobrescribir un `.env` existente.
- [ ] 3.6 `engine/write.ts`: carpeta temporal + renombrado; modo `.`/`--force` registrando los archivos creados; rollback ante error y ante Ctrl+C.
- [ ] 3.7 `pieces/types.ts` y `pieces/registry.ts` (todavía vacío).
- [ ] 3.8 Tests unitarios, incluido un test de rollback que fuerza un fallo a mitad de la escritura.

_Cubre:_ R1.5, R6.4, R15.2, R15.3, R16.1, NF6 · §5.1–§5.6
_Listo cuando:_ un plan de prueba se escribe en disco, y si falla a mitad no queda ningún archivo.

---

## Fase 3 — Proyecto base y comando `create` (H1)

### 4. Plantilla base y `create`
- [ ] 4.1 `templates/base/`: `server.ts`, `app.ts`, `config/env.ts`, `core/` (errors, error-handler, validate, logger, security, lifecycle), módulo `health` con su test, `tsconfig.json`, `tsconfig.build.json`, `vitest.config.ts`, `_gitignore`, `_env.example`, `.gitattributes`, con todos los marcadores de anclaje.
- [ ] 4.2 Apagado ordenado con salida forzada a los 10 s, y `/health` que responde 503 si un check falla.
- [ ] 4.3 Archivo de metadatos `.express-ts-config.json` (`project/meta.ts`).
- [ ] 4.4 `AGENTS.md` base y `CLAUDE.md` con `@AGENTS.md`.
- [ ] 4.5 `prompts/create.ts`: preguntas en el orden de R2.1, resumen y confirmación, cancelación limpia.
- [ ] 4.6 `commands/create.ts`: resolver → validar → plan → escribir → pasos finales (`.env`, `git init`, instalar con reintento sugerido) → siguientes pasos. Códigos de salida de §11.
- [ ] 4.7 Primer E2E: `create mi-api --yes --no-docker --no-ci --no-git-hooks` → instalar → typecheck, test, build → arrancar y pedir `GET /health`.

_Cubre:_ R1, R2, R4.3, R6, R13 (base), R16 · §5.7, §5.8, §6.1–§6.3, §6.6
_Listo cuando:_ el E2E pasa en Ubuntu y en Windows, y el proyecto falla al arrancar si falta una variable de entorno.

---

## Fase 4 — Piezas (H2)

### 5. Linters
- [ ] 5.1 Pieza `eslint-prettier`: `eslint.config.js` con `typescript-eslint`, `.prettierrc`, scripts.
- [ ] 5.2 Pieza `biome`: `biome.json`, scripts.
- [ ] 5.3 Sección de cada una en `AGENTS.md`.
- [ ] 5.4 E2E: el proyecto base pasa `lint` con cada linter.

_Cubre:_ R9.1 · §6.5

### 6. ORMs
- [ ] 6.1 Contrato común de las piezas ORM: `DATABASE_URL` en el anclaje `env-schema`, cliente en `src/db/`, inscripción en `lifecycle` (conectar, cerrar, check), scripts.
- [ ] 6.2 Pieza Prisma (incluye `prisma generate` en los pasos finales).
- [ ] 6.3 Pieza Drizzle (driver `pg`).
- [ ] 6.4 Pieza Sequelize: `sequelize-typescript` sobre v6, decoradores en `tsconfig` solo con esta pieza, migraciones con umzug.
- [ ] 6.5 Pieza Mongoose.
- [ ] 6.6 Con `none`: verificar que no queda ninguna dependencia ni archivo de base de datos.
- [ ] 6.7 E2E por ORM contra una base de datos real (servicio de CI): arranca, `/health` reporta `db: ok`, y se apaga cerrando la conexión.

_Cubre:_ R7, R6.2, R6.9 · §6.4
_Listo cuando:_ los 4 ORMs pasan su E2E.

### 7. Docker, CI y git hooks
- [ ] 7.1 Pieza Docker: `Dockerfile` multi-stage con usuario `node`, `.dockerignore`, `docker-compose.yml` con Postgres o MongoDB según el ORM.
- [ ] 7.2 Pieza CI: workflow de GitHub Actions con el gestor elegido y servicio de BD si hay ORM.
- [ ] 7.3 Pieza git hooks: `lefthook.yml` con el linter elegido; instalación tras instalar dependencias.
- [ ] 7.4 E2E: `docker build` de la imagen y `docker compose up` de la BD (solo en Ubuntu).

_Cubre:_ R8, R9.2, R9.3 · §6.5

### 8. OpenAPI
- [ ] 8.1 Pieza OpenAPI: registro desde schemas Zod, `/docs` con `swagger-ui-express`, activo fuera de producción o con `OPENAPI_ENABLED=true`.
- [ ] 8.2 Test: `/health` aparece en la especificación generada.

_Cubre:_ R10 · §6.5
_Listo cuando (H2):_ las 11 combinaciones E2E de §12 pasan.

---

## Fase 5 — Presets y módulos (H3)

### 9. Presets
- [ ] 9.1 `presets/store.ts`: carpeta por SO, leer, escribir y borrar; validación estricta del formato y de `version`.
- [ ] 9.2 Ofrecer guardar preset al terminar un `create` interactivo.
- [ ] 9.3 `--preset <nombre>` integrado en `resolve`.
- [ ] 9.4 `presets/remote.ts`: solo https, 64 KB, 10 s, mostrar y confirmar, `--trust-preset`, ofrecer guardarlo.
- [ ] 9.5 `commands/preset.ts`: `list`, `show`, `remove`.
- [ ] 9.6 Tests: prioridad flags > preset, preset inválido, versión no soportada, URL http rechazada.

_Cubre:_ R5, R15.1 · §7

### 10. `generate module`
- [ ] 10.1 Buscar `.express-ts-config.json` subiendo carpetas; error fuera de un proyecto generado.
- [ ] 10.2 Validar el nombre y derivar sus variantes (`products`, `Products`, `product`).
- [ ] 10.3 `templates/module/none/` (repositorio en memoria marcado como pendiente) y una carpeta por ORM.
- [ ] 10.4 Inserción en los anclajes de `modules/index.ts` y en los del ORM (modelo o tabla).
- [ ] 10.5 El proyecto generado incluye el CLI como `devDependency` fija y el script `g`.
- [ ] 10.6 E2E: generar un módulo en cada combinación ORM × linter; typecheck, lint y test siguen pasando.

_Cubre:_ R11 · §8
_Listo cuando (H3):_ `pnpm g module products` funciona con los 5 valores de ORM.

---

## Fase 6 — Calidad y publicación (H4)

### 11. Matriz de pruebas
- [ ] 11.1 Snapshots del plan para las 160 combinaciones.
- [ ] 11.2 E2E diario completo (11 combinaciones) y E2E mínimo en cada push.
- [ ] 11.3 Medir el tiempo de generación sin instalar (< 5 s) y fallar el CI si se supera.
- [ ] 11.4 Verificar que el CLI no hace peticiones de red fuera de instalar y descargar presets.

_Cubre:_ NF3, NF4, R15.1 · §12

### 12. Publicación del MVP
- [ ] 12.1 **Decidir D1 (nombre del paquete)** y reemplazar `<cli>` en código, plantillas y specs.
- [ ] 12.2 `README.md` en inglés y `README.es.md`: uso, flags, presets, `generate module`, comparación con otros generadores.
- [ ] 12.3 Versionado y changelog (changesets) y workflow de publicación en npm con provenance.
- [ ] 12.4 Probar el paquete publicado con `npx`, `pnpm create`, `yarn create` y `bun create` en un entorno limpio.
- [ ] 12.5 Publicar `1.0.0`.

_Cubre:_ D1 · NF5, NF7

---

## v1.1

### 13. `add <pieza>`
- [ ] 13.1 `commands/add.ts`: leer metadatos, salir si la pieza ya está, avisar si hay cambios sin commit, mostrar archivos a crear y modificar, confirmar.
- [ ] 13.2 Aplicar la pieza con el mismo motor, fusionar `package.json`, actualizar `.express-ts-config.json` y ofrecer instalar.
- [ ] 13.3 E2E: crear un proyecto mínimo y agregar cada pieza una por una; el resultado debe ser equivalente a haberla elegido al crear.

_Cubre:_ R12 · §9

### 14. MySQL y SQLite
- [ ] 14.1 Agregar `database` como respuesta opcional y su compatibilidad con cada ORM.
- [ ] 14.2 Variantes de Prisma, Drizzle y Sequelize para MySQL y SQLite.
- [ ] 14.3 Ampliar snapshots y E2E.

_Cubre:_ alcance v1.1 de `requirements.md` §2.1
