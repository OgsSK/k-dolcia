// src/components/products/add-to-cart-button.tsx

'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ShoppingBag,
  Check,
  Loader2,
  AlertCircle,
  Store as StoreIcon,
  Power,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { addToCartAction } from '@/actions/cart'

interface AddToCartButtonProps {
  productId: string
  availability: string
  productSlug: string
  isOwner?: boolean
  storeIsOpen?: boolean
  storeIsActive?: boolean
  storeSlug?: string
  selectedOptions?: { group_id: string; option_id: string }[]
  optionsValid?: boolean
  optionsHint?: string
}

export function AddToCartButton({
  productId,
  availability,
  productSlug,
  isOwner = false,
  storeIsOpen = true,
  storeIsActive = true,
  storeSlug,
  selectedOptions,
  optionsValid = true,
  optionsHint,
}: AddToCartButtonProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [quantity, setQuantity] = useState(1)
  const [state, setState] = useState<
    { type: 'success' | 'error' | 'not_auth'; msg: string } | null
  >(null)

  const unavailable =
    availability !== 'available' && availability !== 'on_reservation'

  if (isOwner) {
    return (
      <div className="rounded-lg border border-berry-200 bg-berry-50 p-3 text-sm text-berry-800 flex items-start gap-2">
        <StoreIcon className="h-4 w-4 mt-0.5 shrink-0" />
        <span>
          Vous êtes le propriétaire de cette boutique — vous ne pouvez pas
          commander ici.
        </span>
      </div>
    )
  }

  if (!storeIsActive) {
    return (
      <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800 flex items-start gap-2">
        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
        <span>Cette boutique n&apos;est pas disponible pour le moment.</span>
      </div>
    )
  }

  if (!storeIsOpen) {
    return (
      <div className="space-y-2">
        <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800 flex items-start gap-2">
          <Power className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            Cette boutique est actuellement fermée et ne prend pas de
            commandes.
          </span>
        </div>
        {storeSlug && (
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link href={`/boutiques/${storeSlug}`}>Voir la boutique</Link>
          </Button>
        )}
      </div>
    )
  }

  function handleAdd() {
    setState(null)
    startTransition(async () => {
      const res = await addToCartAction(productId, quantity, selectedOptions)
      if (res && 'error' in res) {
        if (res.code === 'not_authenticated') {
          setState({
            type: 'not_auth',
            msg: 'Connectez-vous pour ajouter au panier',
          })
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
        <label htmlFor="qty" className="text-sm text-ink-500">
          Quantité
        </label>
        <div className="flex items-center border border-ink-200 rounded-lg">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="w-9 h-9 text-ink-900 hover:bg-cream-200"
          >
            −
          </button>
          <input
            id="qty"
            type="number"
            min={1}
            value={quantity}
            onChange={(e) =>
              setQuantity(Math.max(1, Number(e.target.value) || 1))
            }
            className="w-12 text-center border-0 focus:outline-none text-sm"
          />
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            className="w-9 h-9 text-ink-900 hover:bg-cream-200"
          >
            +
          </button>
        </div>
      </div>

      {!optionsValid && optionsHint && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{optionsHint}</span>
        </div>
      )}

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
        disabled={isPending || !optionsValid}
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