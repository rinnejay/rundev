import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

export type UserRow = {
  id: number
  email: string
  password_hash: string
  name: string | null
  avatar_url: string | null
  github_id: number | null
  created_at: string
}

// Reuse the connection across Vite HMR reloads in development.
const globalForDb = globalThis as unknown as { __rundevDb?: DatabaseSync }

function ensureColumn(
  db: DatabaseSync,
  table: string,
  column: string,
  definition: string,
) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{
    name: string
  }>

  if (!columns.some((entry) => entry.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
  }
}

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
      password_hash TEXT NOT NULL DEFAULT '',
      name TEXT,
      avatar_url TEXT,
      github_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)

  // Migrate databases created by the first (password-only) schema.
  ensureColumn(db, 'users', 'name', 'TEXT')
  ensureColumn(db, 'users', 'avatar_url', 'TEXT')
  ensureColumn(db, 'users', 'github_id', 'INTEGER')

  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_github_id
      ON users(github_id) WHERE github_id IS NOT NULL;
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

export function findUserByGithubId(githubId: number): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE github_id = ?').get(githubId) as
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

export type GithubProfile = {
  githubId: number
  email: string
  name: string | null
  avatarUrl: string | null
}

export function createGithubUser(profile: GithubProfile): UserRow {
  const result = db
    .prepare(
      'INSERT INTO users (email, password_hash, name, avatar_url, github_id) VALUES (?, ?, ?, ?, ?)',
    )
    .run(profile.email, '', profile.name, profile.avatarUrl, profile.githubId)

  const user = findUserById(Number(result.lastInsertRowid))

  if (!user) {
    throw new Error('Failed to create GitHub user')
  }

  return user
}

export function linkGithubAccount(
  userId: number,
  profile: GithubProfile,
): UserRow {
  db.prepare(
    'UPDATE users SET github_id = ?, name = COALESCE(name, ?), avatar_url = COALESCE(avatar_url, ?) WHERE id = ?',
  ).run(profile.githubId, profile.name, profile.avatarUrl, userId)

  const user = findUserById(userId)

  if (!user) {
    throw new Error('Failed to link GitHub account')
  }

  return user
}
