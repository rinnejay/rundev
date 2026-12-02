import { randomBytes } from 'node:crypto'
import { createFileRoute } from '@tanstack/react-router'
import {
  GITHUB_STATE_COOKIE,
  getGithubOAuthConfig,
  isGithubOAuthConfigured,
  serializeCookie,
} from '../../../server/github-oauth'

export const Route = createFileRoute('/auth/github/')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const config = getGithubOAuthConfig()

        if (!isGithubOAuthConfigured(config)) {
          return redirectTo(request, '/login?error=github_not_configured')
        }

        const state = randomBytes(16).toString('hex')
        const authorizeUrl = new URL('https://github.com/login/oauth/authorize')

        authorizeUrl.searchParams.set('client_id', config.clientId!)
        authorizeUrl.searchParams.set('redirect_uri', config.redirectUri)
        authorizeUrl.searchParams.set('scope', 'read:user user:email')
        authorizeUrl.searchParams.set('state', state)
        authorizeUrl.searchParams.set('allow_signup', 'true')

        const headers = new Headers({
          Location: authorizeUrl.toString(),
          'Cache-Control': 'no-store',
        })

        headers.append(
          'Set-Cookie',
          serializeCookie(GITHUB_STATE_COOKIE, state, { maxAge: 600 }),
        )

        return new Response(null, { status: 302, headers })
      },
    },
  },
})

function redirectTo(request: Request, path: string): Response {
  return new Response(null, {
    status: 302,
    headers: {
      Location: new URL(path, request.url).toString(),
      'Cache-Control': 'no-store',
    },
  })
}
