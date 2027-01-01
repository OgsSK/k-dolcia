// src/lib/seller/get-is-seller.ts

import { cache } from 'react'
import { io } from 'next/cache'
import { createClient, getCurrentUser } from '@/lib/supabase/server'

/**
 * Retourne true si l'utilisateur connecté est un vendeur actif
 * (profil vendeur existant et non downgradé via deleted_at).
 *
 * Source unique de vérité pour Hero, Footer, etc.
 * ⚠️ Le Header lit user_profiles.role (autre source) — les deux doivent rester cohérents.
 */
export const getIsSeller = cache(async () => {
  await io()
  const user = await getCurrentUser()
  if (!user) return false

  const supabase = await createClient()
  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, deleted_at')
    .eq('user_id', user.id)
    .maybeSingle()

  return Boolean(seller) && !seller?.deleted_at
})