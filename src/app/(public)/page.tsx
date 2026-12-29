import Link from 'next/link'
import { Suspense } from 'react'
import { ArrowRight, Cake, IceCream, Cookie, Coffee } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/server'

async function CategoriesGrid() {
  const supabase = await createClient()
  const { data: categories } = await supabase
    .from('product_categories')
    .select('id, name, slug')
    .eq('is_active', true)
    .order('display_order')
    .limit(6)

  if (!categories || categories.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        Aucune catégorie pour le moment.
      </p>
    )
  }

  const icons = [Cake, Cookie, IceCream, Coffee, Cake, Cookie]

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((cat, i) => {
        const Icon = icons[i % icons.length]
        return (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className="group flex items-center gap-3 rounded-xl border border-chocolate-100 bg-white p-4 hover:border-chocolate-300 hover:shadow-sm transition-all"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-chocolate-50 text-chocolate-600 group-hover:bg-chocolate-100">
              <Icon className="h-5 w-5" />
            </div>
            <span className="text-sm font-medium text-chocolate-900">
              {cat.name}
            </span>
          </Link>
        )
      })}
    </div>
  )
}

function CategoriesSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-[76px] rounded-xl" />
      ))}
    </div>
  )
}

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-chocolate-100 bg-gradient-to-b from-cream-100 to-cream-50">
        <div className="mx-auto max-w-7xl px-4 py-16 lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-chocolate-900 leading-tight">
              Le sucré, livré près de chez vous.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-chocolate-700">
              Découvrez les créations de pâtissiers indépendants et de
              professionnels à Bamako. Commandez, savourez, recommencez.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/categories">
                  Explorer les catégories
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/vendeur/inscription">Devenir vendeur</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Catégories */}
      <section className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-chocolate-900">
              Que cherchez-vous ?
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Les grandes familles de douceurs disponibles
            </p>
          </div>
          <Link
            href="/categories"
            className="hidden sm:inline-flex items-center gap-1 text-sm font-medium text-chocolate-600 hover:text-chocolate-800"
          >
            Tout voir <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <Suspense fallback={<CategoriesSkeleton />}>
          <CategoriesGrid />
        </Suspense>
      </section>

      {/* Placeholder */}
      <section className="mx-auto max-w-7xl px-4 pb-16 lg:px-8">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-sm text-gray-600">
              🚧 Prochaines sections : boutiques recommandées, produits populaires,
              nouveautés...
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}