import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { io } from 'next/cache'
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import { cn } from '@/lib/utils'
import { getCategoryTheme } from '@/lib/categories/themes'
import {
  ProductCard,
  type ProductCardData,
} from '@/components/products/product-card'

export const instant = false

type RawProduct = {
  id: string
  slug: string
  name: string
  base_price: number
  availability: string
  product_images: { url: string; is_primary: boolean; display_order: number }[]
  stores: { name: string; slug: string } | null
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('product_categories')
    .select('name')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  if (!data) {
    return { title: 'Catégorie introuvable' }
  }

  return {
    title: data.name,
    description: `Découvrez tous les produits de la catégorie ${data.name} sur K'Dolcia, la marketplace du sucré au Mali.`,
    alternates: { canonical: `/categories/${slug}` },
  }
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await io()
  const { slug } = await params

  const supabase = createPublicClient()
  const { data: category } = await supabase
    .from('product_categories')
    .select('id, name, slug')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  if (!category) notFound()

  const { data: products, error: prodError } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, base_price, availability,
      product_images ( url, is_primary, display_order ),
      stores ( name, slug )
    `
    )
    .eq('category_id', category.id)
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .order('created_at', { ascending: false })

  if (prodError) {
    console.error('[category] prodError:', prodError.message)
  }

  const cards: ProductCardData[] = (products ?? []).map((p: RawProduct) => {
    const imgs = p.product_images ?? []
    const primary =
      imgs.find((i) => i.is_primary)?.url ??
      [...imgs].sort((a, b) => a.display_order - b.display_order)[0]?.url ??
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
  })

  const productsUnavailable = !!prodError
  const theme = getCategoryTheme(category.slug)
  const Icon = theme.icon

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-12">
      {/* Breadcrumb */}
      <nav
        className="mb-4 lg:mb-6 text-xs sm:text-sm text-ink-500"
        aria-label="Fil d'Ariane"
      >
        <Link href="/" className="hover:text-berry-600 transition-colors">
          Accueil
        </Link>
        <span className="mx-2 text-ink-300">/</span>
        <Link
          href="/categories"
          className="hover:text-berry-600 transition-colors"
        >
          Catégories
        </Link>
        <span className="mx-2 text-ink-300">/</span>
        <span className="text-ink-900" aria-current="page">
          {category.name}
        </span>
      </nav>

      {/* Hero thématisé */}
      <section
        className={cn(
          'relative overflow-hidden rounded-2xl bg-gradient-to-br border border-cream-300/80 mb-8 lg:mb-10',
          theme.heroGradient
        )}
      >
        <div className="relative px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-10">
          <div className="flex items-center gap-4 sm:gap-6">
            {/* Icône héro */}
            <div
              className={cn(
                'flex items-center justify-center rounded-2xl bg-white/70 shadow-sm shrink-0',
                'h-14 w-14 sm:h-20 sm:w-20'
              )}
            >
              <Icon
                className={cn('h-7 w-7 sm:h-10 sm:w-10', theme.iconColor)}
                strokeWidth={1.75}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  'text-[10px] sm:text-xs font-semibold uppercase tracking-[0.18em] mb-1.5',
                  theme.accentText
                )}
              >
                Catégorie
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-ink-900 tracking-tight leading-tight">
                {category.name}
              </h1>
              {!productsUnavailable && (
                <p className="mt-2 text-sm sm:text-base text-ink-600">
                  {cards.length > 0 ? (
                    <>
                      <span className="font-semibold text-ink-900 tabular-nums">
                        {cards.length}
                      </span>{' '}
                      création{cards.length > 1 ? 's' : ''} disponible
                      {cards.length > 1 ? 's' : ''}
                    </>
                  ) : (
                    <span className="text-ink-500 italic">
                      Aucune création pour le moment
                    </span>
                  )}
                </p>
              )}
            </div>

            {/* Retour rapide desktop */}
            <Link
              href="/categories"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-ink-700 hover:text-ink-900 shrink-0 px-3 py-2 rounded-full bg-white/80 hover:bg-white shadow-sm transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Catégories
            </Link>
          </div>
        </div>
      </section>

      {/* Erreur produits */}
      {productsUnavailable && (
        <div className="rounded-2xl border border-dashed border-cream-300 bg-cream-100 px-6 py-12 text-center">
          <p className="text-sm text-ink-500">
            Impossible de charger les créations pour le moment. Réessayez dans
            quelques instants.
          </p>
        </div>
      )}

      {/* État vide thématisé */}
      {!productsUnavailable && cards.length === 0 && (
        <div
          className={cn(
            'relative overflow-hidden rounded-2xl bg-gradient-to-br border border-cream-300/80 px-6 py-12 sm:py-16 text-center',
            theme.heroGradient
          )}
        >
          <div className="relative">
            <div className="mx-auto mb-5 flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-white/70 shadow-sm">
              <Icon
                className={cn('h-8 w-8 sm:h-10 sm:w-10', theme.iconColor)}
                strokeWidth={1.75}
              />
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-ink-900">
              Bientôt de nouvelles créations
            </h2>
            <p className="text-sm text-ink-600 mt-2 max-w-md mx-auto leading-relaxed">
              Aucune création dans cette catégorie pour le moment. Revenez
              bientôt ou explorez les autres familles de douceurs.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/categories"
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-4 py-2 text-sm font-medium text-ink-900 shadow-sm hover:shadow transition-shadow"
              >
                <ArrowLeft className="h-4 w-4" />
                Voir les catégories
              </Link>
              <Link
                href="/vendeur/inscription"
                className="inline-flex items-center gap-1.5 rounded-md bg-berry-600 px-4 py-2 text-sm font-medium text-white hover:bg-berry-700 transition-colors"
              >
                Devenir vendeur
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Grille produits */}
      {!productsUnavailable && cards.length > 0 && (
        <>
          {/* Section heading subtile */}
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-semibold text-ink-900">
                Découvrez les créations
              </h2>
              <p className="text-xs sm:text-sm text-ink-500 mt-1">
                {cards.length} produit{cards.length > 1 ? 's' : ''} de la
                catégorie {category.name.toLowerCase()}
              </p>
            </div>
          </div>

          <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {cards.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {/* Footer navigation */}
          <div className="mt-10 pt-6 border-t border-cream-300 flex items-center justify-between flex-wrap gap-4">
            <Link
              href="/categories"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-berry-600 hover:text-berry-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Toutes les catégories
            </Link>
            <Link
              href="/boutiques"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-berry-600"
            >
              Voir les boutiques
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </>
      )}
    </div>
  )
}