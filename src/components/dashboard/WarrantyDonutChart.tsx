import { useMemo } from 'react'

interface WarrantyDonutChartProps {
  activeCount: number
  warningCount: number
  expiredCount: number
}

export function WarrantyDonutChart({
  activeCount,
  warningCount,
  expiredCount,
}: WarrantyDonutChartProps) {
  const total = activeCount + warningCount + expiredCount

  // Calculate percentages and stroke dasharrays
  const stats = useMemo(() => {
    if (total === 0) {
      return {
        activePct: 0,
        warningPct: 0,
        expiredPct: 0,
        segments: [],
      }
    }

    const activePct = Math.round((activeCount / total) * 100)
    const warningPct = Math.round((warningCount / total) * 100)
    const expiredPct = Math.max(0, 100 - activePct - warningPct)

    // SVG circle circumference: 2 * PI * r (r = 70 -> circumference ≈ 439.82)
    const radius = 70
    const circumference = 2 * Math.PI * radius

    const activeLen = (activeCount / total) * circumference
    const warningLen = (warningCount / total) * circumference
    const expiredLen = (expiredCount / total) * circumference

    // Dash offsets: segments start where previous ended
    // Svg rotate -90 starts from top
    let currentOffset = 0
    const segments = [
      {
        id: 'active',
        label: 'Ativa (> 30 dias)',
        color: '#22d3ee', // Cyan-400
        count: activeCount,
        pct: activePct,
        strokeDasharray: `${activeLen} ${circumference - activeLen}`,
        strokeDashoffset: -currentOffset,
      },
      {
        id: 'warning',
        label: 'Avisando (0–30 dias)',
        color: '#fbbf24', // Amber-400
        count: warningCount,
        pct: warningPct,
        strokeDasharray: `${warningLen} ${circumference - warningLen}`,
        strokeDashoffset: -(currentOffset += activeLen),
      },
      {
        id: 'expired',
        label: 'Expirada',
        color: '#f87171', // Red-400
        count: expiredCount,
        pct: expiredPct,
        strokeDasharray: `${expiredLen} ${circumference - expiredLen}`,
        strokeDashoffset: -(currentOffset += warningLen),
      },
    ]

    return { activePct, warningPct, expiredPct, segments, circumference }
  }, [activeCount, warningCount, expiredCount, total])

  return (
    <div className="flex flex-col sm:flex-row items-center justify-around gap-6">
      {/* SVG Donut */}
      <div className="relative flex items-center justify-center">
        <svg
          width="200"
          height="200"
          viewBox="0 0 200 200"
          className="transform -rotate-90 motion-safe:transition-transform"
          aria-label={`Gráfico de garantias: ${activeCount} ativas, ${warningCount} avisando, ${expiredCount} expiradas`}
          role="img"
        >
          {/* Background circle track */}
          <circle
            cx="100"
            cy="100"
            r="70"
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth="18"
            className="opacity-40"
          />

          {total === 0 ? (
            <circle
              cx="100"
              cy="100"
              r="70"
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth="18"
            />
          ) : (
            stats.segments.map((seg) => {
              if (seg.count === 0) return null
              return (
                <circle
                  key={seg.id}
                  cx="100"
                  cy="100"
                  r="70"
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={seg.strokeDasharray}
                  strokeDashoffset={seg.strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-700 ease-out"
                />
              )
            })
          )}
        </svg>

        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold tracking-tight text-foreground">
            {activeCount}
          </span>
          <span className="text-xs uppercase font-medium tracking-wider text-muted-foreground">
            Ativas
          </span>
          <span className="text-[11px] text-muted-foreground/80 mt-0.5">de {total} itens</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-col gap-3 min-w-[180px]" role="list">
        <div
          role="listitem"
          className="flex items-center justify-between gap-4 p-2 rounded-lg bg-card/60 border border-border/50"
        >
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50"
              aria-hidden="true"
            />
            <span className="text-xs font-medium text-foreground">Ativa (&gt; 30d)</span>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <span className="font-bold text-foreground">{activeCount}</span>
            <span className="text-muted-foreground">({stats.activePct || 0}%)</span>
          </div>
        </div>

        <div
          role="listitem"
          className="flex items-center justify-between gap-4 p-2 rounded-lg bg-card/60 border border-border/50"
        >
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50"
              aria-hidden="true"
            />
            <span className="text-xs font-medium text-foreground">Avisando (0–30d)</span>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <span className="font-bold text-foreground">{warningCount}</span>
            <span className="text-muted-foreground">({stats.warningPct || 0}%)</span>
          </div>
        </div>

        <div
          role="listitem"
          className="flex items-center justify-between gap-4 p-2 rounded-lg bg-card/60 border border-border/50"
        >
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full bg-red-400 shadow-sm shadow-red-400/50"
              aria-hidden="true"
            />
            <span className="text-xs font-medium text-foreground">Expirada</span>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <span className="font-bold text-foreground">{expiredCount}</span>
            <span className="text-muted-foreground">({stats.expiredPct || 0}%)</span>
          </div>
        </div>
      </div>
    </div>
  )
}
