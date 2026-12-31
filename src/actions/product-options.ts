'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export type OptionState =
  | { error: string }
  | { success: true; id?: string }
  | null

async function requireAuth() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const
  return { supabase, user } as const
}

async function checkProductOwnership(productId: string, userId: string) {
  const admin = createAdminClient()
  const { data: product } = await admin
    .from('products')
    .select('id, store_id, slug, stores(seller_id)')
    .eq('id', productId)
    .maybeSingle()

  if (!product) return null
  const store: any = product.stores
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id')
    .eq('id', store?.seller_id)
    .eq('user_id', userId)
    .maybeSingle()

  if (!seller) return null
  return { product, store }
}

async function checkGroupOwnership(groupId: string, userId: string) {
  const admin = createAdminClient()
  const { data: group } = await admin
    .from('product_option_groups')
    .select('id, product_id, products(slug, stores(seller_id))')
    .eq('id', groupId)
    .maybeSingle()

  if (!group) return null
  const product: any = group.products
  const store: any = product?.stores
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id')
    .eq('id', store?.seller_id)
    .eq('user_id', userId)
    .maybeSingle()

  if (!seller) return null
  return { group, product, store }
}

async function checkOptionOwnership(optionId: string, userId: string) {
  const admin = createAdminClient()
  const { data: option } = await admin
    .from('product_options')
    .select(
      'id, group_id, product_option_groups(id, product_id, products(slug, stores(seller_id)))'
    )
    .eq('id', optionId)
    .maybeSingle()

  if (!option) return null
  const group: any = option.product_option_groups
  const product: any = group?.products
  const store: any = product?.stores
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id')
    .eq('id', store?.seller_id)
    .eq('user_id', userId)
    .maybeSingle()

  if (!seller) return null
  return { option, group, product, store }
}

const imageUrlSchema = z
  .string()
  .url()
  .nullable()
  .optional()
  .or(z.literal(''))

const groupSchema = z.object({
  name: z.string().min(1, 'Nom requis').max(60),
  selection_type: z.enum(['single', 'multiple']),
  is_required: z.boolean().default(true),
  image_url: imageUrlSchema,
})

const optionSchema = z.object({
  name: z.string().min(1, 'Nom requis').max(60),
  price_delta: z.number().min(0, 'Prix invalide').max(1000000),
  is_default: z.boolean().default(false),
  is_active: z.boolean().default(true),
  image_url: imageUrlSchema,
})

function normalizeImage(v: string | null | undefined): string | null {
  if (!v) return null
  const t = v.trim()
  return t.length > 0 ? t : null
}

export async function createOptionGroupAction(
  productId: string,
  input: unknown
): Promise<OptionState> {
  refresh()
  const parsed = groupSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const auth = await requireAuth()
  if ('error' in auth) return { error: auth.error }
  const { supabase, user } = auth

  const own = await checkProductOwnership(productId, user.id)
  if (!own) return { error: 'Non autorisé' }

  const admin = createAdminClient()
  const { data: existing } = await admin
    .from('product_option_groups')
    .select('display_order')
    .eq('product_id', productId)
    .order('display_order', { ascending: false })
    .limit(1)

  const nextOrder =
    existing?.[0]?.display_order != null
      ? existing[0].display_order + 1
      : 0

  const { data, error } = await supabase
    .from('product_option_groups')
    .insert({
      product_id: productId,
      name: parsed.data.name.trim(),
      selection_type: parsed.data.selection_type,
      is_required: parsed.data.is_required,
      image_url: normalizeImage(parsed.data.image_url),
      display_order: nextOrder,
    })
    .select('id')
    .single()

  if (error || !data) {
    console.error('[product-options] create group failed:', error)
    return { error: 'Erreur lors de la création' }
  }

  revalidatePath(`/vendeur/produits/${productId}`)
  revalidatePath(`/produits/${own.product.slug}`)
  return { success: true, id: data.id }
}

export async function updateOptionGroupAction(
  groupId: string,
  input: unknown
): Promise<OptionState> {
  refresh()
  const parsed = groupSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const auth = await requireAuth()
  if ('error' in auth) return { error: auth.error }
  const { supabase, user } = auth

  const own = await checkGroupOwnership(groupId, user.id)
  if (!own) return { error: 'Non autorisé' }

  const { error } = await supabase
    .from('product_option_groups')
    .update({
      name: parsed.data.name.trim(),
      selection_type: parsed.data.selection_type,
      is_required: parsed.data.is_required,
      image_url: normalizeImage(parsed.data.image_url),
      updated_at: new Date().toISOString(),
    })
    .eq('id', groupId)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  revalidatePath(`/vendeur/produits/${own.group.product_id}`)
  revalidatePath(`/produits/${own.product.slug}`)
  return { success: true, id: groupId }
}

export async function deleteOptionGroupAction(
  groupId: string
): Promise<OptionState> {
  refresh()
  const auth = await requireAuth()
  if ('error' in auth) return { error: auth.error }
  const { supabase, user } = auth

  const own = await checkGroupOwnership(groupId, user.id)
  if (!own) return { error: 'Non autorisé' }

  const { error } = await supabase
    .from('product_option_groups')
    .delete()
    .eq('id', groupId)

  if (error) return { error: 'Erreur lors de la suppression' }

  revalidatePath(`/vendeur/produits/${own.group.product_id}`)
  revalidatePath(`/produits/${own.product.slug}`)
  return { success: true }
}

export async function createOptionAction(
  groupId: string,
  input: unknown
): Promise<OptionState> {
  refresh()
  const parsed = optionSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const auth = await requireAuth()
  if ('error' in auth) return { error: auth.error }
  const { supabase, user } = auth

  const own = await checkGroupOwnership(groupId, user.id)
  if (!own) return { error: 'Non autorisé' }

  const admin = createAdminClient()

  if (parsed.data.is_default) {
    await admin
      .from('product_options')
      .update({ is_default: false })
      .eq('group_id', groupId)
  }

  const { data: existing } = await admin
    .from('product_options')
    .select('display_order')
    .eq('group_id', groupId)
    .order('display_order', { ascending: false })
    .limit(1)

  const nextOrder =
    existing?.[0]?.display_order != null
      ? existing[0].display_order + 1
      : 0

  const { data, error } = await supabase
    .from('product_options')
    .insert({
      group_id: groupId,
      name: parsed.data.name.trim(),
      price_delta: parsed.data.price_delta,
      is_default: parsed.data.is_default,
      display_order: nextOrder,
      is_active: parsed.data.is_active,
      image_url: normalizeImage(parsed.data.image_url),
    })
    .select('id')
    .single()

  if (error || !data) {
    console.error('[product-options] create option failed:', error)
    return { error: 'Erreur lors de la création' }
  }

  revalidatePath(`/vendeur/produits/${own.group.product_id}`)
  revalidatePath(`/produits/${own.product.slug}`)
  return { success: true, id: data.id }
}

export async function updateOptionAction(
  optionId: string,
  input: unknown
): Promise<OptionState> {
  refresh()
  const parsed = optionSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const auth = await requireAuth()
  if ('error' in auth) return { error: auth.error }
  const { supabase, user } = auth

  const own = await checkOptionOwnership(optionId, user.id)
  if (!own) return { error: 'Non autorisé' }

  const admin = createAdminClient()

  if (parsed.data.is_default) {
    await admin
      .from('product_options')
      .update({ is_default: false })
      .eq('group_id', own.option.group_id)
      .neq('id', optionId)
  }

  const { error } = await supabase
    .from('product_options')
    .update({
      name: parsed.data.name.trim(),
      price_delta: parsed.data.price_delta,
      is_default: parsed.data.is_default,
      is_active: parsed.data.is_active,
      image_url: normalizeImage(parsed.data.image_url),
      updated_at: new Date().toISOString(),
    })
    .eq('id', optionId)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  revalidatePath(`/vendeur/produits/${own.group.product_id}`)
  revalidatePath(`/produits/${own.product.slug}`)
  return { success: true, id: optionId }
}

export async function deleteOptionAction(
  optionId: string
): Promise<OptionState> {
  refresh()
  const auth = await requireAuth()
  if ('error' in auth) return { error: auth.error }
  const { supabase, user } = auth

  const own = await checkOptionOwnership(optionId, user.id)
  if (!own) return { error: 'Non autorisé' }

  const { error } = await supabase
    .from('product_options')
    .delete()
    .eq('id', optionId)

  if (error) return { error: 'Erreur lors de la suppression' }

  revalidatePath(`/vendeur/produits/${own.group.product_id}`)
  revalidatePath(`/produits/${own.product.slug}`)
  return { success: true }
}