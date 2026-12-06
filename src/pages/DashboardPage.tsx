import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Package,
  DollarSign,
  Clock,
  AlertTriangle,
  ArrowRight,
  PlusCircle,
  CheckCircle,
  PackageX,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { customersService } from '@/services/customers'
import { itemsService } from '@/services/items'
import { movementsService } from '@/services/movements'
import { useRealtime } from '@/hooks/use-realtime'
import type { Customer, Item, Movement } from '@/types/business'
import { calculateWarranty, formatBRL, formatDateBR } from '@/types/business'
import { StatCard } from '@/components/dashboard/StatCard'
import { WarrantyDonutChart } from '@/components/dashboard/WarrantyDonutChart'
import { SalesChart } from '@/components/dashboard/SalesChart'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { APP_SHORT_NAME } from '@/config/app'

export default function DashboardPage() {
  const { user } = useAuth()
  const [customers, setCustomers] = useState<Customer[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [allMovements, setAllMovements] = useState<Movement[]>([])
  const [loading, setLoading] = useState(true)

  // Document title
  useEffect(() => {
    document.title = `Painel Resumo | ${APP_SHORT_NAME}`
  }, [])

  // Initial load
  const loadData = async () => {
    try {
      const [cList, iList, mList] = await Promise.all([
        customersService.getAll(),
        itemsService.getAll(),
        movementsService.getAll(),
      ])
      setCustomers(cList)
      setItems(iList)
      setAllMovements(mList)
    } catch (err) {
      console.error('Erro ao carregar dados do painel:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Real-time subscriptions to keep dashboard numbers live
  useRealtime<Customer>('customers', () => loadData())
  useRealtime<Item>('items', () => loadData())
  useRealtime<Movement>('movements', () => loadData())

  // Computed warranty stats for all items
  const warrantySummary = useMemo(() => {
    let active = 0
    let warning = 0
    let expired = 0

    const itemsWithWarranty = items.map((it) => {
      const w = calculateWarranty(it.data_compra, it.garantia_dias)
      if (w.status === 'ativa') active++
      else if (w.status === 'avisando') warning++
      else if (w.status === 'expirada') expired++
      return { item: it, warranty: w }
    })

    // Sort items expiring soonest (diasRestantes ascending, but keeping items that still have warranty or are close)
    const upcomingExpiring = [...itemsWithWarranty]
      .filter((x) => x.warranty.diasRestantes > -30) // Recent or imminent
      .sort((a, b) => a.warranty.diasRestantes - b.warranty.diasRestantes)
      .slice(0, 5)

    return {
      active,
      warning,
      expired,
      total: items.length,
      upcomingExpiring,
    }
  }, [items])

  // Computed Stock Value (sum of preco * quantidade for physical items)
  const totalStockValue = useMemo(() => {
    return items
      .filter((it) => it.categoria !== 'Serviços')
      .reduce((acc, it) => acc + (Number(it.preco) || 0) * (Number(it.quantidade) || 0), 0)
  }, [items])

  // Latest movements for the table (getAll is already sorted newest first)
  const movements = useMemo(() => allMovements.slice(0, 6), [allMovements])

  // Movements today count (local day, over all movements)
  const movementsTodayCount = useMemo(() => {
    const today = new Date().toDateString()
    return allMovements.filter((m) => m.data && new Date(m.data).toDateString() === today).length
  }, [allMovements])

  // Items out of stock (quantidade <= 0, excluding Serviços)
  const outOfStockItems = useMemo(() => {
    return items.filter((it) => it.categoria !== 'Serviços' && (Number(it.quantidade) || 0) <= 0)
  }, [items])

  // Long date greeting in pt-BR
  const todayFormatted = useMemo(() => {
    return new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date())
  }, [])

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/60 pb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Olá, {user?.name || 'Comerciante'}
          </h2>
          <p className="text-sm capitalize text-muted-foreground">{todayFormatted}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="outline" className="text-xs">
            <Link to="/itens">
              <Package className="mr-1.5 h-3.5 w-3.5" />
              Ver Itens
            </Link>
          </Button>
          <Button asChild size="sm" className="bg-primary text-primary-foreground text-xs">
            <Link to="/movimentacoes?nova=true">
              <PlusCircle className="mr-1.5 h-3.5 w-3.5" />
              Nova Movimentação
            </Link>
          </Button>
        </div>
      </div>

      {/* 4 Stat Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl bg-card/60" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Clientes"
            value={customers.length}
            subtitle="Cadastros ativos"
            icon={<Users className="h-6 w-6" />}
            iconBgClass="bg-cyan-500/15 text-cyan-400"
          />
          <StatCard
            title="Itens cadastrados"
            value={items.length}
            subtitle={`${outOfStockItems.length} em falta`}
            icon={<Package className="h-6 w-6" />}
            iconBgClass="bg-blue-500/15 text-blue-400"
          />
          <StatCard
            title="Valor em estoque"
            value={formatBRL(totalStockValue)}
            subtitle="Produtos físicos"
            icon={<DollarSign className="h-6 w-6" />}
            iconBgClass="bg-emerald-500/15 text-emerald-400"
          />
          <StatCard
            title="Movimentações hoje"
            value={movementsTodayCount}
            subtitle="Entradas e saídas"
            icon={<Clock className="h-6 w-6" />}
            iconBgClass="bg-violet-500/15 text-violet-400"
          />
        </div>
      )}

      {/* Sales chart */}
      <SalesChart movements={allMovements} loading={loading} />

      {/* Central Grid: Warranty Donut + Out of Stock & Upcoming Expiring */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Warranty Donut Chart Centerpiece */}
        <Card className="lg:col-span-7 border-border/80 bg-card/80 backdrop-blur-sm shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base sm:text-lg font-bold text-foreground">
                Garantias em Vigor
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Distribuição do status de garantia calculado em tempo real
              </p>
            </div>
            <Badge variant="outline" className="border-primary/40 text-primary text-xs">
              Tempo Real
            </Badge>
          </CardHeader>
          <CardContent className="pt-4 space-y-6">
            {loading ? (
              <div className="flex h-56 items-center justify-center">
                <Skeleton className="h-44 w-44 rounded-full" />
              </div>
            ) : (
              <WarrantyDonutChart
                activeCount={warrantySummary.active}
                warningCount={warrantySummary.warning}
                expiredCount={warrantySummary.expired}
              />
            )}

            {/* Upcoming expiring warranties list */}
            <div className="border-t border-border/60 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Garantias mais próximas do vencimento
              </h3>
              {warrantySummary.upcomingExpiring.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nenhum produto cadastrado.</p>
              ) : (
                <div className="space-y-3" role="list">
                  {warrantySummary.upcomingExpiring.map(({ item, warranty }) => {
                    const statusColor =
                      warranty.status === 'ativa'
                        ? 'bg-cyan-400'
                        : warranty.status === 'avisando'
                          ? 'bg-amber-400'
                          : 'bg-red-400'

                    const textColor =
                      warranty.status === 'ativa'
                        ? 'text-cyan-400'
                        : warranty.status === 'avisando'
                          ? 'text-amber-400'
                          : 'text-red-400'

                    return (
                      <div
                        key={item.id}
                        role="listitem"
                        className="flex flex-col gap-1.5 p-2 rounded-lg bg-secondary/30 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground truncate max-w-[200px] sm:max-w-xs">
                            {item.nome}
                          </span>
                          <span className={`font-semibold ${textColor}`}>
                            {warranty.diasRestantes <= 0
                              ? 'Expirada'
                              : `${warranty.diasRestantes} dias restantes`}
                          </span>
                        </div>
                        {/* Progress bar */}
                        <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                          <div
                            className={`h-full ${statusColor} transition-all duration-500`}
                            style={{
                              width: `${Math.max(4, Math.min(100, warranty.percentualRestante))}%`,
                            }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right column: Itens em falta + Quick Stats */}
        <div className="lg:col-span-5 space-y-6">
          {/* Out of stock card */}
          <Card className="border-border/80 bg-card/80 backdrop-blur-sm shadow-md">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-400" aria-hidden="true" />
                <CardTitle className="text-base font-bold text-foreground">
                  Itens em Falta
                </CardTitle>
              </div>
              <Badge variant="destructive" className="text-xs">
                {outOfStockItems.length}
              </Badge>
            </CardHeader>
            <CardContent className="pt-2">
              {loading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : outOfStockItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-6 text-center space-y-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                    <CheckCircle className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    Nenhum item em falta no momento
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Todos os produtos físicos possuem estoque positivo.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1" role="list">
                  {outOfStockItems.map((item) => (
                    <div
                      key={item.id}
                      role="listitem"
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-red-500/30 bg-red-500/10 text-xs"
                    >
                      <div className="flex flex-col overflow-hidden">
                        <span className="font-semibold text-foreground truncate">{item.nome}</span>
                        <span className="text-muted-foreground">
                          {item.categoria} &bull; Preço: {formatBRL(item.preco)}
                        </span>
                      </div>
                      <Button
                        asChild
                        size="sm"
                        variant="secondary"
                        className="h-7 text-xs bg-card hover:bg-secondary shrink-0 text-foreground"
                      >
                        <Link to={`/movimentacoes?nova=true&tipo=entrada&itemId=${item.id}`}>
                          Repor
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick links card */}
          <Card className="border-border/80 bg-card/80 backdrop-blur-sm shadow-md">
            <CardContent className="p-4 space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Ações Rápidas
              </span>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button asChild variant="outline" className="justify-start text-xs h-10">
                  <Link to="/clientes?novo=true">
                    <Users className="mr-2 h-4 w-4 text-cyan-400" />
                    Novo Cliente
                  </Link>
                </Button>
                <Button asChild variant="outline" className="justify-start text-xs h-10">
                  <Link to="/itens?novo=true">
                    <Package className="mr-2 h-4 w-4 text-blue-400" />
                    Novo Item
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Latest Movements Table */}
      <Card className="border-border/80 bg-card/80 backdrop-blur-sm shadow-md">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base sm:text-lg font-bold text-foreground">
              Últimas Movimentações
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Registro das movimentações e atendimentos mais recentes
            </p>
          </div>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-xs text-primary hover:text-primary/90"
          >
            <Link to="/movimentacoes" className="flex items-center gap-1">
              Ver todas
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : movements.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center space-y-2">
              <PackageX className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm text-foreground">Nenhuma movimentação registrada</p>
              <Button asChild size="sm" className="bg-primary text-primary-foreground text-xs mt-2">
                <Link to="/movimentacoes?nova=true">Registrar primeira movimentação</Link>
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-xs">Data</TableHead>
                    <TableHead className="text-xs">Tipo</TableHead>
                    <TableHead className="text-xs">Item</TableHead>
                    <TableHead className="text-xs">Cliente</TableHead>
                    <TableHead className="text-xs text-right">Qtd</TableHead>
                    <TableHead className="text-xs text-right">Valor Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.map((mov) => {
                    const tipoConfig = {
                      entrada: {
                        label: 'Entrada',
                        className: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
                      },
                      saida: {
                        label: 'Saída',
                        className: 'bg-red-500/15 text-red-400 border-red-500/30',
                      },
                      atendimento: {
                        label: 'Atendimento',
                        className: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
                      },
                    }[mov.tipo] || { label: mov.tipo, className: '' }

                    return (
                      <TableRow
                        key={mov.id}
                        className="border-border/60 hover:bg-secondary/40 text-xs"
                      >
                        <TableCell className="font-mono text-muted-foreground whitespace-nowrap">
                          {formatDateBR(mov.data)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`text-[11px] font-medium ${tipoConfig.className}`}
                          >
                            {tipoConfig.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {mov.expand?.item?.nome || 'Item não especificado'}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {mov.expand?.cliente?.nome || '—'}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">
                          {mov.tipo === 'entrada'
                            ? `+${mov.quantidade}`
                            : mov.tipo === 'saida'
                              ? `-${mov.quantidade}`
                              : mov.quantidade}
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold text-foreground">
                          {formatBRL(mov.valor)}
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
