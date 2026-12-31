// src/actions/orders-seller.ts

'use server'

import { refresh, revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'
import { orderAwaitingPaymentTemplate } from '@/lib/email/templates'
import { getProviderLabel } from '@/lib/payment/providers'
import {
  getNextStatus,
  getClientNotification,
  type OrderStatus,
  type DeliveryMode,
} from '@/lib/orders/state-machine'

export type OrderActionState =
  | { error: string }
  | { success: true }
  | null

async function assertStoreOwner(orderId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const { data: order } = await supabase
    .from('orders')
    .select(
      `
      id, order_number, store_id, status, delivery_mode,
      client_id, total, payment_method,
      stores (
        seller_id, name, mobile_money_number,
        mobile_money_provider, mobile_money_provider_label,
        online_payment_instructions
      )
    `
    )
    .eq('id', orderId)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' } as const

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller) return { error: 'Non autorisé' } as const

  const store: any = order.stores
  if (store?.seller_id !== seller.id) {
    return { error: 'Non autorisé' } as const
  }

  return { supabase, user, order, store } as const
}

// ============================================================
// ACCEPTER (depuis pending_confirmation)
// ============================================================

export async function acceptOrderAction(
  orderId: string
): Promise<OrderActionState> {
  refresh()
  const ctx = await assertStoreOwner(orderId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, order, store } = ctx

  if (order.status !== 'pending_confirmation') {
    return { error: 'Cette commande a déjà été traitée' }
  }

  const needsPaymentFirst = order.payment_method === 'online_transfer'
  const nextStatus: OrderStatus = needsPaymentFirst
    ? 'awaiting_payment'
    : 'accepted'

  const updateData: Record<string, any> = { status: nextStatus }
  if (needsPaymentFirst) {
    updateData.awaiting_payment_since = new Date().toISOString()
  }

  const { error } = await supabase
    .from('orders')
    .update(updateData)
    .eq('id', orderId)
    .eq('status', 'pending_confirmation')

  if (error) return { error: "Erreur lors de l'acceptation" }

  await supabase.from('order_status_history').insert({
    order_id: orderId,
    to_status: nextStatus,
    notes: needsPaymentFirst
      ? 'Acceptée — en attente du paiement client'
      : 'Acceptée par la boutique',
  })

  try {
    if (needsPaymentFirst) {
      const providerLabel = getProviderLabel(
        store?.mobile_money_provider,
        store?.mobile_money_provider_label
      )

      const tpl = orderAwaitingPaymentTemplate({
        orderNumber: order.order_number,
        orderId: order.id,
        amount: order.total,
        storeName: store?.name ?? 'la boutique',
        mobileMoneyNumber: store?.mobile_money_number ?? '',
        providerLabel, // ✅ nouveau
        instructions: store?.online_payment_instructions,
      })

      await notifyAndEmail({
        userId: order.client_id,
        type: 'order_awaiting_payment',
        title: 'Commande acceptée — paiement attendu',
        body: `Transférez ${order.total.toLocaleString('fr-FR')} FCFA au ${
          store?.mobile_money_number ?? 'numéro de la boutique'
        } via ${providerLabel}, puis collez votre référence.`,
        data: { href: `/compte/commandes/${order.id}`, order_id: order.id },
        email: tpl,
      })
    } else {
      await notifyAndEmail({
        userId: order.client_id,
        type: 'order_accepted',
        title: 'Commande acceptée',
        body: getClientNotification('accepted', order.order_number) ?? '',
        data: { href: `/compte/commandes/${order.id}`, order_id: order.id },
      })
    }
  } catch (err) {
    console.error('[orders-seller] notify failed:', err)
  }

  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/vendeur/commandes')
  revalidatePath(`/compte/commandes/${orderId}`)
  return { success: true }
}

// ============================================================
// REFUSER (depuis pending_confirmation)
// ============================================================

export async function rejectOrderAction(
  orderId: string,
  reason: string
): Promise<OrderActionState> {
  refresh()
  if (!reason.trim()) return { error: 'Motif requis' }

  const ctx = await assertStoreOwner(orderId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, order } = ctx

  if (order.status !== 'pending_confirmation') {
    return { error: 'Cette commande a déjà été traitée' }
  }

  const { error } = await supabase
    .from('orders')
    .update({
      status: 'refused',
      refusal_reason: reason.trim(),
    })
    .eq('id', orderId)
    .eq('status', 'pending_confirmation')

  if (error) return { error: 'Erreur lors du refus' }

  await supabase.from('order_status_history').insert({
    order_id: orderId,
    to_status: 'refused',
    notes: `Refusée : ${reason.trim()}`,
  })

  try {
    await notifyAndEmail({
      userId: order.client_id,
      type: 'order_refused',
      title: 'Commande refusée',
      body: `Votre commande ${order.order_number} a été refusée. Motif : ${reason.trim()}`,
      data: { href: `/compte/commandes/${order.id}`, order_id: order.id },
    })
  } catch (err) {
    console.error('[orders-seller] notify failed:', err)
  }

  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/vendeur/commandes')
  revalidatePath(`/compte/commandes/${orderId}`)
  return { success: true }
}

// ============================================================
// AVANCER (toutes les autres transitions)
// ============================================================

export async function advanceOrderAction(
  orderId: string
): Promise<OrderActionState> {
  refresh()
  const ctx = await assertStoreOwner(orderId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, order } = ctx

  const currentStatus = order.status as OrderStatus
  const deliveryMode = order.delivery_mode as DeliveryMode

  const nextStatus = getNextStatus(currentStatus, deliveryMode)
  if (!nextStatus) {
    return { error: 'Action impossible depuis ce statut' }
  }

  const { error } = await supabase
    .from('orders')
    .update({ status: nextStatus })
    .eq('id', orderId)
    .eq('status', currentStatus)

  if (error) {
    return { error: 'Erreur lors de la mise à jour' }
  }

  await supabase.from('order_status_history').insert({
    order_id: orderId,
    to_status: nextStatus,
    notes: null,
  })

  try {
    const message = getClientNotification(nextStatus, order.order_number)
    if (message) {
      await notifyAndEmail({
        userId: order.client_id,
        type: 'order_status_changed',
        title: `Commande ${order.order_number}`,
        body: message,
        data: {
          href: `/compte/commandes/${order.id}`,
          order_id: order.id,
        },
      })
    }
  } catch (err) {
    console.error('[orders-seller] notify failed:', err)
  }

  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/vendeur/commandes')
  revalidatePath(`/compte/commandes/${orderId}`)

  if (nextStatus === 'completed') {
    revalidatePath('/vendeur')
  }

  return { success: true }
}