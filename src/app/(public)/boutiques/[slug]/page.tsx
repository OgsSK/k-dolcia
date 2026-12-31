import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cacheLife, cacheTag, io } from 'next/cache'
import {
  MapPin,
  Phone,
  MessageCircle,
  Clock,
  Truck,
  Store as StoreIcon,
  Star,
  ShieldAlert,
  Pencil,
  Mail,
} from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { ProductCardData } from '@/components/products/product-card'
import { StoreProductsSection } from '@/components/stores/store-products-section'
import {
  ReviewsSection,
  type ReviewsSortKey,
} from '@/components/reviews/reviews-section'
import { ReportStoreDialog } from '@/components/stores/report-store-dialog'
import { cn } from '@/lib/utils'
import {
  computeStoreStatus,
  formatTodayHours,
  type BusinessHours,
} from '@/lib/stores/hours'

export const instant = false

const AVIS_PAGE_SIZE = 5
const VALID_SORTS: ReviewsSortKey[] = ['recent', 'highest', 'lowest']

async function getStorePublic(slug: string) {
  'use cache'
  cacheLife('minutes')
  cacheTag(`store:${slug}`)

  const supabase = createPublicClient()
  const { data: store } = await supabase
    .from('stores')
    .select(
      `
      id, seller_id, name, slug, description, logo_url, cover_url,
      phone, whatsapp_phone, email, address_text, city, district, landmark,
      is_open, is_active, accepts_delivery, accepts_pickup,
      min_preparation_minutes, average_rating, total_reviews,
      business_hours, status_note, moderation_status
    `
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .maybeSingle()

  if (!store) return null

  const [{ data: products }, { data: ratingsData }] = await Promise.all([
    supabase
      .from('products')
      .select(
        `
      id, slug, name, base_price, availability, created_at,
      product_images ( url, is_primary, display_order ),
      stores ( name, slug )
    `
      )
      .eq('store_id', store.id)
      .eq('is_active', true)
      .eq('moderation_status', 'approved')
      .order('created_at', { ascending: false }),
    supabase
      .from('reviews')
      .select('rating')
      .eq('store_id', store.id)
      .eq('moderation_status', 'approved'),
  ])

  return { store, products: products ?? [], ratingsData: ratingsData ?? [] }
}

async function getStoreViewer(storeId: string, sellerId: string | null) {
  const user = await getCurrentUser()
  if (!user) return { currentUserId: null, isOwner: false, hasOpenReport: false }
  const authSupabase = await createClient()
  const [{ data: seller }, { data: openReport }] = await Promise.all([
    authSupabase
      .from('seller_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle(),
    authSupabase
      .from('store_reports')
      .select('id')
      .eq('store_id', storeId)
      .eq('reporter_id', user.id)
      .in('status', ['pending', 'reviewed'])
      .maybeSingle(),
  ])
  return {
    currentUserId: user.id,
    isOwner: !!seller && seller.id === sellerId,
    hasOpenReport: Boolean(openReport),
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const data = (await getStorePublic(slug))?.store

  if (!data) return { title: 'Boutique introuvable' }

  return {
    title: data.name,
    description:
      data.description?.slice(0, 155) ||
      `Découvrez ${data.name} sur K'Dolcia, la marketplace du sucré au Mali.`,
    alternates: { canonical: `/boutiques/${slug}` },
  }
}

type RawProduct = {
  id: string
  slug: string
  name: string
  base_price: number
  availability: string
  product_images: { url: string; is_primary: boolean; display_order: number }[]
  stores: { name: string; slug: string } | null
}

export default async function StoreDetailPage({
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

  const cached = await getStorePublic(slug)
  if (!cached) notFound()
  const { store, products, ratingsData } = cached
  const supabase = createPublicClient()

  const cards: ProductCardData[] = (products ?? []).map(
    (p: RawProduct) => {
      const imgs = p.product_images ?? []
      const primary =
        imgs.find((i) => i.is_primary)?.url ??
        [...imgs].sort((a, b) => a.display_order - b.display_order)[0]
          ?.url ??
        null

      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        base_price: p.base_price,
        availability: p.availability,
        primary_image_url: primary,
        store_name: store.name,
        store_slug: store.slug,
      }
    }
  )

  const productLookup: Record<string, { name: string; slug: string }> = {}
  for (const p of products ?? []) {
    productLookup[p.id] = { name: p.name, slug: p.slug }
  }

  // ============================================================
  // AVIS — agrégats globaux + pagination serveur
  // ============================================================

  const parsedPage = sp.avisPage ? parseInt(sp.avisPage, 10) : NaN
  const avisPage =
    Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1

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
  const avgRating =
    globalTotal > 0 ? ratingSum / globalTotal : Number(store.average_rating ?? 0)

  // Count after filter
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
      'id, order_id, client_id, product_id, rating, comment, created_at, seller_reply, seller_replied_at, is_verified, aspects, is_anonymous, author_name'
    )
    .eq('store_id', store.id)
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

  const [{ data: reviewList }, viewer] = await Promise.all([
    q.range(from, to),
    getStoreViewer(store.id, store.seller_id).catch(() => ({
      currentUserId: null,
      isOwner: false,
      hasOpenReport: false,
    })),
  ])
  const { currentUserId, isOwner, hasOpenReport } = viewer

  // ============================================================

  const hours = (store.business_hours ?? null) as BusinessHours | null
  const status = computeStoreStatus({
    is_open: store.is_open,
    business_hours: hours,
    status_note: store.status_note,
  })

  const initial = store.name.charAt(0).toUpperCase()
  const phoneDigits = (store.phone || '').replace(/\D/g, '')
  const waDigits = (store.whatsapp_phone || '').replace(/\D/g, '')

  const fullAddress = [
    store.address_text,
    [store.district, store.city].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-10 space-y-8">
      {/* ===== Breadcrumb + actions (edit / report) ===== */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="text-sm text-ink-500" aria-label="Fil d'Ariane">
          <Link href="/" className="hover:text-berry-600">
            Accueil
          </Link>
          <span className="mx-2 text-ink-300">/</span>
          <Link href="/boutiques" className="hover:text-berry-600">
            Boutiques
          </Link>
          <span className="mx-2 text-ink-300">/</span>
          <span className="text-ink-900" aria-current="page">
            {store.name}
          </span>
        </nav>

        <div className="flex items-center gap-2">
          {currentUserId && !isOwner && (
            <ReportStoreDialog
              storeId={store.id}
              storeName={store.name}
              hasOpenReport={hasOpenReport}
              compact
            />
          )}

          {isOwner && (
            <Link
              href="/vendeur/boutique"
              className="inline-flex items-center gap-1.5 rounded-md bg-berry-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-berry-700 transition-colors shadow-sm"
            >
              <Pencil className="h-3.5 w-3.5" />
              Modifier ma boutique
            </Link>
          )}
        </div>
      </div>

      {/* Bandeau propriétaire */}
      {isOwner && (
        <div className="rounded-xl border border-berry-200 bg-berry-50 p-4">
          <div className="flex items-start gap-3">
            <StoreIcon className="h-5 w-5 text-berry-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-ink-900">
                Vous êtes le propriétaire de cette boutique
              </p>
              <p className="text-ink-600 mt-0.5">
                Vous ne pouvez pas passer commande ici. Les boutons « Ajouter
                au panier » sont masqués pour vous.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header boutique */}
      <header className="rounded-2xl border border-cream-300 bg-white shadow-sm">
        <div className="relative h-44 sm:h-56 lg:h-64 w-full overflow-hidden rounded-t-2xl">
          {store.cover_url ? (
            <>
              <img
                src={store.cover_url}
                alt={`Bannière ${store.name}`}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
            </>
          ) : (
            <div className="relative h-full w-full bg-gradient-to-br from-berry-100 via-cream-50 to-honey-100">
              <div className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-berry-200/40 blur-3xl" />
              <div className="absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-honey-200/50 blur-3xl" />
              <div className="relative flex h-full w-full items-center justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-berry-500 shadow-sm">
                  <StoreIcon className="h-8 w-8" strokeWidth={1.5} />
                </div>
              </div>
            </div>
          )}

          <div className="absolute top-4 right-4 z-10">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ring-1 ring-black/5 ${
                status.isOpen
                  ? 'bg-success-50 text-success-700'
                  : 'bg-danger-50 text-danger-700'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  status.isOpen ? 'bg-success-500' : 'bg-danger-500'
                }`}
              />
              {status.isOpen ? 'Ouvert' : 'Fermé'}
            </span>
          </div>
        </div>

        <div className="px-5 sm:px-8 pb-6 pt-0">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="relative z-10 -mt-10 sm:-mt-12 h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-2xl border-4 border-white bg-berry-600 text-white shadow-lg flex items-center justify-center overflow-hidden">
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  alt={store.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-serif text-3xl sm:text-4xl font-bold">
                  {initial}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0 pt-1 sm:pb-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink-900 tracking-tight">
                  {store.name}
                </h1>
                {globalTotal > 0 && (
                  <span className="inline-flex items-center gap-1 text-sm text-ink-600">
                    <Star className="h-4 w-4 fill-honey-400 text-honey-400" />
                    <strong className="text-ink-900">
                      {avgRating.toFixed(1)}
                    </strong>
                    <span className="text-ink-400">
                      ({globalTotal} avis)
                    </span>
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap items-start gap-x-4 gap-y-1.5 text-sm text-ink-500">
                {fullAddress && (
                  <span className="inline-flex items-start gap-1.5">
                    <MapPin className="h-4 w-4 text-ink-400 shrink-0 mt-0.5" />
                    <span>
                      {fullAddress}
                      {store.landmark && (
                        <span className="block text-xs text-ink-400 mt-0.5">
                          Point de repère : {store.landmark}
                        </span>
                      )}
                    </span>
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-ink-400" />
                  {status.isOpen
                    ? status.detail
                    : hours
                    ? formatTodayHours(hours) || status.detail
                    : status.detail}
                </span>
              </div>
            </div>
          </div>

          {store.description && (
            <p className="mt-4 text-sm text-ink-600 leading-relaxed max-w-3xl whitespace-pre-line">
              {store.description}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {store.accepts_pickup && (
              <Badge variant="default" className="gap-1">
                <StoreIcon className="h-3 w-3" />
                Retrait en boutique
              </Badge>
            )}
            {store.accepts_delivery && (
              <Badge variant="default" className="gap-1">
                <Truck className="h-3 w-3" />
                Livraison
              </Badge>
            )}
            {store.min_preparation_minutes > 0 && (
              <Badge variant="default" className="gap-1">
                <Clock className="h-3 w-3" />
                Préparation ~{store.min_preparation_minutes} min
              </Badge>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {store.phone && (
              <a
                href={`tel:+${phoneDigits}`}
                className="inline-flex items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3 py-1.5 text-sm font-medium text-ink-700 hover:border-berry-300 hover:text-berry-600 transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-berry-600" />
                {store.phone}
              </a>
            )}
            {waDigits && (
              <a
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3 py-1.5 text-sm font-medium text-ink-700 hover:border-success-300 hover:text-success-700 transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5 text-success-600" />
                WhatsApp
              </a>
            )}
            {store.email && (
              <a
                href={`mailto:${store.email}`}
                className="inline-flex items-center gap-1.5 rounded-md border border-cream-300 bg-white px-3 py-1.5 text-sm font-medium text-ink-700 hover:border-berry-300 hover:text-berry-600 transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-berry-600" />
                Email
              </a>
            )}
          </div>
        </div>
      </header>

      {!status.isOpen && (
        <div className="rounded-xl border border-honey-200 bg-honey-50 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-honey-700 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-ink-900">
                Cette boutique est actuellement fermée
              </p>
              <p className="text-ink-600 mt-0.5">
                {store.is_open === false && store.status_note
                  ? store.status_note
                  : status.detail}
              </p>
            </div>
          </div>
        </div>
      )}

      {cards.length > 0 ? (
        <StoreProductsSection products={cards} storeSlug={store.slug} />
      ) : (
        <div className="rounded-xl border border-dashed border-cream-300 bg-cream-100 px-6 py-12 text-center">
          <p className="text-ink-900 font-medium">
            Aucun produit dans cette boutique pour le moment
          </p>
          <p className="text-sm text-ink-500 mt-2">
            Revenez bientôt découvrir de nouvelles créations.
          </p>
        </div>
      )}

      {/* ===== Avis (URL-driven, pagination serveur) ===== */}
      <section className="pt-4">
        <ReviewsSection
          reviews={(reviewList ?? []) as any}
          average={avgRating}
          total={globalTotal}
          ratingCounts={ratingCounts}
          page={safePage}
          totalPages={totalPages}
          sort={sortKey}
          ratingFilter={ratingFilter}
          basePath={`/boutiques/${store.slug}`}
          currentUserId={currentUserId}
          productLookup={productLookup}
          title="Avis clients"
          subtitle="tous produits confondus"
        />
      </section>

      {/* ===== Signaler la boutique (bas de page — clients connectés non-propriétaires) ===== */}
      {currentUserId && !isOwner && (
        <div className="pt-6 border-t border-cream-300 flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-ink-500">
            Un problème avec cette boutique ? Signalez-la à notre équipe.
          </p>
          <ReportStoreDialog
            storeId={store.id}
            storeName={store.name}
            hasOpenReport={hasOpenReport}
          />
        </div>
      )}
    </div>
  )
}