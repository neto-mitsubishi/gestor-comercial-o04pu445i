import { useCallback, useEffect, useState } from 'react'
import {
  clearDeferredPrompt,
  getDeferredPrompt,
  isRunningAsApp,
  subscribeInstall,
} from '@/lib/install'

/** Estado da instalação do app (PWA). */
export function useInstallPrompt() {
  const [canPrompt, setCanPrompt] = useState(() => getDeferredPrompt() !== null)
  const [installed, setInstalled] = useState(() => isRunningAsApp())

  useEffect(
    () =>
      subscribeInstall(() => {
        setCanPrompt(getDeferredPrompt() !== null)
        setInstalled(isRunningAsApp())
      }),
    [],
  )

  /** Abre a janela de instalação do navegador. Retorna false se o navegador não oferece. */
  const install = useCallback(async () => {
    const ev = getDeferredPrompt()
    if (!ev) return false
    await ev.prompt()
    await ev.userChoice
    clearDeferredPrompt()
    return true
  }, [])

  return { canPrompt, installed, install }
}
