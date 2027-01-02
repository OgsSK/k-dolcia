// src/app/(public)/page.tsx

import Link from 'next/link'
import { Suspense } from 'react'
import { cacheLife, cacheTag } from 'next/cache'
import {
  ArrowRight,
  Search,
  ShoppingBag,
  Utensils,
  ShieldCheck,
  Truck,
  Store as StoreIcon,
  Tag,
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
import { getHeroSlides } from '@/lib/hero/get-hero-slides'
import { HeroCarousel } from '@/components/hero/hero-carousel'
import {
  DEFAULT_HERO_SETTINGS,
  type HeroSettings,
} from '@/lib/hero/get-hero-settings'
import {
  getAllActiveAutoPromos,
  computeEffectivePrice,
} from '@/lib/promotions/auto'

export const instant = false

// ===== Helpers =====

function mapStoreToCard(s: any): StoreCardData {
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

// ===== Bandeau promo (apparaît uniquement s'il y a des promos actives) =====

async function PromoTopBar() {
  'use cache'
  cacheLife('minutes')
  cacheTag('promos')

  const promos = await getAllActiveAutoPromos()
  if (promos.size === 0) return null

  return (
    <div className="bg-berry-800 text-white">
      <div className="mx-auto max-w-7xl px-4 py-2 lg:px-8 flex items-center justify-center gap-2 text-xs sm:text-sm flex-wrap">
        <Tag className="h-3.5 w-3.5 text-honey-400" />
        <span>Des promotions en cours !</span>
        <Link
          href="/promos"
          className="font-semibold text-honey-400 hover:underline inline-flex items-center gap-1"
        >
          Voir les offres
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  )
}

// ===== Hero fallback (texte seul, sans slides) =====

function HeroFallbackContent({ settings }: { settings: HeroSettings }) {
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
            {settings.cta_primary_label && settings.cta_primary_href && (
              <Button asChild size="lg">
                <Link href={settings.cta_primary_href}>
                  {settings.cta_primary_label}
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

async function Hero() {
  const { slides, global } = await getHeroSlides()
  if (slides.length === 0) {
    return <HeroFallbackContent settings={DEFAULT_HERO_SETTINGS} />
  }
  return (
    <HeroCarousel
      slides={slides}
      autoplay={global.autoplay_enabled}
      transitionMs={global.transition_ms}
    />
  )
}

function HeroFallback() {
  return <HeroFallbackContent settings={DEFAULT_HERO_SETTINGS} />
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

// 🔥 SECTION : Promos du moment
async function PromosDuMoment() {
  'use cache'
  cacheLife('minutes')
  cacheTag('promos')

  const promosByStore = await getAllActiveAutoPromos()
  if (promosByStore.size === 0) return null

  const storeIds = Array.from(promosByStore.keys())
  const supabase = createPublicClient()

  const { data: products, error } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, base_price, availability, store_id, created_at,
      product_images ( url, is_primary, display_order ),
      stores ( name, slug )
    `
    )
    .in('store_id', storeIds)
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .order('created_at', { ascending: false })
    .limit(80)

  if (error) {
    console.error('[home] promo products error:', error.message)
    return null
  }

  if (!products || products.length === 0) return null

  const enriched = (products as any[])
    .map((p) => {
      const promos = promosByStore.get(p.store_id) ?? []
      const basePrice = Number(p.base_price)
      const effective = computeEffectivePrice(p.id, basePrice, promos)
      if (!effective.applied_promo || effective.discount <= 0) return null

      const discountPct =
        basePrice > 0 ? (effective.discount / basePrice) * 100 : 0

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
      }
    })
    .filter(Boolean) as any[]

  if (enriched.length === 0) return null

  enriched.sort((a, b) => b._discount_pct - a._discount_pct)
  const top = enriched.slice(0, 8)

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <SectionHeader
        title="Promos du moment"
        subtitle="Les meilleures réductions en cours"
        action={{ label: 'Voir toutes les promos', href: '/promos' }}
      />
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {top.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}

function PromosDuMomentSkeleton() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <SectionHeader title="Promos du moment" />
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

async function NewProducts() {
  'use cache'
  cacheLife('minutes')
  cacheTag('promos')

  const supabase = createPublicClient()

  const { data: products, error } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, base_price, availability, created_at, category_id, store_id,
      product_categories ( name, slug ),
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

  const promosByStore = await getAllActiveAutoPromos()

  const cards: ProductCardData[] = products.map((p: any) => {
    const imgs = p.product_images ?? []
    const primary =
      imgs.find((i: any) => i.is_primary)?.url ??
      [...imgs].sort((a: any, b: any) => a.display_order - b.display_order)[0]
        ?.url ??
      null

    let promo: { final_price: number; discount_label: string } | null = null
    if (p.store_id) {
      const promos = promosByStore.get(p.store_id) ?? []
      if (promos.length > 0) {
        const effective = computeEffectivePrice(
          p.id,
          Number(p.base_price),
          promos
        )
        if (effective.applied_promo && effective.discount > 0) {
          promo = {
            final_price: effective.final,
            discount_label: effective.applied_promo.label,
          }
        }
      }
    }

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      base_price: p.base_price,
      availability: p.availability,
      primary_image_url: primary,
      store_name: p.stores?.name,
      store_slug: p.stores?.slug,
      promo,
    }
  })

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <SectionHeader
        title="Nouveautés"
        subtitle="Les dernières créations publiées"
        action={{ label: 'Voir les catégories', href: '/categories' }}
      />
      <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {cards.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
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
                  <Icon
                    className="h-5 w-5 text-berry-600"
                    strokeWidth={1.75}
                  />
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
      {/* ===== Bandeau promo (apparaît uniquement s'il y a des promos) ===== */}
      <Suspense fallback={null}>
        <PromoTopBar />
      </Suspense>

      {/* ===== Hero ===== */}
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

      {/* ===== Vus récemment ===== */}
      <RecentlyViewedRow />

      {/* ===== Boutiques en vedette ===== */}
      <Suspense fallback={<FeaturedStoresSkeleton />}>
        <FeaturedStores />
      </Suspense>

      {/* ===== Promos du moment ===== */}
      <Suspense fallback={<PromosDuMomentSkeleton />}>
        <PromosDuMoment />
      </Suspense>

      {/* ===== Nouveautés (grille vitrine simple) ===== */}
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