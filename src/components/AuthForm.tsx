import { useState } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { loginFn, signupFn } from '../server/auth-fns'

type AuthFormProps = {
  mode: 'login' | 'signup'
}

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter()
  const login = useServerFn(loginFn)
  const signup = useServerFn(signupFn)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const isSignup = mode === 'signup'

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)

    try {
      const action = isSignup ? signup : login
      const result = await action({ data: { email, password } })

      if (result.error) {
        setError(result.message)
        return
      }

      await router.invalidate()
      await router.navigate({ to: '/dashboard' })
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="page-wrap px-4 pb-10 pt-14">
      <section className="island-shell mx-auto max-w-md rounded-[2rem] px-6 py-10 sm:px-10">
        <p className="island-kicker mb-3">
          {isSignup ? 'Buat akun baru' : 'Masuk ke akun'}
        </p>
        <h1 className="display-title mb-2 text-3xl font-bold tracking-tight text-[var(--sea-ink)]">
          {isSignup ? 'Sign up' : 'Login'}
        </h1>
        <p className="mb-8 text-sm text-[var(--sea-ink-soft)]">
          {isSignup
            ? 'Daftar untuk mengakses area terproteksi rundev.'
            : 'Masukkan email dan password untuk melanjutkan.'}
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-[var(--sea-ink)]">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="rounded-xl border border-[var(--line)] bg-white/60 px-4 py-2.5 text-sm font-normal text-[var(--sea-ink)] outline-none transition focus:border-[rgba(50,143,151,0.6)]"
              placeholder="kamu@email.com"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold text-[var(--sea-ink)]">
            Password
            <input
              type="password"
              name="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              required
              minLength={isSignup ? 8 : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="rounded-xl border border-[var(--line)] bg-white/60 px-4 py-2.5 text-sm font-normal text-[var(--sea-ink)] outline-none transition focus:border-[rgba(50,143,151,0.6)]"
              placeholder={isSignup ? 'Minimal 8 karakter' : 'Password'}
            />
          </label>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-red-300/60 bg-red-50 px-4 py-2.5 text-sm text-red-700"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.18)] px-5 py-2.5 text-sm font-semibold text-[var(--lagoon-deep)] transition hover:-translate-y-0.5 hover:bg-[rgba(79,184,178,0.3)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Memproses…' : isSignup ? 'Sign up' : 'Login'}
          </button>
        </form>

        <p className="mt-6 text-sm text-[var(--sea-ink-soft)]">
          {isSignup ? 'Sudah punya akun? ' : 'Belum punya akun? '}
          <Link
            to={isSignup ? '/login' : '/signup'}
            className="font-semibold text-[var(--lagoon-deep)]"
          >
            {isSignup ? 'Login' : 'Sign up'}
          </Link>
        </p>
      </section>
    </main>
  )
}
