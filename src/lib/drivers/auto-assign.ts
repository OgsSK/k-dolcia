// src/lib/drivers/auto-assign.ts

import { createAdminClient } from '@/lib/supabase/admin'

export async function autoAssignDriverIfPossible(orderId: string) {
  const admin = createAdminClient()

  const { data: order, error: orderError } = await admin
    .from('orders')
    .select('id, store_id, driver_id, delivery_mode, status')
    .eq('id', orderId)
    .maybeSingle()

  if (orderError) {
    console.error('[auto-assign] order error:', orderError)
    return null
  }
  if (!order) return null
  if (order.driver_id) return order.driver_id
  if (order.delivery_mode === 'click_and_collect') return null

  const { data: store, error: storeError } = await admin
    .from('stores')
    .select('auto_assign_drivers')
    .eq('id', order.store_id)
    .maybeSingle()

  if (storeError || !store?.auto_assign_drivers) return null

  const { data: drivers, error: driversError } = await admin
    .from('drivers')
    .select('id, user_id, is_primary')
    .eq('store_id', order.store_id)
    .eq('is_active', true)
    .eq('is_suspended', false)

  if (driversError) {
    console.error('[auto-assign] drivers error:', driversError)
    return null
  }
  if (!drivers || drivers.length === 0) return null

  // 1) Livreur phare en priorité
  let chosen = drivers.find((d) => d.is_primary)

  // 2) Sinon, auto-assign seulement s'il y a un seul livreur actif
  if (!chosen && drivers.length === 1) {
    chosen = drivers[0]
  }

  // Plusieurs livreurs sans phare -> choix manuel
  if (!chosen) return null

  const { error: updateError } = await admin
    .from('orders')
    .update({ driver_id: chosen.id })
    .eq('id', orderId)

  if (updateError) {
    console.error('[auto-assign] update error:', updateError)
    return null
  }

  if (chosen.user_id) {
    await admin.from('notifications').insert({
      user_id: chosen.user_id,
      type: 'order_assigned',
      title: 'Nouvelle course assignée',
      body: 'Une nouvelle commande vous a été assignée automatiquement.',
      data: { order_id: orderId, href: `/livreur/commandes/${orderId}` },
      channel: 'in_app',
    })
  }

  return chosen.id
}