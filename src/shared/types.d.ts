export interface Project {
  id: number;
  name: string;
  path: string;
  createdAt: string;
}

export interface NewProjectInput {
  name: string;
  path: string;
}

export interface PathValidation {
  /** Ruta normalizada (con ~ expandido y resuelta a absoluta). */
  resolvedPath: string;
  exists: boolean;
  isDirectory: boolean;
  /** Nombre de la carpeta, para sugerirlo como nombre del proyecto. */
  folderName: string;
  /** Archivos .env / .env.* encontrados (excluye .env.example). */
  envFiles: string[];
  /** Si existe .env.example (plantilla: solo se lee para sugerir claves). */
  hasExample: boolean;
}

export interface EnvVariableLine {
  type: 'variable';
  key: string;
  value: string;
  prefix: string;
  valueRaw: string;
  suffix: string;
  quote: '"' | "'" | null;
}

export interface EnvOtherLine {
  type: 'comment' | 'empty' | 'other';
  raw: string;
}

export type EnvLine = EnvVariableLine | EnvOtherLine;

export interface ParsedEnv {
  lines: EnvLine[];
  /** Cada clave apunta a las líneas originales (permite duplicados). */
  variables: Map<string, EnvVariableLine[]>;
  eol: string;
  hasFinalNewline: boolean;
}

/**
 * Vista serializable de una variable (una por clave, en orden de aparición).
 * `value` es el valor efectivo: el de la última definición, que es la que
 * modifica `setEnv`.
 */
export interface EnvVariableView {
  key: string;
  value: string;
  /** Número de línea (1-based) de la última definición. */
  line: number;
  /** Veces que la clave está definida en el archivo (>1 = duplicada). */
  occurrences: number;
}

export interface EnvFileInfo {
  name: string;
  variableCount: number;
}

/** Estado de la actualización automática que se muestra en la interfaz. */
export type UpdateStatus =
  | { state: 'idle' }
  | { state: 'downloading'; version?: string; percent: number }
  | { state: 'downloaded'; version: string };

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export interface EnvManagerApi {
  getUpdateStatus(): Promise<UpdateStatus>;
  /** Reinicia la app instalando la actualización descargada. */
  installUpdate(): Promise<Result<void>>;
  /** Avisa de cada cambio de estado; devuelve la función para dejar de escuchar. */
  onUpdateStatus(listener: (status: UpdateStatus) => void): () => void;
  validatePath(path: string): Promise<Result<PathValidation>>;
  listProjects(): Promise<Result<Project[]>>;
  createProject(input: NewProjectInput): Promise<Result<Project>>;
  deleteProject(id: number): Promise<Result<void>>;
  listEnvFiles(projectId: number): Promise<Result<EnvFileInfo[]>>;
  readEnvFile(projectId: number, fileName: string): Promise<Result<EnvVariableView[]>>;
  /**
   * Cambia el valor de una variable existente. `expectedValue` es el valor que
   * veía la interfaz: si el archivo cambió en disco desde entonces, se rechaza.
   */
  updateEnvVariable(input: UpdateEnvVariableInput): Promise<Result<EnvVariableView[]>>;
  /** Añade una variable nueva al final del archivo; falla si ya existe. */
  addEnvVariable(input: EnvVariableTarget & { value: string }): Promise<Result<EnvVariableView[]>>;
  /** Elimina todas las definiciones de la variable. */
  deleteEnvVariable(input: EnvVariableTarget): Promise<Result<EnvVariableView[]>>;
  /** Contenido textual del archivo y claves sugeridas para el autocompletado. */
  readEnvRaw(projectId: number, fileName: string): Promise<Result<EnvRawFile>>;
  /**
   * Sobrescribe el archivo con `content`. Si el contenido en disco ya no es
   * `expectedContent`, se rechaza para no pisar cambios externos.
   */
  writeEnvRaw(input: WriteEnvRawInput): Promise<Result<EnvVariableView[]>>;
}

export interface EnvKeySuggestion {
  key: string;
  /** Archivo del que procede la clave (p. ej. `.env.example`). */
  source: string;
}

export interface EnvRawFile {
  content: string;
  suggestions: EnvKeySuggestion[];
}

export interface WriteEnvRawInput {
  projectId: number;
  fileName: string;
  content: string;
  expectedContent: string;
}

export interface EnvVariableTarget {
  projectId: number;
  fileName: string;
  key: string;
}

export interface UpdateEnvVariableInput extends EnvVariableTarget {
  value: string;
  expectedValue: string;
}
