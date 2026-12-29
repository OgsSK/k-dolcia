import { HTMLAttributes, forwardRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const chipVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full font-medium transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'bg-cream-200 text-ink-700 hover:bg-cream-300',
        active: 'bg-berry-600 text-white hover:bg-berry-700',
        outline: 'border border-ink-200 bg-transparent text-ink-700 hover:bg-cream-100',
        outlineActive: 'border border-berry-600 bg-berry-50 text-berry-700',
      },
      size: {
        sm: 'h-7 px-2.5 text-xs',
        md: 'h-9 px-3.5 text-sm',
        lg: 'h-11 px-4 text-sm',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
)

export interface ChipProps
  extends HTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof chipVariants> {
  active?: boolean
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(
  ({ className, variant, size, active, ...props }, ref) => {
    const finalVariant = active
      ? variant === 'outline'
        ? 'outlineActive'
        : 'active'
      : variant

    return (
      <button
        ref={ref}
        type="button"
        className={cn(
          chipVariants({ variant: finalVariant, size }),
          className
        )}
        {...props}
      />
    )
  }
)
Chip.displayName = 'Chip'