import { cn } from '@/lib/utils'

/** Ícone do sistema (mesmo desenho do app instalado e do favicon). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src="/brand-mark.svg"
      alt=""
      aria-hidden="true"
      className={cn('h-10 w-10 shrink-0 rounded-xl shadow-md shadow-cyan-500/20', className)}
    />
  )
}
