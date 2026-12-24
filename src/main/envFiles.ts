import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { PathValidation } from '../shared/types';

export const ENV_TEMPLATE_FILE = '.env.example';

/** Expande `~` y resuelve la ruta a absoluta. */
export function resolveUserPath(input: string): string {
  const trimmed = input.trim();
  if (trimmed === '~') return os.homedir();
  if (trimmed.startsWith('~/')) return path.join(os.homedir(), trimmed.slice(2));
  return path.resolve(trimmed);
}

/** `.env` o `.env.*`, sin incluir la plantilla `.env.example`. */
export function isManagedEnvFile(name: string): boolean {
  return (name === '.env' || name.startsWith('.env.')) && name !== ENV_TEMPLATE_FILE;
}

/** Lista los archivos .env gestionables del directorio (solo archivos regulares). */
export async function scanEnvFiles(dir: string): Promise<{ envFiles: string[]; hasExample: boolean }> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = entries.filter((e) => e.isFile()).map((e) => e.name);
  const envFiles = files.filter(isManagedEnvFile).sort((a, b) => {
    if (a === '.env') return -1;
    if (b === '.env') return 1;
    return a.localeCompare(b);
  });
  return { envFiles, hasExample: files.includes(ENV_TEMPLATE_FILE) };
}

export async function validateProjectPath(input: string): Promise<PathValidation> {
  const resolvedPath = resolveUserPath(input);
  const folderName = path.basename(resolvedPath);
  const base: PathValidation = {
    resolvedPath,
    exists: false,
    isDirectory: false,
    folderName,
    envFiles: [],
    hasExample: false,
  };

  let stat;
  try {
    stat = await fs.stat(resolvedPath);
  } catch {
    return base;
  }

  if (!stat.isDirectory()) {
    return { ...base, exists: true };
  }

  const { envFiles, hasExample } = await scanEnvFiles(resolvedPath);
  return { ...base, exists: true, isDirectory: true, envFiles, hasExample };
}

/**
 * Ruta absoluta de un archivo .env del proyecto, validando que sea uno de los
 * gestionados (evita leer/escribir fuera del proyecto o la plantilla).
 */
async function resolveEnvFile(projectPath: string, fileName: string): Promise<string> {
  const { envFiles } = await scanEnvFiles(projectPath);
  if (!envFiles.includes(fileName)) {
    throw new Error(`"${fileName}" no es un archivo de entorno válido del proyecto`);
  }
  return path.join(projectPath, fileName);
}

export async function readEnvFileContent(projectPath: string, fileName: string): Promise<string> {
  return fs.readFile(await resolveEnvFile(projectPath, fileName), 'utf8');
}

/** Contenido de `.env.example`, o null si el proyecto no lo tiene. */
export async function readEnvTemplate(projectPath: string): Promise<string | null> {
  try {
    return await fs.readFile(path.join(projectPath, ENV_TEMPLATE_FILE), 'utf8');
  } catch {
    return null;
  }
}

/** Sobrescribe el archivo en su sitio (conserva permisos, p. ej. 600). */
export async function writeEnvFileContent(projectPath: string, fileName: string, content: string): Promise<void> {
  await fs.writeFile(await resolveEnvFile(projectPath, fileName), content, 'utf8');
}
