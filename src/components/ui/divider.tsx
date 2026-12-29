import { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface DividerProps extends HTMLAttributes<HTMLDivElement> {
  label?: string
}

export function Divider({ className, label, ...props }: DividerProps) {
  if (!label) {
    return (
      <div
        role="separator"
        className={cn('h-px w-full bg-cream-300', className)}
        {...props}
      />
    )
  }

  return (
    <div
      role="separator"
      className={cn('flex items-center gap-3', className)}
      {...props}
    >
      <div className="h-px flex-1 bg-cream-300" />
      <span className="text-xs uppercase tracking-wider text-ink-400 font-medium">
        {label}
      </span>
      <div className="h-px flex-1 bg-cream-300" />
    </div>
  )
}