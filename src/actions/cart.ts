'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type CartActionState =
  | { error: string; code?: string }
  | { success: true; cartId: string }
  | null

export async function addToCartAction(
  productId: string,
  quantity: number
): Promise<CartActionState> {
  if (quantity < 1 || quantity > 99) return { error: 'Quantité invalide' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Vous devez être connecté', code: 'not_authenticated' }

  const { data: product } = await supabase
    .from('products')
    .select('id, store_id, base_price, availability, is_active, moderation_status')
    .eq('id', productId)
    .maybeSingle()

  if (!product || !product.is_active || product.moderation_status !== 'approved') {
    return { error: 'Produit indisponible' }
  }
  if (product.availability === 'unavailable' || product.availability === 'sold_out') {
    return { error: 'Produit indisponible' }
  }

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
    if (error || !newCart) return { error: 'Erreur lors de la création du panier' }
    cartId = newCart.id
  }

  const { data: existingItem } = await supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('cart_id', cartId)
    .eq('product_id', productId)
    .is('variant_id', null)
    .maybeSingle()

  if (existingItem) {
    const { error } = await supabase
      .from('cart_items')
      .update({ quantity: existingItem.quantity + quantity })
      .eq('id', existingItem.id)
    if (error) return { error: 'Erreur lors de la mise à jour' }
  } else {
    const { error } = await supabase.from('cart_items').insert({
      cart_id: cartId,
      product_id: productId,
      quantity,
      unit_price: product.base_price,
    })
    if (error) return { error: "Erreur lors de l'ajout" }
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

export async function removeCartItemAction(itemId: string): Promise<CartActionState> {
  const supabase = await createClient()
  const { error } = await supabase.from('cart_items').delete().eq('id', itemId)
  if (error) return { error: 'Erreur lors de la suppression' }

  revalidatePath('/panier')
  revalidatePath('/', 'layout')
  return { success: true, cartId: '' }
}