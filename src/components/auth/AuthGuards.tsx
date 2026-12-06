import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { Loader2 } from 'lucide-react'
import AtivacaoPage from '@/pages/auth/AtivacaoPage'

export function RequireAuth() {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">Carregando painel...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

/** Conta sem licença válida vê só a tela de ativação (o banco também bloqueia os dados). */
export function RequireLicense() {
  const { user } = useAuth()
  if (!user?.license.liberada) return <AtivacaoPage />
  return <Outlet />
}

export function RequireAdmin() {
  const { user } = useAuth()
  if (!user?.isAdmin) return <Navigate to="/dashboard" replace />
  return <Outlet />
}

export function RedirectIfAuth() {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return null
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
