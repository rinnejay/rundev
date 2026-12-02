import type { GithubProfile } from './db'

export const GITHUB_STATE_COOKIE = 'rundev_github_state'

export type GithubOAuthConfig = {
  clientId: string | null
  clientSecret: string | null
  redirectUri: string
}

export function getGithubOAuthConfig(): GithubOAuthConfig {
  return {
    clientId: process.env.GITHUB_CLIENT_ID || null,
    clientSecret: process.env.GITHUB_CLIENT_SECRET || null,
    redirectUri:
      process.env.GITHUB_REDIRECT_URI ||
      'http://localhost:3000/auth/github/callback',
  }
}

export function isGithubOAuthConfigured(config: GithubOAuthConfig): boolean {
  return Boolean(config.clientId && config.clientSecret)
}

type CookieOptions = {
  maxAge?: number
  path?: string
  httpOnly?: boolean
  sameSite?: 'Lax' | 'Strict' | 'None'
  secure?: boolean
}

export function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions = {},
): string {
  const parts = [`${name}=${encodeURIComponent(value)}`]
  parts.push(`Path=${options.path ?? '/'}`)

  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${options.maxAge}`)
  }

  if (options.httpOnly !== false) {
    parts.push('HttpOnly')
  }

  parts.push(`SameSite=${options.sameSite ?? 'Lax'}`)

  if (options.secure ?? process.env.NODE_ENV === 'production') {
    parts.push('Secure')
  }

  return parts.join('; ')
}

export function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie')

  if (!header) {
    return undefined
  }

  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')

    if (key === name) {
      return decodeURIComponent(rest.join('='))
    }
  }

  return undefined
}

type GithubTokenResponse = {
  access_token?: string
  error?: string
  error_description?: string
}

export async function exchangeCodeForToken(
  code: string,
  config: GithubOAuthConfig,
): Promise<string> {
  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      redirect_uri: config.redirectUri,
    }),
  })

  const payload = (await response.json()) as GithubTokenResponse

  if (!response.ok || !payload.access_token) {
    throw new Error(
      payload.error_description ||
        payload.error ||
        'GitHub token exchange failed',
    )
  }

  return payload.access_token
}

type GithubUser = {
  id: number
  login: string
  name: string | null
  email: string | null
  avatar_url: string | null
}

type GithubEmail = {
  email: string
  primary: boolean
  verified: boolean
}

export async function fetchGithubProfile(
  accessToken: string,
): Promise<GithubProfile | null> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'rundev',
  }

  const userResponse = await fetch('https://api.github.com/user', { headers })

  if (!userResponse.ok) {
    return null
  }

  const user = (await userResponse.json()) as GithubUser
  let email = user.email

  if (!email) {
    const emailsResponse = await fetch('https://api.github.com/user/emails', {
      headers,
    })

    if (emailsResponse.ok) {
      const emails = (await emailsResponse.json()) as Array<GithubEmail>
      email =
        emails.find((entry) => entry.primary && entry.verified)?.email ??
        emails.find((entry) => entry.verified)?.email ??
        null
    }
  }

  if (!email) {
    return null
  }

  return {
    githubId: Number(user.id),
    email: email.toLowerCase(),
    name: user.name ?? user.login,
    avatarUrl: user.avatar_url,
  }
}
