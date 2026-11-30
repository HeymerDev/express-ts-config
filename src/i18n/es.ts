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
  errors: {
    helpHint: 'Ejecuta con --help para ver las opciones disponibles.',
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
