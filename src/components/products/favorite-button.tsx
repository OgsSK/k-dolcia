'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Heart, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  toggleFavoriteProductAction,
  toggleFavoriteStoreAction,
  getFavoriteIdsAction,
} from '@/actions/favorites'

// Cache module-level (partagé entre tous les boutons d'une même session)
const cache = {
  products: new Set<string>(),
  stores: new Set<string>(),
  authenticated: false,
  loaded: false,
  timestamp: 0,
  promise: null as Promise<void> | null,
}

async function ensureLoaded() {
  if (cache.loaded && Date.now() - cache.timestamp < 30000) return
  if (cache.promise) return cache.promise
  cache.promise = (async () => {
    const res = await getFavoriteIdsAction()
    cache.authenticated = res.authenticated
    cache.products = new Set(res.productIds)
    cache.stores = new Set(res.storeIds)
    cache.loaded = true
    cache.timestamp = Date.now()
    cache.promise = null
  })()
  return cache.promise
}

interface FavoriteButtonProps {
  productId?: string
  storeId?: string
  className?: string
  size?: 'sm' | 'md'
}

export function FavoriteButton({
  productId,
  storeId,
  className,
  size = 'md',
}: FavoriteButtonProps) {
  const router = useRouter()
  const [isFav, setIsFav] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let mounted = true
    ensureLoaded().then(() => {
      if (!mounted) return
      if (productId) setIsFav(cache.products.has(productId))
      else if (storeId) setIsFav(cache.stores.has(storeId))
      setLoaded(true)
    })
    return () => {
      mounted = false
    }
  }, [productId, storeId])

  function handleClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (pending) return

    if (!cache.authenticated) {
      router.push('/connexion')
      return
    }

    startTransition(async () => {
      const res = productId
        ? await toggleFavoriteProductAction(productId)
        : await toggleFavoriteStoreAction(storeId!)

      if (!res || 'error' in res) return

      if (productId) {
        if (res.isFavorite) cache.products.add(productId)
        else cache.products.delete(productId)
      } else if (storeId) {
        if (res.isFavorite) cache.stores.add(storeId)
        else cache.stores.delete(storeId)
      }
      setIsFav(res.isFavorite)
      router.refresh()
    })
  }

  if (!loaded) {
    return (
      <div
        className={cn(
          'rounded-full',
          size === 'sm' ? 'h-7 w-7' : 'h-9 w-9',
          className
        )}
      />
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className={cn(
        'flex items-center justify-center rounded-full bg-white/90 backdrop-blur-sm border border-cream-300 shadow-sm hover:bg-white transition-all',
        size === 'sm' ? 'h-7 w-7' : 'h-9 w-9',
        className
      )}
      aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
    >
      {pending ? (
        <Loader2
          className={cn(
            'animate-spin text-ink-500',
            size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'
          )}
        />
      ) : (
        <Heart
          className={cn(
            size === 'sm' ? 'h-3 w-3' : 'h-4 w-4',
            isFav ? 'fill-berry-600 text-berry-600' : 'text-ink-500'
          )}
        />
      )}
    </button>
  )
}