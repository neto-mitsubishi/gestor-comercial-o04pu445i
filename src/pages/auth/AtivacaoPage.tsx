import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Copy, Loader2, LogOut, MessageCircle, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/context/AuthContext'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { ADMIN_WHATSAPP } from '@/config/app'
import { formatDateBR } from '@/types/business'
import { APP_SHORT_NAME } from '@/config/app'

/** Tela para conta ainda não ativada, vencida ou bloqueada. */
export default function AtivacaoPage() {
  const { user, logout, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const [checking, setChecking] = useState(false)

  const codigo = user?.codigoCliente || '—'
  const status = user?.license.status

  useEffect(() => {
    document.title = `Ativação da conta | ${APP_SHORT_NAME}`
  }, [])

  // Libera sozinho quando o administrador ativar a conta.
  useEffect(() => {
    if (!user?.id) return
    let unsub: (() => Promise<void>) | undefined
    pb.collection('users')
      .subscribe(user.id, () => {
        refreshUser()
      })
      .then((fn) => (unsub = fn))
      .catch(() => {})
    const timer = window.setInterval(() => refreshUser(), 60_000)
    return () => {
      unsub?.().catch(() => {})
      window.clearInterval(timer)
    }
  }, [user?.id])

  const mensagem =
    `Olá! Quero ativar o GCP - Gestor Comércio e Produto.\n` +
    `Código do cliente: ${codigo}\n` +
    `Nome: ${user?.name || ''}\n` +
    `E-mail: ${user?.email || ''}`
  const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(mensagem)}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codigo)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Não foi possível copiar. Anote o código manualmente.')
    }
  }

  const check = async () => {
    setChecking(true)
    await refreshUser()
    setChecking(false)
    // Se a licença foi liberada, esta tela some sozinha.
    toast.info('Status da conta atualizado.')
  }

  const titulo =
    status === 'vencida'
      ? 'Sua licença venceu'
      : status === 'bloqueada'
        ? 'Conta bloqueada'
        : 'Aguardando ativação'

  const subtitulo =
    status === 'vencida'
      ? `Venceu em ${formatDateBR(user?.license.ate)}. Envie seu código para renovar.`
      : status === 'bloqueada'
        ? 'Fale com o administrador do sistema para liberar seu acesso.'
        : 'Envie o código abaixo para o administrador liberar seu acesso.'

  return (
    <AuthLayout title={titulo} subtitle={subtitulo}>
      <div className="space-y-5">
        <div className="rounded-xl border border-primary/40 bg-primary/10 p-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Código do cliente
          </p>
          <p
            className="mt-2 select-all font-mono text-2xl font-bold tracking-widest text-foreground sm:text-3xl"
            aria-live="polite"
          >
            {codigo}
          </p>
          <Button variant="ghost" size="sm" onClick={copy} className="mt-2 text-xs text-primary">
            {copied ? (
              <Check className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? 'Copiado' : 'Copiar código'}
          </Button>
        </div>

        <Button asChild className="w-full bg-emerald-600 text-white hover:bg-emerald-600/90">
          <a href={whatsappUrl} target="_blank" rel="noreferrer">
            <MessageCircle className="mr-2 h-4 w-4" aria-hidden="true" />
            Enviar código pelo WhatsApp
          </a>
        </Button>

        <Button variant="outline" className="w-full" onClick={check} disabled={checking}>
          {checking ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          Já fui ativado
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Assim que a conta for ativada, o sistema libera sozinho.
        </p>

        <div className="border-t border-border/60 pt-4 text-center">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground"
            onClick={() => {
              logout()
              navigate('/login', { replace: true })
            }}
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Sair e entrar com outra conta
          </Button>
        </div>
      </div>
    </AuthLayout>
  )
}
