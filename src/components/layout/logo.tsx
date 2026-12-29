import Link from 'next/link'
import { cn } from '@/lib/utils'

interface LogoProps {
  className?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  showDot?: boolean
  variant?: 'default' | 'light'
}

const sizes = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
  xl: 'text-3xl',
}

export function Logo({
  className,
  size = 'md',
  showDot = true,
  variant = 'default',
}: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="K'Dolcia — Retour à l'accueil"
      className={cn(
        'inline-flex items-baseline font-serif font-semibold tracking-tight transition-colors',
        sizes[size],
        variant === 'default'
          ? 'text-ink-900 hover:text-berry-700'
          : 'text-white hover:text-honey-200',
        className
      )}
    >
      <span>K&apos;Dolcia</span>
      {showDot && (
        <span
          className={cn(
            'font-bold',
            variant === 'default' ? 'text-honey-500' : 'text-honey-300'
          )}
        >
          .
        </span>
      )}
    </Link>
  )
}