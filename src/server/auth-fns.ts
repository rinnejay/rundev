import { createServerFn } from '@tanstack/react-start'
import { getAppSession, hashPassword, verifyPassword } from './auth'
import { createUser, findUserByEmail, findUserById } from './db'

export type AuthResult = { error: false } | { error: true; message: string }

export type CurrentUser = {
  id: number
  email: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Credentials = {
  email: string
  password: string
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export const signupFn = createServerFn({ method: 'POST' })
  .validator((data: Credentials) => data)
  .handler(async ({ data }): Promise<AuthResult> => {
    const email = normalizeEmail(data.email)

    if (!EMAIL_RE.test(email)) {
      return { error: true, message: 'Email tidak valid.' }
    }

    if (data.password.length < 8) {
      return { error: true, message: 'Password minimal 8 karakter.' }
    }

    if (findUserByEmail(email)) {
      return { error: true, message: 'Email sudah terdaftar.' }
    }

    const user = createUser(email, hashPassword(data.password))
    const session = await getAppSession()

    session.userId = user.id
    session.email = user.email
    await session.save()

    return { error: false }
  })

export const loginFn = createServerFn({ method: 'POST' })
  .validator((data: Credentials) => data)
  .handler(async ({ data }): Promise<AuthResult> => {
    const email = normalizeEmail(data.email)
    const user = findUserByEmail(email)

    if (!user || !verifyPassword(data.password, user.password_hash)) {
      return { error: true, message: 'Email atau password salah.' }
    }

    const session = await getAppSession()

    session.userId = user.id
    session.email = user.email
    await session.save()

    return { error: false }
  })

export const logoutFn = createServerFn({ method: 'POST' }).handler(async () => {
  const session = await getAppSession()
  session.destroy()
})

export const getCurrentUserFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<CurrentUser | null> => {
    const session = await getAppSession()

    if (!session.userId) {
      return null
    }

    const user = findUserById(session.userId)

    if (!user) {
      session.destroy()
      return null
    }

    return { id: user.id, email: user.email }
  },
)
