'use server'

import { refresh, revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { FavoriteState } from './favorites-types'

export async function getFavoriteIdsAction(): Promise<{
  authenticated: boolean
  productIds: string[]
  storeIds: string[]
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { authenticated: false, productIds: [], storeIds: [] }
  }

  const { data } = await supabase
    .from('favorites')
    .select('product_id, store_id')
    .eq('user_id', user.id)

  return {
    authenticated: true,
    productIds: (data ?? [])
      .map((f) => f.product_id)
      .filter((v): v is string => !!v),
    storeIds: (data ?? [])
      .map((f) => f.store_id)
      .filter((v): v is string => !!v),
  }
}

export async function toggleFavoriteProductAction(
  productId: string
): Promise<FavoriteState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: existing } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', user.id)
    .eq('product_id', productId)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('id', existing.id)
    if (error) return { error: 'Erreur' }
    revalidatePath('/compte/favoris')
    return { success: true, isFavorite: false }
  }

  const { error } = await supabase.from('favorites').insert({
    user_id: user.id,
    product_id: productId,
    store_id: null,
  })
  if (error) return { error: 'Erreur' }
  revalidatePath('/compte/favoris')
  return { success: true, isFavorite: true }
}

export async function toggleFavoriteStoreAction(
  storeId: string
): Promise<FavoriteState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: existing } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', user.id)
    .eq('store_id', storeId)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('id', existing.id)
    if (error) return { error: 'Erreur' }
    revalidatePath('/compte/favoris')
    return { success: true, isFavorite: false }
  }

  const { error } = await supabase.from('favorites').insert({
    user_id: user.id,
    store_id: storeId,
    product_id: null,
  })
  if (error) return { error: 'Erreur' }
  revalidatePath('/compte/favoris')
  return { success: true, isFavorite: true }
}

export async function removeFavoriteByIdAction(
  favoriteId: string
): Promise<FavoriteState> {
  refresh()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { error } = await supabase
    .from('favorites')
    .delete()
    .eq('id', favoriteId)
    .eq('user_id', user.id)

  if (error) return { error: 'Erreur' }

  revalidatePath('/compte/favoris')
  return { success: true, isFavorite: false }
}