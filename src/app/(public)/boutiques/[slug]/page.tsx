import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { io } from 'next/cache'
import { MapPin, Star, Phone } from 'lucide-react'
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
    .from('stores')
    .select('name, description')
    .eq('slug', slug)
    .maybeSingle()

  if (!data) return { title: 'Boutique introuvable' }

  return {
    title: data.name,
    description: data.description?.slice(0, 160) ?? undefined,
  }
}

export default async function StorePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await io()
  const { slug } = await params

  const supabase = createPublicClient()
  const { data: store } = await supabase
    .from('stores')
    .select(
      `
      id, slug, name, description, logo_url, cover_url, phone,
      city, district, landmark, average_rating, total_reviews, is_open
    `
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .maybeSingle()

  if (!store) notFound()

  const { data: products } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, base_price, availability,
      product_images ( url, is_primary, display_order )
    `
    )
    .eq('store_id', store.id)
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
      store_name: store.name,
      store_slug: store.slug,
    }
  })

  return (
    <div>
      {/* Cover */}
      <div className="relative h-48 sm:h-64 bg-cream-100 overflow-hidden">
        {store.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={store.cover_url}
            alt={store.name}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        {/* Header */}
        <div className="-mt-12 mb-8">
          <div className="flex items-end gap-4 flex-wrap">
            <div className="w-24 h-24 rounded-2xl border-4 border-cream-50 bg-white overflow-hidden shrink-0 flex items-center justify-center shadow-md">
              {store.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={store.logo_url}
                  alt={store.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-chocolate-600 font-bold text-4xl">
                  {store.name.slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h1 className="text-3xl font-bold text-chocolate-900">
                {store.name}
              </h1>
              <div className="flex items-center gap-3 text-sm text-gray-600 mt-1 flex-wrap">
                {(store.district || store.city) && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {[store.district, store.city].filter(Boolean).join(', ')}
                  </span>
                )}
                {store.total_reviews > 0 && (
                  <span className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {store.average_rating.toFixed(1)} ({store.total_reviews} avis)
                  </span>
                )}
                {store.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    {store.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          {store.description && (
            <p className="text-gray-700 mt-6 max-w-2xl whitespace-pre-line">
              {store.description}
            </p>
          )}
        </div>

        {/* Produits */}
        <div className="pb-16">
          <h2 className="text-xl font-bold text-chocolate-900 mb-4">
            Nos produits ({cards.length})
          </h2>

          {cards.length === 0 ? (
            <div className="rounded-xl border border-chocolate-100 bg-white p-12 text-center">
              <p className="text-chocolate-900 font-medium">
                Aucun produit disponible pour le moment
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
      </div>
    </div>
  )
}