// src/actions/driver-orders.ts

'use server'

import { refresh, revalidatePath } from 'next/cache'
import { getCurrentDriver } from '@/lib/drivers/current'
import { createAdminClient } from '@/lib/supabase/admin'

export type DriverOrderActionState =
  | { error: string }
  | { success: true }
  | null

// ============================================================
// Accepter une course
// ============================================================
export async function acceptDriverOrderAction(input: {
  orderId: string
}): Promise<DriverOrderActionState> {
  refresh()
  const ctx = await getCurrentDriver()
  if (!ctx) return { error: 'Non authentifié' }

  const admin = createAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, driver_id, driver_accepted_at')
    .eq('id', input.orderId)
    .maybeSingle()

  if (!order || order.driver_id !== ctx.id) {
    return { error: 'Commande introuvable' }
  }
  if (order.driver_accepted_at) {
    return { success: true }
  }

  const { error } = await admin
    .from('orders')
    .update({ driver_accepted_at: new Date().toISOString() })
    .eq('id', input.orderId)
    .eq('driver_id', ctx.id)

  if (error) {
    console.error('[driver-orders] accept failed:', error)
    return { error: 'Erreur lors de l’acceptation' }
  }

  revalidatePath('/livreur')
  revalidatePath(`/livreur/commandes/${input.orderId}`)
  return { success: true }
}

// ============================================================
// Refuser une course
// ============================================================
export async function refuseDriverOrderAction(input: {
  orderId: string
  reason?: string
}): Promise<DriverOrderActionState> {
  refresh()
  const ctx = await getCurrentDriver()
  if (!ctx) return { error: 'Non authentifié' }

  const admin = createAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, driver_id')
    .eq('id', input.orderId)
    .maybeSingle()

  if (!order || order.driver_id !== ctx.id) {
    return { error: 'Commande introuvable' }
  }

  const { error } = await admin
    .from('orders')
    .update({
      driver_id: null,
      driver_accepted_at: null,
      driver_refused_at: new Date().toISOString(),
      driver_refusal_reason: input.reason?.trim() || null,
    })
    .eq('id', input.orderId)
    .eq('driver_id', ctx.id)

  if (error) {
    console.error('[driver-orders] refuse failed:', error)
    return { error: 'Erreur lors du refus' }
  }

  try {
    const { autoAssignDriverIfPossible } = await import(
      '@/lib/drivers/auto-assign'
    )
    await autoAssignDriverIfPossible(input.orderId)
  } catch (e) {
    console.error('[driver-orders] auto-assign after refuse failed:', e)
  }

  revalidatePath('/livreur')
  revalidatePath(`/livreur/commandes/${input.orderId}`)
  revalidatePath('/vendeur/commandes')
  revalidatePath(`/vendeur/commandes/${input.orderId}`)
  return { success: true }
}

// ============================================================
// Démarrer la livraison (cœur logique)
// Accepte string | { orderId }
// ============================================================
export async function startDeliveryAction(
  input: string | { orderId: string }
): Promise<DriverOrderActionState> {
  const orderId = typeof input === 'string' ? input : input.orderId

  const ctx = await getCurrentDriver()
  if (!ctx) return { error: 'Non authentifié' }

  const admin = createAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, driver_id, status, driver_accepted_at')
    .eq('id', orderId)
    .maybeSingle()

  if (!order || order.driver_id !== ctx.id) {
    return { error: 'Commande introuvable' }
  }
  if (!order.driver_accepted_at) {
    return { error: 'Vous devez d’abord accepter cette course' }
  }
  if (!['awaiting_delivery', 'ready_for_pickup'].includes(order.status)) {
    return { error: 'Statut incompatible' }
  }

  const { error } = await admin
    .from('orders')
    .update({ status: 'in_delivery' })
    .eq('id', orderId)

  if (error) {
    console.error('[driver-orders] start delivery failed:', error)
    return { error: 'Erreur lors du démarrage de la livraison' }
  }

  revalidatePath('/livreur')
  revalidatePath(`/livreur/commandes/${orderId}`)
  revalidatePath('/vendeur/commandes')
  revalidatePath(`/vendeur/commandes/${orderId}`)
  return { success: true }
}

// ============================================================
// Alias attendu par src/components/drivers/start-delivery-button.tsx
// ============================================================
export async function startDeliveryByDriverAction(
  input: string | { orderId: string }
): Promise<DriverOrderActionState> {
  refresh()
  return startDeliveryAction(input)
}