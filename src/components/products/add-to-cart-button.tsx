'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ShoppingBag, Check, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { addToCartAction } from '@/actions/cart'

interface AddToCartButtonProps {
  productId: string
  availability: string
  productSlug: string
}

export function AddToCartButton({
  productId,
  availability,
  productSlug,
}: AddToCartButtonProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [quantity, setQuantity] = useState(1)
  const [state, setState] = useState<
    { type: 'success' | 'error' | 'not_auth'; msg: string } | null
  >(null)

  const unavailable =
    availability !== 'available' && availability !== 'on_reservation'

  function handleAdd() {
    setState(null)
    startTransition(async () => {
      const res = await addToCartAction(productId, quantity)
      if (res && 'error' in res) {
        if (res.code === 'not_authenticated') {
          setState({ type: 'not_auth', msg: 'Connectez-vous pour ajouter au panier' })
        } else {
          setState({ type: 'error', msg: res.error })
        }
      } else if (res && 'success' in res) {
        setState({ type: 'success', msg: 'Ajouté au panier !' })
        router.refresh()
        setTimeout(() => setState(null), 2500)
      }
    })
  }

  if (unavailable) {
    return (
      <Button disabled size="lg" className="w-full">
        Indisponible
      </Button>
    )
  }

  if (state?.type === 'not_auth') {
    return (
      <div className="space-y-2">
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.msg}</span>
        </div>
        <Button asChild size="lg" className="w-full">
          <Link href={`/connexion?redirect=/produits/${productSlug}`}>
            Se connecter
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <label htmlFor="qty" className="text-sm text-gray-600">Quantité</label>
        <div className="flex items-center border border-chocolate-200 rounded-lg">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="w-9 h-9 text-chocolate-900 hover:bg-chocolate-50"
          >
            −
          </button>
          <input
            id="qty"
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
            className="w-12 text-center border-0 focus:outline-none text-sm"
          />
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            className="w-9 h-9 text-chocolate-900 hover:bg-chocolate-50"
          >
            +
          </button>
        </div>
      </div>

      {state?.type === 'error' && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {state.msg}
          <Link href="/panier" className="block mt-2 font-medium underline">
            Voir mon panier
          </Link>
        </div>
      )}

      <Button
        size="lg"
        className="w-full"
        onClick={handleAdd}
        disabled={isPending}
        variant={state?.type === 'success' ? 'secondary' : 'primary'}
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Ajout...
          </>
        ) : state?.type === 'success' ? (
          <>
            <Check className="h-4 w-4" /> Ajouté au panier
          </>
        ) : (
          <>
            <ShoppingBag className="h-4 w-4" /> Ajouter au panier
          </>
        )}
      </Button>
    </div>
  )
}