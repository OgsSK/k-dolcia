'use client'

import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StarRatingProps {
  value: number
  onChange?: (value: number) => void
  size?: 'sm' | 'md' | 'lg'
  readOnly?: boolean
}

const SIZES = { sm: 'h-3.5 w-3.5', md: 'h-5 w-5', lg: 'h-7 w-7' }

export function StarRating({
  value,
  onChange,
  size = 'md',
  readOnly = false,
}: StarRatingProps) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Note ${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={readOnly}
          onClick={() => onChange?.(n)}
          className={cn(
            'transition-colors',
            readOnly ? 'cursor-default' : 'hover:scale-110 cursor-pointer'
          )}
          aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
        >
          <Star
            className={cn(
              SIZES[size],
              n <= value
                ? 'fill-honey-400 text-honey-400'
                : 'text-ink-300'
            )}
          />
        </button>
      ))}
    </div>
  )
}