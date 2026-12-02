import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { getIronSession, webCookies } from 'iron-session'
import { getCookie, setCookie } from '@tanstack/react-start/server'
import type { SessionOptions } from 'iron-session'

export type SessionData = {
  userId?: number
  email?: string
}

export const SESSION_COOKIE_NAME = 'rundev-session'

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

export function getSessionOptions(): SessionOptions {
  return {
    cookieName: SESSION_COOKIE_NAME,
    password: getSessionPassword(),
    ttl: 7 * 24 * 60 * 60,
    cookieOptions: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    },
  }
}

export function getAppSession() {
  return getIronSession<SessionData>(
    { read: getCookie, write: setCookie },
    getSessionOptions(),
  )
}

/**
 * Save a session into an explicit Headers object, so it can be attached to a
 * redirect response (helper cookies are not merged into redirects).
 */
export async function saveSessionToHeaders(
  request: Request,
  headers: Headers,
  data: SessionData,
) {
  const session = await getIronSession<SessionData>(
    webCookies(request, headers),
    getSessionOptions(),
  )

  session.userId = data.userId
  session.email = data.email
  await session.save()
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
