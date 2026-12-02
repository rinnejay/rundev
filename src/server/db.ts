import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

export type UserRow = {
  id: number
  email: string
  password_hash: string
  created_at: string
}

// Reuse the connection across Vite HMR reloads in development.
const globalForDb = globalThis as unknown as { __rundevDb?: DatabaseSync }

function createDb(): DatabaseSync {
  const path =
    process.env.DATABASE_PATH ?? join(process.cwd(), 'data', 'rundev.db')

  mkdirSync(dirname(path), { recursive: true })

  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)

  return db
}

export const db: DatabaseSync =
  globalForDb.__rundevDb ?? (globalForDb.__rundevDb = createDb())

export function findUserByEmail(email: string): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
    UserRow | undefined
}

export function findUserById(id: number): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as
    UserRow | undefined
}

export function createUser(email: string, passwordHash: string): UserRow {
  const result = db
    .prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
    .run(email, passwordHash)

  const user = findUserById(Number(result.lastInsertRowid))

  if (!user) {
    throw new Error('Failed to create user')
  }

  return user
}
