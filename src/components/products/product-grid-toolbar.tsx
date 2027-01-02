// src/components/products/product-grid-toolbar.tsx
'use client'

import { useId, type ChangeEvent } from 'react'
import { ArrowUpDown, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SORT_LABELS, type ProductSortKey } from '@/lib/promotions/filters'

interface Props {
  promoCount: number
  totalCount: number
  promoOnly: boolean
  onPromoOnlyChange: (next: boolean) => void
  sort: ProductSortKey
  onSortChange: (next: ProductSortKey) => void
  availableSorts?: ProductSortKey[]
  /** Masquer le select de tri (ex. sur /recherche où la sidebar gère déjà le tri). */
  hideSort?: boolean
  className?: string
  onAnalytics?: (event: string, payload?: Record<string, unknown>) => void
}

export function ProductGridToolbar({
  promoCount,
  totalCount,
  promoOnly,
  onPromoOnlyChange,
  sort,
  onSortChange,
  availableSorts = ['relevance', 'discount', 'price_asc', 'price_desc', 'newest'],
  hideSort = false,
  className,
  onAnalytics,
}: Props) {
  const selectId = useId()
  const noPromo = promoCount === 0

  function togglePromo() {
    if (noPromo) return
    const next = !promoOnly
    onPromoOnlyChange(next)
    if (next && !hideSort) onSortChange('discount')
    onAnalytics?.('promo_filter_toggle', { enabled: next })
  }

  function handleSort(e: ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as ProductSortKey
    onSortChange(next)
    onAnalytics?.('sort_change', { sort: next })
  }

  return (
    <div
      className={cn('flex flex-wrap items-center gap-2 sm:gap-3', className)}
      role="group"
      aria-label="Filtres et tri des produits"
    >
      <button
        type="button"
        onClick={togglePromo}
        disabled={noPromo}
        aria-pressed={promoOnly}
        aria-label={
          promoOnly
            ? 'Afficher tous les produits'
            : `Afficher uniquement les produits en promo (${promoCount})`
        }
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-honey-400 focus-visible:ring-offset-1',
          noPromo
            ? 'border-cream-200 bg-cream-50 text-ink-300 cursor-not-allowed'
            : promoOnly
            ? 'border-honey-400 bg-honey-100 text-honey-900'
            : 'border-honey-300 bg-white text-honey-800 hover:bg-honey-50'
        )}
        data-promo-count={promoCount}
        data-promo-active={promoOnly ? 'true' : 'false'}
      >
        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
        En promo
        <span
          className={cn(
            'ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
            promoOnly
              ? 'bg-honey-500 text-white'
              : noPromo
              ? 'bg-cream-200 text-ink-400'
              : 'bg-honey-200 text-honey-900'
          )}
        >
          {promoCount}
        </span>
      </button>

      {!hideSort && (
        <div className="relative inline-flex items-center">
          <ArrowUpDown
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-400"
            aria-hidden="true"
          />
          <label htmlFor={selectId} className="sr-only">
            Trier les produits
          </label>
          <select
            id={selectId}
            value={sort}
            onChange={handleSort}
            className={cn(
              'h-9 rounded-lg border border-cream-300 bg-white pl-8 pr-7 text-xs sm:text-sm text-ink-800',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-berry-400',
              'cursor-pointer'
            )}
          >
            {availableSorts.map((s) => (
              <option key={s} value={s}>
                {SORT_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      )}

      {totalCount > 0 && (
        <span className="ml-auto text-xs text-ink-500 tabular-nums">
          {promoOnly ? `${promoCount} / ${totalCount}` : `${totalCount}`} produit
          {totalCount > 1 ? 's' : ''}
        </span>
      )}
    </div>
  )
}