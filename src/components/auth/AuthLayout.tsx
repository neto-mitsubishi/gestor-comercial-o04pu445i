import { type ReactNode } from 'react'
import { BrandMark } from '@/components/BrandMark'
import { InstallAppButton } from '@/components/InstallAppButton'
import { APP_NAME, APP_SHORT_NAME, APP_TAGLINE } from '@/config/app'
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
            aria-label={`${APP_NAME} início`}
          >
            <BrandMark className="h-12 w-12" />
            <span className="flex flex-col text-left">
              <span className="text-2xl font-bold leading-tight tracking-tight text-foreground">
                {APP_SHORT_NAME}
              </span>
              <span className="text-xs text-muted-foreground">{APP_TAGLINE}</span>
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

        <div className="mt-5 flex justify-center">
          <InstallAppButton variant="link" />
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          {APP_NAME} &bull; Todos os dados protegidos
        </p>
      </div>
    </main>
  )
}
