import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { io } from 'next/cache'
import { Store as StoreIcon, MapPin, Clock, AlertCircle } from 'lucide-react'
import { createPublicClient } from '@/lib/supabase/public'
import { Card, CardContent } from '@/components/ui/card'
import { ProductGallery } from '@/components/products/product-gallery'
import { AddToCartButton } from '@/components/products/add-to-cart-button'

export const instant = false

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('products')
    .select('name, description')
    .eq('slug', slug)
    .maybeSingle()

  if (!data) return { title: 'Produit introuvable' }

  return {
    title: data.name,
    description: data.description?.slice(0, 160) ?? undefined,
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await io()
  const { slug } = await params

  const supabase = createPublicClient()
  const { data: product } = await supabase
    .from('products')
    .select(
      `
      id, slug, name, description, base_price, availability,
      preparation_minutes, ingredients, allergens,
      product_images ( url, is_primary, display_order ),
      product_categories ( name, slug ),
      stores ( id, name, slug, logo_url, city, district )
    `
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .eq('moderation_status', 'approved')
    .maybeSingle()

  if (!product) notFound()

  const store: any = product.stores
  const category: any = product.product_categories
  const images = (product.product_images ?? []).sort(
    (a: any, b: any) => a.display_order - b.display_order
  )

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 lg:px-8">
      <nav className="mb-6 text-sm text-gray-500">
        <Link href="/" className="hover:text-chocolate-600">Accueil</Link>
        {category && (
          <>
            {' / '}
            <Link
              href={`/categories/${category.slug}`}
              className="hover:text-chocolate-600"
            >
              {category.name}
            </Link>
          </>
        )}
        {' / '}
        <span className="text-chocolate-900">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Galerie */}
        <div>
          <ProductGallery images={images} productName={product.name} />
        </div>

        {/* Infos */}
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-chocolate-900">
              {product.name}
            </h1>
            <p className="text-3xl font-bold text-chocolate-700 mt-3">
              {product.base_price.toLocaleString('fr-FR')} FCFA
            </p>
          </div>

          {store && (
            <Link
              href={`/boutiques/${store.slug}`}
              className="flex items-center gap-3 p-3 rounded-lg border border-chocolate-100 hover:border-chocolate-300 hover:bg-cream-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-chocolate-100 flex items-center justify-center overflow-hidden shrink-0">
                {store.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={store.logo_url}
                    alt={store.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <StoreIcon className="h-5 w-5 text-chocolate-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-chocolate-900 truncate">
                  {store.name}
                </p>
                {(store.district || store.city) && (
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {[store.district, store.city].filter(Boolean).join(', ')}
                  </p>
                )}
              </div>
            </Link>
          )}

          {product.description && (
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-chocolate-700 mb-2">
                Description
              </h2>
              <p className="text-gray-700 whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {product.preparation_minutes && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="h-4 w-4 text-chocolate-500" />
              Préparation : {product.preparation_minutes} min
            </div>
          )}

          <AddToCartButton
            productId={product.id}
            availability={product.availability}
            productSlug={product.slug}
          />

          {(product.ingredients || product.allergens) && (
            <Card>
              <CardContent className="p-4 space-y-3 text-sm">
                {product.ingredients && (
                  <div>
                    <p className="font-semibold text-chocolate-900 mb-1">
                      Ingrédients
                    </p>
                    <p className="text-gray-700">{product.ingredients}</p>
                  </div>
                )}
                {product.allergens && (
                  <div>
                    <p className="font-semibold text-chocolate-900 mb-1 flex items-center gap-1">
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                      Allergènes
                    </p>
                    <p className="text-gray-700">{product.allergens}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}