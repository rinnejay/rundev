import { createFileRoute } from '@tanstack/react-router'
import { saveSessionToHeaders } from '../../../server/auth'
import {
  createGithubUser,
  findUserByEmail,
  findUserByGithubId,
  linkGithubAccount,
} from '../../../server/db'
import {
  GITHUB_STATE_COOKIE,
  exchangeCodeForToken,
  fetchGithubProfile,
  getGithubOAuthConfig,
  isGithubOAuthConfigured,
  readCookie,
  serializeCookie,
} from '../../../server/github-oauth'

export const Route = createFileRoute('/auth/github/callback')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const config = getGithubOAuthConfig()

        if (!isGithubOAuthConfigured(config)) {
          return redirectTo(request, '/login?error=github_not_configured')
        }

        const code = url.searchParams.get('code')
        const state = url.searchParams.get('state')
        const expectedState = readCookie(request, GITHUB_STATE_COOKIE)

        if (!code) {
          const denied = url.searchParams.get('error')

          return redirectTo(
            request,
            `/login?error=${denied ? 'github_denied' : 'github_failed'}`,
          )
        }

        if (!state || !expectedState || state !== expectedState) {
          return redirectTo(request, '/login?error=github_state')
        }

        try {
          const accessToken = await exchangeCodeForToken(code, config)
          const profile = await fetchGithubProfile(accessToken)

          if (!profile) {
            return redirectTo(request, '/login?error=github_email')
          }

          let user = findUserByGithubId(profile.githubId)

          if (!user) {
            const existing = findUserByEmail(profile.email)

            if (existing) {
              if (
                existing.github_id &&
                existing.github_id !== profile.githubId
              ) {
                return redirectTo(request, '/login?error=github_conflict')
              }

              user = linkGithubAccount(existing.id, profile)
            } else {
              user = createGithubUser(profile)
            }
          }

          const headers = new Headers({
            Location: new URL('/dashboard', request.url).toString(),
            'Cache-Control': 'no-store',
          })

          headers.append(
            'Set-Cookie',
            serializeCookie(GITHUB_STATE_COOKIE, '', { maxAge: 0 }),
          )

          await saveSessionToHeaders(request, headers, {
            userId: user.id,
            email: user.email,
          })

          return new Response(null, { status: 302, headers })
        } catch (error) {
          console.error('GitHub OAuth callback failed', error)
          return redirectTo(request, '/login?error=github_failed')
        }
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
