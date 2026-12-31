import type { Metadata } from 'next'
import Link from 'next/link'
import { io } from 'next/cache'
import { ChevronRight } from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import { cn } from '@/lib/utils'
import { getCategoryTheme } from '@/lib/categories/themes'

export const metadata: Metadata = {
  title: 'Catégories',
  description:
    "Parcourez toutes les familles de douceurs disponibles sur K'Dolcia",
}

export const instant = false

export default async function CategoriesPage() {
  await io()
  const supabase = createPublicClient()

  const [{ data: categories, error: catError }, { data: products }] =
    await Promise.all([
      supabase
        .from('product_categories')
        .select('id, name, slug')
        .eq('is_active', true)
        .order('display_order'),
      supabase
        .from('products')
        .select('category_id')
        .eq('is_active', true)
        .eq('moderation_status', 'approved'),
    ])

  if (catError) {
    console.error('[categories] error:', catError.message)
  }

  const counts: Record<string, number> = {}
  for (const p of products ?? []) {
    if (p.category_id) {
      counts[p.category_id] = (counts[p.category_id] ?? 0) + 1
    }
  }

  // Ne garder que les catégories qui contiennent au moins un produit visible
  const cats = (categories ?? []).filter((c) => (counts[c.id] ?? 0) > 0)
  const totalProducts = products?.length ?? 0

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-12">
      <nav
        className="mb-6 lg:mb-8 text-xs sm:text-sm text-ink-500"
        aria-label="Fil d'Ariane"
      >
        <Link href="/" className="hover:text-berry-600 transition-colors">
          Accueil
        </Link>
        <span className="mx-2 text-ink-300">/</span>
        <span className="text-ink-900">Catégories</span>
      </nav>

      <header className="mb-8 lg:mb-12">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-berry-600 mb-3">
          Explorer
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink-900 tracking-tight leading-tight">
          Que cherchez-vous&nbsp;?
        </h1>
        <p className="mt-4 text-sm sm:text-base text-ink-500 max-w-xl leading-relaxed">
          {cats.length > 0 ? (
            <>
              {cats.length} famille{cats.length > 1 ? 's' : ''} de douceurs,
              préparée{cats.length > 1 ? 's' : ''} par les pâtissiers de Bamako.
              {totalProducts > 0 && (
                <>
                  {' '}
                  <span className="text-ink-700">
                    <strong className="font-semibold text-ink-900 tabular-nums">
                      {totalProducts}
                    </strong>{' '}
                    création{totalProducts > 1 ? 's' : ''} disponible
                    {totalProducts > 1 ? 's' : ''}.
                  </span>
                </>
              )}
            </>
          ) : (
            'Les premières familles de douceurs arrivent bientôt.'
          )}
        </p>
      </header>

      {cats.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-5">
          {cats.map((cat) => {
            const theme = getCategoryTheme(cat.slug)
            const Icon = theme.icon
            const count = counts[cat.id] ?? 0

            return (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                aria-label={`${cat.name}, ${count} création${count > 1 ? 's' : ''}`}
                className={cn(
                  'group relative flex flex-col overflow-hidden rounded-2xl border bg-gradient-to-br transition-all duration-200',
                  theme.gradient,
                  'border-cream-300/80',
                  theme.hoverBorder,
                  'hover:shadow-md hover:-translate-y-0.5'
                )}
              >
                <div className="flex items-center justify-center px-4 pt-6 pb-4 sm:pt-8 sm:pb-5">
                  <div
                    className={cn(
                      'flex items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-110',
                      'h-16 w-16 sm:h-20 sm:w-20',
                      'bg-white/70',
                      theme.iconColor
                    )}
                  >
                    <Icon
                      className="h-8 w-8 sm:h-10 sm:w-10"
                      strokeWidth={1.75}
                    />
                  </div>
                </div>

                <div className="px-3 pb-3 sm:px-4 sm:pb-4">
                  <p className="font-serif font-semibold text-ink-900 text-sm sm:text-base lg:text-lg leading-tight line-clamp-2">
                    {cat.name}
                  </p>
                  <p className="mt-1.5 sm:mt-2 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-ink-600">
                    <span className="tabular-nums">{count}</span>
                    création{count > 1 ? 's' : ''}
                  </p>
                </div>

                <div className="hidden sm:flex absolute top-3 right-3 h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                  <ChevronRight className={cn('h-4 w-4', theme.iconColor)} />
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-cream-300 bg-cream-100 p-12 text-center">
          <p className="text-sm text-ink-500 mb-3">
            Aucune catégorie n&apos;est disponible pour le moment.
          </p>
          <Link
            href="/vendeur/inscription"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-berry-600 hover:text-berry-700"
          >
            Vous êtes pâtissier&nbsp;? Rejoignez-nous
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  )
}