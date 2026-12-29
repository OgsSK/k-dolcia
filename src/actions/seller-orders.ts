'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export type OrderActionState = { error: string } | { success: true } | null

async function getSellerOrder(orderId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  // RLS garantit que seul le vendeur propriétaire peut lire la commande
  const { data: order } = await supabase
    .from('orders')
    .select(
      'id, order_number, status, delivery_mode, client_id, store_id, total'
    )
    .eq('id', orderId)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' } as const

  return { supabase, user, order } as const
}

async function updateOrderStatus(
  supabase: any,
  order: any,
  newStatus: string,
  notes: string,
  userId: string
): Promise<boolean> {
  const now = new Date().toISOString()
  const updates: any = { status: newStatus }

  if (newStatus === 'accepted') updates.accepted_at = now
  if (newStatus === 'ready_for_pickup' || newStatus === 'awaiting_delivery')
    updates.ready_at = now
  if (newStatus === 'delivered') updates.delivered_at = now

  const { error } = await supabase
    .from('orders')
    .update(updates)
    .eq('id', order.id)

  if (error) return false

  await supabase.from('order_status_history').insert({
    order_id: order.id,
    to_status: newStatus,
    changed_by: userId,
    notes,
  })

  return true
}

async function notifyClient(
  clientId: string,
  orderNumber: string,
  orderId: string,
  title: string,
  body: string
) {
  // Admin client car la policy notifications n'autorise que le propriétaire
  // à insérer, or ici on notifie le client depuis l'action du vendeur.
  const admin = createAdminClient()
  await admin.from('notifications').insert({
    user_id: clientId,
    type: 'order_status_change',
    title,
    body,
    data: { order_id: orderId, order_number: orderNumber },
    channel: 'in_app',
  })
}

export async function acceptOrderAction(
  orderId: string
): Promise<OrderActionState> {
  const ctx = await getSellerOrder(orderId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user, order } = ctx

  if (order.status !== 'pending_confirmation') {
    return { error: 'Cette commande ne peut plus être acceptée' }
  }

  const ok = await updateOrderStatus(
    supabase,
    order,
    'accepted',
    'Commande acceptée par le vendeur',
    user.id
  )
  if (!ok) return { error: 'Erreur lors de la mise à jour' }

  await notifyClient(
    order.client_id,
    order.order_number,
    order.id,
    'Commande acceptée',
    `Votre commande ${order.order_number} a été acceptée par le vendeur.`
  )

  revalidatePath('/vendeur/commandes')
  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/compte/commandes')
  revalidatePath(`/compte/commandes/${orderId}`)
  return { success: true }
}

export async function refuseOrderAction(
  orderId: string,
  reason: string
): Promise<OrderActionState> {
  if (!reason.trim()) return { error: 'Motif requis' }

  const ctx = await getSellerOrder(orderId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user, order } = ctx

  if (order.status !== 'pending_confirmation') {
    return { error: 'Cette commande ne peut plus être refusée' }
  }

  const { error } = await supabase
    .from('orders')
    .update({ status: 'refused', refusal_reason: reason })
    .eq('id', order.id)
  if (error) return { error: 'Erreur lors du refus' }

  await supabase.from('order_status_history').insert({
    order_id: order.id,
    to_status: 'refused',
    changed_by: user.id,
    notes: reason,
  })

  // Annuler le paiement en attente
  const admin = createAdminClient()
  await admin
    .from('payments')
    .update({ status: 'cancelled' })
    .eq('order_id', order.id)
    .eq('status', 'pending')

  await notifyClient(
    order.client_id,
    order.order_number,
    order.id,
    'Commande refusée',
    `Votre commande ${order.order_number} a été refusée : ${reason}`
  )

  revalidatePath('/vendeur/commandes')
  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/compte/commandes')
  return { success: true }
}

export async function startPreparingAction(
  orderId: string
): Promise<OrderActionState> {
  const ctx = await getSellerOrder(orderId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user, order } = ctx

  if (order.status !== 'accepted') {
    return { error: 'Statut incompatible' }
  }

  const ok = await updateOrderStatus(
    supabase,
    order,
    'preparing',
    'Préparation démarrée',
    user.id
  )
  if (!ok) return { error: 'Erreur' }

  await notifyClient(
    order.client_id,
    order.order_number,
    order.id,
    'Commande en préparation',
    `Votre commande ${order.order_number} est en cours de préparation.`
  )

  revalidatePath('/vendeur/commandes')
  revalidatePath(`/vendeur/commandes/${orderId}`)
  return { success: true }
}

export async function markReadyAction(
  orderId: string
): Promise<OrderActionState> {
  const ctx = await getSellerOrder(orderId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user, order } = ctx

  if (order.status !== 'preparing') {
    return { error: 'Statut incompatible' }
  }

  const isPickup = order.delivery_mode === 'click_and_collect'
  const newStatus = isPickup ? 'ready_for_pickup' : 'awaiting_delivery'
  const notes = isPickup
    ? 'Commande prête pour retrait'
    : 'Commande prête, en attente de livraison'

  const ok = await updateOrderStatus(supabase, order, newStatus, notes, user.id)
  if (!ok) return { error: 'Erreur' }

  await notifyClient(
    order.client_id,
    order.order_number,
    order.id,
    isPickup ? 'Commande prête' : 'Commande prête pour livraison',
    isPickup
      ? `Votre commande ${order.order_number} est prête à être récupérée.`
      : `Votre commande ${order.order_number} est prête et sera bientôt livrée.`
  )

  revalidatePath('/vendeur/commandes')
  revalidatePath(`/vendeur/commandes/${orderId}`)
  return { success: true }
}

export async function markInDeliveryAction(
  orderId: string
): Promise<OrderActionState> {
  const ctx = await getSellerOrder(orderId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user, order } = ctx

  if (order.status !== 'awaiting_delivery') {
    return { error: 'Statut incompatible' }
  }

  const ok = await updateOrderStatus(
    supabase,
    order,
    'in_delivery',
    'Commande en cours de livraison',
    user.id
  )
  if (!ok) return { error: 'Erreur' }

  await notifyClient(
    order.client_id,
    order.order_number,
    order.id,
    'Commande en livraison',
    `Votre commande ${order.order_number} est en route.`
  )

  revalidatePath('/vendeur/commandes')
  revalidatePath(`/vendeur/commandes/${orderId}`)
  return { success: true }
}

export async function markDeliveredAction(
  orderId: string
): Promise<OrderActionState> {
  const ctx = await getSellerOrder(orderId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user, order } = ctx

  const valid = ['ready_for_pickup', 'awaiting_delivery', 'in_delivery']
  if (!valid.includes(order.status)) {
    return { error: 'Statut incompatible' }
  }

  const ok = await updateOrderStatus(
    supabase,
    order,
    'delivered',
    'Commande livrée / récupérée',
    user.id
  )
  if (!ok) return { error: 'Erreur' }

  // Marquer le paiement en espèces comme reçu
  const admin = createAdminClient()
  await admin
    .from('payments')
    .update({ status: 'succeeded', paid_at: new Date().toISOString() })
    .eq('order_id', order.id)
    .eq('method', 'cash_on_delivery')
    .eq('status', 'pending')

  await notifyClient(
    order.client_id,
    order.order_number,
    order.id,
    'Commande livrée',
    `Votre commande ${order.order_number} a été livrée. Bon appétit !`
  )

  revalidatePath('/vendeur/commandes')
  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/compte/commandes')
  return { success: true }
}