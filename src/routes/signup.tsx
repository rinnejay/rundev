import { createFileRoute, redirect } from '@tanstack/react-router'
import AuthForm from '../components/AuthForm'

export const Route = createFileRoute('/signup')({
  beforeLoad: ({ context }) => {
    if (context.user) {
      throw redirect({ to: '/dashboard' })
    }
  },
  component: SignupPage,
})

function SignupPage() {
  return <AuthForm mode="signup" />
}
