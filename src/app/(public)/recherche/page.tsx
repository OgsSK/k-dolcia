// src/app/(public)/recherche/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { io } from 'next/cache'
import { Search, SlidersHorizontal } from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import { Button } from '@/components/ui/button'
import { SectionHeader } from '@/components/ui/section-header'
import {
  ProductCard,
  type ProductCardData,
} from '@/components/products/product-card'
import {
  StoreCard,
  type StoreCardData,
} from '@/components/stores/store-card'
import { SearchFilters } from '@/components/search/search-filters'
import { ActiveFilters } from '@/components/search/active-filters'
import { SearchFiltersDrawer } from '@/components/search/search-filters-drawer'
import { SearchRecorder } from '@/components/search/search-recorder'
import { RecentSearches } from '@/components/search/recent-searches'
import { SearchResultsToolbar } from '@/components/search/search-results-toolbar'
import {
  countPromos,
  filterByPromo,
  sortProducts,
  type ProductSortKey,
} from '@/lib/promotions/filters'
import {
  getAllActiveAutoPromos,
  computeEffectivePrice,
  type AutoPromo,
} from '@/lib/promotions/auto'

export const metadata: Metadata = { title: 'Recherche' }
export const instant = false

type SearchProductCard = ProductCardData & {
  created_at?: string
}

function sanitize(s: string): string {
  return s.replace(/[%_\\]/g, '').trim()
}

function mapProduct(
  p: any,
  promosByStore: Map<string, AutoPromo[]>
): SearchProductCard {
  const imgs = p.product_images ?? []
  const primary =
    imgs.find((i: any) => i.is_primary)?.url ??
    [...imgs].sort((a: any, b: any) => a.display_order - b.display_order)[0]
      ?.url ??
    null

  const promos = promosByStore.get(p.store_id) ?? []
  const effective = computeEffectivePrice(p.id, p.base_price, promos)
  const promo =
    effective.applied_promo && effective.discount > 0
      ? {
          final_price: effective.final,
          discount_label: effective.applied_promo.label,
        }
      : null

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    base_price: p.base_price,
    availability: p.availability,
    primary_image_url: primary,
    store_name: p.stores?.name,
    store_slug: p.stores?.slug,
    created_at: p.created_at,
    promo,
  }
}

function mapStore(s: any): StoreCardData {
  return {
    id: s.id,
    slug: s.slug,
    name: s.name,
    logo_url: s.logo_url,
    cover_url: s.cover_url,
    city: s.city,
    district: s.district,
    average_rating: s.average_rating ?? 0,
    total_reviews: s.total_reviews ?? 0,
  }
}

interface SearchPageProps {
  searchParams: Promise<{
    q?: string
    min_price?: string
    max_price?: string
    availability?: string
    mode?: string
    sort?: string
    promo?: string
  }>
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  await io()
  const params = await searchParams

  const q = sanitize(params.q ?? '')
  const minPrice = params.min_price ? Number(params.min_price) : undefined
  const maxPrice = params.max_price ? Number(params.max_price) : undefined
  const availability = params.availability
  const mode = params.mode
  const sort = params.sort ?? 'relevant'
  const promoOnly = params.promo === '1'

  const hasQuery = q.length >= 2

  const activeFilterCount = [
    minPrice !== undefined,
    maxPrice !== undefined,
    availability && availability !== 'all',
    mode && mode !== 'all',
    sort && sort !== 'relevant',
    promoOnly,
  ].filter(Boolean).length

  let stores: StoreCardData[] = []
  if (hasQuery) {
    const supabase = createPublicClient()
    const { data } = await supabase
      .from('stores')
      .select(
        'id, slug, name, logo_url, cover_url, city, district, average_rating, total_reviews'
      )
      .eq('is_active', true)
      .eq('moderation_status', 'approved')
      .ilike('name', `%${q}%`)
      .limit(6)
    stores = (data ?? []).map(mapStore)
  }

  let products: SearchProductCard[] = []
  let totalCount = 0
  let promoCount = 0

  if (hasQuery || activeFilterCount > 0) {
    const supabase = createPublicClient()
    const pattern = `%${q}%`

    let query = supabase
      .from('products')
      .select(
        `
        id, slug, name, base_price, availability, created_at, store_id,
        product_images ( url, is_primary, display_order ),
        stores!inner ( name, slug, accepts_pickup, accepts_delivery )
      `,
        { count: 'exact' }
      )
      .eq('is_active', true)
      .eq('moderation_status', 'approved')

    if (hasQuery) {
      query = query.or(`name.ilike.${pattern},description.ilike.${pattern}`)
    }
    if (minPrice !== undefined) query = query.gte('base_price', minPrice)
    if (maxPrice !== undefined) query = query.lte('base_price', maxPrice)
    if (availability === 'available' || availability === 'on_reservation') {
      query = query.eq('availability', availability)
    }
    if (mode === 'pickup') {
      query = query.eq('stores.accepts_pickup', true)
    } else if (mode === 'delivery') {
      query = query.eq('stores.accepts_delivery', true)
    }

    // Ordre SQL de base (sert de fallback pour 'relevant' et pour limiter le volume)
    switch (sort) {
      case 'newest':
        query = query.order('created_at', { ascending: false })
        break
      case 'price_asc':
        query = query.order('base_price', { ascending: true })
        break
      case 'price_desc':
        query = query.order('base_price', { ascending: false })
        break
      default:
        query = query.order('created_at', { ascending: false })
    }

    // Si filtre promo ou tri par remise, on élargit la récupération
    // (la promo n'est pas une colonne SQL products → enrichissement JS obligatoire)
    const fetchLimit = promoOnly || sort === 'discount' ? 200 : 48
    const { data, count } = await query.limit(fetchLimit)

    // 🔥 Promos auto — 1 seule requête
    const promosByStore = await getAllActiveAutoPromos()

    const enriched = (data ?? []).map((p) => mapProduct(p, promosByStore))
    promoCount = countPromos(enriched)

    let filtered = promoOnly ? filterByPromo(enriched, true) : enriched

    // Tri JS après enrichissement promo pour être exact
    if (
      sort === 'discount' ||
      sort === 'price_asc' ||
      sort === 'price_desc' ||
      sort === 'newest'
    ) {
      filtered = sortProducts(filtered, sort as ProductSortKey)
    }

    products = filtered.slice(0, 48)
    totalCount = promoOnly ? filtered.length : count ?? enriched.length
  }

  const hasResults = products.length > 0 || stores.length > 0
  const showToolbar = hasQuery || activeFilterCount > 0

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-12">
      <SearchRecorder q={hasQuery ? q : undefined} />

      <div className="mb-6 lg:mb-8">
        {hasQuery ? (
          <>
            <h1 className="font-serif text-xl sm:text-2xl lg:text-3xl font-semibold text-ink-900">
              Résultats pour «&nbsp;{q}&nbsp;»
            </h1>
            <p className="text-sm text-ink-500 mt-2">
              {products.length > 0 ? (
                <>
                  <span className="font-medium text-ink-700 tabular-nums">
                    {totalCount}
                  </span>{' '}
                  produit{totalCount > 1 ? 's' : ''}
                </>
              ) : (
                'Aucun produit trouvé'
              )}
              {stores.length > 0 && (
                <>
                  {' · '}
                  <span className="font-medium text-ink-700 tabular-nums">
                    {stores.length}
                  </span>{' '}
                  boutique{stores.length > 1 ? 's' : ''}
                </>
              )}
            </p>
          </>
        ) : (
          <>
            <h1 className="font-serif text-xl sm:text-2xl lg:text-3xl font-semibold text-ink-900">
              Explorer
            </h1>
            <p className="text-sm text-ink-500 mt-2">
              Utilisez la barre de recherche ou les filtres pour affiner
            </p>
          </>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <Suspense fallback={null}>
              <SearchFilters />
            </Suspense>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="lg:hidden mb-4 flex items-center justify-between gap-3">
            <Suspense fallback={null}>
              <SearchFiltersDrawer activeCount={activeFilterCount} />
            </Suspense>
            {products.length > 0 && (
              <span className="text-xs text-ink-500">
                {totalCount} résultat{totalCount > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {activeFilterCount > 0 && (
            <div className="mb-6">
              <Suspense fallback={null}>
                <ActiveFilters />
              </Suspense>
            </div>
          )}

          {!hasQuery && activeFilterCount === 0 && (
            <RecentSearches className="mb-8" />
          )}

          {stores.length > 0 && (
            <section className="mb-10">
              <SectionHeader
                title="Boutiques"
                subtitle={`${stores.length} boutique${stores.length > 1 ? 's' : ''} correspond${stores.length > 1 ? 'ent' : ''}`}
                size="sm"
              />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stores.map((s) => (
                  <StoreCard key={s.id} store={s} />
                ))}
              </div>
            </section>
          )}

          {showToolbar && (
            <div className="mb-5">
              <SearchResultsToolbar
                promoCount={promoCount}
                totalCount={totalCount}
                promoOnly={promoOnly}
                sort={sort}
              />
            </div>
          )}

          {products.length > 0 && (
            <section>
              {stores.length > 0 && (
                <SectionHeader
                  title="Produits"
                  subtitle={`${totalCount} produit${totalCount > 1 ? 's' : ''}${promoOnly ? ' en promo' : promoCount > 0 ? ` · ${promoCount} en promo` : ''}`}
                  size="sm"
                />
              )}
              <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          )}

          {!hasResults && (hasQuery || activeFilterCount > 0) && (
            <div className="rounded-xl border border-dashed border-cream-300 bg-white p-8 lg:p-12 text-center">
              <Search className="h-10 w-10 text-ink-300 mx-auto mb-3" />
              <p className="font-serif text-lg font-semibold text-ink-900">
                {promoOnly && hasQuery
                  ? `Aucun produit en promo pour « ${q} »`
                  : hasQuery
                  ? `Aucun résultat pour « ${q} »`
                  : 'Aucun résultat avec ces filtres'}
              </p>
              <p className="text-sm text-ink-500 mt-2 max-w-md mx-auto">
                {promoOnly
                  ? 'Essayez un autre mot-clé ou retirez le filtre « En promo » pour élargir la recherche.'
                  : 'Essayez un autre mot-clé, vérifiez l’orthographe, ou parcourez nos catégories.'}
              </p>
              <div className="mt-6 flex flex-wrap gap-2 justify-center">
                <Button asChild variant="outline" size="sm">
                  <Link href="/categories">Parcourir les catégories</Link>
                </Button>
                {activeFilterCount > 0 && (
                  <Button variant="ghost" size="sm" asChild>
                    <Link
                      href={
                        hasQuery
                          ? `/recherche?q=${encodeURIComponent(q)}`
                          : '/recherche'
                      }
                    >
                      Retirer les filtres
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          )}

          {!hasQuery && activeFilterCount === 0 && (
            <div className="rounded-xl border border-dashed border-cream-300 bg-white p-8 lg:p-12 text-center">
              <SlidersHorizontal className="h-10 w-10 text-ink-300 mx-auto mb-3" />
              <p className="font-serif text-lg font-semibold text-ink-900">
                Que cherchez-vous&nbsp;?
              </p>
              <p className="text-sm text-ink-500 mt-2 max-w-md mx-auto">
                Saisissez un nom de dessert ou de boutique dans la barre de
                recherche, ou utilisez les filtres à gauche pour explorer le
                catalogue.
              </p>
              <div className="mt-6">
                <Button asChild variant="outline" size="sm">
                  <Link href="/categories">Voir toutes les catégories</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}