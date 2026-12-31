// src/app/(public)/produits/[slug]/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { io } from 'next/cache'
import { Star } from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import { createClient } from '@/lib/supabase/server'
import { ProductView } from '@/components/products/product-view'
import { ReviewsSection, type ReviewsSortKey } from '@/components/reviews/reviews-section'
import { JsonLd } from '@/components/seo/json-ld'
import { productJsonLd, breadcrumbJsonLd } from '@/lib/seo/jsonld'

export const instant = false

const AVIS_PAGE_SIZE = 5
const VALID_SORTS: ReviewsSortKey[] = ['recent', 'highest', 'lowest']

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('products')
    .select(
      `
      name, description, base_price,
      product_images ( url, is_primary, display_order ),
      stores ( name )
    `
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .maybeSingle()

  if (!data) return { title: 'Produit introuvable' }

  const imgs = (data as any).product_images ?? []
  const primary =
    imgs.find((i: any) => i.is_primary)?.url ??
    [...imgs].sort(
      (a: any, b: any) => a.display_order - b.display_order
    )[0]?.url ??
    null

  const title = data.name
  const description =
    data.description?.slice(0, 160) ??
    `Commandez ${data.name} sur K'Dolcia`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: primary
        ? [{ url: primary, width: 1200, height: 1200 }]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: primary ? [primary] : undefined,
    },
  }
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{
    avisPage?: string
    avisSort?: string
    avisRating?: string
  }>
}) {
  await io()
  const { slug } = await params
  const sp = await searchParams

  const supabase = createPublicClient()
  const { data: product } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, description, base_price, availability,
      preparation_minutes, ingredients, allergens,
      product_images ( url, is_primary, display_order ),
      product_categories ( name, slug ),
      stores ( id, seller_id, name, slug, logo_url, city, district, is_open, is_active )
    `
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .maybeSingle()

  if (!product) notFound()

  const store: any = product.stores

  // ✅ Statut réel d'ouverture (store_hours + fermeture manuelle)
  let isStoreOpen = Boolean(store?.is_open)
  let nextOpenAt: string | null = null
  let closedReason: string | null = null

  if (store?.id) {
    const { data: openInfo } = await supabase.rpc('get_store_open_info', {
      p_store_id: store.id,
    })

    const info = openInfo as
      | {
          is_open: boolean
          reason?: string
          next_open_at?: string | null
          closed_until?: string | null
        }
      | null

    if (info) {
      isStoreOpen = Boolean(info.is_open)
      nextOpenAt = info.next_open_at ?? null
      closedReason = info.reason ?? null
    }
  }

  // Options
  const { data: rawGroups } = await supabase
    .from('product_option_groups')
    .select(
      `
      id, name, selection_type, is_required, display_order, image_url,
      product_options ( id, name, price_delta, is_default, is_active, display_order, image_url )
    `
    )
    .eq('product_id', product.id)
    .order('display_order')

  const optionGroups = (rawGroups ?? []).map((g: any) => ({
    id: g.id,
    name: g.name,
    selection_type: g.selection_type as 'single' | 'multiple',
    is_required: !!g.is_required,
    display_order: g.display_order ?? 0,
    image_url: g.image_url ?? null,
    options: (g.product_options ?? [])
      .map((o: any) => ({
        id: o.id,
        name: o.name,
        price_delta: Number(o.price_delta) || 0,
        is_default: !!o.is_default,
        is_active: !!o.is_active,
        display_order: o.display_order ?? 0,
        image_url: o.image_url ?? null,
      }))
      .sort((a: any, b: any) => a.display_order - b.display_order),
  }))

  let isOwner = false
  let currentUserId: string | null = null
  let authSupabase: Awaited<ReturnType<typeof createClient>> | null = null

  try {
    authSupabase = await createClient()
    const {
      data: { user },
    } = await authSupabase.auth.getUser()

    if (user) {
      currentUserId = user.id
      if (store?.seller_id) {
        const { data: seller } = await authSupabase
          .from('seller_profiles')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle()

        if (seller && seller.id === store.seller_id) isOwner = true
      }
    }
  } catch {
    // silencieux
  }

  // Avis
  const parsedPage = sp.avisPage ? parseInt(sp.avisPage, 10) : NaN
  const avisPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1

  const sortKey: ReviewsSortKey = VALID_SORTS.includes(
    sp.avisSort as ReviewsSortKey
  )
    ? (sp.avisSort as ReviewsSortKey)
    : 'recent'

  const parsedRating = sp.avisRating ? parseInt(sp.avisRating, 10) : NaN
  const ratingFilter =
    Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 5
      ? parsedRating
      : null

  const { data: ratingsData } = await supabase
    .from('reviews')
    .select('rating')
    .eq('product_id', product.id)
    .eq('moderation_status', 'approved')

  const ratingCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  let globalTotal = 0
  let ratingSum = 0
  for (const r of ratingsData ?? []) {
    if (r.rating >= 1 && r.rating <= 5) {
      ratingCounts[r.rating] += 1
      ratingSum += r.rating
      globalTotal += 1
    }
  }
  const reviewsAverage = globalTotal > 0 ? ratingSum / globalTotal : 0

  const filteredCount = ratingFilter
    ? ratingCounts[ratingFilter] ?? 0
    : globalTotal

  const totalPages = Math.max(1, Math.ceil(filteredCount / AVIS_PAGE_SIZE))
  const safePage = Math.min(avisPage, totalPages)
  const from = (safePage - 1) * AVIS_PAGE_SIZE
  const to = from + AVIS_PAGE_SIZE - 1

  let q = supabase
    .from('reviews')
    .select(
      'id, order_id, client_id, rating, comment, aspects, seller_reply, seller_replied_at, created_at, is_verified, is_anonymous, author_name'
    )
    .eq('product_id', product.id)
    .eq('moderation_status', 'approved')

  if (ratingFilter) q = q.eq('rating', ratingFilter)

  if (sortKey === 'recent') {
    q = q.order('created_at', { ascending: false })
  } else if (sortKey === 'highest') {
    q = q
      .order('rating', { ascending: false })
      .order('created_at', { ascending: false })
  } else {
    q = q
      .order('rating', { ascending: true })
      .order('created_at', { ascending: false })
  }

  const { data: reviewsPage } = await q.range(from, to)

  let eligibleOrderId: string | null = null
  if (currentUserId && authSupabase && globalTotal === 0) {
    const { data: orders } = await authSupabase
      .from('orders')
      .select('id, order_items!inner(product_id)')
      .eq('client_id', currentUserId)
      .in('status', ['delivered', 'completed'])
      .eq('order_items.product_id', product.id)
      .order('created_at', { ascending: false })
      .limit(1)

    eligibleOrderId = orders?.[0]?.id ?? null
  }

  const category: any = product.product_categories
  const images = (product.product_images ?? []).sort(
    (a: any, b: any) => a.display_order - b.display_order
  )
  const primaryImage =
    images.find((i: any) => i.is_primary)?.url ?? images[0]?.url ?? null

  const productLd = productJsonLd({
    name: product.name,
    description: product.description,
    slug: product.slug,
    base_price: product.base_price,
    image_url: primaryImage,
    availability: product.availability,
    store_name: store?.name,
    average_rating: reviewsAverage,
    total_reviews: globalTotal,
  })

  const breadcrumbsLd = breadcrumbJsonLd([
    { name: 'Accueil', url: '/' },
    ...(category
      ? [{ name: category.name, url: `/categories/${category.slug}` }]
      : []),
    { name: product.name, url: `/produits/${product.slug}` },
  ])

  return (
    <>
      <JsonLd data={productLd} />
      <JsonLd data={breadcrumbsLd} />

      <div className="mx-auto max-w-6xl px-4 py-10 lg:px-8">
        <nav className="mb-6 text-sm text-ink-500">
          <Link href="/" className="hover:text-berry-600">
            Accueil
          </Link>
          {category && (
            <>
              {' / '}
              <Link
                href={`/categories/${category.slug}`}
                className="hover:text-berry-600"
              >
                {category.name}
              </Link>
            </>
          )}
          {' / '}
          <span className="text-ink-900">{product.name}</span>
        </nav>

        {/* ✅ Vue produit avec bascule galerie selon variante */}
        <ProductView
          product={{
            id: product.id,
            slug: product.slug,
            name: product.name,
            description: product.description,
            base_price: product.base_price,
            availability: product.availability,
            preparation_minutes: product.preparation_minutes,
            ingredients: product.ingredients,
            allergens: product.allergens,
          }}
          store={
            store
              ? {
                  id: store.id,
                  name: store.name,
                  slug: store.slug,
                  logo_url: store.logo_url,
                  city: store.city,
                  district: store.district,
                  // ✅ Statut réel recalculé (remplace le booléen statique)
                  is_open: isStoreOpen,
                  is_active: store.is_active,
                  next_open_at: nextOpenAt,
                  closed_reason: closedReason,
                }
              : null
          }
          images={images as any}
          optionGroups={optionGroups}
          isOwner={isOwner}
          reviewsAverage={reviewsAverage}
          globalTotal={globalTotal}
        />

        <section className="mt-12 pt-10 border-t border-cream-300">
          <ReviewsSection
            reviews={(reviewsPage ?? []) as any}
            average={reviewsAverage}
            total={globalTotal}
            ratingCounts={ratingCounts}
            page={safePage}
            totalPages={totalPages}
            sort={sortKey}
            ratingFilter={ratingFilter}
            basePath={`/produits/${product.slug}`}
            currentUserId={currentUserId}
            storeContext={
              store ? { name: store.name, slug: store.slug } : undefined
            }
            title="Avis clients"
            subtitle="sur ce produit"
            headerExtra={
              eligibleOrderId ? (
                <Link
                  href={`/compte/commandes/${eligibleOrderId}/avis`}
                  className="inline-flex items-center gap-1.5 rounded-md bg-berry-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-berry-700 transition-colors shadow-sm"
                >
                  <Star className="h-4 w-4" />
                  Laisser un avis sur ce produit
                </Link>
              ) : null
            }
          />
        </section>
      </div>
    </>
  )
}