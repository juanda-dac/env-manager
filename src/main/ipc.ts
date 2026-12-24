import { ipcMain } from 'electron';
import path from 'node:path';
import type {
  EnvFileInfo,
  EnvKeySuggestion,
  EnvRawFile,
  EnvVariableTarget,
  EnvVariableView,
  NewProjectInput,
  ParsedEnv,
  Result,
  UpdateEnvVariableInput,
  WriteEnvRawInput,
} from '../shared/types';
import * as db from './db';
import { deleteEnv, getEnv, serializeEnv, setEnv } from './envEditor';
import {
  ENV_TEMPLATE_FILE,
  readEnvFileContent,
  readEnvTemplate,
  scanEnvFiles,
  validateProjectPath,
  writeEnvFileContent,
} from './envFiles';
import { parseEnv } from '../shared/envParser';

const KEY_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Envuelve un handler para devolver siempre un Result serializable. */
function handle<A extends unknown[], T>(channel: string, fn: (...args: A) => T | Promise<T>): void {
  ipcMain.handle(channel, async (_event, ...args): Promise<Result<T>> => {
    try {
      return { ok: true, data: await fn(...(args as A)) };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  });
}

function requireProject(id: number) {
  const project = db.getProject(id);
  if (!project) throw new Error('Proyecto no encontrado');
  return project;
}

/** Una fila por clave (orden de primera aparición), con el valor efectivo. */
function toViews(parsed: ParsedEnv): EnvVariableView[] {
  const lineNumbers = new Map<unknown, number>();
  parsed.lines.forEach((line, index) => lineNumbers.set(line, index + 1));

  return [...parsed.variables.entries()].map(([key, defs]) => {
    const last = defs[defs.length - 1]!;
    return { key, value: last.value, line: lineNumbers.get(last) ?? 0, occurrences: defs.length };
  });
}

const fileQueues = new Map<string, Promise<unknown>>();

/** Ejecuta en serie las tareas sobre un mismo archivo para que dos escrituras seguidas no se pisen. */
function enqueue<T>(filePath: string, task: () => Promise<T>): Promise<T> {
  const previous = fileQueues.get(filePath) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(task);
  fileQueues.set(filePath, next);
  void next.finally(() => {
    if (fileQueues.get(filePath) === next) fileQueues.delete(filePath);
  }).catch(() => undefined);
  return next;
}

/** Lee, parsea, aplica `mutate`, serializa y guarda. Devuelve el nuevo estado. */
function mutateEnvFile(
  target: EnvVariableTarget,
  mutate: (parsed: ParsedEnv, key: string) => void,
): Promise<EnvVariableView[]> {
  const project = requireProject(Number(target?.projectId));
  const fileName = String(target?.fileName ?? '');
  const key = String(target?.key ?? '').trim();
  if (!KEY_PATTERN.test(key)) {
    throw new Error('Nombre de variable no válido: usa letras, números y "_", sin empezar por número');
  }

  return enqueue(path.join(project.path, fileName), async () => {
    const original = await readEnvFileContent(project.path, fileName);
    const parsed = parseEnv(original);
    mutate(parsed, key);
    const updated = serializeEnv(parsed);
    if (updated !== original) {
      await writeEnvFileContent(project.path, fileName, updated);
    }
    return toViews(parsed);
  });
}

/** Claves de `.env.example` y de los demás .env del proyecto, sin repetir. */
async function collectKeySuggestions(projectPath: string, currentFile: string): Promise<EnvKeySuggestion[]> {
  const sources: { name: string; content: string }[] = [];

  const template = await readEnvTemplate(projectPath);
  if (template !== null) sources.push({ name: ENV_TEMPLATE_FILE, content: template });

  const { envFiles } = await scanEnvFiles(projectPath);
  for (const name of envFiles) {
    if (name !== currentFile) sources.push({ name, content: await readEnvFileContent(projectPath, name) });
  }

  const suggestions = new Map<string, EnvKeySuggestion>();
  for (const { name, content } of sources) {
    for (const key of parseEnv(content).variables.keys()) {
      if (!suggestions.has(key)) suggestions.set(key, { key, source: name });
    }
  }
  return [...suggestions.values()];
}

export function registerIpcHandlers(): void {
  handle('projects:validatePath', (input: string) => validateProjectPath(String(input ?? '')));

  handle('projects:list', () => db.listProjects());

  handle('projects:create', async (input: NewProjectInput) => {
    const name = String(input?.name ?? '').trim();
    if (!name) throw new Error('El nombre es obligatorio');

    const validation = await validateProjectPath(String(input?.path ?? ''));
    if (!validation.exists) throw new Error('La ruta no existe');
    if (!validation.isDirectory) throw new Error('La ruta no es una carpeta');

    if (db.findProjectByPath(validation.resolvedPath)) {
      throw new Error('Ya existe un proyecto con esa ruta');
    }
    return db.insertProject({ name, path: validation.resolvedPath });
  });

  handle('projects:delete', (id: number) => {
    db.deleteProject(Number(id));
  });

  handle('env:list', async (projectId: number): Promise<EnvFileInfo[]> => {
    const project = requireProject(Number(projectId));
    const { envFiles } = await scanEnvFiles(project.path);
    return Promise.all(
      envFiles.map(async (name) => {
        const content = await readEnvFileContent(project.path, name);
        return { name, variableCount: parseEnv(content).variables.size };
      }),
    );
  });

  handle('env:read', async (projectId: number, fileName: string) => {
    const project = requireProject(Number(projectId));
    return toViews(parseEnv(await readEnvFileContent(project.path, String(fileName))));
  });

  handle('env:readRaw', async (projectId: number, fileName: string): Promise<EnvRawFile> => {
    const project = requireProject(Number(projectId));
    const name = String(fileName);
    const content = await readEnvFileContent(project.path, name);
    return { content, suggestions: await collectKeySuggestions(project.path, name) };
  });

  handle('env:writeRaw', (input: WriteEnvRawInput) => {
    const project = requireProject(Number(input?.projectId));
    const fileName = String(input?.fileName ?? '');
    const content = String(input?.content ?? '');
    const expected = String(input?.expectedContent ?? '');

    return enqueue(path.join(project.path, fileName), async () => {
      const current = await readEnvFileContent(project.path, fileName);
      if (current !== expected) {
        throw new Error(
          'El archivo cambió en disco desde que se abrió. Copia tus cambios o pulsa "Descartar" para cargar la versión actual.',
        );
      }
      if (content !== current) await writeEnvFileContent(project.path, fileName, content);
      return toViews(parseEnv(content));
    });
  });

  handle('env:update', (input: UpdateEnvVariableInput) =>
    mutateEnvFile(input, (parsed, key) => {
      const current = getEnv(parsed, key);
      if (current === undefined) {
        throw new Error(`La variable ${key} ya no existe en el archivo`);
      }
      if (current !== String(input.expectedValue)) {
        throw new Error(`${key} cambió en disco desde que se cargó. Se ha recargado el archivo; revisa el valor.`);
      }
      setEnv(parsed, key, String(input.value ?? ''));
    }),
  );

  handle('env:add', (input: EnvVariableTarget & { value: string }) =>
    mutateEnvFile(input, (parsed, key) => {
      if (parsed.variables.has(key)) {
        throw new Error(`La variable ${key} ya existe en el archivo`);
      }
      setEnv(parsed, key, String(input.value ?? ''));
    }),
  );

  handle('env:delete', (input: EnvVariableTarget) =>
    mutateEnvFile(input, (parsed, key) => {
      if (!deleteEnv(parsed, key)) {
        throw new Error(`La variable ${key} ya no existe en el archivo`);
      }
    }),
  );
}
