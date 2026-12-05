import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/pocketbase/errors'

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorText, setErrorText] = useState('')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setErrorText('Token de confirmação não encontrado.')
      return
    }

    pb.collection('users')
      .confirmVerification(token)
      .then(() => {
        setStatus('success')
      })
      .catch((err) => {
        setStatus('error')
        setErrorText(getErrorMessage(err))
      })
  }, [token])

  return (
    <AuthLayout
      title="Confirmação de e-mail"
      subtitle="Validação da sua conta no Gestor de Garantias"
    >
      <div className="flex flex-col items-center text-center space-y-4">
        {status === 'loading' && (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden="true" />
            <p className="text-sm text-foreground">Validando seu e-mail, aguarde...</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
            </div>
            <p className="text-sm text-foreground">
              Seu e-mail foi confirmado com sucesso! Sua conta está 100% pronta para uso.
            </p>
            <Button asChild className="w-full bg-primary text-primary-foreground">
              <Link to="/login">Acessar o sistema</Link>
            </Button>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/20 text-destructive">
              <XCircle className="h-10 w-10" aria-hidden="true" />
            </div>
            <p className="text-sm text-destructive">
              {errorText || 'O link de verificação expirou ou é inválido.'}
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
