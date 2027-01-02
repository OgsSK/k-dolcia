// src/components/stores/store-products-section.tsx
'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, PackageOpen, Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  ProductCard,
  type ProductCardData,
} from '@/components/products/product-card'
import { ProductGridToolbar } from '@/components/products/product-grid-toolbar'
import {
  countPromos,
  filterByPromo,
  sortProducts,
  type ProductSortKey,
} from '@/lib/promotions/filters'
import { cn } from '@/lib/utils'

interface Props {
  products: ProductCardData[]
  storeSlug: string
}

export function StoreProductsSection({ products }: Props) {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [promoOnly, setPromoOnly] = useState(false)
  const [sort, setSort] = useState<ProductSortKey>('relevance')
  const [availableOnly, setAvailableOnly] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim().toLowerCase()), 200)
    return () => clearTimeout(t)
  }, [query])

  const scoped = useMemo(() => {
    let arr = products
    if (availableOnly) {
      arr = arr.filter(
        (p) =>
          p.availability !== 'unavailable' && p.availability !== 'sold_out'
      )
    }
    if (debounced) {
      arr = arr.filter((p) => p.name.toLowerCase().includes(debounced))
    }
    return arr
  }, [products, debounced, availableOnly])

  const promoCount = useMemo(() => countPromos(scoped), [scoped])

  const visible = useMemo(() => {
    const filtered = filterByPromo(scoped, promoOnly)
    return sortProducts(filtered, sort)
  }, [scoped, promoOnly, sort])

  const hasActiveFilters = promoOnly || !!query.trim() || availableOnly

  function reset() {
    setQuery('')
    setPromoOnly(false)
    setSort('relevance')
    setAvailableOnly(false)
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold text-ink-900">
          Nos produits ({products.length})
        </h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={reset}
            className="text-xs text-berry-600 hover:underline"
          >
            Réinitialiser les filtres
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit…"
            className="pl-9 h-10"
            aria-label="Rechercher un produit dans cette boutique"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-cream-100"
            >
              <X className="h-3.5 w-3.5 text-ink-400" />
            </button>
          )}
        </div>

        <ProductGridToolbar
          promoCount={promoCount}
          totalCount={scoped.length}
          promoOnly={promoOnly}
          onPromoOnlyChange={setPromoOnly}
          sort={sort}
          onSortChange={setSort}
          availableSorts={['relevance', 'discount', 'price_asc', 'price_desc']}
        />

        <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-ink-700 cursor-pointer select-none whitespace-nowrap">
          <span
            className={cn(
              'inline-flex h-4 w-4 items-center justify-center rounded border',
              availableOnly
                ? 'border-berry-600 bg-berry-600 text-white'
                : 'border-cream-400 bg-white'
            )}
          >
            {availableOnly && <Check className="h-3 w-3" />}
          </span>
          <input
            type="checkbox"
            className="sr-only"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
          />
          Disponibles uniquement
        </label>
      </div>

      {visible.length > 0 ? (
        <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-cream-300 bg-cream-50 py-12 px-6 text-center">
          <PackageOpen className="mx-auto h-10 w-10 text-ink-300 mb-3" />
          <p className="text-ink-900 font-medium">
            {promoOnly
              ? 'Aucun produit en promo dans cette boutique.'
              : 'Aucun produit ne correspond à votre recherche.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={reset}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3 py-1.5 text-sm font-medium text-berry-600 hover:bg-berry-50"
            >
              <X className="h-3.5 w-3.5" />
              Réinitialiser les filtres
            </button>
          )}
        </div>
      )}
    </section>
  )
}