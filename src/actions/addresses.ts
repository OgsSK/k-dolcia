'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type AddressState =
  | { error: string }
  | { success: true; addressId: string }
  | null

const addressSchema = z
  .object({
    label: z.string().min(1, 'Libellé requis').max(50),
    city: z.string().min(2, 'Ville requise').max(100),
    district: z.string().min(2, 'Quartier requis').max(100),
    street: z.string().max(200).optional().or(z.literal('')),
    landmark: z.string().max(200).optional().or(z.literal('')),
    phone: z.string().regex(/^\+?[0-9\s]{8,20}$/, 'Téléphone invalide'),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    location_enabled: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.location_enabled) {
        return data.latitude != null && data.longitude != null
      }
      return true
    },
    {
      message: 'Coordonnées GPS requises pour partager la position',
      path: ['location_enabled'],
    }
  )

export async function createAddressAction(
  input: unknown
): Promise<AddressState> {
  refresh()
  const parsed = addressSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data, error } = await supabase
    .from('addresses')
    .insert({
      user_id: user.id,
      label: parsed.data.label,
      city: parsed.data.city,
      district: parsed.data.district,
      street: parsed.data.street || null,
      landmark: parsed.data.landmark || null,
      phone: parsed.data.phone,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      location_enabled: parsed.data.location_enabled ?? false,
    })
    .select('id')
    .single()

  if (error || !data) return { error: "Erreur lors de l'enregistrement" }

  revalidatePath('/compte/adresses')
  revalidatePath('/commande')
  return { success: true, addressId: data.id }
}

export async function updateAddressAction(
  id: string,
  input: unknown
): Promise<AddressState> {
  refresh()
  const parsed = addressSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { error } = await supabase
    .from('addresses')
    .update({
      label: parsed.data.label,
      city: parsed.data.city,
      district: parsed.data.district,
      street: parsed.data.street || null,
      landmark: parsed.data.landmark || null,
      phone: parsed.data.phone,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      location_enabled: parsed.data.location_enabled ?? false,
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  revalidatePath('/compte/adresses')
  revalidatePath('/commande')
  return { success: true, addressId: id }
}

export async function deleteAddressAction(
  id: string
): Promise<AddressState> {
  refresh()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { error } = await supabase
    .from('addresses')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: 'Erreur lors de la suppression' }

  revalidatePath('/compte/adresses')
  revalidatePath('/commande')
  return { success: true, addressId: id }
}

export async function setDefaultAddressAction(
  id: string
): Promise<AddressState> {
  refresh()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  await supabase
    .from('addresses')
    .update({ is_default: false })
    .eq('user_id', user.id)

  const { error } = await supabase
    .from('addresses')
    .update({ is_default: true })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: 'Erreur' }

  revalidatePath('/compte/adresses')
  revalidatePath('/commande')
  return { success: true, addressId: id }
}

/**
 * Active / désactive le partage de la position GPS d'une adresse.
 * Le client peut basculer à tout moment sans rééditer l'adresse.
 */
export async function toggleLocationEnabledAction(
  id: string,
  enabled: boolean
): Promise<AddressState> {
  refresh()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { error } = await supabase
    .from('addresses')
    .update({ location_enabled: enabled })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) return { error: 'Erreur' }

  revalidatePath('/compte/adresses')
  revalidatePath('/commande')
  return { success: true, addressId: id }
}