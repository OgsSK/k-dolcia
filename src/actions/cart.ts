// src/actions/cart.ts

'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type CartActionState =
  | { error: string; code?: string }
  | { success: true; cartId: string }
  | null

export interface SelectedOptionInput {
  group_id: string
  option_id: string
}

export interface SelectedOptionSnapshot {
  group_id: string
  group_name: string
  option_id: string
  option_name: string
  price_delta: number
  image_url?: string | null
}

function optionsKey(
  opts: Array<{ group_id: string; option_id: string }> | null | undefined
): string {
  if (!opts || opts.length === 0) return ''
  return opts
    .map((o) => `${o.group_id}:${o.option_id}`)
    .sort()
    .join('|')
}

export async function addToCartAction(
  productId: string,
  quantity: number,
  selectedOptions?: SelectedOptionInput[]
): Promise<CartActionState> {
  if (quantity < 1 || quantity > 99) return { error: 'Quantité invalide' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user)
    return { error: 'Vous devez être connecté', code: 'not_authenticated' }

  const { data: product } = await supabase
    .from('products')
    .select(
      'id, store_id, base_price, availability, is_active, moderation_status'
    )
    .eq('id', productId)
    .maybeSingle()

  if (
    !product ||
    !product.is_active ||
    product.moderation_status !== 'approved'
  ) {
    return { error: 'Produit indisponible' }
  }
  if (
    product.availability === 'unavailable' ||
    product.availability === 'sold_out'
  ) {
    return { error: 'Produit indisponible' }
  }

  // ============================================================
  // Validation des options + calcul du prix serveur
  // ============================================================
  const { data: groups } = await supabase
    .from('product_option_groups')
    .select(
      `
      id, name, selection_type, is_required,
      product_options ( id, name, price_delta, is_active, image_url )
    `
    )
    .eq('product_id', productId)

  const validGroups = groups ?? []
  const selected = selectedOptions ?? []

  // Vérifier que chaque groupe obligatoire a au moins une option sélectionnée
  for (const g of validGroups) {
    if (g.is_required) {
      const has = selected.some((s) => s.group_id === g.id)
      if (!has) {
        return { error: `Veuillez choisir une option pour « ${g.name} »` }
      }
    }
  }

  // Vérifier que chaque option sélectionnée appartient bien au produit et est active
  const snapshot: SelectedOptionSnapshot[] = []
  let optionsPrice = 0

  for (const sel of selected) {
    const group = validGroups.find((g) => g.id === sel.group_id)
    if (!group) {
      return { error: 'Option invalide (groupe introuvable)' }
    }

    // Choix unique : pas plus d'une option par groupe
    if (group.selection_type === 'single') {
      const count = selected.filter((s) => s.group_id === group.id).length
      if (count > 1) {
        return {
          error: `Une seule option est autorisée pour « ${group.name} »`,
        }
      }
    }

    const opt = (group.product_options ?? []).find(
      (o: any) => o.id === sel.option_id
    )
    if (!opt || !opt.is_active) {
      return { error: 'Option invalide ou inactive' }
    }

    snapshot.push({
      group_id: group.id,
      group_name: group.name,
      option_id: opt.id,
      option_name: opt.name,
      price_delta: Number(opt.price_delta) || 0,
      image_url: opt.image_url ?? null,
    })
    optionsPrice += Number(opt.price_delta) || 0
  }

  // Tri canonique pour un stockage stable
  snapshot.sort((a, b) =>
    a.group_id === b.group_id
      ? a.option_id.localeCompare(b.option_id)
      : a.group_id.localeCompare(b.group_id)
  )

  const unitPrice = Number(product.base_price) + optionsPrice

  // ============================================================
  // Panier
  // ============================================================
  const { data: existingCart } = await supabase
    .from('carts')
    .select('id, store_id')
    .eq('user_id', user.id)
    .maybeSingle()

  let cartId: string

  if (existingCart) {
    if (existingCart.store_id !== product.store_id) {
      return {
        error:
          "Votre panier contient déjà des produits d'une autre boutique. Videz-le avant d'ajouter ce produit.",
        code: 'mono_store',
      }
    }
    cartId = existingCart.id
  } else {
    const { data: newCart, error } = await supabase
      .from('carts')
      .insert({ user_id: user.id, store_id: product.store_id })
      .select('id')
      .single()
    if (error || !newCart)
      return { error: 'Erreur lors de la création du panier' }
    cartId = newCart.id
  }

  // Récupérer les lignes existantes pour ce produit et dédupliquer par options
  const { data: existingItems } = await supabase
    .from('cart_items')
    .select('id, quantity, selected_options')
    .eq('cart_id', cartId)
    .eq('product_id', productId)

  const canonicalKey = optionsKey(selected)
  const matchingItem = (existingItems ?? []).find(
    (it: any) => optionsKey(it.selected_options) === canonicalKey
  )

  const selectedOptionsJson = snapshot.length > 0 ? snapshot : null

  if (matchingItem) {
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity: matchingItem.quantity + quantity })
      .eq('id', matchingItem.id)
    if (error) return { error: 'Erreur lors de la mise à jour' }
  } else {
    const { error } = await supabase.from('cart_items').insert({
      cart_id: cartId,
      product_id: productId,
      quantity,
      unit_price: unitPrice,
      selected_options: selectedOptionsJson,
    })
    if (error) {
      console.error('[cart] insert failed:', error)
      return { error: "Erreur lors de l'ajout" }
    }
  }

  revalidatePath('/', 'layout')
  return { success: true, cartId }
}

export async function updateCartItemQuantityAction(
  itemId: string,
  quantity: number
): Promise<CartActionState> {
  if (quantity < 1) return removeCartItemAction(itemId)
  if (quantity > 99) return { error: 'Quantité maximale 99' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('cart_items')
    .update({ quantity })
    .eq('id', itemId)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  revalidatePath('/panier')
  revalidatePath('/', 'layout')
  return { success: true, cartId: '' }
}

export async function removeCartItemAction(
  itemId: string
): Promise<CartActionState> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', itemId)
  if (error) return { error: 'Erreur lors de la suppression' }

  revalidatePath('/panier')
  revalidatePath('/', 'layout')
  return { success: true, cartId: '' }
}