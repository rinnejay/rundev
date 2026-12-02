import { createFileRoute, redirect } from '@tanstack/react-router'
import AuthForm from '../components/AuthForm'

export const Route = createFileRoute('/login')({
  beforeLoad: ({ context }) => {
    if (context.user) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: LoginPage,
})

function LoginPage() {
  return <AuthForm mode="login" />
}
