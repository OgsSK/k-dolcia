'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type StoreActionState =
  | { error: string }
  | { success: true }
  | null

async function getSellerStore() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') {
    return { error: 'Compte vendeur non approuvé' } as const
  }

  const { data: store } = await supabase
    .from('stores')
    .select('*')
    .eq('seller_id', seller.id)
    .maybeSingle()

  if (!store) return { error: 'Boutique introuvable' } as const

  return { supabase, user, seller, store } as const
}

function revalidateStorePaths() {
  revalidatePath('/vendeur/boutique')
  revalidatePath('/vendeur/boutique/horaires')
  revalidatePath('/vendeur/boutique/livraison')
  revalidatePath('/vendeur')
  revalidatePath('/', 'layout')
}

// ===== Infos générales =====

const infoSchema = z.object({
  name: z.string().min(2, 'Nom trop court').max(100),
  description: z.string().max(2000).optional().or(z.literal('')),
})

export async function updateStoreInfoAction(input: unknown): Promise<StoreActionState> {
  refresh()
  const parsed = infoSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase
    .from('stores')
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
    })
    .eq('id', store.id)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  revalidateStorePaths()
  return { success: true }
}

// ===== Images (logo / cover) =====

const imageSchema = z.object({
  type: z.enum(['logo', 'cover']),
  url: z.string().url().nullable(),
})

export async function updateStoreImageAction(input: unknown): Promise<StoreActionState> {
  refresh()
  const parsed = imageSchema.safeParse(input)
  if (!parsed.success) return { error: 'Données invalides' }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const field = parsed.data.type === 'logo' ? 'logo_url' : 'cover_url'
  const { error } = await supabase
    .from('stores')
    .update({ [field]: parsed.data.url })
    .eq('id', store.id)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  revalidateStorePaths()
  return { success: true }
}

// ===== Statut ouvert / fermé =====

export async function toggleStoreOpenAction(open: boolean): Promise<StoreActionState> {
  refresh()
  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase
    .from('stores')
    .update({ is_open: open })
    .eq('id', store.id)

  if (error) return { error: 'Erreur' }

  revalidateStorePaths()
  return { success: true }
}

// ===== Options livraison / retrait =====

const deliveryOptionsSchema = z.object({
  accepts_delivery: z.boolean(),
  accepts_pickup: z.boolean(),
})

export async function updateStoreDeliveryOptionsAction(
  input: unknown
): Promise<StoreActionState> {
  refresh()
  const parsed = deliveryOptionsSchema.safeParse(input)
  if (!parsed.success) return { error: 'Données invalides' }

  if (!parsed.data.accepts_delivery && !parsed.data.accepts_pickup) {
    return { error: 'Activez au moins un mode de récupération' }
  }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase
    .from('stores')
    .update({
      accepts_delivery: parsed.data.accepts_delivery,
      accepts_pickup: parsed.data.accepts_pickup,
    })
    .eq('id', store.id)

  if (error) return { error: 'Erreur' }

  revalidateStorePaths()
  return { success: true }
}

// ===== Horaires =====

const hoursSchema = z.array(
  z.object({
    day_of_week: z.number().int().min(0).max(6),
    open_time: z.string().nullable(),
    close_time: z.string().nullable(),
    is_closed: z.boolean(),
  })
)

export async function updateStoreHoursAction(
  input: unknown
): Promise<StoreActionState> {
  const parsed = hoursSchema.safeParse(input)
  if (!parsed.success) return { error: 'Données invalides' }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  // Valider que si non fermé, on a bien une heure ouverture + fermeture
  for (const h of parsed.data) {
    if (!h.is_closed && (!h.open_time || !h.close_time)) {
      return {
        error: `Jour ${h.day_of_week} : renseignez ouverture et fermeture, ou cochez "fermé"`,
      }
    }
  }

  const rows = parsed.data.map((h) => ({
    store_id: store.id,
    day_of_week: h.day_of_week,
    open_time: h.is_closed ? null : h.open_time,
    close_time: h.is_closed ? null : h.close_time,
    is_closed: h.is_closed,
  }))

  const { error } = await supabase
    .from('store_hours')
    .upsert(rows, { onConflict: 'store_id,day_of_week' })

  if (error) return { error: 'Erreur lors de la mise à jour des horaires' }

  revalidateStorePaths()
  return { success: true }
}

// ===== Fermetures exceptionnelles =====

const closureSchema = z.object({
  start_date: z.string(),
  end_date: z.string(),
  reason: z.string().max(200).optional(),
})

export async function createClosureAction(input: unknown): Promise<StoreActionState> {
  refresh()
  const parsed = closureSchema.safeParse(input)
  if (!parsed.success) return { error: 'Données invalides' }

  const start = new Date(parsed.data.start_date)
  const end = new Date(parsed.data.end_date)
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return { error: 'Dates invalides' }
  }
  if (end < start) {
    return { error: 'La date de fin doit être après la date de début' }
  }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase.from('store_closures').insert({
    store_id: store.id,
    start_date: parsed.data.start_date,
    end_date: parsed.data.end_date,
    reason: parsed.data.reason || null,
  })

  if (error) return { error: 'Erreur lors de la création' }

  revalidateStorePaths()
  return { success: true }
}

export async function deleteClosureAction(id: string): Promise<StoreActionState> {
  refresh()
  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase
    .from('store_closures')
    .delete()
    .eq('id', id)
    .eq('store_id', store.id)

  if (error) return { error: 'Erreur lors de la suppression' }

  revalidateStorePaths()
  return { success: true }
}

// ===== Zones de livraison =====

const zoneSchema = z.object({
  name: z.string().min(2, 'Nom trop court').max(80),
  city: z.string().max(80).optional().or(z.literal('')),
  fee: z.coerce.number().min(0).max(100000),
  min_order_amount: z.coerce.number().min(0).max(1000000).optional(),
  estimated_minutes: z.coerce.number().int().min(0).max(600).optional(),
})

export async function createDeliveryZoneAction(
  input: unknown
): Promise<StoreActionState> {
  refresh()
  const parsed = zoneSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase.from('delivery_zones').insert({
    store_id: store.id,
    name: parsed.data.name,
    city: parsed.data.city || null,
    fee: parsed.data.fee,
    min_order_amount: parsed.data.min_order_amount ?? 0,
    estimated_minutes: parsed.data.estimated_minutes ?? null,
    is_active: true,
  })

  if (error) return { error: 'Erreur lors de la création' }

  revalidateStorePaths()
  return { success: true }
}

export async function updateDeliveryZoneAction(
  id: string,
  input: unknown
): Promise<StoreActionState> {
  refresh()
  const parsed = zoneSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase
    .from('delivery_zones')
    .update({
      name: parsed.data.name,
      city: parsed.data.city || null,
      fee: parsed.data.fee,
      min_order_amount: parsed.data.min_order_amount ?? 0,
      estimated_minutes: parsed.data.estimated_minutes ?? null,
    })
    .eq('id', id)
    .eq('store_id', store.id)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  revalidateStorePaths()
  return { success: true }
}

export async function toggleDeliveryZoneAction(
  id: string,
  is_active: boolean
): Promise<StoreActionState> {
  refresh()
  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase
    .from('delivery_zones')
    .update({ is_active })
    .eq('id', id)
    .eq('store_id', store.id)

  if (error) return { error: 'Erreur' }

  revalidateStorePaths()
  return { success: true }
}

export async function deleteDeliveryZoneAction(id: string): Promise<StoreActionState> {
  refresh()
  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase
    .from('delivery_zones')
    .delete()
    .eq('id', id)
    .eq('store_id', store.id)

  if (error) return { error: 'Erreur lors de la suppression' }

  revalidateStorePaths()
  return { success: true }
}