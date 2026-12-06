import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { RecordModel } from 'pocketbase'
import pb from '@/lib/pocketbase/client'
import { getLicense, type LicenseFields, type LicenseInfo } from '@/lib/license'

export interface AuthUser {
  id: string
  email: string
  name?: string
  avatar?: string
  cpf?: string
  telefone?: string
  codigoCliente?: string
  isAdmin: boolean
  license: LicenseInfo
}

interface AuthContextType {
  user: AuthUser | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  logout: () => void
  /** Busca no servidor os dados mais recentes da conta (ex.: depois de ser ativada). */
  refreshUser: () => Promise<void>
}

type UserRecord = RecordModel &
  LicenseFields & {
    name?: string
    email?: string
    avatar?: string
    cpf?: string
    telefone?: string
    codigo_cliente?: string
    is_admin?: boolean
  }

function toAuthUser(rec: UserRecord): AuthUser {
  return {
    id: rec.id,
    email: rec.email || '',
    name: rec.name || rec.email?.split('@')[0] || 'Usuário',
    avatar: rec.avatar,
    cpf: rec.cpf,
    telefone: rec.telefone,
    codigoCliente: rec.codigo_cliente,
    isAdmin: !!rec.is_admin,
    license: getLicense(rec),
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() =>
    pb.authStore.isValid && pb.authStore.record
      ? toAuthUser(pb.authStore.record as UserRecord)
      : null,
  )
  const [token, setToken] = useState<string | null>(pb.authStore.token)
  const [isLoading, setIsLoading] = useState(true)

  const syncAuth = () => {
    if (pb.authStore.isValid && pb.authStore.record) {
      setUser(toAuthUser(pb.authStore.record as UserRecord))
      setToken(pb.authStore.token)
    } else {
      setUser(null)
      setToken(null)
    }
  }

  const refreshUser = async () => {
    if (!pb.authStore.isValid) return
    try {
      await pb.collection('users').authRefresh()
    } catch (err) {
      // Conta removida ou sessão inválida: sai. Falha de rede: mantém o que tem.
      const status = (err as { status?: number })?.status
      if (status === 401 || status === 403 || status === 404) pb.authStore.clear()
    }
  }

  useEffect(() => {
    const unsubscribe = pb.authStore.onChange(() => syncAuth())
    // Ao abrir o site/app, atualiza a licença com o que está no servidor.
    refreshUser().finally(() => {
      syncAuth()
      setIsLoading(false)
    })
    return () => {
      unsubscribe()
    }
  }, [])

  const logout = () => {
    pb.authStore.clear()
    setUser(null)
    setToken(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        isLoading,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider')
  }
  return context
}
