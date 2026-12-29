'use client'

import Link from 'next/link'
import { ShoppingBag } from 'lucide-react'

interface CartIconProps {
  count?: number
}

export function CartIcon({ count = 0 }: CartIconProps) {
  return (
    <Link
      href="/panier"
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-900 hover:bg-cream-200 transition-colors"
      aria-label={`Panier${count > 0 ? ` (${count} article${count > 1 ? 's' : ''})` : ''}`}
    >
      <ShoppingBag className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-berry-600 px-1 text-[10px] font-bold text-white tabular-nums">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}