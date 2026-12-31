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

export const metadata: Metadata = { title: 'Recherche' }
export const instant = false

function sanitize(s: string): string {
  return s.replace(/[%_\\]/g, '').trim()
}

function mapProduct(p: any): ProductCardData {
  const imgs = p.product_images ?? []
  const primary =
    imgs.find((i: any) => i.is_primary)?.url ??
    [...imgs].sort(
      (a: any, b: any) => a.display_order - b.display_order
    )[0]?.url ??
    null

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    base_price: p.base_price,
    availability: p.availability,
    primary_image_url: primary,
    store_name: p.stores?.name,
    store_slug: p.stores?.slug,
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
  }>
}

export default async function SearchPage({
  searchParams,
}: SearchPageProps) {
  await io()
  const params = await searchParams

  const q = sanitize(params.q ?? '')
  const minPrice = params.min_price ? Number(params.min_price) : undefined
  const maxPrice = params.max_price ? Number(params.max_price) : undefined
  const availability = params.availability
  const mode = params.mode
  const sort = params.sort ?? 'relevant'

  const hasQuery = q.length >= 2

  const activeFilterCount = [
    minPrice !== undefined,
    maxPrice !== undefined,
    availability && availability !== 'all',
    mode && mode !== 'all',
    sort && sort !== 'relevant',
  ].filter(Boolean).length

  // ===== Fetch stores matching query =====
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

  // ===== Fetch products with filters =====
  let products: ProductCardData[] = []
  let totalCount = 0

  if (hasQuery || activeFilterCount > 0) {
    const supabase = createPublicClient()
    const pattern = `%${q}%`

    let query = supabase
      .from('products')
      .select(
        `
        id, slug, name, base_price, availability, created_at,
        product_images ( url, is_primary, display_order ),
        stores!inner ( name, slug, accepts_pickup, accepts_delivery )
      `,
        { count: 'exact' }
      )
      .eq('is_active', true)
      .eq('moderation_status', 'approved')

    if (hasQuery) {
      query = query.or(
        `name.ilike.${pattern},description.ilike.${pattern}`
      )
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

    const { data, count } = await query.limit(48)
    products = (data ?? []).map(mapProduct)
    totalCount = count ?? products.length
  }

  const hasResults = products.length > 0 || stores.length > 0

  // ===== Rendu =====
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-12">
      <SearchRecorder q={hasQuery ? q : undefined} />

      {/* Header */}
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

      {/* Layout : sidebar + results */}
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        {/* Sidebar desktop */}
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <Suspense fallback={null}>
              <SearchFilters />
            </Suspense>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0">
          {/* Toolbar mobile : filtres + active chips */}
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

          {/* Chips actifs */}
          {activeFilterCount > 0 && (
            <div className="mb-6">
              <Suspense fallback={null}>
                <ActiveFilters />
              </Suspense>
            </div>
          )}

          {/* Recherches récentes quand pas de requête */}
          {!hasQuery && activeFilterCount === 0 && (
            <RecentSearches className="mb-8" />
          )}

          {/* Boutiques */}
          {stores.length > 0 && (
            <section className="mb-10">
              <SectionHeader
                title="Boutiques"
                subtitle={`${stores.length} boutique${
                  stores.length > 1 ? 's' : ''
                } correspond${stores.length > 1 ? 'ent' : ''}`}
                size="sm"
              />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stores.map((s) => (
                  <StoreCard key={s.id} store={s} />
                ))}
              </div>
            </section>
          )}

          {/* Produits */}
          {products.length > 0 && (
            <section>
              {stores.length > 0 && (
                <SectionHeader
                  title="Produits"
                  subtitle={`${totalCount} produit${
                    totalCount > 1 ? 's' : ''
                  }`}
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

          {/* Empty state */}
          {!hasResults && hasQuery && (
            <div className="rounded-xl border border-dashed border-cream-300 bg-white p-8 lg:p-12 text-center">
              <Search className="h-10 w-10 text-ink-300 mx-auto mb-3" />
              <p className="font-serif text-lg font-semibold text-ink-900">
                Aucun résultat pour «&nbsp;{q}&nbsp;»
              </p>
              <p className="text-sm text-ink-500 mt-2 max-w-md mx-auto">
                Essayez un autre mot-clé, vérifiez l&apos;orthographe, ou
                parcourez nos catégories.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 justify-center">
                <Button asChild variant="outline" size="sm">
                  <Link href="/categories">Parcourir les catégories</Link>
                </Button>
                {activeFilterCount > 0 && (
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/recherche?q=${encodeURIComponent(q)}`}>
                      Retirer les filtres
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Pas de query et pas de filtres */}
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