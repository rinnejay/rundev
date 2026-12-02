import { useState } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { loginFn, signupFn } from '../server/auth-fns'

type AuthFormProps = {
  mode: 'login' | 'signup'
  oauthError?: string
}

const OAUTH_ERRORS: Record<string, string> = {
  github_not_configured:
    'Login GitHub belum dikonfigurasi. Isi GITHUB_CLIENT_ID dan GITHUB_CLIENT_SECRET.',
  github_denied: 'Login GitHub dibatalkan.',
  github_state: 'Sesi login GitHub kedaluwarsa. Coba lagi.',
  github_email: 'Akun GitHub tidak memiliki email yang terverifikasi.',
  github_conflict: 'Email ini sudah terhubung ke akun GitHub lain.',
  github_failed: 'Login GitHub gagal. Coba lagi.',
}

export default function AuthForm({ mode, oauthError }: AuthFormProps) {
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

        {oauthError ? (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-2.5 text-sm text-amber-800"
          >
            {OAUTH_ERRORS[oauthError] ?? OAUTH_ERRORS.github_failed}
          </p>
        ) : null}

        <a
          href="/auth/github"
          className="mb-6 flex items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[#24292f] px-5 py-2.5 text-sm font-semibold text-white no-underline transition hover:-translate-y-0.5 hover:bg-[#1b1f24]"
        >
          <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
            <path
              fill="currentColor"
              d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"
            />
          </svg>
          Lanjut dengan GitHub
        </a>

        <div className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-[var(--sea-ink-soft)]">
          <span className="h-px flex-1 bg-[var(--line)]" />
          atau
          <span className="h-px flex-1 bg-[var(--line)]" />
        </div>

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
