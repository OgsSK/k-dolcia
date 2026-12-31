// src/actions/delivery-zones.ts

'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type ZoneState = { error: string } | { success: true } | null

const zoneSchema = z.object({
  name: z.string().min(2, 'Nom trop court').max(80),
  city: z.string().max(80).nullable().optional(),
  fee: z.number().int().min(0, 'Frais invalides').max(50000, 'Frais trop élevés'),
  min_order_amount: z.number().int().min(0).nullable().optional(),
  estimated_minutes: z.number().int().min(0).max(600).nullable().optional(),
  is_active: z.boolean().default(true),
})

async function getBounds(): Promise<{ min: number; max: number }> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', 'delivery_fee_bounds')
    .maybeSingle()
  const v = (data?.value ?? {}) as { min?: number; max?: number }
  return { min: v.min ?? 500, max: v.max ?? 5000 }
}

async function requireStoreOwner(storeId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const { data: store } = await supabase
    .from('stores')
    .select('id, seller_id, slug')
    .eq('id', storeId)
    .maybeSingle()
  if (!store) return { error: 'Boutique introuvable' } as const

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, user_id')
    .eq('id', store.seller_id)
    .maybeSingle()
  if (!seller || seller.user_id !== user.id) {
    return { error: 'Non autorisé' } as const
  }

  return { supabase, store } as const
}

function revalidateZonePaths(slug?: string) {
  revalidatePath('/vendeur/boutique')
  revalidatePath('/vendeur/boutique/livraison')
  if (slug) revalidatePath(`/boutiques/${slug}`)
  // Invalide le checkout, le panier et le header partout
  revalidatePath('/', 'layout')
}

export async function createDeliveryZoneAction(
  storeId: string,
  input: unknown
): Promise<ZoneState> {
  refresh()
  const parsed = zoneSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const bounds = await getBounds()
  if (parsed.data.fee < bounds.min || parsed.data.fee > bounds.max) {
    return {
      error: `Le frais doit être compris entre ${bounds.min} et ${bounds.max} FCFA`,
    }
  }

  const ctx = await requireStoreOwner(storeId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase.from('delivery_zones').insert({
    store_id: storeId,
    name: parsed.data.name.trim(),
    city: parsed.data.city?.trim() || null,
    fee: parsed.data.fee,
    min_order_amount: parsed.data.min_order_amount ?? null,
    estimated_minutes: parsed.data.estimated_minutes ?? null,
    is_active: parsed.data.is_active,
  })

  if (error) {
    console.error('[delivery-zones] insert failed:', error)
    return { error: "Erreur lors de l'ajout" }
  }

  revalidateZonePaths(store.slug)
  return { success: true }
}

export async function updateDeliveryZoneAction(
  storeId: string,
  zoneId: string,
  input: unknown
): Promise<ZoneState> {
  refresh()
  const parsed = zoneSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const bounds = await getBounds()
  if (parsed.data.fee < bounds.min || parsed.data.fee > bounds.max) {
    return {
      error: `Le frais doit être compris entre ${bounds.min} et ${bounds.max} FCFA`,
    }
  }

  const ctx = await requireStoreOwner(storeId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  // Pas de updated_at (colonne inexistante sur delivery_zones)
  const { error } = await supabase
    .from('delivery_zones')
    .update({
      name: parsed.data.name.trim(),
      city: parsed.data.city?.trim() || null,
      fee: parsed.data.fee,
      min_order_amount: parsed.data.min_order_amount ?? null,
      estimated_minutes: parsed.data.estimated_minutes ?? null,
      is_active: parsed.data.is_active,
    })
    .eq('id', zoneId)
    .eq('store_id', storeId)

  if (error) {
    console.error('[delivery-zones] update failed:', error)
    return { error: 'Erreur lors de la mise à jour' }
  }

  revalidateZonePaths(store.slug)
  return { success: true }
}

export async function deleteDeliveryZoneAction(
  storeId: string,
  zoneId: string
): Promise<ZoneState> {
  refresh()
  const ctx = await requireStoreOwner(storeId)
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase
    .from('delivery_zones')
    .delete()
    .eq('id', zoneId)
    .eq('store_id', storeId)

  if (error) {
    console.error('[delivery-zones] delete failed:', error)
    return { error: 'Erreur lors de la suppression' }
  }

  revalidateZonePaths(store.slug)
  return { success: true }
}