import type { Messages } from './types.js';

export const es: Messages = {
  description: 'Crea APIs Express + TypeScript listas para producción con un solo comando.',
  help: {
    usage: 'Uso',
    arguments: 'Argumentos',
    options: 'Opciones',
    commands: 'Comandos',
    presetCommand: 'Administrar los presets guardados',
    generateCommand: 'Agregar un módulo a un proyecto creado con este CLI',
    projectName: 'Nombre de la carpeta y del paquete ("." = carpeta actual)',
    orm: 'ORM a usar',
    linter: 'Linter y formateador',
    docker: 'Dockerfile y docker-compose',
    ci: 'Workflow de GitHub Actions',
    gitHooks: 'Ejecutar el linter antes de cada commit',
    openapi: 'Documentación OpenAPI en /docs',
    git: 'Inicializar un repositorio git',
    install: 'Instalar dependencias',
    packageManager: 'Gestor de paquetes (se detecta por defecto)',
    preset: 'Usar un preset guardado o uno desde una URL https',
    trustPreset: 'No pedir confirmación de un preset desde una URL',
    yes: 'Usar los valores por defecto en lo que no se indique',
    force: 'Escribir en una carpeta que no está vacía',
    lang: 'Idioma del CLI',
    help: 'Mostrar esta ayuda',
    version: 'Mostrar la versión',
  },
  prompts: {
    intro: 'Nuevo proyecto Express + TypeScript',
    questions: {
      projectName: 'Nombre del proyecto',
      orm: '¿Qué ORM quieres usar?',
      linter: '¿Qué linter y formateador?',
      docker: '¿Agregar Docker (Dockerfile y docker-compose)?',
      ci: '¿Agregar un workflow de CI con GitHub Actions?',
      gitHooks: '¿Ejecutar el linter antes de cada commit (git hooks)?',
      openapi: '¿Agregar documentación OpenAPI en /docs?',
      git: '¿Inicializar un repositorio git?',
      install: '¿Instalar las dependencias ahora?',
    },
    projectNamePlaceholder: 'mi-api',
    ormLabels: {
      prisma: 'Prisma (PostgreSQL)',
      drizzle: 'Drizzle (PostgreSQL)',
      sequelize: 'Sequelize (PostgreSQL)',
      mongoose: 'Mongoose (MongoDB)',
      none: 'Ninguno',
    },
    linterLabels: {
      'eslint-prettier': 'ESLint + Prettier',
      biome: 'Biome',
    },
    summaryTitle: 'Resumen',
    summaryLabels: {
      projectName: 'Nombre',
      orm: 'ORM',
      linter: 'Linter',
      docker: 'Docker',
      ci: 'CI',
      gitHooks: 'Git hooks',
      openapi: 'OpenAPI',
      git: 'Git',
      install: 'Instalar',
      packageManager: 'Gestor de paquetes',
    },
    yes: 'sí',
    no: 'no',
    confirm: '¿Crear el proyecto?',
    cancelled: 'Cancelado. No se creó ningún archivo.',
  },
  create: {
    notEmpty: (dir) =>
      `La carpeta "${dir}" no está vacía. Usa otro nombre, o --force para escribir en ella.`,
    writing: (dir) => `Creando el proyecto en ${dir}`,
    written: (count) => `${count} archivos creados`,
    overwritten: (files) => `Sobrescritos (--force): ${files.join(', ')}`,
    writeFailed: (message) =>
      `No se pudo crear el proyecto; no quedó ningún archivo a medias.\n${message}`,
    envCreated: '.env creado a partir de .env.example',
    envExists: '.env ya existía; no se modificó',
    gitInit: 'Repositorio git inicializado',
    gitInsideRepo: 'La carpeta ya está dentro de un repositorio git; se omitió git init',
    gitFailed: 'No se pudo inicializar git (¿está instalado?). Puedes ejecutar "git init" después.',
    installing: (command) => `Instalando dependencias (${command})...`,
    installFailed: (command) =>
      `No se pudieron instalar las dependencias. El proyecto está listo; reintenta con:\n  ${command}`,
    running: (command) => `Ejecutando ${command}...`,
    scriptFailed: (command) =>
      `"${command}" falló. El proyecto está listo; reintenta con:\n  ${command}`,
    done: 'Proyecto creado',
    nextSteps: 'Siguientes pasos',
  },
  preset: {
    invalidName: (name) =>
      `"${name}" no es un nombre de preset válido: usa minúsculas, números y guiones.`,
    notFound: (name, dir) =>
      `No existe el preset "${name}" en ${dir}. Ejecuta "preset list" para ver los presets guardados.`,
    invalid: (source, issues) =>
      [`El preset ${source} no es válido. No se creó nada:`, ...issues.map((i) => `  - ${i}`)].join(
        '\n',
      ),
    notJson: (source, message) => `El preset ${source} no es un JSON válido: ${message}`,
    unsupportedVersion: (source, version, supported) =>
      `El preset ${source} tiene la versión de formato ${version}, pero este CLI admite hasta la versión ${supported}. Actualiza el CLI para usarlo.`,
    downloadFailed: (url, reason) => `No se pudo descargar el preset desde ${url}: ${reason}`,
    reasons: {
      notHttps: 'solo se permiten URLs https://',
      insecureRedirect: 'redirige a una URL que no es https',
      timeout: (seconds) => `no respondió en ${seconds} segundos`,
      tooLarge: (kb) => `ocupa más de ${kb} KB`,
      httpStatus: (status) => `el servidor respondió ${status}`,
    },
    remoteTitle: (url) => `Preset desde ${url}`,
    confirmRemote: '¿Usar este preset?',
    remoteNeedsTrust:
      'Un preset desde una URL se tiene que confirmar. Ejecuta en una terminal, o pasa --trust-preset si confías en él.',
    declined: 'No se usó el preset. No se creó ningún archivo.',
    offerSave: '¿Guardar estas respuestas como preset, para reusarlas con --preset?',
    offerSaveRemote: '¿Guardar este preset, para usarlo de nuevo por su nombre?',
    namePrompt: 'Nombre del preset',
    overwrite: (name) => `Ya existe un preset llamado "${name}". ¿Reemplazarlo?`,
    saved: (name, file) => `Preset guardado en ${file}. Úsalo con --preset ${name}`,
    saveFailed: (message) => `No se pudo guardar el preset: ${message}`,
    usage: (bin) => `Uso: ${bin} preset <list | show <nombre> | remove <nombre>>`,
    listEmpty: (dir) => `Todavía no hay presets guardados (${dir}).`,
    listTitle: (dir) => `Presets en ${dir}:`,
    removed: (name) => `Preset "${name}" borrado.`,
  },
  generate: {
    usage: (bin) =>
      [
        `Uso: ${bin} generate module <nombre> [--singular <nombre>]`,
        '',
        '  <nombre>             Nombre del módulo en kebab-case y plural: products, order-items',
        '  --singular <nombre>  Singular, cuando no se puede deducir: people → person',
      ].join('\n'),
    invalidName: (name) =>
      `"${name}" no es un nombre de módulo válido: usa kebab-case (minúsculas, números y guiones, empezando por una letra), como order-items.`,
    reservedName: (name) =>
      `"${name}" no puede ser el nombre de un módulo porque choca con una palabra de JavaScript o un tipo que usa el módulo. Elige otro nombre.`,
    notInProject: (file) =>
      `Esta carpeta no es de un proyecto creado con este CLI: no se encontró ${file} aquí ni en las carpetas de arriba. No se cambió nada.`,
    invalidProject: (file, message) => `${file} no es válido (${message}). No se cambió nada.`,
    exists: (paths) => `El módulo ya existe: ${paths.join(', ')}. No se cambió nada.`,
    missingFile: (file) =>
      `No existe ${file}, así que no se puede registrar el módulo. No se cambió nada.`,
    anchorProblem: (message) => `${message}\nNo se cambió nada.`,
    failed: (message) => `No se pudo escribir el módulo: ${message}\nSe revirtieron los cambios.`,
    done: (name, dir) => `Módulo ${name} creado en ${dir}/`,
    created: 'Creados',
    modified: 'Modificados',
    formatFailed: (command) =>
      `No se pudieron formatear los archivos nuevos. Ejecuta "${command}" después de instalar las dependencias.`,
    prismaGenerate: 'Actualizando el cliente de Prisma...',
    prismaGenerateFailed: (command) =>
      `No se pudo actualizar el cliente de Prisma. Ejecuta "${command}" antes del typecheck.`,
    nextSteps: 'Siguientes pasos',
    steps: {
      prisma: (migrate) => `Crea la tabla en la base de datos: ${migrate}`,
      drizzle: (generate, migrate) =>
        `Crea la migración y aplícala: ${generate} y luego ${migrate}`,
      sequelize: (migrate) => `Crea la tabla en la base de datos: ${migrate}`,
      none: (file) =>
        `El proyecto no tiene base de datos: los datos se guardan en memoria. Reemplaza ${file} cuando agregues una.`,
      fields: (dir) => `Agrega tus campos a los schemas y al repositorio en ${dir}/`,
    },
  },
  errors: {
    helpHint: 'Ejecuta con --help para ver las opciones disponibles.',
    invalidAnswers: (issues) =>
      ['Respuestas no válidas:', ...issues.map((i) => `  - ${i}`)].join('\n'),
    invalidValue: (flag, value, allowed) =>
      `Valor "${value}" no válido para ${flag}. Valores permitidos: ${allowed.join(', ')}.`,
    tooManyPositionals: (values) =>
      `Se esperaba un solo nombre de proyecto y se recibió: ${values.join(' ')}`,
    missingAnswers: (flags) =>
      [
        'Faltan respuestas y no hay una terminal interactiva para preguntarlas.',
        'Pasa estos flags, o usa --yes para aceptar los valores por defecto:',
        ...flags.map((flag) => `  ${flag}`),
      ].join('\n'),
    invalidName: (name, problems) =>
      [`"${name}" no es un nombre de paquete válido:`, ...problems.map((p) => `  - ${p}`)].join(
        '\n',
      ),
    nameProblems: {
      empty: 'no puede estar vacío',
      'too-long': 'no puede tener más de 214 caracteres',
      uppercase: 'no puede tener mayúsculas',
      'leading-dot-or-underscore': 'no puede empezar con punto ni guion bajo',
      spaces: 'no puede tener espacios',
      'invalid-chars': 'solo puede tener letras, números, "-", "." y "_"',
      reserved: 'es un nombre reservado',
    },
  },
};
