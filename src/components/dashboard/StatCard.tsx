import { type ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: ReactNode
  iconBgClass?: string
  trendText?: string
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  iconBgClass = 'bg-primary/15 text-primary',
  trendText,
}: StatCardProps) {
  return (
    <Card className="relative overflow-hidden border-border/80 bg-card/80 backdrop-blur-sm shadow-md transition-all duration-200 hover:border-primary/50 hover:shadow-lg">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {title}
            </span>
            <span className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {value}
            </span>
            {subtitle && <span className="mt-1 text-xs text-muted-foreground">{subtitle}</span>}
            {trendText && (
              <span className="mt-1 text-xs font-medium text-emerald-400">{trendText}</span>
            )}
          </div>
          <div
            className={cn(
              'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-inner',
              iconBgClass,
            )}
            aria-hidden="true"
          >
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
