// src/actions/orders-client.ts

'use server'

import { refresh, revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'

export type ClientOrderActionState =
  | { error: string }
  | { success: true }
  | null

const CANCELLABLE_STATUSES = ['pending_confirmation', 'awaiting_payment']

export async function cancelOrderAction(
  orderId: string
): Promise<ClientOrderActionState> {
  refresh()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  // Lecture côté client (SELECT OK, policy existe)
  const { data: order } = await supabase
    .from('orders')
    .select(
      `
      id, order_number, status, client_id, store_id, total,
      stores ( seller_id, name )
    `
    )
    .eq('id', orderId)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' }
  if (order.client_id !== user.id) return { error: 'Non autorisé' }

  if (!CANCELLABLE_STATUSES.includes(order.status)) {
    return {
      error:
        'Cette commande ne peut plus être annulée. Vous pouvez demander un remboursement depuis la page de la commande.',
    }
  }

  // ✅ UPDATE via admin client (bypass RLS) — tout a déjà été vérifié ci-dessus
  // ✅ .select('id') pour détecter une 0-ligne modifiée silencieuse
  const admin = createAdminClient()
  const { data: updated, error } = await admin
    .from('orders')
    .update({
      status: 'cancelled',
      refusal_reason: 'Annulée par le client',
    })
    .eq('id', orderId)
    .eq('client_id', user.id) // ceinture + bretelles
    .in('status', CANCELLABLE_STATUSES)
    .select('id')

  if (error) {
    console.error('[orders-client] cancel failed:', error)
    return { error: "Erreur lors de l'annulation" }
  }
  if (!updated || updated.length === 0) {
    console.error(
      '[orders-client] cancel affected 0 rows (RLS ou statut déjà changé)',
      { orderId, userId: user.id, currentStatus: order.status }
    )
    return { error: "Erreur lors de l'annulation" }
  }

  // Historique via admin (évite une 2e blocage RLS sur order_status_history)
  await admin.from('order_status_history').insert({
    order_id: order.id,
    to_status: 'cancelled',
    changed_by: user.id,
    notes: 'Annulée par le client',
  })

  // Notifier le vendeur (in-app)
  try {
    const store: any = order.stores
    const { data: sellerProfile } = await admin
      .from('seller_profiles')
      .select('user_id')
      .eq('id', store?.seller_id)
      .maybeSingle()

    if (sellerProfile?.user_id) {
      await notifyAndEmail({
        userId: sellerProfile.user_id,
        type: 'order_cancelled_client',
        title: 'Commande annulée par le client',
        body: `La commande ${order.order_number} a été annulée par le client.`,
        data: {
          href: `/vendeur/commandes/${order.id}`,
          order_id: order.id,
        },
      })
    }
  } catch (err) {
    console.error('[orders-client] seller notify failed:', err)
  }

  revalidatePath(`/compte/commandes/${orderId}`)
  revalidatePath('/compte/commandes')
  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/vendeur/commandes')
  revalidatePath('/vendeur')
  return { success: true }
}