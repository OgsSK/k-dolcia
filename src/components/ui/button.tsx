import { ButtonHTMLAttributes, forwardRef } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap',
    'font-medium transition-all duration-200',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry-500 focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    'active:scale-[0.98]',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-berry-600 text-white hover:bg-berry-700 active:bg-berry-800 shadow-sm hover:shadow-md',
        secondary:
          'bg-white text-ink-900 border border-berry-200 hover:border-berry-400 hover:bg-berry-50',
        outline:
          'border border-ink-200 bg-transparent text-ink-900 hover:bg-cream-100',
        ghost:
          'bg-transparent text-ink-900 hover:bg-cream-200',
        danger:
          'bg-danger-600 text-white hover:bg-danger-700 active:bg-danger-700',
        honey:
          'bg-honey-500 text-ink-900 hover:bg-honey-600 font-semibold',
        link:
          'bg-transparent text-berry-600 underline-offset-4 hover:underline active:scale-100',
      },
      size: {
        sm: 'h-9 px-3.5 text-sm rounded-md',
        md: 'h-11 px-5 text-sm rounded-md',
        lg: 'h-13 px-7 text-base rounded-md',
        icon: 'h-11 w-11 rounded-md',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'