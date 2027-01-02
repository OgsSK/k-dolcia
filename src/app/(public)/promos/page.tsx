// src/app/(public)/promos/page.tsx

import { Suspense } from 'react'
import Link from 'next/link'
import { cacheLife, cacheTag } from 'next/cache'
import { ArrowLeft, Tag } from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import {
  getAllActiveAutoPromos,
  computeEffectivePrice,
} from '@/lib/promotions/auto'
import {
  ProductCard,
  type ProductCardData,
} from '@/components/products/product-card'
import { SectionHeader } from '@/components/ui/section-header'
import { Skeleton } from '@/components/ui/skeleton'
import { PromosFilters } from './promos-filters'
import { PromosPagination } from './promos-pagination'

export const instant = false

export const metadata = {
  title: 'Toutes les promos | K’Dolcia',
  description: 'Découvrez toutes les meilleures réductions en cours',
}

const PAGE_SIZE = 24
const SORT_VALUES = ['discount', 'recent', 'price_asc', 'price_desc'] as const
type SortOption = (typeof SORT_VALUES)[number]

type PromoProduct = ProductCardData & {
  _discount_pct: number
  _created_at: string
  _final_price: number
  _category_slug: string | null
  _category_name: string | null
}

type PromoSearchParams = {
  category?: string
  store?: string
  sort?: string
  page?: string
}

// ===== Data (cached) =====

async function getAllPromoProducts(): Promise<PromoProduct[]> {
  'use cache'
  cacheLife('minutes')
  cacheTag('promos')

  const promosByStore = await getAllActiveAutoPromos()
  if (promosByStore.size === 0) return []

  const storeIds = Array.from(promosByStore.keys())
  const supabase = createPublicClient()

  const { data: products, error } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, base_price, availability, store_id, created_at,
      product_categories ( name, slug ),
      product_images ( url, is_primary, display_order ),
      stores ( name, slug )
    `
    )
    .in('store_id', storeIds)
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .order('created_at', { ascending: false })
    .limit(500)

  if (error) {
    console.error('[promos] products error:', error.message)
    return []
  }
  if (!products || products.length === 0) return []

  const enriched = (products as any[])
    .map((p): PromoProduct | null => {
      const promos = promosByStore.get(p.store_id) ?? []
      const basePrice = Number(p.base_price)
      const effective = computeEffectivePrice(p.id, basePrice, promos)
      if (!effective.applied_promo || effective.discount <= 0) return null

      const discountPct =
        basePrice > 0 ? (effective.discount / basePrice) * 100 : 0

      const imgs = p.product_images ?? []
      const primary =
        imgs.find((i: any) => i.is_primary)?.url ??
        [...imgs].sort((a: any, b: any) => a.display_order - b.display_order)[0]
          ?.url ??
        null

      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        base_price: basePrice,
        availability: p.availability,
        primary_image_url: primary,
        store_name: p.stores?.name,
        store_slug: p.stores?.slug,
        promo: {
          final_price: effective.final,
          discount_label: effective.applied_promo.label,
        },
        _discount_pct: discountPct,
        _created_at: p.created_at,
        _final_price: effective.final,
        _category_slug: p.product_categories?.slug ?? null,
        _category_name: p.product_categories?.name ?? null,
      }
    })
    .filter((x): x is PromoProduct => x !== null)

  enriched.sort((a, b) => b._discount_pct - a._discount_pct)
  return enriched
}

async function getFilterOptions(): Promise<{
  categories: { slug: string; name: string }[]
  stores: { slug: string; name: string }[]
}> {
  const all = await getAllPromoProducts()
  const categoriesMap = new Map<string, string>()
  const storesMap = new Map<string, string>()

  for (const p of all) {
    if (p._category_slug && p._category_name) {
      categoriesMap.set(p._category_slug, p._category_name)
    }
    if (p.store_slug && p.store_name) {
      storesMap.set(p.store_slug, p.store_name)
    }
  }

  return {
    categories: Array.from(categoriesMap, ([slug, name]) => ({ slug, name })).sort(
      (a, b) => a.name.localeCompare(b.name)
    ),
    stores: Array.from(storesMap, ([slug, name]) => ({ slug, name })).sort(
      (a, b) => a.name.localeCompare(b.name)
    ),
  }
}

// ===== Helpers =====

function resolveSort(value?: string): SortOption {
  return SORT_VALUES.includes(value as SortOption)
    ? (value as SortOption)
    : 'discount'
}

function sortProducts(list: PromoProduct[], sort: SortOption): PromoProduct[] {
  const copy = [...list]
  switch (sort) {
    case 'discount':
      return copy.sort((a, b) => b._discount_pct - a._discount_pct)
    case 'recent':
      return copy.sort(
        (a, b) =>
          new Date(b._created_at).getTime() - new Date(a._created_at).getTime()
      )
    case 'price_asc':
      return copy.sort((a, b) => a._final_price - b._final_price)
    case 'price_desc':
      return copy.sort((a, b) => b._final_price - a._final_price)
  }
}

// ===== Server sections =====

async function FiltersBar({ searchParams }: { searchParams: PromoSearchParams }) {
  const { categories, stores } = await getFilterOptions()
  const sort = resolveSort(searchParams.sort)
  const hasFilters =
    !!searchParams.category ||
    !!searchParams.store ||
    (searchParams.sort && searchParams.sort !== 'discount')

  return (
    <PromosFilters
      categories={categories}
      stores={stores}
      sort={sort}
      hasFilters={hasFilters}
    />
  )
}

function FiltersSkeleton() {
  return (
    <div className="mb-4 sm:mb-6">
      {/* Mobile : 1 gros bouton */}
      <Skeleton className="sm:hidden h-11 w-full rounded-lg" />
      {/* Desktop : 3 selects */}
      <div className="hidden sm:flex sm:flex-wrap sm:gap-3">
        <Skeleton className="h-9 w-44 rounded-lg" />
        <Skeleton className="h-9 w-44 rounded-lg" />
        <Skeleton className="h-9 w-44 rounded-lg" />
      </div>
    </div>
  )
}

async function PromosContent({
  searchParams,
}: {
  searchParams: PromoSearchParams
}) {
  const all = await getAllPromoProducts()

  if (all.length === 0) {
    return (
      <div className="text-center py-12 sm:py-16">
        <div className="mx-auto h-14 w-14 rounded-full bg-cream-100 flex items-center justify-center mb-4">
          <Tag className="h-6 w-6 text-ink-400" strokeWidth={1.75} />
        </div>
        <p className="text-ink-700 font-medium">
          Aucune promotion en cours pour le moment.
        </p>
        <p className="text-sm text-ink-500 mt-1">
          Reviens bientôt pour découvrir les prochaines offres.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 text-sm text-berry-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à l’accueil
        </Link>
      </div>
    )
  }

  // Filtrage
  let filtered = all
  if (searchParams.category) {
    filtered = filtered.filter(
      (p) => p._category_slug === searchParams.category
    )
  }
  if (searchParams.store) {
    filtered = filtered.filter((p) => p.store_slug === searchParams.store)
  }

  // Tri
  filtered = sortProducts(filtered, resolveSort(searchParams.sort))

  // Pagination
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Math.min(
    Math.max(1, Number(searchParams.page) || 1),
    totalPages
  )
  const start = (page - 1) * PAGE_SIZE
  const paged = filtered.slice(start, start + PAGE_SIZE)

  if (total === 0) {
    return (
      <div className="text-center py-12 sm:py-16">
        <p className="text-ink-700 font-medium">
          Aucun produit ne correspond à tes filtres.
        </p>
        <Link
          href="/promos"
          className="mt-4 inline-block text-sm text-berry-600 hover:underline"
        >
          Réinitialiser les filtres
        </Link>
      </div>
    )
  }

  return (
    <>
      <p className="text-sm text-ink-600 mb-4 sm:mb-6">
        <span className="font-semibold text-berry-600">{total}</span> produit
        {total > 1 ? 's' : ''} en promotion
        {totalPages > 1 && (
          <span className="text-ink-500">
            {' '}
            · page {page} / {totalPages}
          </span>
        )}
      </p>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {paged.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>

      {totalPages > 1 && (
        <PromosPagination page={page} totalPages={totalPages} />
      )}
    </>
  )
}

function PromosContentSkeleton() {
  return (
    <>
      <Skeleton className="h-4 w-32 mb-4 sm:mb-6" />
      <div className="grid gap-3 sm:gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-cream-300 bg-white overflow-hidden"
          >
            <Skeleton className="aspect-square" />
            <div className="p-3 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-6 w-24 mt-3" />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

// ===== Page =====

export default async function PromosPage({
  searchParams,
}: {
  searchParams: Promise<PromoSearchParams>
}) {
  const params = await searchParams

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-ink-600 hover:text-berry-600 mb-4 sm:mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à l’accueil
      </Link>

      <SectionHeader
        title="Toutes les promos"
        subtitle="Les meilleures réductions en cours"
      />

      <Suspense fallback={<FiltersSkeleton />}>
        <FiltersBar searchParams={params} />
      </Suspense>

      <Suspense fallback={<PromosContentSkeleton />}>
        <PromosContent searchParams={params} />
      </Suspense>
    </div>
  )
}