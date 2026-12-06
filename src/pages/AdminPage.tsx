import { useEffect, useMemo, useState } from 'react'
import type { RecordModel } from 'pocketbase'
import {
  BadgeCheck,
  ChevronDown,
  Clock,
  Infinity as InfinityIcon,
  KeyRound,
  Lock,
  LockOpen,
  Search,
  UserCog,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/context/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import {
  formatCPF,
  formatPhone,
  getLicense,
  LICENSE_LABEL,
  type LicenseFields,
  type LicenseStatus,
} from '@/lib/license'
import { formatDateBR } from '@/types/business'
import { StatCard } from '@/components/dashboard/StatCard'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { APP_SHORT_NAME } from '@/config/app'

type Conta = RecordModel &
  LicenseFields & {
    name?: string
    email?: string
    cpf?: string
    telefone?: string
    codigo_cliente?: string
    is_admin?: boolean
  }

type Filtro = 'todos' | 'pendente' | 'ativa' | 'vencida' | 'bloqueada'

const FILTROS: { id: Filtro; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'pendente', label: 'Aguardando' },
  { id: 'ativa', label: 'Ativos' },
  { id: 'vencida', label: 'Vencidos' },
  { id: 'bloqueada', label: 'Bloqueados' },
]

const STATUS_STYLE: Record<LicenseStatus, string> = {
  ativa: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  vitalicia: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  pendente: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  vencida: 'bg-red-500/15 text-red-400 border-red-500/30',
  bloqueada: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/40',
}

const PRAZOS = [
  { dias: 30, label: '30 dias' },
  { dias: 90, label: '90 dias' },
  { dias: 365, label: '1 ano' },
]

const toPbDate = (d: Date) => d.toISOString().replace('T', ' ')

export default function AdminPage() {
  const { user } = useAuth()
  const [contas, setContas] = useState<Conta[]>([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [salvando, setSalvando] = useState<string | null>(null)

  useEffect(() => {
    document.title = `Administrador | ${APP_SHORT_NAME}`
  }, [])

  const load = async () => {
    try {
      setContas(await pb.collection('users').getFullList<Conta>({ sort: '-created' }))
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])
  useRealtime<Conta>('users', () => load())

  const linhas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    const qDig = q.replace(/\D/g, '')
    return contas
      .map((c) => ({ conta: c, lic: getLicense(c) }))
      .filter(({ lic }) =>
        filtro === 'todos'
          ? true
          : filtro === 'ativa'
            ? lic.status === 'ativa' || lic.status === 'vitalicia'
            : lic.status === filtro,
      )
      .filter(({ conta }) => {
        if (!q) return true
        const texto = [conta.name, conta.email, conta.codigo_cliente].join(' ').toLowerCase()
        if (texto.includes(q) || texto.replace(/-/g, '').includes(q.replace(/-/g, ''))) return true
        return !!qDig && [conta.cpf, conta.telefone].some((v) => v?.includes(qDig))
      })
  }, [contas, busca, filtro])

  const resumo = useMemo(() => {
    const r = { total: contas.length, pendentes: 0, ativas: 0, vencendo: 0, vencidas: 0 }
    for (const c of contas) {
      const lic = getLicense(c)
      if (lic.status === 'pendente') r.pendentes++
      if (lic.liberada) r.ativas++
      if (lic.status === 'ativa' && (lic.diasRestantes ?? 99) <= 7) r.vencendo++
      if (lic.status === 'vencida' || lic.status === 'bloqueada') r.vencidas++
    }
    return r
  }, [contas])

  const salvar = async (conta: Conta, dados: Partial<Conta>, msg: string) => {
    setSalvando(conta.id)
    try {
      await pb.collection('users').update(conta.id, dados)
      toast.success(msg)
      await load()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSalvando(null)
    }
  }

  const ativar = (conta: Conta, dias: number) => {
    // Renovação soma a partir do vencimento atual, se ainda não venceu.
    const atual = getLicense(conta).ate
    const base = atual && atual.getTime() > Date.now() ? atual : new Date()
    const ate = new Date(base.getTime() + dias * 864e5)
    salvar(
      conta,
      { licenca_ate: toPbDate(ate), licenca_vitalicia: false, bloqueado: false },
      `${conta.name || conta.email} ativado até ${formatDateBR(ate)}.`,
    )
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-border/60 pb-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Painel do Administrador
        </h2>
        <p className="text-sm text-muted-foreground">
          Ative, renove e bloqueie as contas de quem comprou o sistema
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl bg-card/60" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Contas"
            value={resumo.total}
            subtitle="Cadastros no sistema"
            icon={<Users className="h-6 w-6" />}
            iconBgClass="bg-cyan-500/15 text-cyan-400"
          />
          <StatCard
            title="Aguardando ativação"
            value={resumo.pendentes}
            subtitle="Enviaram ou vão enviar o código"
            icon={<KeyRound className="h-6 w-6" />}
            iconBgClass="bg-amber-500/15 text-amber-400"
          />
          <StatCard
            title="Ativas"
            value={resumo.ativas}
            subtitle={`${resumo.vencendo} vencem em até 7 dias`}
            icon={<BadgeCheck className="h-6 w-6" />}
            iconBgClass="bg-emerald-500/15 text-emerald-400"
          />
          <StatCard
            title="Vencidas ou bloqueadas"
            value={resumo.vencidas}
            subtitle="Sem acesso no momento"
            icon={<Lock className="h-6 w-6" />}
            iconBgClass="bg-red-500/15 text-red-400"
          />
        </div>
      )}

      <Card className="border-border/80 bg-card/80 shadow-md">
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por código, nome, e-mail, celular ou CPF"
                className="pl-9"
                aria-label="Buscar contas"
              />
            </div>
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filtrar por status">
              {FILTROS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filtro === f.id}
                  onClick={() => setFiltro(f.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    filtro === f.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : linhas.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              Nenhuma conta encontrada.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-xs">Conta</TableHead>
                    <TableHead className="text-xs">Código</TableHead>
                    <TableHead className="text-xs">Celular / CPF</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Validade</TableHead>
                    <TableHead className="text-right text-xs">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {linhas.map(({ conta, lic }) => {
                    const souEu = conta.id === user?.id
                    return (
                      <TableRow key={conta.id} className="border-border/60 text-xs">
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="flex items-center gap-1.5 font-medium text-foreground">
                              {conta.name || '—'}
                              {conta.is_admin && (
                                <UserCog
                                  className="h-3.5 w-3.5 text-primary"
                                  aria-label="Administrador"
                                />
                              )}
                            </span>
                            <span className="text-muted-foreground">{conta.email}</span>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-mono font-semibold text-foreground">
                          {conta.codigo_cliente || '—'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          <div className="flex flex-col">
                            <span>{conta.telefone ? formatPhone(conta.telefone) : '—'}</span>
                            <span>{conta.cpf ? formatCPF(conta.cpf) : '—'}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`whitespace-nowrap text-[11px] ${STATUS_STYLE[lic.status]}`}
                          >
                            {LICENSE_LABEL[lic.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {lic.status === 'vitalicia' ? (
                            'Sem vencimento'
                          ) : lic.ate ? (
                            <div className="flex flex-col">
                              <span className="text-foreground">{formatDateBR(lic.ate)}</span>
                              {lic.status === 'ativa' && (
                                <span
                                  className={
                                    (lic.diasRestantes ?? 0) <= 7 ? 'text-amber-400' : undefined
                                  }
                                >
                                  {lic.diasRestantes} dias restantes
                                </span>
                              )}
                            </div>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="sm"
                                variant={lic.liberada ? 'outline' : 'default'}
                                className="h-8 text-xs"
                                disabled={salvando === conta.id}
                              >
                                {lic.liberada ? 'Renovar' : 'Ativar'}
                                <ChevronDown className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel className="text-xs">
                                {lic.status === 'ativa' ? 'Somar ao vencimento' : 'Liberar por'}
                              </DropdownMenuLabel>
                              {PRAZOS.map((p) => (
                                <DropdownMenuItem
                                  key={p.dias}
                                  onSelect={() => ativar(conta, p.dias)}
                                >
                                  <Clock className="mr-2 h-4 w-4" aria-hidden="true" />
                                  {p.label}
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuItem
                                onSelect={() =>
                                  salvar(
                                    conta,
                                    { licenca_vitalicia: true, bloqueado: false },
                                    `${conta.name || conta.email} com licença vitalícia.`,
                                  )
                                }
                              >
                                <InfinityIcon className="mr-2 h-4 w-4" aria-hidden="true" />
                                Vitalícia
                              </DropdownMenuItem>
                              {!souEu && (
                                <>
                                  <DropdownMenuSeparator />
                                  {conta.bloqueado ? (
                                    <DropdownMenuItem
                                      onSelect={() =>
                                        salvar(conta, { bloqueado: false }, 'Conta desbloqueada.')
                                      }
                                    >
                                      <LockOpen className="mr-2 h-4 w-4" aria-hidden="true" />
                                      Desbloquear
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem
                                      className="text-red-400 focus:text-red-400"
                                      onSelect={() =>
                                        salvar(conta, { bloqueado: true }, 'Conta bloqueada.')
                                      }
                                    >
                                      <Lock className="mr-2 h-4 w-4" aria-hidden="true" />
                                      Bloquear
                                    </DropdownMenuItem>
                                  )}
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
