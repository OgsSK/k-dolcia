'use client'

import Link from 'next/link'
import { ShoppingBag } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StickyCartProps {
  itemCount: number
  total: number
  className?: string
}

export function StickyCart({ itemCount, total, className }: StickyCartProps) {
  if (itemCount === 0) return null

  return (
    <Link
      href="/panier"
      className={cn(
        'fixed bottom-20 left-4 right-4 z-30 md:hidden',
        'flex items-center justify-between gap-3',
        'rounded-xl bg-berry-600 px-4 py-3 text-white',
        'shadow-lg transition-transform active:scale-[0.98]',
        className
      )}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
          {itemCount}
        </span>
        <ShoppingBag className="h-4 w-4" />
        <span className="text-sm font-medium">Voir le panier</span>
      </div>
      <span className="font-bold tabular-nums">
        {total.toLocaleString('fr-FR')} F
      </span>
    </Link>
  )
}