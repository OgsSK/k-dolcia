// src/actions/store-lifecycle.ts

'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export type StoreLifecycleState =
  | { error: string }
  | { success: string; redirectTo?: string }
  | null

const PENDING_CONFIRMATION = 'pending_confirmation'
const UNPAID_PAYMENT_STATUSES = ['pending', 'failed', 'cancelled']

type OwnedStoreResult =
  | { error: string }
  | {
      user: { id: string }
      seller: { id: string }
      store: {
        id: string
        name: string
        slug: string
        is_active: boolean
        is_manually_closed: boolean
      }
      admin: ReturnType<typeof createAdminClient>
    }

async function requireOwnedStore(storeId: string): Promise<OwnedStoreResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Non authentifié' }

  const admin = createAdminClient()

  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id, deleted_at')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller) return { error: 'Profil vendeur introuvable' }
  if (seller.deleted_at) return { error: "Vous n'êtes plus vendeur" }

  const { data: store } = await admin
    .from('stores')
    .select('id, name, slug, seller_id, deleted_at, is_active, is_manually_closed')
    .eq('id', storeId)
    .eq('seller_id', seller.id)
    .maybeSingle()

  if (!store) return { error: 'Boutique introuvable ou non autorisée' }
  if (store.deleted_at) return { error: 'Cette boutique est déjà supprimée' }

  return {
    user: { id: user.id },
    seller: { id: seller.id },
    store: {
      id: store.id,
      name: store.name,
      slug: store.slug,
      is_active: Boolean(store.is_active),
      is_manually_closed: Boolean(store.is_manually_closed),
    },
    admin,
  }
}

export async function getStoreDeletionBlockersAction(
  storeId: string
): Promise<{ blockers: Record<string, unknown> } | { error: string }> {
  const ctx = await requireOwnedStore(storeId)
  if ('error' in ctx) return { error: ctx.error }

  const { data, error } = await ctx.admin
    .rpc('store_deletion_blockers', { p_store_id: storeId })
    .single()

  if (error || !data) {
    console.error('[store-lifecycle] blockers failed:', error)
    return { error: 'Impossible de vérifier les conditions de suppression' }
  }

  return { blockers: data as Record<string, unknown> }
}

export async function setStorePausedAction(
  storeId: string,
  paused: boolean
): Promise<StoreLifecycleState> {
  const ctx = await requireOwnedStore(storeId)
  if ('error' in ctx) return { error: ctx.error }

  const { error } = await ctx.admin
    .from('stores')
    .update({
      is_manually_closed: paused,
      manually_closed_reason: paused ? 'Mise en pause par le vendeur' : null,
      manually_closed_until: null,
    })
    .eq('id', storeId)
    .select('id')
    .single()

  if (error) {
    console.error('[store-lifecycle] pause failed:', error)
    return { error: 'Impossible de modifier l’état de la boutique' }
  }

  revalidatePath('/vendeur/boutique')
  revalidatePath('/boutiques')
  revalidatePath(`/boutiques/${ctx.store.slug}`)
  revalidatePath('/')

  return {
    success: paused
      ? 'Boutique mise en pause. Elle reste visible mais ne prend plus de commandes.'
      : 'Boutique réactivée.',
  }
}

export async function setStoreHiddenAction(
  storeId: string,
  hidden: boolean
): Promise<StoreLifecycleState> {
  const ctx = await requireOwnedStore(storeId)
  if ('error' in ctx) return { error: ctx.error }

  const { error } = await ctx.admin
    .from('stores')
    .update({ is_active: !hidden })
    .eq('id', storeId)
    .select('id')
    .single()

  if (error) {
    console.error('[store-lifecycle] hide failed:', error)
    return { error: 'Impossible de modifier la visibilité de la boutique' }
  }

  revalidatePath('/vendeur/boutique')
  revalidatePath('/boutiques')
  revalidatePath(`/boutiques/${ctx.store.slug}`)
  revalidatePath('/')

  return {
    success: hidden
      ? 'Boutique masquée du marketplace.'
      : 'Boutique de nouveau visible.',
  }
}

export async function deleteStoreAction(
  storeId: string,
  confirmation: string,
  reason?: string
): Promise<StoreLifecycleState> {
  const ctx = await requireOwnedStore(storeId)
  if ('error' in ctx) return { error: ctx.error }

  if (confirmation.trim() !== ctx.store.name) {
    return {
      error: 'Tapez le nom exact de la boutique pour confirmer la suppression',
    }
  }

  const { data: rawBlockers, error: blockersError } = await ctx.admin
    .rpc('store_deletion_blockers', { p_store_id: storeId })
    .single()

  if (blockersError || !rawBlockers) {
    console.error('[store-lifecycle] blockers failed:', blockersError)
    return { error: 'Impossible de vérifier les conditions de suppression' }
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
      parts.push(`${b.active_orders} commande(s) en cours`)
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

  // Annuler automatiquement les commandes pending_confirmation non payées
  if (Number(b.pending_orders_unpaid ?? 0) > 0) {
    const { data: pendingOrders } = await ctx.admin
      .from('orders')
      .select('id, payment_status')
      .eq('store_id', storeId)
      .eq('status', PENDING_CONFIRMATION)

    const unpaidIds = (pendingOrders ?? [])
      .filter((o: any) =>
        UNPAID_PAYMENT_STATUSES.includes(o.payment_status ?? 'pending')
      )
      .map((o: any) => o.id)

    if (unpaidIds.length > 0) {
      await ctx.admin
        .from('orders')
        .update({
          status: 'cancelled',
          cancelled_reason: 'Boutique supprimée',
          cancelled_at: new Date().toISOString(),
        })
        .in('id', unpaidIds)
    }
  }

  const nowIso = new Date().toISOString()

  const { error: deleteError } = await ctx.admin
    .from('stores')
    .update({
      deleted_at: nowIso,
      deletion_reason: reason?.trim() || 'Suppression par le vendeur',
      is_active: false,
      is_open: false, // ✅ ajout : une boutique supprimée ne doit plus
      // apparaître « Ouverte · prend des commandes » si jamais elle est
      // réaffichée par erreur (cache, ancien build, requête sans filtre).
      is_manually_closed: true,
      manually_closed_reason: 'Boutique supprimée',
      manually_closed_until: null,
    })
    .eq('id', storeId)
    .select('id')
    .single()

  if (deleteError) {
    console.error('[store-lifecycle] delete failed:', deleteError)
    return { error: 'Erreur lors de la suppression de la boutique' }
  }

  // ============================================================
  // Lot 5 — nettoyage en cascade (défense en profondeur)
  // ============================================================

  await ctx.admin
    .from('products')
    .update({ is_active: false })
    .eq('store_id', storeId)
    .eq('is_active', true)

  await ctx.admin.from('favorites').delete().eq('store_id', storeId)

  // ============================================================
  // Downgrade du vendeur si dernière boutique supprimée
  // ============================================================
  const { count: remainingStores, error: countError } = await ctx.admin
    .from('stores')
    .select('id', { count: 'exact', head: true })
    .eq('seller_id', ctx.seller.id)
    .is('deleted_at', null)

  if (countError) {
    console.error('[store-lifecycle] count remaining stores failed:', countError)
  }

  const isLastStore = !countError && (remainingStores ?? 0) === 0
  let downgraded = false

  if (isLastStore) {
    const { error: downgradeError } = await ctx.admin
      .from('seller_profiles')
      .update({ deleted_at: nowIso })
      .eq('id', ctx.seller.id)

    if (downgradeError) {
      console.error('[store-lifecycle] downgrade failed:', downgradeError)
    } else {
      downgraded = true

      // ✅ Remettre le rôle utilisateur à 'client' → le Header bascule
      //    automatiquement de « Espace vendeur » à « Devenir vendeur ».
      //    (Le patch seller.ts remettra role = 'seller' à la réactivation.)
      const { error: roleError } = await ctx.admin
        .from('user_profiles')
        .update({ role: 'client' })
        .eq('id', ctx.user.id)

      if (roleError) {
        console.error('[store-lifecycle] role downgrade failed:', roleError)
        // On continue quand même : le downgrade seller_profile est fait,
        // le Header sera corrigé au prochain chargement via getIsSeller().
      }
    }
  }

  revalidatePath('/vendeur/boutique')
  revalidatePath('/boutiques')
  revalidatePath(`/boutiques/${ctx.store.slug}`)
  revalidatePath('/')
  revalidatePath('/', 'layout')

  if (downgraded) {
    return {
      success:
        "Boutique supprimée. Vous n'avez plus de boutique — vous êtes redevenu client. Vous pouvez redevenir vendeur à tout moment depuis /vendeur/inscription.",
      redirectTo: '/',
    }
  }

  return {
    success: "Boutique supprimée. Elle n'apparaît plus sur le marketplace.",
  }
}