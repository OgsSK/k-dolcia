// src/components/search/search-results-toolbar.tsx
'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ProductGridToolbar } from '@/components/products/product-grid-toolbar'
import type { ProductSortKey } from '@/lib/promotions/filters'

interface Props {
  promoCount: number
  totalCount: number
  promoOnly: boolean
  /** Valeur brute du paramètre URL `sort` (ex: 'relevant', 'discount', ...) */
  sort: string
}

function normalizeSort(sort: string): ProductSortKey {
  if (
    sort === 'discount' ||
    sort === 'price_asc' ||
    sort === 'price_desc' ||
    sort === 'newest'
  ) {
    return sort
  }
  return 'relevance'
}

export function SearchResultsToolbar({
  promoCount,
  totalCount,
  promoOnly,
  sort,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function pushParams(next: URLSearchParams) {
    const qs = next.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  function handlePromoOnlyChange(nextPromoOnly: boolean) {
    const params = new URLSearchParams(searchParams.toString())
    if (nextPromoOnly) {
      params.set('promo', '1')
      // UX pro : activer le filtre promo bascule sur le tri « Plus fortes remises »
      params.set('sort', 'discount')
    } else {
      params.delete('promo')
      // Si le tri était discount, on revient au tri par défaut
      if (params.get('sort') === 'discount') {
        params.delete('sort')
      }
    }
    pushParams(params)
  }

  function handleSortChange(nextSort: ProductSortKey) {
    const params = new URLSearchParams(searchParams.toString())
    if (nextSort === 'relevance') {
      params.delete('sort')
    } else {
      params.set('sort', nextSort)
    }
    pushParams(params)
  }

  return (
    <ProductGridToolbar
      promoCount={promoCount}
      totalCount={totalCount}
      promoOnly={promoOnly}
      onPromoOnlyChange={handlePromoOnlyChange}
      sort={normalizeSort(sort)}
      onSortChange={handleSortChange}
      availableSorts={[
        'relevance',
        'discount',
        'price_asc',
        'price_desc',
        'newest',
      ]}
    />
  )
}