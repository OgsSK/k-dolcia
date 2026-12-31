// src/actions/admin-settings.ts

'use server'

import { refresh, revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type AdminSettingsState =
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

/**
 * Met à jour une clé de `platform_settings` (upsert).
 *
 * Clés connues côté UI :
 *  - "default_commission_rate" : { rate: number }
 *  - "delivery_fee_bounds"     : { min: number, max: number }
 *  - "contact_info"            : { email, phone, ... }
 *
 * Revalide largement pour que vendeur / client / admin voient la
 * nouvelle valeur au prochain rendu (bornes livraison, taux de
 * commission, coordonnées de contact, etc.).
 */
export async function updateSettingAction(
  key: string,
  value: unknown
): Promise<AdminSettingsState> {
  refresh()
  if (!key) return { error: 'Clé requise' }

  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user } = ctx

  const { error } = await supabase
    .from('platform_settings')
    .upsert(
      {
        key,
        value: value as any,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    )

  if (error) {
    console.error('[admin-settings] upsert failed:', error)
    return { error: 'Erreur lors de la mise à jour' }
  }

  // Admin — la page qui édite les réglages
  revalidatePath('/admin/parametres')
  revalidatePath('/admin')

  // Layout global : couvre les pages vendeur (boutique, livraison)
  // et les pages publiques (contact, mentions légales, etc.)
  revalidatePath('/', 'layout')

  // Ciblé vendeur — pour que la borne livraison soit reflétée
  // dès le prochain chargement de ces pages
  revalidatePath('/vendeur/boutique')
  revalidatePath('/vendeur/boutique/livraison')

  return { success: true }
}