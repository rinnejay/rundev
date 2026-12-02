import { createFileRoute, redirect } from '@tanstack/react-router'
import AuthForm from '../components/AuthForm'

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): { error?: string } => ({
    error: typeof search.error === 'string' ? search.error : undefined,
  }),
  beforeLoad: ({ context }) => {
    if (context.user) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: LoginPage,
})

function LoginPage() {
  const { error } = Route.useSearch()

  return <AuthForm mode="login" oauthError={error} />
}
