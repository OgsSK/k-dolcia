// src/actions/driver-assign.ts

'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export type AssignActionState = { error: string } | { success: true } | null

async function getSellerStore() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const { data: sp } = await supabase
    .from('seller_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!sp) return { error: 'Profil vendeur introuvable' } as const

  const { data: store } = await supabase
    .from('stores')
    .select('id, auto_assign_drivers')
    .eq('seller_id', sp.id)
    .maybeSingle()
  if (!store) return { error: 'Boutique introuvable' } as const

  return { supabase, user, store } as const
}

const assignSchema = z.object({
  orderId: z.string().uuid(),
  driverId: z.string().uuid().nullable(),
})

export async function assignDriverToOrderAction(
  input: unknown
): Promise<AssignActionState> {
  refresh()
  const parsed = assignSchema.safeParse(input)
  if (!parsed.success) return { error: 'Requête invalide' }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { orderId, driverId } = parsed.data

  const { data: order } = await supabase
    .from('orders')
    .select('id, store_id, status, driver_id')
    .eq('id', orderId)
    .eq('store_id', store.id)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' }

  if (driverId) {
    const { data: driver } = await supabase
      .from('drivers')
      .select('id, is_active, is_suspended')
      .eq('id', driverId)
      .eq('store_id', store.id)
      .maybeSingle()

    if (!driver || !driver.is_active || driver.is_suspended) {
      return { error: 'Livreur invalide ou indisponible' }
    }
  }

  const { error } = await supabase
    .from('orders')
    .update({ driver_id: driverId })
    .eq('id', orderId)

  if (error) {
    console.error('[driver-assign] update failed:', error)
    return { error: 'Erreur lors de l’assignation' }
  }

  if (driverId) {
    try {
      const admin = createAdminClient()
      const { data: drv } = await admin
        .from('drivers')
        .select('user_id')
        .eq('id', driverId)
        .maybeSingle()

      if (drv?.user_id) {
        await admin.from('notifications').insert({
          user_id: drv.user_id,
          type: 'order_assigned',
          title: 'Nouvelle course assignée',
          body: 'Une nouvelle commande vous a été assignée.',
          data: {
            order_id: orderId,
            href: `/livreur/commandes/${orderId}`,
          },
          channel: 'in_app',
        })
      }
    } catch (e) {
      console.error('[driver-assign] notify failed:', e)
    }
  }

  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/vendeur/commandes')
  revalidatePath('/livreur')
  if (driverId) revalidatePath(`/livreur/commandes/${orderId}`)
  return { success: true }
}

export async function toggleAutoAssignDriversAction(
  input: unknown
): Promise<AssignActionState> {
  refresh()
  const schema = z.object({ enabled: z.boolean() })
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { error: 'Requête invalide' }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase
    .from('stores')
    .update({ auto_assign_drivers: parsed.data.enabled })
    .eq('id', store.id)

  if (error) return { error: 'Erreur' }
  revalidatePath('/vendeur/livreurs')
  return { success: true }
}

// ============================================================
// ⭐ Livreur phare (assigné en priorité par l'auto-assignation)
// ============================================================
export async function setPrimaryDriverAction(
  input: unknown
): Promise<AssignActionState> {
  refresh()
  const schema = z.object({
    driverId: z.string().uuid(),
    makePrimary: z.boolean(),
  })
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { error: 'Requête invalide' }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { data: driver } = await supabase
    .from('drivers')
    .select('id, store_id')
    .eq('id', parsed.data.driverId)
    .eq('store_id', store.id)
    .maybeSingle()

  if (!driver) return { error: 'Livreur introuvable' }

  if (parsed.data.makePrimary) {
    // Retire le statut de phare aux autres livreurs de la boutique
    const { error: resetErr } = await supabase
      .from('drivers')
      .update({ is_primary: false })
      .eq('store_id', store.id)
      .neq('id', parsed.data.driverId)
    if (resetErr) return { error: 'Erreur lors de la mise à jour' }
  }

  const { error } = await supabase
    .from('drivers')
    .update({ is_primary: parsed.data.makePrimary })
    .eq('id', parsed.data.driverId)
    .eq('store_id', store.id)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  revalidatePath('/vendeur/livreurs')
  return { success: true }
}