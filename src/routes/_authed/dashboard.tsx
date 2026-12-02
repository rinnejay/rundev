import { useState } from 'react'
import {
  createFileRoute,
  useRouteContext,
  useRouter,
} from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { logoutFn } from '../../server/auth-fns'

export const Route = createFileRoute('/_authed/dashboard')({
  component: DashboardPage,
})

function DashboardPage() {
  const router = useRouter()
  const logout = useServerFn(logoutFn)
  const { user } = useRouteContext({ from: '/_authed/dashboard' })
  const [pending, setPending] = useState(false)

  async function handleLogout() {
    setPending(true)

    try {
      await logout()
      await router.invalidate()
      await router.navigate({ to: '/login' })
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="page-wrap px-4 pb-10 pt-14">
      <section className="island-shell relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
        <p className="island-kicker mb-3">Area terproteksi</p>
        <h1 className="display-title mb-4 text-3xl font-bold tracking-tight text-[var(--sea-ink)] sm:text-5xl">
          Dashboard
        </h1>
        <p className="mb-8 max-w-2xl text-base text-[var(--sea-ink-soft)]">
          Halaman ini hanya bisa diakses setelah login. Selamat datang,
        </p>

        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-4 py-2 text-sm font-semibold text-[var(--sea-ink)]">
          <span className="h-2 w-2 rounded-full bg-[linear-gradient(90deg,#56c6be,#7ed3bf)]" />
          {user?.email}
        </div>

        <div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={pending}
            className="rounded-full border border-[rgba(191,74,74,0.3)] bg-[rgba(191,74,74,0.1)] px-5 py-2.5 text-sm font-semibold text-[#a33] transition hover:-translate-y-0.5 hover:bg-[rgba(191,74,74,0.18)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? 'Keluar…' : 'Logout'}
          </button>
        </div>
      </section>
    </main>
  )
}
