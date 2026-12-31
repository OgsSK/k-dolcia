'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RefreshButtonProps {
  className?: string
  label?: string
}

export function RefreshButton({
  className,
  label = 'Actualiser',
}: RefreshButtonProps) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      disabled={pending}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center gap-2 h-10 px-3.5 rounded-full',
        'border border-cream-300 bg-white text-sm font-medium text-ink-700',
        'hover:border-berry-300 hover:bg-cream-50 transition-colors',
        'disabled:opacity-60 disabled:cursor-wait',
        className
      )}
    >
      <RefreshCw className={cn('h-4 w-4', pending && 'animate-spin')} />
      <span className="hidden sm:inline">
        {pending ? 'Actualisation…' : label}
      </span>
    </button>
  )
}