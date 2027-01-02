// src/components/categories/category-products-section.tsx
'use client'

import { useMemo, useState } from 'react'
import { PackageOpen } from 'lucide-react'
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

export type CategoryProductCard = ProductCardData & {
  created_at?: string
}

interface Props {
  products: CategoryProductCard[]
  gridClassName?: string
}

export function CategoryProductsSection({ products, gridClassName }: Props) {
  const [promoOnly, setPromoOnly] = useState(false)
  const [sort, setSort] = useState<ProductSortKey>('relevance')

  const promoCount = useMemo(() => countPromos(products), [products])

  const visible = useMemo(() => {
    const filtered = filterByPromo(products, promoOnly)
    return sortProducts(filtered, sort)
  }, [products, promoOnly, sort])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-lg sm:text-xl font-semibold text-ink-900">
            Découvrez les créations
          </h2>
          <p className="text-xs sm:text-sm text-ink-500 mt-1">
            {visible.length} produit{visible.length > 1 ? 's' : ''}
            {promoOnly ? ' en promo' : ''}
            {!promoOnly && promoCount > 0 ? ` · ${promoCount} en promo` : ''}
          </p>
        </div>

        <ProductGridToolbar
          promoCount={promoCount}
          totalCount={products.length}
          promoOnly={promoOnly}
          onPromoOnlyChange={setPromoOnly}
          sort={sort}
          onSortChange={setSort}
          availableSorts={[
            'relevance',
            'discount',
            'price_asc',
            'price_desc',
            'newest',
          ]}
        />
      </div>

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
        <div className="rounded-2xl border border-dashed border-cream-300 bg-cream-50 px-6 py-12 text-center">
          <PackageOpen className="mx-auto h-10 w-10 text-ink-300 mb-3" />
          <p className="font-medium text-ink-900">
            Aucun produit en promo dans cette catégorie pour le moment.
          </p>
          <p className="text-sm text-ink-500 mt-1">
            Désactivez le filtre « En promo » pour voir toutes les créations.
          </p>
          <button
            type="button"
            onClick={() => {
              setPromoOnly(false)
              setSort('relevance')
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3 py-1.5 text-sm font-medium text-berry-600 hover:bg-berry-50"
          >
            Voir tous les produits
          </button>
        </div>
      )}
    </div>
  )
}