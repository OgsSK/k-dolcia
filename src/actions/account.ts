// src/actions/account.ts

'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export type AccountState =
  | { error: string }
  | { success: string }
  | null

const ACTIVE_ORDER_STATUSES = [
  'pending_confirmation',
  'accepted',
  'preparing',
  'ready_for_pickup',
  'awaiting_delivery',
  'in_delivery',
]

// ============================================================
// SUPPRESSION DE COMPTE
// ============================================================

export async function deleteAccountAction(
  _prev: AccountState,
  formData: FormData
): Promise<AccountState> {
  const confirmation = String(formData.get('confirmation') ?? '').trim()
  const reason = String(formData.get('reason') ?? '').trim() || null

  if (confirmation !== 'SUPPRIMER') {
    return { error: 'Tapez SUPPRIMER pour confirmer' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const admin = createAdminClient()

  // 1. Pré-check : commandes en cours côté client
  const { count: activeClientOrders } = await admin
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('client_id', user.id)
    .in('status', ACTIVE_ORDER_STATUSES)

  if ((activeClientOrders ?? 0) > 0) {
    return {
      error: `Vous avez ${activeClientOrders} commande(s) en cours. Attendez qu'elles soient terminées avant de supprimer votre compte.`,
    }
  }

  // 2. Pré-check : côté vendeur (si applicable)
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (seller) {
    // Commandes en cours sur sa boutique
    const { data: store } = await admin
      .from('stores')
      .select('id')
      .eq('seller_id', seller.id)
      .maybeSingle()

    if (store) {
      const { count: activeStoreOrders } = await admin
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('store_id', store.id)
        .in('status', ACTIVE_ORDER_STATUSES)

      if ((activeStoreOrders ?? 0) > 0) {
        return {
          error: `Vous avez ${activeStoreOrders} commande(s) en cours sur votre boutique. Terminez-les avant de supprimer votre compte.`,
        }
      }
    }

    // Versements en attente
    const { count: pendingPayouts } = await admin
      .from('payouts')
      .select('id', { count: 'exact', head: true })
      .eq('seller_id', seller.id)
      .in('status', ['pending', 'processing'])

    if ((pendingPayouts ?? 0) > 0) {
      return {
        error: `Vous avez ${pendingPayouts} versement(s) en attente. Contactez le support pour les finaliser avant suppression.`,
      }
    }

    // Remboursements en attente (best-effort — la requête ne matche
    // pas grand-chose mais on garde le pattern défensif)
    const { count: pendingRefunds } = await admin
      .from('refunds')
      .select('id', { count: 'exact', head: true })
      .in('status', ['pending', 'approved', 'processing'])
      .eq(
        'order_id',
        store?.id ?? '00000000-0000-0000-0000-000000000000'
      )

    if ((pendingRefunds ?? 0) > 0) {
      return {
        error: 'Vous avez des remboursements en cours. Contactez le support.',
      }
    }
  }

  // ============================================================
  // ✅ 3. Anonymisation du profil (soft delete pour l'historique)
  // ============================================================
  const anonymizedEmail = `deleted-${user.id.slice(0, 8)}-${Date.now()}@deleted.kdolcia.com`

  const { error: profileError } = await admin
    .from('user_profiles')
    .update({
      deleted_at: new Date().toISOString(),
      deletion_reason: reason,
      email: anonymizedEmail,
      phone: null,
      first_name: 'Compte',
      last_name: 'supprimé',
    })
    .eq('id', user.id)

  if (profileError) {
    console.error('[account] anonymize profile failed:', profileError)
    return { error: 'Erreur lors de la suppression. Contactez le support.' }
  }

  // ============================================================
  // ✅ 4. Hard delete de l'utilisateur Auth → libère l'email
  // ============================================================

  // 4a. Supprime les identités OAuth (Google, etc.)
  //     Sans ça, un prochain login Google retrouve l'ancien user_id
  //     via le sub Google → refus « compte supprimé »
  try {
    await admin.rpc('admin_delete_user_identities', {
      p_user_id: user.id,
    })
  } catch (err) {
    console.error('[account] delete identities failed:', err)
    // Non bloquant : à défaut, le user Google verra un message
    // « compte supprimé » et ne pourra pas se réinscrire via Google
    // tant que le support n'a pas nettoyé manuellement.
  }

  // 4b. Hard delete de l'utilisateur Auth (shouldSoftDelete = false)
  //     → libère l'email côté auth.users pour une future réinscription
  //       ou un changement d'email vers cette adresse
  try {
    const { error: deleteAuthError } = await admin.auth.admin.deleteUser(
      user.id,
      false
    )
    if (deleteAuthError) {
      console.error('[account] deleteUser failed:', deleteAuthError)
      // Non bloquant : le profil est déjà anonymisé et le soft delete
      // est actif, mais l'email restera bloqué jusqu'à intervention.
    }
  } catch (err) {
    console.error('[account] deleteUser threw:', err)
  }

  // 5. Sign out global (tue toutes les sessions)
  try {
    await supabase.auth.signOut()
  } catch {
    // silencieux
  }

  revalidatePath('/', 'layout')
  return {
    success:
      'Votre compte a été supprimé. Vous allez être déconnecté dans quelques secondes.',
  }
}

// ============================================================
// CHANGEMENT D'EMAIL
// ============================================================

export async function requestEmailChangeAction(
  _prev: AccountState,
  formData: FormData
): Promise<AccountState> {
  const newEmail = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase()

  if (!newEmail || !newEmail.includes('@')) {
    return { error: 'Email invalide' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  if (newEmail === user.email?.toLowerCase()) {
    return { error: "C'est déjà votre adresse email actuelle" }
  }

  const { error } = await supabase.auth.updateUser({ email: newEmail })

  if (error) {
    if (error.message.toLowerCase().includes('already')) {
      return { error: 'Cet email est déjà utilisé' }
    }
    return { error: "Erreur lors de l'envoi. Réessayez." }
  }

  return {
    success: `Un email de confirmation a été envoyé à ${newEmail}. Cliquez sur le lien pour valider le changement.`,
  }
}