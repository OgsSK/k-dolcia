// src/components/products/nouveautes-filtered.tsx
'use client'

import { useEffect, useMemo, useState } from 'react'
import { Search, X, PackageOpen, ArrowUpDown } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { ProductCard } from '@/components/products/product-card'
import { ProductGridToolbar } from './product-grid-toolbar'
import {
  filterByPromo,
  sortProducts,
  countPromos,
  SORT_LABELS,
  type ProductSortKey,
} from '@/lib/promotions/filters'
import { cn } from '@/lib/utils'

export type FilteredProduct = {
  id: string
  slug: string
  name: string
  base_price: number
  availability: string
  primary_image_url: string | null
  store_name?: string
  store_slug?: string
  average_rating: number
  total_reviews: number
  category_id: string | null
  category_slug: string | null
  created_at: string
  promo: { final_price: number; discount_label: string } | null
}

export interface FilterCategory {
  id: string
  name: string
  slug: string
}

interface Props {
  products: FilteredProduct[]
  categories?: FilterCategory[]
  gridClassName?: string
  /**
   * 'home'    : pas de recherche, pas de chips catégories, pas de chip promo.
   *             Uniquement un tri discret (ou rien).
   * 'catalog' : toolbar complète (recherche + catégories + promo + tri).
   */
  variant?: 'home' | 'catalog'
  initialPromoOnly?: boolean
  initialSort?: ProductSortKey
  onFiltersChange?: (state: {
    promoOnly: boolean
    sort: ProductSortKey
    categoryId: string | null
    query: string
  }) => void
}

export function NouveautesFiltered({
  products,
  categories = [],
  gridClassName,
  variant = 'catalog',
  initialPromoOnly = false,
  initialSort = 'relevance',
  onFiltersChange,
}: Props) {
  const isHome = variant === 'home'

  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [promoOnly, setPromoOnly] = useState(
    isHome ? false : initialPromoOnly
  )
  const [sort, setSort] = useState<ProductSortKey>(
    isHome ? initialSort : initialSort
  )

  useEffect(() => {
    if (isHome) return
    const t = setTimeout(() => setDebounced(query.trim().toLowerCase()), 200)
    return () => clearTimeout(t)
  }, [query, isHome])

  useEffect(() => {
    onFiltersChange?.({ promoOnly, sort, categoryId, query })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promoOnly, sort, categoryId, query])

  const scoped = useMemo(() => {
    let arr = products
    if (!isHome) {
      if (categoryId) arr = arr.filter((p) => p.category_id === categoryId)
      if (debounced) {
        const q = debounced
        arr = arr.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.store_name ?? '').toLowerCase().includes(q)
        )
      }
    }
    return arr
  }, [products, categoryId, debounced, isHome])

  const promoCount = useMemo(() => countPromos(scoped), [scoped])

  const visible = useMemo(() => {
    const filtered = isHome ? scoped : filterByPromo(scoped, promoOnly)
    return sortProducts(filtered, sort)
  }, [scoped, promoOnly, sort, isHome])

  const hasActiveFilters =
    !isHome && (promoOnly || !!categoryId || !!query.trim())

  function reset() {
    setQuery('')
    setCategoryId(null)
    setPromoOnly(false)
    setSort('relevance')
  }

  return (
    <div className="space-y-4">
      {/* === MODE HOME : tri discret uniquement === */}
      {isHome ? (
        <div className="flex items-center justify-end">
          <div className="relative inline-flex items-center">
            <ArrowUpDown
              className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-400"
              aria-hidden="true"
            />
            <label htmlFor="home-sort" className="sr-only">
              Trier les nouveautés
            </label>
            <select
              id="home-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as ProductSortKey)}
              className="h-9 rounded-lg border border-cream-300 bg-white pl-8 pr-7 text-xs sm:text-sm text-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-berry-400 cursor-pointer"
            >
              <option value="relevance">{SORT_LABELS.relevance}</option>
              <option value="newest">{SORT_LABELS.newest}</option>
              <option value="price_asc">{SORT_LABELS.price_asc}</option>
              <option value="price_desc">{SORT_LABELS.price_desc}</option>
              <option value="discount">{SORT_LABELS.discount}</option>
            </select>
          </div>
        </div>
      ) : (
        /* === MODE CATALOGUE : toolbar complète === */
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher un produit ou une boutique…"
                className="pl-9 h-10"
                aria-label="Rechercher un produit"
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
            />
          </div>

          {(categories.length > 0 || hasActiveFilters) && (
            <div
              className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
              role="group"
              aria-label="Filtrer par catégorie"
            >
              {categories.length > 0 && (
                <>
                  <CategoryChip
                    active={categoryId === null}
                    onClick={() => setCategoryId(null)}
                  >
                    Toutes
                  </CategoryChip>
                  {categories.map((c) => (
                    <CategoryChip
                      key={c.id}
                      active={categoryId === c.id}
                      onClick={() => setCategoryId(c.id)}
                    >
                      {c.name}
                    </CategoryChip>
                  ))}
                </>
              )}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={reset}
                  className="ml-auto shrink-0 text-xs text-berry-600 hover:underline"
                >
                  Réinitialiser
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {visible.length > 0 ? (
        <div
          className={cn(
            'grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
            gridClassName
          )}
        >
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-cream-300 bg-cream-50 py-12 px-6 text-center">
          <PackageOpen className="mx-auto h-10 w-10 text-ink-300 mb-3" />
          <p className="text-ink-900 font-medium">
            {promoOnly
              ? 'Aucun produit en promo ne correspond à votre recherche.'
              : 'Aucun produit ne correspond à votre recherche.'}
          </p>
          {!isHome && hasActiveFilters && (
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
    </div>
  )
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
        active
          ? 'border-berry-600 bg-berry-600 text-white'
          : 'border-cream-300 bg-white text-ink-700 hover:border-berry-300 hover:bg-berry-50'
      )}
    >
      {children}
    </button>
  )
}