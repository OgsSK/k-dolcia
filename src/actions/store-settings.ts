// src/actions/store-settings.ts

'use server'

import { refresh, revalidatePath, revalidateTag } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type StoreSettingsState =
  | { error: string }
  | { success: true }
  | null

const daySchema = z.object({
  closed: z.boolean(),
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
})

const businessHoursSchema = z
  .object({
    mon: daySchema.optional(),
    tue: daySchema.optional(),
    wed: daySchema.optional(),
    thu: daySchema.optional(),
    fri: daySchema.optional(),
    sat: daySchema.optional(),
    sun: daySchema.optional(),
  })
  .optional()

const settingsSchema = z.object({
  name: z.string().min(2, 'Nom trop court').max(80),
  description: z.string().max(1000).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  whatsapp_phone: z.string().max(30).optional().nullable(),
  email: z
    .string()
    .email('Email invalide')
    .optional()
    .nullable()
    .or(z.literal('')),
  address_text: z.string().max(200).optional().nullable(),
  city: z.string().max(80).optional().nullable(),
  district: z.string().max(80).optional().nullable(),
  landmark: z.string().max(200).optional().nullable(),
  logo_url: z.string().url().optional().nullable().or(z.literal('')),
  cover_url: z.string().url().optional().nullable().or(z.literal('')),
  accepts_delivery: z.boolean(),
  accepts_pickup: z.boolean(),
  min_preparation_minutes: z.number().int().min(0).max(1440),
  max_concurrent_orders: z.number().int().min(1).max(500).optional().nullable(),
  is_open: z.boolean(),
  is_active: z.boolean(),
  status_note: z.string().max(300).optional().nullable(),
  business_hours: businessHoursSchema,
  // Géolocalisation
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  // Paiement
  accepts_cash_on_delivery: z.boolean(),
  accepts_online_payment: z.boolean(),
  mobile_money_number: z.string().max(30).optional().nullable(),
  online_payment_instructions: z.string().max(1000).optional().nullable(),
  mobile_money_provider: z
    .enum(['orange_money', 'moov_money', 'wave', 'mtn_money', 'other'])
    .default('orange_money'),
  mobile_money_provider_label: z
    .string()
    .max(80)
    .optional()
    .nullable()
    .or(z.literal('')),
})

export type StoreSettingsInput = z.infer<typeof settingsSchema>

export async function updateStoreSettingsAction(
  storeId: string,
  input: unknown
): Promise<StoreSettingsState> {
  refresh()
  const parsed = settingsSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: store } = await supabase
    .from('stores')
    .select('id, slug, seller_id')
    .eq('id', storeId)
    .maybeSingle()
  if (!store) return { error: 'Boutique introuvable' }

  const { data: seller } = await supabase
    .from('seller_profiles')
    .select('id, user_id')
    .eq('id', store.seller_id)
    .maybeSingle()
  if (!seller || seller.user_id !== user.id) {
    return { error: 'Non autorisé' }
  }

  const d = parsed.data

  if (d.accepts_online_payment && !d.mobile_money_number?.trim()) {
    return {
      error:
        'Renseignez un numéro mobile money pour activer le paiement en ligne',
    }
  }

  if (
    d.accepts_online_payment &&
    d.mobile_money_provider === 'other' &&
    !d.mobile_money_provider_label?.trim()
  ) {
    return { error: "Précisez le nom de l'opérateur mobile money" }
  }

  const hasCoords = d.latitude != null && d.longitude != null

  const { error } = await supabase
    .from('stores')
    .update({
      name: d.name.trim(),
      description: d.description?.trim() || null,
      phone: d.phone?.trim() || null,
      whatsapp_phone: d.whatsapp_phone?.trim() || null,
      email: d.email?.trim() || null,
      address_text: d.address_text?.trim() || null,
      city: d.city?.trim() || null,
      district: d.district?.trim() || null,
      landmark: d.landmark?.trim() || null,
      logo_url: d.logo_url || null,
      cover_url: d.cover_url || null,
      accepts_delivery: d.accepts_delivery,
      accepts_pickup: d.accepts_pickup,
      min_preparation_minutes: d.min_preparation_minutes,
      max_concurrent_orders: d.max_concurrent_orders ?? null,
      is_open: d.is_open,
      is_active: d.is_active,
      status_note: d.status_note?.trim() || null,
      business_hours: d.business_hours ?? {},
      // Géolocalisation
      latitude: d.latitude ?? null,
      longitude: d.longitude ?? null,
      geocoded_at: hasCoords ? new Date().toISOString() : null,
      // Paiement
      accepts_cash_on_delivery: d.accepts_cash_on_delivery,
      accepts_online_payment: d.accepts_online_payment,
      mobile_money_number: d.mobile_money_number?.trim() || null,
      online_payment_instructions:
        d.online_payment_instructions?.trim() || null,
      mobile_money_provider: d.mobile_money_provider,
      mobile_money_provider_label:
        d.mobile_money_provider === 'other'
          ? d.mobile_money_provider_label?.trim() || null
          : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', storeId)

  if (error) {
    console.error('[store-settings] update failed:', error)
    return { error: 'Erreur lors de la mise à jour' }
  }

  // Invalidation cache 'use cache' + pages
  revalidateTag(`store:${store.slug}`)
  revalidatePath('/vendeur/boutique')
  revalidatePath('/boutiques')
  revalidatePath(`/boutiques/${store.slug}`)
  revalidatePath('/')
  return { success: true }
}