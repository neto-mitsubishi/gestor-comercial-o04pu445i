import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background p-6 text-foreground text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/15 text-destructive mb-4">
        <ShieldAlert className="h-8 w-8" aria-hidden="true" />
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">404</h1>
      <p className="mt-2 text-base text-muted-foreground">
        A página que você está procurando não existe ou foi movida.
      </p>
      <Button asChild className="mt-6 bg-primary text-primary-foreground font-medium">
        <Link to="/dashboard">Voltar ao painel</Link>
      </Button>
    </main>
  )
}
