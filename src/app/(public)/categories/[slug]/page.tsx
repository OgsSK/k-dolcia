import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { io } from 'next/cache'
import { createPublicClient } from '@/lib/supabase/public'
import { ProductCard, type ProductCardData } from '@/components/products/product-card'

export const instant = false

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
    .maybeSingle()

  return {
    title: data?.name ?? 'Catégorie',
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
    .select('id, name')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  if (!category) notFound()

  const { data: products } = await supabase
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

  const cards: ProductCardData[] = (products ?? []).map((p: any) => {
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-chocolate-900">{category.name}</h1>
        <p className="text-gray-600 mt-2">
          {cards.length} produit{cards.length > 1 ? 's' : ''} disponible
          {cards.length > 1 ? 's' : ''}
        </p>
      </div>

      {cards.length === 0 ? (
        <div className="rounded-xl border border-chocolate-100 bg-white p-12 text-center">
          <p className="text-chocolate-900 font-medium">
            Aucun produit dans cette catégorie pour le moment
          </p>
          <p className="text-sm text-gray-600 mt-2">
            Revenez bientôt découvrir de nouvelles créations.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {cards.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}