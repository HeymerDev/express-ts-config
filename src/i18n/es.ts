import type { Messages } from './types.js';

export const es: Messages = {
  description: 'Crea APIs Express + TypeScript listas para producción con un solo comando.',
  help: {
    usage: 'Uso',
    arguments: 'Argumentos',
    options: 'Opciones',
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
