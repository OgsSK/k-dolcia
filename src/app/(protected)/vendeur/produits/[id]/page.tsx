import type { Metadata } from 'next'
import { redirect, notFound } from 'next/navigation'
import { io } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ProductForm } from '@/components/seller/product-form'
import { ProductDeleteButton } from '@/components/seller/product-delete-button'

export const metadata: Metadata = {
  title: 'Modifier le produit',
}

export const instant = false

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await io()
  const { id } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/connexion')

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') redirect('/vendeur')

  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('seller_id', seller.id)
    .maybeSingle()

  if (!store) redirect('/vendeur')

  const { data: product } = await supabase
    .from('products')
    .select(
      `
      id, store_id, name, description, category_id, base_price,
      availability, preparation_minutes, ingredients, allergens,
      product_images ( url, is_primary, display_order )
    `
    )
    .eq('id', id)
    .maybeSingle()

  if (!product || product.store_id !== store.id) notFound()

  const { data: categories } = await supabase
    .from('product_categories')
    .select('id, name')
    .eq('is_active', true)
    .order('display_order')

  const imageUrls = [...(product.product_images ?? [])]
    .sort((a: any, b: any) => a.display_order - b.display_order)
    .map((img: any) => img.url)

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-chocolate-900">
            Modifier le produit
          </h1>
          <p className="text-sm text-gray-600 mt-1">{product.name}</p>
        </div>
        <ProductDeleteButton productId={product.id} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informations du produit</CardTitle>
          <CardDescription>
            Tous les champs marqués * sont obligatoires
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProductForm
            categories={categories ?? []}
            initialData={{
              id: product.id,
              name: product.name,
              description: product.description ?? '',
              category_id: product.category_id ?? '',
              base_price: product.base_price,
              availability: product.availability,
              preparation_minutes: product.preparation_minutes,
              ingredients: product.ingredients,
              allergens: product.allergens,
              image_urls: imageUrls,
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}