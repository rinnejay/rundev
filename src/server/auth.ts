import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { getIronSession } from 'iron-session'
import { getCookie, setCookie } from '@tanstack/react-start/server'

export type SessionData = {
  userId?: number
  email?: string
}

const DEV_SESSION_PASSWORD = 'dev-only-insecure-session-password-change-me'

function getSessionPassword(): string {
  const secret = process.env.SESSION_PASSWORD

  if (secret && secret.length >= 32) {
    return secret
  }

  if (process.env.NODE_ENV !== 'production') {
    return DEV_SESSION_PASSWORD
  }

  throw new Error('SESSION_PASSWORD must be set to at least 32 characters')
}

export function getAppSession() {
  return getIronSession<SessionData>(
    { read: getCookie, write: setCookie },
    {
      cookieName: 'rundev-session',
      password: getSessionPassword(),
      ttl: 7 * 24 * 60 * 60,
      cookieOptions: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
      },
    },
  )
}

/**
 * Hash a password with scrypt. Stored format: `scrypt:<salt-hex>:<hash-hex>`.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, 64)

  return `scrypt:${salt.toString('hex')}:${derived.toString('hex')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split(':')

  if (scheme !== 'scrypt' || !saltHex || !hashHex) {
    return false
  }

  const expected = Buffer.from(hashHex, 'hex')
  const derived = scryptSync(password, Buffer.from(saltHex, 'hex'), 64)

  return (
    derived.length === expected.length && timingSafeEqual(derived, expected)
  )
}
