import { useState } from 'react'
import { Download, MoreVertical, PlusSquare, Share } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useInstallPrompt } from '@/hooks/use-install-prompt'
import { detectPlatform, isIOSNotSafari } from '@/lib/install'
import { APP_SHORT_NAME } from '@/config/app'
import { cn } from '@/lib/utils'

interface InstallAppButtonProps {
  className?: string
  /** 'button' = botão com texto; 'icon' = só o ícone; 'link' = texto simples */
  variant?: 'button' | 'icon' | 'link'
}

/**
 * Botão "Instalar app": usa a instalação do navegador quando existe
 * e, quando não existe (iPhone, ou navegador que não avisa), mostra o passo a passo.
 * Some quando o sistema já está aberto como app.
 */
export function InstallAppButton({ className, variant = 'button' }: InstallAppButtonProps) {
  const { installed, install } = useInstallPrompt()
  const [open, setOpen] = useState(false)

  if (installed) return null

  const onClick = async () => {
    const ok = await install()
    if (!ok) setOpen(true)
  }

  return (
    <>
      {variant === 'icon' ? (
        <Button
          variant="ghost"
          size="icon"
          onClick={onClick}
          className={cn('text-primary', className)}
          aria-label="Instalar app"
        >
          <Download className="h-5 w-5" aria-hidden="true" />
        </Button>
      ) : variant === 'link' ? (
        <button
          type="button"
          onClick={onClick}
          className={cn(
            'inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline',
            className,
          )}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Instalar o app no celular
        </button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={onClick}
          className={cn('w-full justify-start text-xs', className)}
        >
          <Download className="mr-2 h-4 w-4 text-primary" aria-hidden="true" />
          Instalar app
        </Button>
      )}
      <InstallInstructions open={open} onOpenChange={setOpen} />
    </>
  )
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-bold text-primary">
        {n}
      </span>
      <span className="pt-0.5 text-sm text-foreground">{children}</span>
    </li>
  )
}

function InstallInstructions({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const platform = detectPlatform()
  const iosOther = platform === 'ios' && isIOSNotSafari()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Instalar o {APP_SHORT_NAME}</DialogTitle>
          <DialogDescription>
            O app fica na tela inicial do celular e entra com o mesmo login do site.
          </DialogDescription>
        </DialogHeader>

        {iosOther && (
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
            Abra este site no <strong>Safari</strong>. No iPhone, só o Safari instala apps.
          </p>
        )}

        {platform === 'ios' ? (
          <ol className="space-y-3">
            <Step n={1}>
              Toque em <strong>Compartilhar</strong>{' '}
              <Share className="inline h-4 w-4 text-primary" aria-label="ícone Compartilhar" /> na
              barra de baixo do Safari.
            </Step>
            <Step n={2}>
              Role e toque em <strong>Adicionar à Tela de Início</strong>{' '}
              <PlusSquare className="inline h-4 w-4 text-primary" aria-hidden="true" />.
            </Step>
            <Step n={3}>
              Toque em <strong>Adicionar</strong>. O ícone {APP_SHORT_NAME} aparece na tela inicial.
            </Step>
          </ol>
        ) : platform === 'android' ? (
          <ol className="space-y-3">
            <Step n={1}>
              No <strong>Chrome</strong>, toque nos três pontinhos{' '}
              <MoreVertical className="inline h-4 w-4 text-primary" aria-hidden="true" /> no canto
              de cima.
            </Step>
            <Step n={2}>
              Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.
            </Step>
            <Step n={3}>
              Confirme em <strong>Instalar</strong>. O ícone {APP_SHORT_NAME} aparece na tela
              inicial.
            </Step>
          </ol>
        ) : (
          <ol className="space-y-3">
            <Step n={1}>
              No celular, abra este mesmo endereço no <strong>Chrome</strong> (Android) ou no{' '}
              <strong>Safari</strong> (iPhone) e toque em <strong>Instalar app</strong>.
            </Step>
            <Step n={2}>
              No computador, no Chrome ou Edge, clique no ícone de instalar{' '}
              <Download className="inline h-4 w-4 text-primary" aria-hidden="true" /> na barra de
              endereço.
            </Step>
          </ol>
        )}

        <Button className="mt-2 w-full" onClick={() => onOpenChange(false)}>
          Entendi
        </Button>
      </DialogContent>
    </Dialog>
  )
}
