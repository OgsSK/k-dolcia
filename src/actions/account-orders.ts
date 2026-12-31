'use server'

import { createClient } from '@/lib/supabase/server'

export async function markOrdersAsSeenAction() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { error } = await supabase
    .from('user_profiles')
    .update({ orders_seen_at: new Date().toISOString() })
    .eq('id', user.id)

  if (error) {
    console.error('[account-orders] mark seen failed:', error)
    return { error: 'Erreur' }
  }

  // Pas de revalidatePath : il viderait tout le cache de navigation à chaque visite
  return { success: true }
}