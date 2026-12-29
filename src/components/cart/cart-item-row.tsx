'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Trash2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  updateCartItemQuantityAction,
  removeCartItemAction,
} from '@/actions/cart'

interface CartItemRowProps {
  item: {
    id: string
    quantity: number
    unit_price: number
    product: {
      id: string
      slug: string
      name: string
      availability: string
      image_url: string | null
    }
  }
}

export function CartItemRow({ item }: CartItemRowProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [quantity, setQuantity] = useState(item.quantity)

  const unavailable =
    item.product.availability === 'unavailable' ||
    item.product.availability === 'sold_out'

  function updateQty(newQty: number) {
    if (newQty < 1) return
    setQuantity(newQty)
    startTransition(async () => {
      await updateCartItemQuantityAction(item.id, newQty)
      router.refresh()
    })
  }

  function remove() {
    startTransition(async () => {
      await removeCartItemAction(item.id)
      router.refresh()
    })
  }

  return (
    <div className="flex gap-3 rounded-xl border border-chocolate-100 bg-white p-3">
      <Link
        href={`/produits/${item.product.slug}`}
        className="w-20 h-20 rounded-lg bg-cream-100 shrink-0 overflow-hidden"
      >
        {item.product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.product.image_url}
            alt={item.product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-2xl">🍰</div>
        )}
      </Link>

      <div className="flex-1 min-w-0">
        <Link
          href={`/produits/${item.product.slug}`}
          className="font-medium text-chocolate-900 hover:underline line-clamp-2"
        >
          {item.product.name}
        </Link>
        {unavailable && (
          <p className="text-xs text-red-600 mt-1">Produit indisponible</p>
        )}
        <p className="text-sm text-gray-600 mt-1">
          {item.unit_price.toLocaleString('fr-FR')} FCFA
        </p>

        <div className="flex items-center justify-between mt-2 gap-2">
          <div className="flex items-center border border-chocolate-200 rounded-lg">
            <button
              type="button"
              onClick={() => updateQty(quantity - 1)}
              disabled={isPending || quantity <= 1}
              className="w-8 h-8 text-chocolate-900 hover:bg-chocolate-50 disabled:opacity-50"
            >
              −
            </button>
            <span className="w-8 text-center text-sm">
              {isPending ? <Loader2 className="h-3 w-3 animate-spin inline" /> : quantity}
            </span>
            <button
              type="button"
              onClick={() => updateQty(quantity + 1)}
              disabled={isPending || quantity >= 99}
              className="w-8 h-8 text-chocolate-900 hover:bg-chocolate-50 disabled:opacity-50"
            >
              +
            </button>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={remove}
            disabled={isPending}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="text-right shrink-0">
        <p className="font-bold text-chocolate-900">
          {(item.unit_price * quantity).toLocaleString('fr-FR')} FCFA
        </p>
      </div>
    </div>
  )
}