import Link from 'next/link'
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface KpiCardProps {
  label: string
  value: string
  icon: LucideIcon
  trend?: { value: number; label: string }
  hint?: string
  variant?: 'default' | 'berry' | 'honey' | 'success' | 'warning'
  href?: string
}

export function KpiCard({
  label,
  value,
  icon: Icon,
  trend,
  hint,
  variant = 'default',
  href,
}: KpiCardProps) {
  const iconBg = {
    default: 'bg-cream-200 text-ink-700',
    berry: 'bg-berry-100 text-berry-700',
    honey: 'bg-honey-100 text-honey-800',
    success: 'bg-success-50 text-success-600',
    warning: 'bg-warning-50 text-warning-600',
  }[variant]

  const card = (
    <div
      className={cn(
        'rounded-xl border border-cream-300 bg-white p-5',
        href && 'hover:border-berry-300 hover:shadow-sm transition-all'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold text-ink-900 tabular-nums truncate">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
        </div>
        <div
          className={cn(
            'h-10 w-10 rounded-lg flex items-center justify-center shrink-0',
            iconBg
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {trend && (
        <div className="mt-3 flex items-center gap-1 text-xs">
          {trend.value >= 0 ? (
            <TrendingUp className="h-3 w-3 text-success-600" />
          ) : (
            <TrendingDown className="h-3 w-3 text-danger-600" />
          )}
          <span
            className={
              trend.value >= 0 ? 'text-success-600' : 'text-danger-600'
            }
          >
            {trend.value >= 0 ? '+' : ''}
            {trend.value}%
          </span>
          <span className="text-ink-400">{trend.label}</span>
        </div>
      )}
    </div>
  )

  return href ? <Link href={href}>{card}</Link> : card
}