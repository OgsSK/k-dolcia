'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export type AddressState =
  | { error: string }
  | { success: true; addressId: string }
  | null

const addressSchema = z.object({
  label: z.string().min(1).max(50),
  city: z.string().min(2).max(100),
  district: z.string().min(2).max(100),
  street: z.string().max(200).optional(),
  landmark: z.string().max(200).optional(),
  phone: z.string().regex(/^\+?[0-9\s]{8,20}$/, 'Téléphone invalide'),
})

export async function createAddressAction(input: unknown): Promise<AddressState> {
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
      street: parsed.data.street,
      landmark: parsed.data.landmark,
      phone: parsed.data.phone,
    })
    .select('id')
    .single()

  if (error || !data) return { error: "Erreur lors de l'enregistrement" }

  revalidatePath('/commande')
  return { success: true, addressId: data.id }
}