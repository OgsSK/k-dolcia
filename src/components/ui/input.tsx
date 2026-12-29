import { InputHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          'flex h-11 w-full rounded-md border bg-white px-3.5 py-2 text-sm text-ink-900',
          'placeholder:text-ink-400',
          'transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1',
          'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-cream-100',
          error
            ? 'border-danger-600 focus-visible:ring-danger-500'
            : 'border-ink-200 focus-visible:ring-berry-500 hover:border-ink-300',
          className
        )}
        {...props}
      />
    )
  }
)
Input.displayName = 'Input'