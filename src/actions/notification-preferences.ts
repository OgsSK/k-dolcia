'use server'

import { getCurrentUser } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { PUSH_CATEGORIES, type PushCategory } from '@/lib/push-categories'

export type PushPrefs = Record<PushCategory, boolean>

const DEFAULTS = Object.fromEntries(PUSH_CATEGORIES.map((c) => [c.key, true])) as PushPrefs

export async function getPushPreferencesAction(): Promise<PushPrefs> {
  const user = await getCurrentUser()
  if (!user) return DEFAULTS
  const admin = createAdminClient()
  const { data } = await admin
    .from('notification_preferences')
    .select('push_orders, push_delivery, push_payments, push_reminders, push_promos')
    .eq('user_id', user.id)
    .maybeSingle()
  return { ...DEFAULTS, ...(data ?? {}) }
}

export async function setPushPreferenceAction(
  key: PushCategory,
  value: boolean
): Promise<{ error: string } | { success: true }> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Non authentifié' }
  if (!PUSH_CATEGORIES.some((c) => c.key === key)) return { error: 'Catégorie inconnue' }
  const admin = createAdminClient()
  const { error } = await admin
    .from('notification_preferences')
    .upsert({ user_id: user.id, [key]: value, updated_at: new Date().toISOString() } as { user_id: string } & Partial<PushPrefs>, { onConflict: 'user_id' })
  if (error) return { error: 'Enregistrement impossible' }
  return { success: true }
}
