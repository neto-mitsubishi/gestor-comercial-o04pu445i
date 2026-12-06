import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { Skeleton } from '@/components/ui/skeleton'
import type { Movement } from '@/types/business'
import { formatBRL } from '@/types/business'

type Period = '7d' | '30d' | '12m'

const PERIODS: { id: Period; label: string }[] = [
  { id: '7d', label: '7 dias' },
  { id: '30d', label: '30 dias' },
  { id: '12m', label: '12 meses' },
]

const chartConfig = {
  vendas: { label: 'Vendas', color: 'hsl(var(--chart-1))' },
} satisfies ChartConfig

interface Bucket {
  key: string
  label: string
  fullLabel: string
  vendas: number
  qtd: number
}

const pad = (n: number) => String(n).padStart(2, '0')
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`

/** Vendas = saídas de estoque + atendimentos (serviços), pelo valor total registrado. */
const isSale = (m: Movement) => m.tipo === 'saida' || m.tipo === 'atendimento'

function buildBuckets(movements: Movement[], period: Period): Bucket[] {
  const now = new Date()
  const buckets: Bucket[] = []

  if (period === '12m') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const month = new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(d).replace('.', '')
      buckets.push({
        key: monthKey(d),
        label: month,
        fullLabel: new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(d),
        vendas: 0,
        qtd: 0,
      })
    }
  } else {
    const days = period === '7d' ? 7 : 30
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
      buckets.push({
        key: dayKey(d),
        label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`,
        fullLabel: new Intl.DateTimeFormat('pt-BR', {
          weekday: 'short',
          day: '2-digit',
          month: '2-digit',
        }).format(d),
        vendas: 0,
        qtd: 0,
      })
    }
  }

  const index = new Map(buckets.map((b) => [b.key, b]))
  for (const m of movements) {
    if (!isSale(m) || !m.data) continue
    const d = new Date(m.data)
    if (isNaN(d.getTime())) continue
    const bucket = index.get(period === '12m' ? monthKey(d) : dayKey(d))
    if (!bucket) continue
    bucket.vendas += Number(m.valor) || 0
    bucket.qtd += 1
  }
  return buckets
}

interface SalesChartProps {
  movements: Movement[]
  loading?: boolean
}

export function SalesChart({ movements, loading }: SalesChartProps) {
  const [period, setPeriod] = useState<Period>('30d')
  const data = useMemo(() => buildBuckets(movements, period), [movements, period])
  const total = useMemo(() => data.reduce((acc, b) => acc + b.vendas, 0), [data])
  const count = useMemo(() => data.reduce((acc, b) => acc + b.qtd, 0), [data])

  return (
    <Card className="border-border/80 bg-card/80 backdrop-blur-sm shadow-md">
      <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" aria-hidden="true" />
            <CardTitle className="text-base sm:text-lg font-bold text-foreground">
              Gráfico de Vendas
            </CardTitle>
          </div>
          <p className="text-xs text-muted-foreground">Saídas e atendimentos, pelo valor total</p>
          <p className="mt-2 text-2xl font-bold text-foreground">{formatBRL(total)}</p>
          <p className="text-xs text-muted-foreground">
            {count} {count === 1 ? 'venda' : 'vendas'} no período
          </p>
        </div>
        <div
          className="flex rounded-lg border border-border/80 bg-secondary/30 p-0.5"
          role="tablist"
          aria-label="Período do gráfico"
        >
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={period === p.id}
              onClick={() => setPeriod(p.id)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                period === p.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <ChartContainer config={chartConfig} className="h-64 w-full">
            <BarChart
              data={data}
              margin={{ top: 8, right: 4, left: 4, bottom: 0 }}
              barCategoryGap={2}
            >
              <CartesianGrid vertical={false} strokeOpacity={0.15} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={16}
                fontSize={11}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={64}
                fontSize={11}
                tickFormatter={(v: number) =>
                  new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    notation: 'compact',
                    maximumFractionDigits: 1,
                  }).format(v)
                }
              />
              <ChartTooltip
                cursor={{ fill: 'hsl(var(--secondary))', opacity: 0.4 }}
                content={({ active, payload }) => {
                  const b = active && payload?.[0] ? (payload[0].payload as Bucket) : null
                  if (!b) return null
                  return (
                    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md">
                      <p className="capitalize text-muted-foreground">{b.fullLabel}</p>
                      <p className="font-semibold text-foreground">{formatBRL(b.vendas)}</p>
                      <p className="text-muted-foreground">
                        {b.qtd} {b.qtd === 1 ? 'venda' : 'vendas'}
                      </p>
                    </div>
                  )
                }}
              />
              <Bar
                dataKey="vendas"
                fill="var(--color-vendas)"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
