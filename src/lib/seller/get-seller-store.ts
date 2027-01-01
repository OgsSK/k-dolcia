// src/lib/seller/get-seller-store.ts
import 'server-only'
import { createClient } from '@/lib/supabase/server'

export type SellerStoreContext =
  | { error: string }
  | {
      supabase: Awaited<ReturnType<typeof createClient>>
      user: { id: string; email?: string | null }
      seller: { id: string; status: string }
      store: {
        id: string
        name: string
        slug: string
        moderation_status: string
        auto_assign_drivers: boolean
        [key: string]: unknown
      }
    }

/**
 * Retourne la boutique active du vendeur connecté.
 *
 * ✅ Filtre `deleted_at IS NULL` : après suppression, un vendeur peut
 *    avoir plusieurs lignes dans `stores` (1 active + N soft-deleted).
 *    Sans filtre, `.maybeSingle()` lève PGRST116 → `store = null`.
 *
 * Protégé par l'index unique `stores_one_active_per_seller_idx`
 * (au plus 1 boutique non-deleted par vendeur).
 */
export async function getSellerStore(): Promise<SellerStoreContext> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller) return { error: 'Profil vendeur introuvable' }
  if (seller.status !== 'approved') {
    return { error: 'Compte vendeur non approuvé' }
  }

  const { data: store, error: storeError } = await supabase
    .from('stores')
    .select('*')
    .eq('seller_id', seller.id)
    .is('deleted_at', null) // ← le fix critique
    .maybeSingle()

  if (storeError) {
    console.error('[getSellerStore] stores query failed:', storeError)
    return { error: 'Erreur lors de la récupération de la boutique' }
  }
  if (!store) return { error: 'Boutique introuvable' }

  return { supabase, user, seller, store }
}