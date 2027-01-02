// src/app/(public)/produits/[slug]/page.tsx

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cacheLife, cacheTag, io } from 'next/cache'
import { Star } from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { ProductView } from '@/components/products/product-view'
import { ReviewsSection, type ReviewsSortKey } from '@/components/reviews/reviews-section'
import { JsonLd } from '@/components/seo/json-ld'
import { RecordRecentlyViewed } from '@/components/pwa/record-recently-viewed'
import { productJsonLd, breadcrumbJsonLd } from '@/lib/seo/jsonld'
import { computeStoreStatus } from '@/lib/stores/hours'
import {
  getActiveAutoPromos,
  computeEffectivePrice,
} from '@/lib/promotions/auto'

export const instant = false

const AVIS_PAGE_SIZE = 5
const VALID_SORTS: ReviewsSortKey[] = ['recent', 'highest', 'lowest']

async function getProductPublic(slug: string) {
  'use cache'
  cacheLife('minutes')
  cacheTag(`product:${slug}`)

  const supabase = createPublicClient()
  const { data: product } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, description, base_price, availability,
      preparation_minutes, ingredients, allergens,
      product_images ( url, is_primary, display_order ),
      product_categories ( name, slug ),
      stores ( id, seller_id, name, slug, logo_url, city, district, is_open, is_active, business_hours, status_note )
    `
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .maybeSingle()

  if (!product) return null

  const [{ data: rawGroups }, { data: ratingsData }] = await Promise.all([
    supabase
      .from('product_option_groups')
      .select(
        `
      id, name, selection_type, is_required, display_order, image_url,
      product_options ( id, name, price_delta, is_default, is_active, display_order, image_url )
    `
      )
      .eq('product_id', product.id)
      .order('display_order'),
    supabase
      .from('reviews')
      .select('rating')
      .eq('product_id', product.id)
      .eq('moderation_status', 'approved'),
  ])

  return { product, rawGroups: rawGroups ?? [], ratingsData: ratingsData ?? [] }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const data = (await getProductPublic(slug))?.product

  if (!data) return { title: 'Produit introuvable' }

  const title = data.name
  const description =
    data.description?.slice(0, 160) ??
    `Commandez ${data.name} sur K'Dolcia`

  return {
    title,
    description,
    alternates: { canonical: `/produits/${slug}` },
    openGraph: {
      title,
      description,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

async function getViewerContext(sellerId: string | null | undefined) {
  const user = await getCurrentUser()
  if (!user) return { currentUserId: null, isOwner: false }
  if (!sellerId) return { currentUserId: user.id, isOwner: false }
  const authSupabase = await createClient()
  const { data: seller } = await authSupabase
    .from('seller_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  return { currentUserId: user.id, isOwner: !!seller && seller.id === sellerId }
}

async function getEligibleOrderId(userId: string, productId: string) {
  const authSupabase = await createClient()
  const { data: orders } = await authSupabase
    .from('orders')
    .select('id, order_items!inner(product_id)')
    .eq('client_id', userId)
    .in('status', ['delivered', 'completed'])
    .eq('order_items.product_id', productId)
    .order('created_at', { ascending: false })
    .limit(1)
  return orders?.[0]?.id ?? null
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

  const cached = await getProductPublic(slug)
  if (!cached) notFound()
  const { product, rawGroups, ratingsData } = cached

  const supabase = createPublicClient()
  const store: any = product.stores

  // 🔥 Promo auto active pour ce produit
  const autoPromos = store?.id
    ? await getActiveAutoPromos(store.id)
    : []
  const effectivePromo = computeEffectivePrice(
    product.id,
    Number(product.base_price),
    autoPromos
  )
  const applied = effectivePromo.applied_promo
  const productPromo =
    applied && effectivePromo.discount > 0
      ? {
          final_price: effectivePromo.final,
          discount_label: applied.label,
          type: applied.type,
          value: applied.value,
          max_discount_amount: applied.max_discount_amount,
        }
      : null

  // ✅ Statut boutique unifié (même logique que /boutiques/[slug])
  const storeStatus = store
    ? computeStoreStatus({
        is_open: store.is_open,
        business_hours: store.business_hours,
        status_note: store.status_note,
      })
    : {
        isOpen: false,
        label: 'Fermé',
        detail: 'Boutique indisponible.',
      }

  const optionGroups = rawGroups.map((g: any) => ({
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

  const ratingCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  let globalTotal = 0
  let ratingSum = 0
  for (const r of ratingsData) {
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

  // Requêtes en direct (plus de RPC get_store_open_info)
  const [{ data: reviewsPage }, viewer] = await Promise.all([
    q.range(from, to),
    getViewerContext(store?.seller_id).catch(() => ({
      currentUserId: null,
      isOwner: false,
    })),
  ])

  const { currentUserId, isOwner } = viewer
  const eligibleOrderId =
    currentUserId && globalTotal === 0
      ? await getEligibleOrderId(currentUserId, product.id)
      : null

  const category: any = product.product_categories
  const images = (product.product_images ?? []).sort(
    (a: any, b: any) => a.display_order - b.display_order
  )
  const primaryImage =
    images.find((i: any) => i.is_primary)?.url ?? images[0]?.url ?? null

  // ✅ JSON-LD avec le prix effectif (promo si active)
  const productLd = productJsonLd({
    name: product.name,
    description: product.description,
    slug: product.slug,
    base_price: productPromo ? productPromo.final_price : product.base_price,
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
      <RecordRecentlyViewed
        slug={slug}
        name={product.name}
        price={productPromo ? productPromo.final_price : product.base_price}
        storeName={store?.name ?? null}
        image={primaryImage}
      />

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

        {/* ✅ Vue produit — promo et statut boutique unifiés passés en props */}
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
                  is_open: storeStatus.isOpen,
                  is_active: store.is_active,
                  next_open_at: null,
                  closed_reason: storeStatus.isOpen ? null : storeStatus.detail,
                  open_detail: storeStatus.detail,
                }
              : null
          }
          images={images as any}
          optionGroups={optionGroups}
          isOwner={isOwner}
          reviewsAverage={reviewsAverage}
          globalTotal={globalTotal}
          promo={productPromo}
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