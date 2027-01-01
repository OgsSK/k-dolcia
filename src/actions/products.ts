// src/actions/products.ts

'use server'

import { refresh, revalidatePath, revalidateTag } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type ProductState =
  | { error: string }
  | { success: true; productId?: string }
  | null

const availabilityEnum = [
  'available',
  'on_reservation',
  'scheduled',
  'unavailable',
  'sold_out',
] as const

const productSchema = z.object({
  name: z.string().min(2, 'Nom trop court').max(120),
  description: z
    .string()
    .min(10, 'Description de 10 caractères minimum')
    .max(2000),
  category_id: z.string().uuid('Catégorie requise'),
  base_price: z.coerce.number().min(0, 'Prix invalide'),
  availability: z.enum(availabilityEnum).default('available'),
  preparation_minutes: z.coerce
    .number()
    .int()
    .min(0)
    .max(10080)
    .optional(),
  ingredients: z.string().max(1000).optional(),
  allergens: z.string().max(500).optional(),
  image_urls: z
    .array(z.string().url())
    .min(1, 'Au moins une image est requise')
    .max(5, 'Maximum 5 images'),
})

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

async function getSellerStore() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller) return { error: 'Profil vendeur introuvable' } as const
  if (seller.status !== 'approved')
    return { error: 'Compte vendeur non approuvé' } as const

  const { data: store } = await supabase
    .from('stores')
    .select('id, moderation_status')
    .eq('seller_id', seller.id)
    .maybeSingle()

  if (!store) return { error: 'Boutique introuvable' } as const
  if (store.moderation_status !== 'approved')
    return { error: 'Boutique non approuvée' } as const

  return { supabase, user, seller, store } as const
}

export async function createProduct(input: unknown): Promise<ProductState> {
  refresh()
  const parsed = productSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }

  const { supabase, store } = ctx
  const data = parsed.data
  const slug = `${slugify(data.name)}-${Math.random().toString(36).slice(2, 8)}`

  const { data: product, error } = await supabase
    .from('products')
    .insert({
      store_id: store.id,
      category_id: data.category_id,
      name: data.name,
      slug,
      description: data.description,
      base_price: data.base_price,
      availability: data.availability,
      preparation_minutes: data.preparation_minutes,
      ingredients: data.ingredients,
      allergens: data.allergens,
      moderation_status: 'approved',
      is_active: true,
    })
    .select('id')
    .single()

  if (error || !product) {
    return { error: 'Erreur lors de la création du produit' }
  }

  const imageInserts = data.image_urls.map((url, index) => ({
    product_id: product.id,
    url,
    display_order: index,
    is_primary: index === 0,
  }))

  const { error: imgError } = await supabase
    .from('product_images')
    .insert(imageInserts)

  if (imgError) {
    await supabase.from('products').delete().eq('id', product.id)
    return { error: "Erreur lors de l'enregistrement des images" }
  }

  // Récupère le slug boutique pour invalider /boutiques/[slug]
  const { data: storeRow } = await supabase
    .from('stores')
    .select('slug')
    .eq('id', store.id)
    .maybeSingle()

  // Invalidation cache 'use cache' + pages
  revalidateTag(`product:${slug}`)
  revalidatePath(`/produits/${slug}`)
  if (storeRow?.slug) {
    revalidateTag(`store:${storeRow.slug}`)
    revalidatePath(`/boutiques/${storeRow.slug}`)
  }
  revalidatePath('/vendeur/produits')
  revalidatePath('/boutiques')
  revalidatePath('/')
  return { success: true, productId: product.id }
}

export async function updateProduct(
  productId: string,
  input: unknown
): Promise<ProductState> {
  refresh()
  const parsed = productSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  // Ajoute `slug` au select pour pouvoir invalider le tag
  const { data: existing } = await supabase
    .from('products')
    .select('id, store_id, slug')
    .eq('id', productId)
    .maybeSingle()

  if (!existing || existing.store_id !== store.id) {
    return { error: 'Produit introuvable' }
  }

  const data = parsed.data

  const { error } = await supabase
    .from('products')
    .update({
      category_id: data.category_id,
      name: data.name,
      description: data.description,
      base_price: data.base_price,
      availability: data.availability,
      preparation_minutes: data.preparation_minutes,
      ingredients: data.ingredients,
      allergens: data.allergens,
    })
    .eq('id', productId)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  await supabase.from('product_images').delete().eq('product_id', productId)

  const imageInserts = data.image_urls.map((url, index) => ({
    product_id: productId,
    url,
    display_order: index,
    is_primary: index === 0,
  }))

  const { error: imgError } = await supabase
    .from('product_images')
    .insert(imageInserts)

  if (imgError) {
    return { error: "Erreur lors de l'enregistrement des images" }
  }

  // Récupère le slug boutique
  const { data: storeRow } = await supabase
    .from('stores')
    .select('slug')
    .eq('id', store.id)
    .maybeSingle()

  // Invalidation cache 'use cache' + pages
  revalidateTag(`product:${existing.slug}`)
  revalidatePath(`/produits/${existing.slug}`)
  if (storeRow?.slug) {
    revalidateTag(`store:${storeRow.slug}`)
    revalidatePath(`/boutiques/${storeRow.slug}`)
  }
  revalidatePath('/vendeur/produits')
  revalidatePath(`/vendeur/produits/${productId}`)
  revalidatePath('/boutiques')
  revalidatePath('/')
  return { success: true, productId }
}

export async function deleteProduct(productId: string): Promise<ProductState> {
  refresh()
  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { data: existing } = await supabase
    .from('products')
    .select('id, store_id, slug')
    .eq('id', productId)
    .maybeSingle()

  if (!existing || existing.store_id !== store.id) {
    return { error: 'Produit introuvable' }
  }

  await supabase
    .from('products')
    .update({ is_active: false })
    .eq('id', productId)

  // Invalidation
  if (existing.slug) {
    revalidateTag(`product:${existing.slug}`)
    revalidatePath(`/produits/${existing.slug}`)
  }
  revalidatePath('/vendeur/produits')
  revalidatePath('/')
  return { success: true }
}