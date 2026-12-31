// src/components/cart/cart-item-row.tsx

'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Trash2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  updateCartItemQuantityAction,
  removeCartItemAction,
} from '@/actions/cart'

export interface CartOptionSnapshot {
  group_id: string
  group_name: string
  option_id: string
  option_name: string
  price_delta: number
}

export interface CartItemData {
  id: string
  quantity: number
  unit_price: number
  selected_options: CartOptionSnapshot[] | null
  product: {
    id: string
    slug: string
    name: string
    availability: string
    image_url: string | null
  }
}

interface Props {
  item: CartItemData
}

export function CartItemRow({ item }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function changeQty(next: number) {
    startTransition(async () => {
      const res =
        next < 1
          ? await removeCartItemAction(item.id)
          : await updateCartItemQuantityAction(item.id, next)
      if (!res || !('error' in res)) {
        router.refresh()
      }
    })
  }

  function remove() {
    startTransition(async () => {
      const res = await removeCartItemAction(item.id)
      if (!res || !('error' in res)) {
        router.refresh()
      }
    })
  }

  const options = item.selected_options ?? []

  return (
    <div className="flex items-start gap-3 rounded-lg border border-cream-300 bg-white p-3">
      <div className="relative h-16 w-16 rounded-lg overflow-hidden bg-cream-100 shrink-0">
        {item.product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.product.image_url}
            alt={item.product.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-2xl">
            🍰
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <Link
          href={`/produits/${item.product.slug}`}
          className="text-sm font-semibold text-ink-900 hover:text-berry-600 truncate block"
        >
          {item.product.name}
        </Link>

        {options.length > 0 && (
          <ul className="mt-1 space-y-0.5 text-xs text-ink-500">
            {options.map((o) => (
              <li key={`${o.group_id}:${o.option_id}`}>
                {o.group_name}: {o.option_name}
                {o.price_delta > 0 && (
                  <span className="text-berry-700 font-medium">
                    {' '}
                    (+{o.price_delta.toLocaleString('fr-FR')} F)
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}

        <p className="text-xs text-ink-500 mt-1 tabular-nums">
          {item.unit_price.toLocaleString('fr-FR')} FCFA / unité
        </p>

        <div className="mt-2 flex items-center gap-2">
          <div className="flex items-center border border-ink-200 rounded-lg">
            <button
              type="button"
              onClick={() => changeQty(item.quantity - 1)}
              disabled={isPending}
              className="w-8 h-8 text-ink-900 hover:bg-cream-200 disabled:opacity-50"
            >
              −
            </button>
            <span className="w-8 text-center text-sm tabular-nums">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => changeQty(item.quantity + 1)}
              disabled={isPending}
              className="w-8 h-8 text-ink-900 hover:bg-cream-200 disabled:opacity-50"
            >
              +
            </button>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={remove}
            disabled={isPending}
            className="text-danger-600 hover:bg-danger-50"
            aria-label="Supprimer"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-ink-900 tabular-nums">
          {(item.unit_price * item.quantity).toLocaleString('fr-FR')} FCFA
        </p>
      </div>
    </div>
  )
}