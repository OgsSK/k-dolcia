'use server'

import { refresh, revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createNotification } from '@/lib/notifications'

export type AdminOrderState =
  | { error: string }
  | { success: true }
  | null

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    return { error: 'Non autorisé' } as const
  }

  return { supabase, user } as const
}

const CANCELLABLE = [
  'pending_confirmation',
  'accepted',
  'preparing',
  'ready_for_pickup',
  'awaiting_delivery',
]

export async function adminCancelOrderAction(
  orderId: string,
  reason: string
): Promise<AdminOrderState> {
  refresh()
  if (!reason.trim()) return { error: 'Motif requis' }

  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user } = ctx

  const { data: order } = await supabase
    .from('orders')
    .select('id, order_number, status, client_id, store_id')
    .eq('id', orderId)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' }
  if (!CANCELLABLE.includes(order.status)) {
    return { error: 'Cette commande ne peut plus être annulée' }
  }

  const { error } = await supabase
    .from('orders')
    .update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      cancelled_reason: reason,
    })
    .eq('id', orderId)

  if (error) return { error: 'Erreur lors de l\'annulation' }

  await supabase.from('order_status_history').insert({
    order_id: orderId,
    to_status: 'cancelled',
    changed_by: user.id,
    notes: `Annulation admin : ${reason}`,
  })

  // Annuler paiement en attente
  await supabase
    .from('payments')
    .update({ status: 'cancelled' })
    .eq('order_id', orderId)
    .eq('status', 'pending')

  // Notifier le client
  await createNotification({
    userId: order.client_id,
    type: 'order_cancelled',
    title: 'Commande annulée',
    body: `Votre commande ${order.order_number} a été annulée : ${reason}`,
    data: {
      order_id: orderId,
      order_number: order.order_number,
      href: `/compte/commandes/${orderId}`,
    },
  })

  revalidatePath('/admin/commandes')
  revalidatePath(`/admin/commandes/${orderId}`)
  revalidatePath('/compte/commandes')
  return { success: true }
}