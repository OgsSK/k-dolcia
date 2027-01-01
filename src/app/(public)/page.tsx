// src/app/page.tsx

import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'
import { cacheLife } from 'next/cache'
import {
  ArrowRight,
  Search,
  ShoppingBag,
  Utensils,
  ShieldCheck,
  Truck,
  Store as StoreIcon,
} from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import { cn } from '@/lib/utils'
import { getCategoryTheme } from '@/lib/categories/themes'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { SectionHeader } from '@/components/ui/section-header'
import {
  ProductCard,
  type ProductCardData,
} from '@/components/products/product-card'
import {
  StoreCard,
  type StoreCardData,
} from '@/components/stores/store-card'
import { computeStoreStatus } from '@/lib/stores/hours'
import { RecentlyViewedRow } from '@/components/products/recently-viewed-row'
import { getIsSeller } from '@/lib/seller/get-is-seller'
import {
  getHeroSettings,
  DEFAULT_HERO_SETTINGS,
  type HeroSettings,
} from '@/lib/hero/get-hero-settings'

export const instant = false

// ===== Helpers =====

function mapProductToCard(
  p: any,
  store: any,
  rating?: { average: number; count: number }
): ProductCardData {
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
    store_name: store?.name,
    store_slug: store?.slug,
    average_rating: rating?.average ?? 0,
    total_reviews: rating?.count ?? 0,
  }
}

function mapStoreToCard(s: any): StoreCardData {
  // ✅ calcul ouvert/fermé côté serveur (heure de Bamako)
  const openState = computeStoreStatus({
    is_open: s.is_open,
    business_hours: s.business_hours,
    status_note: s.status_note,
  })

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
    accepts_delivery: !!s.accepts_delivery,
    accepts_pickup: !!s.accepts_pickup,
    accepts_cash_on_delivery: !!s.accepts_cash_on_delivery,
    accepts_online_payment: !!s.accepts_online_payment,
    min_preparation_minutes: s.min_preparation_minutes ?? null,
    is_open: !!s.is_open,
    is_open_now: openState.isOpen,
  }
}

// ===== Hero =====

function HeroContent({ settings }: { settings: HeroSettings }) {
  const hasImage = Boolean(settings.image_url)
  const primaryLabel = settings.cta_primary_label
  const primaryHref = settings.cta_primary_href

  // ===== Sans image : texte seul (fallback / toggle off) =====
  if (!hasImage) {
    return (
      <section className="border-b border-cream-300 bg-gradient-to-b from-berry-50 to-cream-50">
        <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8 lg:py-12">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-berry-600 mb-4">
              {settings.eyebrow}
            </p>
            <h1 className="font-semibold text-4xl sm:text-5xl lg:text-6xl text-ink-900 leading-[1.05] tracking-tight whitespace-pre-line">
              {settings.title}
            </h1>
            {settings.subtitle && (
              <p className="mt-6 text-base sm:text-lg text-ink-600 max-w-lg leading-relaxed">
                {settings.subtitle}
              </p>
            )}
            <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap [&>*]:w-full sm:[&>*]:w-auto">
              {primaryLabel && primaryHref && (
                <Button asChild size="lg">
                  <Link href={primaryHref}>
                    {primaryLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
              <Suspense fallback={<BecomeSellerButton />}>
                <HeroSellerCta />
              </Suspense>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-cream-300/60 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-success-600" />
              Vendeurs vérifiés
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-berry-600" />
              Livraison ou retrait
            </span>
            <span className="inline-flex items-center gap-1.5">
              <StoreIcon className="h-4 w-4 text-honey-600" />
              Paiement à la réception
            </span>
          </div>
        </div>
      </section>
    )
  }

  // ===== Avec image : mobile = overlay full-bleed ; desktop = 2 colonnes =====
  return (
    <section className="border-b border-cream-300">
      {/* ---------- Mobile : image full-bleed + overlay ---------- */}
      <div className="relative lg:hidden">
        <Image
          src={settings.image_url!}
          alt={settings.image_alt ?? ''}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        {/* Gradient du bas pour la lisibilité du texte */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />

        <div className="relative z-10 flex min-h-[560px] flex-col justify-end p-5 pb-20">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/90 mb-2">
            {settings.eyebrow}
          </p>
          <h1 className="font-semibold text-[28px] leading-[1.15] text-white tracking-tight whitespace-pre-line drop-shadow-sm">
            {settings.title}
          </h1>
          {settings.subtitle && (
            <p className="mt-3 text-[13px] text-white/90 leading-relaxed line-clamp-3 drop-shadow-sm">
              {settings.subtitle}
            </p>
          )}

          {/* ✅ Boutons compacts, alignés à gauche */}
          <div className="mt-4 flex flex-col items-start gap-2">
            {primaryLabel && primaryHref && (
              <Button asChild size="md">
                <Link href={primaryHref}>
                  {primaryLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            )}
            <Suspense
              fallback={
                <BecomeSellerButton
                  className="border-white/40 bg-white/10 text-white hover:bg-white/20"
                  size="md"
                />
              }
            >
              <HeroSellerCta
                className="border-white/40 bg-white/10 text-white hover:bg-white/20"
                size="md"
              />
            </Suspense>
          </div>

          <div className="mt-4 pt-3 border-t border-white/20 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] text-white/85">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              Vendeurs vérifiés
            </span>
            <span className="inline-flex items-center gap-1">
              <Truck className="h-3 w-3" />
              Livraison ou retrait
            </span>
            <span className="inline-flex items-center gap-1">
              <StoreIcon className="h-3 w-3" />
              Paiement à la réception
            </span>
          </div>
        </div>
      </div>

      {/* ---------- Desktop : 2 colonnes classique ---------- */}
      <div className="hidden lg:block bg-gradient-to-b from-berry-50 to-cream-50">
        <div className="mx-auto max-w-7xl px-8 py-12">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-berry-600 mb-4">
                {settings.eyebrow}
              </p>
              <h1 className="font-semibold text-5xl lg:text-6xl text-ink-900 leading-[1.05] tracking-tight whitespace-pre-line">
                {settings.title}
              </h1>
              {settings.subtitle && (
                <p className="mt-6 text-lg text-ink-600 max-w-lg leading-relaxed">
                  {settings.subtitle}
                </p>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                {primaryLabel && primaryHref && (
                  <Button asChild size="lg">
                    <Link href={primaryHref}>
                      {primaryLabel}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                )}
                <Suspense fallback={<BecomeSellerButton />}>
                  <HeroSellerCta />
                </Suspense>
              </div>
            </div>

            <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-cream-100 shadow-sm">
              <Image
                src={settings.image_url!}
                alt={settings.image_alt ?? ''}
                fill
                priority
                sizes="50vw"
                className="object-cover"
              />
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-cream-300/60 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-success-600" />
              Vendeurs vérifiés
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-berry-600" />
              Livraison ou retrait
            </span>
            <span className="inline-flex items-center gap-1.5">
              <StoreIcon className="h-4 w-4 text-honey-600" />
              Paiement à la réception
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

async function Hero() {
  const settings = await getHeroSettings()
  return <HeroContent settings={settings} />
}

function HeroFallback() {
  return <HeroContent settings={DEFAULT_HERO_SETTINGS} />
}

// ===== Sections async =====

async function CategoriesScroll() {
  'use cache'
  cacheLife('minutes')
  const supabase = createPublicClient()

  const { data: categories, error } = await supabase
    .from('product_categories')
    .select('id, name, slug, products!inner(id)')
    .eq('is_active', true)
    .eq('products.is_active', true)
    .eq('products.moderation_status', 'approved')
    .order('display_order')
    .limit(12)

  if (error) {
    console.error('[home] categories error:', error.message)
    return null
  }

  if (!categories || categories.length === 0) {
    return null
  }

  return (
    <div
      className={cn(
        'flex gap-3 sm:gap-4 overflow-x-auto pb-2 -mx-4 px-4',
        'sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible sm:pb-0'
      )}
    >
      {categories.map((cat: any) => {
        const theme = getCategoryTheme(cat.slug)
        const Icon = theme.icon
        return (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className="group shrink-0 flex flex-col items-center gap-2 w-[76px] sm:w-24"
          >
            <div
              className={cn(
                'flex items-center justify-center rounded-full',
                'h-16 w-16 sm:h-20 sm:w-20',
                'bg-gradient-to-br',
                theme.gradient,
                'border border-cream-300/80 group-hover:border-berry-300',
                'group-hover:shadow-sm transition-all'
              )}
            >
              <Icon
                className={cn(
                  'h-6 w-6 sm:h-8 sm:w-8 transition-transform group-hover:scale-110',
                  theme.iconColor
                )}
                strokeWidth={1.75}
              />
            </div>
            <span className="text-[11px] sm:text-xs text-center text-ink-700 font-medium leading-tight line-clamp-2">
              {cat.name}
            </span>
          </Link>
        )
      })}
    </div>
  )
}

function CategoriesScrollSkeleton() {
  return (
    <div className="flex gap-3 sm:gap-4 overflow-hidden -mx-4 px-4 sm:mx-0 sm:px-0">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="shrink-0 flex flex-col items-center gap-2 w-[76px] sm:w-24"
        >
          <Skeleton className="h-16 w-16 sm:h-20 sm:w-20 rounded-full" />
          <Skeleton className="h-3 w-16" />
        </div>
      ))}
    </div>
  )
}

async function FeaturedStores() {
  'use cache'
  cacheLife('minutes')
  const supabase = createPublicClient()

  const { data: stores, error } = await supabase
    .from('stores')
    .select(
      `
      id, slug, name, logo_url, cover_url, city, district,
      average_rating, total_reviews,
      is_open, business_hours, status_note,
      accepts_delivery, accepts_pickup,
      accepts_cash_on_delivery, accepts_online_payment,
      min_preparation_minutes
    `
    )
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .order('average_rating', { ascending: false })
    .order('total_reviews', { ascending: false })
    .limit(4)

  if (error) {
    console.error('[home] stores error:', error.message)
    return null
  }

  if (!stores || stores.length === 0) return null

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <SectionHeader
        title="Boutiques en vedette"
        subtitle="Les pâtissiers les mieux notés à Bamako"
        action={{ label: 'Tout voir', href: '/boutiques' }}
      />
      <div
        className={cn(
          'flex gap-4 overflow-x-auto pb-2 -mx-4 px-4',
          'sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:overflow-visible sm:pb-0'
        )}
      >
        {stores.map((s) => (
          <div key={s.id} className="w-72 shrink-0 sm:w-auto">
            <StoreCard store={mapStoreToCard(s)} />
          </div>
        ))}
      </div>
    </section>
  )
}

function FeaturedStoresSkeleton() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <SectionHeader title="Boutiques en vedette" />
      <div className="flex gap-4 overflow-hidden -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="w-72 shrink-0 sm:w-auto rounded-xl border border-cream-300 bg-white overflow-hidden"
          >
            <Skeleton className="aspect-[2/1]" />
            <div className="p-4 flex gap-3">
              <Skeleton className="h-12 w-12 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

async function NewProducts() {
  'use cache'
  cacheLife('minutes')
  const supabase = createPublicClient()

  const { data: products, error } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, base_price, availability, created_at,
      product_images ( url, is_primary, display_order ),
      stores ( name, slug )
    `
    )
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .order('created_at', { ascending: false })
    .limit(8)

  if (error) {
    console.error('[home] products error:', error.message)
    return null
  }

  if (!products || products.length === 0) return null

  const productIds = products.map((p: any) => p.id)
  const { data: reviewsRows, error: reviewsError } = await supabase
    .from('reviews')
    .select('product_id, rating')
    .in('product_id', productIds)
    .eq('moderation_status', 'approved')

  if (reviewsError) {
    console.error('[home] reviews error:', reviewsError.message)
  }

  const ratingMap: Record<string, { sum: number; count: number }> = {}
  for (const r of reviewsRows ?? []) {
    if (!r.product_id) continue
    const cur = ratingMap[r.product_id] ?? { sum: 0, count: 0 }
    cur.sum += r.rating ?? 0
    cur.count += 1
    ratingMap[r.product_id] = cur
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <SectionHeader
        title="Nouveautés"
        subtitle="Les dernières créations publiées"
        action={{ label: 'Explorer', href: '/categories' }}
      />
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {products.map((p: any) => {
          const agg = ratingMap[p.id]
          const average =
            agg && agg.count > 0 ? agg.sum / agg.count : 0
          const count = agg?.count ?? 0
          return (
            <ProductCard
              key={p.id}
              product={mapProductToCard(p, p.stores, { average, count })}
            />
          )
        })}
      </div>
    </section>
  )
}

function NewProductsSkeleton() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <SectionHeader title="Nouveautés" />
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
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
    </section>
  )
}

function HowItWorks() {
  const steps = [
    {
      number: '01',
      icon: Search,
      title: 'Découvrez',
      description:
        'Parcourez les boutiques et trouvez les douceurs qui vous font envie.',
    },
    {
      number: '02',
      icon: ShoppingBag,
      title: 'Commandez',
      description:
        'Ajoutez au panier, choisissez livraison ou retrait en boutique.',
    },
    {
      number: '03',
      icon: Utensils,
      title: 'Savourez',
      description:
        'Recevez votre commande ou récupérez-la directement chez le vendeur.',
    },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 lg:px-8 lg:py-16">
      <div className="rounded-2xl bg-cream-100 border border-cream-300 p-6 sm:p-10 lg:p-12">
        <div className="mb-8 lg:mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-berry-600 mb-3">
            Comment ça marche
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink-900 tracking-tight">
            Vos douceurs en 3 étapes
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-3 lg:gap-10">
          {steps.map((step) => {
            const Icon = step.icon
            return (
              <div key={step.number}>
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs font-mono font-semibold text-ink-400">
                    {step.number}
                  </span>
                  <div className="h-px flex-1 bg-cream-300" />
                </div>
                <div className="h-11 w-11 rounded-lg bg-white flex items-center justify-center mb-4 shadow-sm">
                  <Icon className="h-5 w-5 text-berry-600" strokeWidth={1.75} />
                </div>
                <h3 className="font-serif text-lg font-semibold text-ink-900 mb-1.5">
                  {step.title}
                </h3>
                <p className="text-sm text-ink-600 leading-relaxed">
                  {step.description}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ✅ getIsSeller est importé depuis '@/lib/seller/get-is-seller'
//    (source unique de vérité partagée avec Footer et Hero).

async function HeroSellerCta({
  className,
  size = 'lg',
}: {
  className?: string
  size?: 'sm' | 'md' | 'lg'
} = {}) {
  const isSeller = await getIsSeller()
  return isSeller ? (
    <Button asChild size={size} variant="outline" className={className}>
      <Link href="/vendeur">Mon espace vendeur</Link>
    </Button>
  ) : (
    <BecomeSellerButton className={className} size={size} />
  )
}

function BecomeSellerButton({
  className,
  size = 'lg',
}: {
  className?: string
  size?: 'sm' | 'md' | 'lg'
} = {}) {
  return (
    <Button asChild size={size} variant="outline" className={className}>
      <Link href="/vendeur/inscription">Devenir vendeur</Link>
    </Button>
  )
}

async function SellerCtaBanner() {
  if (await getIsSeller()) return null

  const supabase = createPublicClient()

  const { count } = await supabase
    .from('stores')
    .select('id', { count: 'exact', head: true })
    .eq('is_active', true)
    .eq('moderation_status', 'approved')

  const hasStores = (count ?? 0) > 0

  return (
    <section className="mx-auto max-w-7xl px-4 pb-8 lg:px-8">
      <div className="rounded-2xl bg-berry-800 px-8 py-12 sm:px-12 lg:px-16 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16 lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-honey-400">
              Vous êtes pâtissier{hasStores ? '·e' : ''}
            </p>
            <h2 className="mt-3 font-serif text-3xl sm:text-4xl lg:text-[2.5rem] font-semibold text-white leading-[1.15] tracking-tight">
              {hasStores
                ? 'Ouvrez votre boutique sur K\u2019Dolcia.'
                : 'Soyez parmi les premiers pâtissiers de K\u2019Dolcia.'}
            </h2>
          </div>

          <div>
            <p className="text-base text-berry-100/80 leading-relaxed max-w-md">
              Recevez des commandes, gérez votre catalogue et développez votre
              activité sucrée auprès des clients de Bamako.
            </p>
            <div className="mt-6 flex items-center gap-5 flex-wrap">
              <Button asChild size="lg" variant="honey">
                <Link href="/vendeur/inscription">
                  Devenir vendeur
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Link
                href="/faq-vendeur"
                className="text-sm font-medium text-berry-100/70 hover:text-white underline-offset-4 hover:underline transition-colors"
              >
                En savoir plus
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ===== Page =====

export default function HomePage() {
  return (
    <div>
      {/* ===== Hero (async, lit hero_settings, fallback hero par défaut) ===== */}
      <Suspense fallback={<HeroFallback />}>
        <Hero />
      </Suspense>

      {/* ===== Catégories ===== */}
      <section className="mx-auto max-w-7xl px-4 pt-10 lg:px-8">
        <SectionHeader
          title="Que cherchez-vous ?"
          subtitle="Les grandes familles de douceurs"
          action={{ label: 'Tout voir', href: '/categories' }}
        />
        <Suspense fallback={<CategoriesScrollSkeleton />}>
          <CategoriesScroll />
        </Suspense>
      </section>

      {/* ===== Vus récemment (appareil) ===== */}
      <RecentlyViewedRow />

      {/* ===== Boutiques en vedette ===== */}
      <Suspense fallback={<FeaturedStoresSkeleton />}>
        <FeaturedStores />
      </Suspense>

      {/* ===== Nouveautés ===== */}
      <Suspense fallback={<NewProductsSkeleton />}>
        <NewProducts />
      </Suspense>

      {/* ===== Comment ça marche ===== */}
      <HowItWorks />

      {/* ===== Bannière vendeur ===== */}
      <Suspense fallback={null}>
        <SellerCtaBanner />
      </Suspense>
    </div>
  )
}