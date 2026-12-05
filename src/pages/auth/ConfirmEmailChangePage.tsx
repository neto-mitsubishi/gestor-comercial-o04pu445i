import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { useAuth } from '@/context/AuthContext'

export default function ConfirmEmailChangePage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorText, setErrorText] = useState('')
  const { logout } = useAuth()

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setErrorText('Token de alteração de e-mail não encontrado.')
      return
    }

    pb.collection('users')
      .confirmEmailChange(token, '')
      .then(() => {
        logout()
        setStatus('success')
      })
      .catch((err) => {
        setStatus('error')
        setErrorText(getErrorMessage(err))
      })
  }, [token, logout])

  return (
    <AuthLayout title="Alteração de e-mail" subtitle="Confirmação de novo endereço de e-mail">
      <div className="flex flex-col items-center text-center space-y-4">
        {status === 'loading' && (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden="true" />
            <p className="text-sm text-foreground">Confirmando alteração de e-mail...</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
            </div>
            <p className="text-sm text-foreground">
              Seu e-mail foi atualizado com sucesso. Faça login novamente usando seu novo e-mail.
            </p>
            <Button asChild className="w-full bg-primary text-primary-foreground">
              <Link to="/login">Fazer login</Link>
            </Button>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/20 text-destructive">
              <XCircle className="h-10 w-10" aria-hidden="true" />
            </div>
            <p className="text-sm text-destructive">
              {errorText || 'O link de alteração expirou ou é inválido.'}
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link to="/login">Ir para o login</Link>
            </Button>
          </>
        )}
      </div>
    </AuthLayout>
  )
}
