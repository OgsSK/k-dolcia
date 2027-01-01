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
  'awaiting_payment',
  'accepted',
  'preparing',
  'ready_for_pickup',
  'awaiting_delivery',
  'in_delivery',
  'refund_in_progress',
]

const PENDING_CONFIRMATION = 'pending_confirmation'
const PAID_PAYMENT_STATUSES = ['succeeded', 'processing']
const UNPAID_PAYMENT_STATUSES = ['pending', 'failed', 'cancelled']

function paymentStatusOf(order: any): string {
  return String(order?.payment_status ?? 'pending')
}

function isPaidStatus(status: string): boolean {
  return PAID_PAYMENT_STATUSES.includes(status)
}

function isUnpaidStatus(status: string): boolean {
  return UNPAID_PAYMENT_STATUSES.includes(status)
}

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

  // ------------------------------------------------------------
  // 1. Côté client : pending_confirmation payées bloquent,
  //    non payées seront annulées automatiquement.
  // ------------------------------------------------------------
  const { data: clientPending } = await admin
    .from('orders')
    .select('id, payment_status')
    .eq('client_id', user.id)
    .eq('status', PENDING_CONFIRMATION)

  const paidClientPending = (clientPending ?? []).filter((o: any) =>
    isPaidStatus(paymentStatusOf(o))
  )

  if (paidClientPending.length > 0) {
    return {
      error: `Vous avez ${paidClientPending.length} commande(s) en attente de confirmation déjà payée(s). Contactez le support avant de supprimer votre compte.`,
    }
  }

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

  // Annuler les pending_confirmation client non payées
  const clientUnpaidPendingIds = (clientPending ?? [])
    .filter((o: any) => isUnpaidStatus(paymentStatusOf(o)))
    .map((o: any) => o.id)

  if (clientUnpaidPendingIds.length > 0) {
    await admin
      .from('orders')
      .update({
        status: 'cancelled',
        cancelled_reason: 'Compte client supprimé',
        cancelled_at: new Date().toISOString(),
      })
      .in('id', clientUnpaidPendingIds)
  }

  // ------------------------------------------------------------
  // 2. Côté vendeur : bloqueurs centralisés
  // ------------------------------------------------------------
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (seller) {
    const { data: rawBlockers, error: blockersError } = await admin
      .rpc('seller_deletion_blockers', { p_seller: seller.id })
      .single()

    if (blockersError || !rawBlockers) {
      console.error('[account] seller blockers failed:', blockersError)
      return {
        error:
          'Impossible de vérifier les conditions de suppression. Contactez le support.',
      }
    }

    const b = rawBlockers as any

    if (!b.can_delete) {
      const parts: string[] = []
      if (Number(b.commission_due ?? 0) > 0) {
        parts.push(
          `commission impayée (${Number(b.commission_due).toLocaleString('fr-FR')} FCFA)`
        )
      }
      if (Number(b.active_orders ?? 0) > 0) {
        parts.push(`${b.active_orders} commande(s) en cours sur vos boutiques`)
      }
      if (Number(b.pending_orders_paid ?? 0) > 0) {
        parts.push(
          `${b.pending_orders_paid} commande(s) en attente déjà payée(s)`
        )
      }
      if (Number(b.open_refunds ?? 0) > 0) {
        parts.push(`${b.open_refunds} remboursement(s) ouvert(s)`)
      }
      if (Number(b.pending_payouts ?? 0) > 0) {
        parts.push(`${b.pending_payouts} versement(s) en attente`)
      }

      return {
        error: `Suppression impossible : ${parts.join(', ') || 'conditions non remplies'}.`,
      }
    }

    // Annuler les pending_confirmation non payées de ses boutiques
    const { data: stores } = await admin
      .from('stores')
      .select('id')
      .eq('seller_id', seller.id)
      .is('deleted_at', null)

    const storeIds = (stores ?? []).map((s: any) => s.id)

    if (storeIds.length > 0) {
      const { data: storePending } = await admin
        .from('orders')
        .select('id, payment_status')
        .in('store_id', storeIds)
        .eq('status', PENDING_CONFIRMATION)

      const storeUnpaidIds = (storePending ?? [])
        .filter((o: any) => isUnpaidStatus(paymentStatusOf(o)))
        .map((o: any) => o.id)

      if (storeUnpaidIds.length > 0) {
        await admin
          .from('orders')
          .update({
            status: 'cancelled',
            cancelled_reason: 'Compte vendeur supprimé',
            cancelled_at: new Date().toISOString(),
          })
          .in('id', storeUnpaidIds)
      }

      // Soft delete des boutiques du vendeur
      await admin
        .from('stores')
        .update({
          deleted_at: new Date().toISOString(),
          deletion_reason: reason || 'Suppression du compte vendeur',
          is_active: false,
          is_manually_closed: true,
          manually_closed_reason: 'Boutique supprimée',
          manually_closed_until: null,
        })
        .in('id', storeIds)

      // ============================================================
      // Lot 5 — nettoyage en cascade (défense en profondeur)
      // ============================================================

      // Désactiver tous les produits des boutiques du vendeur
      await admin
        .from('products')
        .update({ is_active: false })
        .in('store_id', storeIds)
        .eq('is_active', true)

      // Retirer les favoris pointant vers ces boutiques
      await admin.from('favorites').delete().in('store_id', storeIds)

      // ============================================================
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

  try {
    await admin.rpc('admin_delete_user_identities', {
      p_user_id: user.id,
    })
  } catch (err) {
    console.error('[account] delete identities failed:', err)
  }

  try {
    const { error: deleteAuthError } = await admin.auth.admin.deleteUser(
      user.id,
      false
    )
    if (deleteAuthError) {
      console.error('[account] deleteUser failed:', deleteAuthError)
    }
  } catch (err) {
    console.error('[account] deleteUser threw:', err)
  }

  // 5. Sign out global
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

// ============================================================
// BLOCKERS POUR SUPPRESSION DE COMPTE (fetch UI)
// ============================================================

export type MyDeletionBlockers =
  | { error: string }
  | {
      can_delete: boolean
      blockers: string[]
      auto_cancel_count: number
      is_seller: boolean
    }

export async function getMyDeletionBlockersAction(): Promise<MyDeletionBlockers> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const admin = createAdminClient()
  const blockers: string[] = []
  let autoCancelCount = 0

  // ----- Côté client -----
  const { count: clientActive } = await admin
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('client_id', user.id)
    .in('status', ACTIVE_ORDER_STATUSES)

  if ((clientActive ?? 0) > 0) {
    blockers.push(`${clientActive} commande(s) en cours`)
  }

  const { data: clientPending } = await admin
    .from('orders')
    .select('id, payment_status')
    .eq('client_id', user.id)
    .eq('status', PENDING_CONFIRMATION)

  const paidClientPending = (clientPending ?? []).filter((o: any) =>
    isPaidStatus(paymentStatusOf(o))
  )
  const unpaidClientPending = (clientPending ?? []).filter((o: any) =>
    isUnpaidStatus(paymentStatusOf(o))
  )

  if (paidClientPending.length > 0) {
    blockers.push(
      `${paidClientPending.length} commande(s) en attente déjà payée(s)`
    )
  }
  autoCancelCount += unpaidClientPending.length

  // ----- Côté vendeur -----
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  const isSeller = Boolean(seller)

  if (seller) {
    const { data: rawBlockers } = await admin
      .rpc('seller_deletion_blockers', { p_seller: seller.id })
      .single()

    const b = rawBlockers as any
    if (b) {
      if (Number(b.commission_due ?? 0) > 0) {
        blockers.push(
          `Commission impayée : ${Number(b.commission_due).toLocaleString('fr-FR')} FCFA`
        )
      }
      if (Number(b.active_orders ?? 0) > 0) {
        blockers.push(
          `${b.active_orders} commande(s) en cours sur vos boutiques`
        )
      }
      if (Number(b.pending_orders_paid ?? 0) > 0) {
        blockers.push(
          `${b.pending_orders_paid} commande(s) en attente déjà payée(s) sur vos boutiques`
        )
      }
      if (Number(b.open_refunds ?? 0) > 0) {
        blockers.push(`${b.open_refunds} remboursement(s) ouvert(s)`)
      }
      if (Number(b.pending_payouts ?? 0) > 0) {
        blockers.push(`${b.pending_payouts} versement(s) en attente`)
      }
      autoCancelCount += Number(b.pending_orders_unpaid ?? 0)
    }
  }

  return {
    can_delete: blockers.length === 0,
    blockers,
    auto_cancel_count: autoCancelCount,
    is_seller: isSeller,
  }
}