import { type ReactNode } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center p-4 sm:p-6 overflow-hidden bg-background">
      {/* Ambient background glows */}
      <div
        className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md">
        {/* Brand header */}
        <div className="mb-8 text-center flex flex-col items-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-3 rounded-xl p-2 transition-transform hover:scale-105"
            aria-label="Gestor de Garantias início"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-600 to-primary text-primary-foreground shadow-lg shadow-cyan-500/20">
              <ShieldCheck className="h-7 w-7" aria-hidden="true" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-foreground">
              Gestor de Garantias
            </span>
          </Link>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>

        {/* Auth form card */}
        <div className="rounded-2xl border border-border/80 bg-card/80 p-6 sm:p-8 shadow-2xl backdrop-blur-md">
          {children}
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Gestor comercial de garantias e estoque &bull; Todos os dados protegidos
        </p>
      </div>
    </main>
  )
}
