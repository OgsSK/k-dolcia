import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SectionHeaderProps {
  title: string
  subtitle?: string
  action?: { label: string; href: string }
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function SectionHeader({
  title,
  subtitle,
  action,
  className,
  size = 'md',
}: SectionHeaderProps) {
  const titleSize = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  }[size]

  return (
    <div
      className={cn(
        'flex items-end justify-between gap-4 mb-4',
        className
      )}
    >
      <div className="min-w-0">
        <h2 className={cn('font-semibold text-ink-900', titleSize)}>
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm text-ink-500 mt-1">{subtitle}</p>
        )}
      </div>
      {action && (
        <Link
          href={action.href}
          className="inline-flex items-center gap-1 text-sm font-medium text-berry-600 hover:text-berry-700 shrink-0 whitespace-nowrap"
        >
          {action.label}
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  )
}