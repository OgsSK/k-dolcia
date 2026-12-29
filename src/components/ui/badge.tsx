import { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'bg-berry-50 text-berry-700 border border-berry-200',
        primary: 'bg-berry-600 text-white',
        honey: 'bg-honey-100 text-honey-800 border border-honey-200',
        success: 'bg-success-50 text-success-700 border border-success-200',
        warning: 'bg-warning-50 text-warning-700 border border-warning-200',
        danger: 'bg-danger-50 text-danger-700 border border-danger-200',
        info: 'bg-info-50 text-info-700 border border-info-200',
        outline: 'border border-ink-200 bg-transparent text-ink-700',
        neutral: 'bg-cream-200 text-ink-700',
      },
    },
    defaultVariants: { variant: 'default' },
  }
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}