// src/app/(protected)/vendeur/produits/[id]/page.tsx

import type { Metadata } from 'next'
import { redirect, notFound } from 'next/navigation'
import { io } from 'next/cache'
import { Package } from 'lucide-react'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ProductForm } from '@/components/seller/product-form'
import { ProductDeleteButton } from '@/components/seller/product-delete-button'
import { ProductOptionsEditor } from '@/components/seller/product-options-editor'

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
  const user = await getCurrentUser()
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
    .is('deleted_at', null) // ✅ filtre les boutiques soft-deleted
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

  // ✅ Sélection enrichie avec image_url sur le groupe ET les options
  const { data: optionGroupsRaw } = await supabase
    .from('product_option_groups')
    .select(
      `
      id, product_id, name, selection_type, is_required, display_order, image_url,
      product_options ( id, group_id, name, price_delta, is_default, display_order, is_active, image_url )
    `
    )
    .eq('product_id', product.id)
    .order('display_order')

  const optionGroups = (optionGroupsRaw ?? []).map((g: any) => ({
    id: g.id,
    product_id: g.product_id,
    name: g.name,
    selection_type: g.selection_type as 'single' | 'multiple',
    is_required: g.is_required,
    display_order: g.display_order,
    image_url: g.image_url ?? null,
    options: (g.product_options ?? [])
      .map((o: any) => ({
        id: o.id,
        group_id: o.group_id,
        name: o.name,
        price_delta: Number(o.price_delta) || 0,
        is_default: !!o.is_default,
        display_order: o.display_order,
        is_active: !!o.is_active,
        image_url: o.image_url ?? null,
      }))
      .sort((a: any, b: any) => a.display_order - b.display_order),
  }))

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">
            Modifier le produit
          </h1>
          <p className="text-sm text-ink-500 mt-1">{product.name}</p>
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Package className="h-4 w-4 text-berry-600" />
            Variantes et options
          </CardTitle>
          <CardDescription>
            Proposez plusieurs versions du produit (tailles, parfums,
            garnitures...) avec des prix différents.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProductOptionsEditor
            productId={product.id}
            groups={optionGroups}
          />
        </CardContent>
      </Card>
    </div>
  )
}