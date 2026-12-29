import type { Metadata } from 'next'
import { io } from 'next/cache'
import { Search } from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import { ProductCard, type ProductCardData } from '@/components/products/product-card'

export const metadata: Metadata = {
  title: 'Recherche',
}

export const instant = false

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  await io()
  const { q } = await searchParams
  const query = (q ?? '').trim()

  let cards: ProductCardData[] = []

  if (query.length >= 2) {
    const supabase = createPublicClient()
    const pattern = `%${query}%`

    const { data: products } = await supabase
      .from('products')
      .select(
        `
        id, slug, name, base_price, availability,
        product_images ( url, is_primary, display_order ),
        stores ( name, slug )
      `
      )
      .eq('is_active', true)
      .eq('moderation_status', 'approved')
      .ilike('name', pattern)
      .limit(50)

    cards = (products ?? []).map((p: any) => {
      const imgs = p.product_images ?? []
      const primary =
        imgs.find((i: any) => i.is_primary)?.url ??
        [...imgs].sort((a: any, b: any) => a.display_order - b.display_order)[0]?.url ??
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
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-chocolate-900">Recherche</h1>
        {query && (
          <p className="text-gray-600 mt-2">
            {cards.length} résultat{cards.length > 1 ? 's' : ''} pour «{' '}
            <strong>{query}</strong> »
          </p>
        )}
      </div>

      {!query && (
        <div className="rounded-xl border border-chocolate-100 bg-white p-12 text-center">
          <Search className="h-10 w-10 text-chocolate-400 mx-auto mb-3" />
          <p className="text-chocolate-900 font-medium">
            Que cherchez-vous ?
          </p>
          <p className="text-sm text-gray-600 mt-2">
            Utilisez la barre de recherche pour trouver un dessert ou une boutique.
          </p>
        </div>
      )}

      {query && query.length < 2 && (
        <div className="rounded-xl border border-chocolate-100 bg-white p-12 text-center">
          <p className="text-sm text-gray-600">
            Saisissez au moins 2 caractères pour lancer la recherche.
          </p>
        </div>
      )}

      {query && query.length >= 2 && cards.length === 0 && (
        <div className="rounded-xl border border-chocolate-100 bg-white p-12 text-center">
          <p className="text-chocolate-900 font-medium">
            Aucun résultat trouvé
          </p>
          <p className="text-sm text-gray-600 mt-2">
            Essayez avec un autre mot-clé ou parcourez les{' '}
            <a href="/categories" className="text-chocolate-600 hover:underline">
              catégories
            </a>
            .
          </p>
        </div>
      )}

      {cards.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {cards.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}