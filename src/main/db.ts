import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { app } from 'electron';
import type { NewProjectInput, Project } from '../shared/types';

interface ProjectRow {
  id: number;
  name: string;
  path: string;
  created_at: string;
}

let db: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (!db) {
    const file = path.join(app.getPath('userData'), 'env-manager.db');
    db = new DatabaseSync(file);
    db.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT    NOT NULL,
        path       TEXT    NOT NULL UNIQUE,
        created_at TEXT    NOT NULL DEFAULT (datetime('now'))
      );
    `);
  }
  return db;
}

function toProject(row: ProjectRow): Project {
  return { id: row.id, name: row.name, path: row.path, createdAt: row.created_at };
}

export function listProjects(): Project[] {
  const rows = getDb()
    .prepare('SELECT id, name, path, created_at FROM projects ORDER BY name COLLATE NOCASE')
    .all() as unknown as ProjectRow[];
  return rows.map(toProject);
}

export function getProject(id: number): Project | undefined {
  const row = getDb()
    .prepare('SELECT id, name, path, created_at FROM projects WHERE id = ?')
    .get(id) as unknown as ProjectRow | undefined;
  return row ? toProject(row) : undefined;
}

export function findProjectByPath(projectPath: string): Project | undefined {
  const row = getDb()
    .prepare('SELECT id, name, path, created_at FROM projects WHERE path = ?')
    .get(projectPath) as unknown as ProjectRow | undefined;
  return row ? toProject(row) : undefined;
}

export function insertProject(input: NewProjectInput): Project {
  const result = getDb()
    .prepare('INSERT INTO projects (name, path) VALUES (?, ?)')
    .run(input.name, input.path);
  return getProject(Number(result.lastInsertRowid))!;
}

export function deleteProject(id: number): void {
  getDb().prepare('DELETE FROM projects WHERE id = ?').run(id);
}

export function closeDb(): void {
  db?.close();
  db = null;
}
