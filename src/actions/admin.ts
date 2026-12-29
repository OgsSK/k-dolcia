'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export type AdminActionState = { error?: string; success?: string } | null

export async function approveSellerAction(
  sellerId: string
): Promise<AdminActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  // Vérifier admin
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    return { error: 'Action réservée aux administrateurs' }
  }

  const { error: sellerError } = await supabase
    .from('seller_profiles')
    .update({
      status: 'approved',
      approved_at: new Date().toISOString(),
      approved_by: user.id,
    })
    .eq('id', sellerId)

  if (sellerError) return { error: 'Erreur lors de l\'approbation' }

  // Approuver aussi les boutiques du vendeur
  await supabase
    .from('stores')
    .update({ moderation_status: 'approved' })
    .eq('seller_id', sellerId)

  revalidatePath('/admin/vendeurs')
  return { success: 'Vendeur approuvé' }
}

export async function rejectSellerAction(
  sellerId: string,
  reason: string
): Promise<AdminActionState> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    return { error: 'Action réservée aux administrateurs' }
  }

  const { error } = await supabase
    .from('seller_profiles')
    .update({
      status: 'rejected',
      rejected_reason: reason,
    })
    .eq('id', sellerId)

  if (error) return { error: 'Erreur lors du refus' }

  revalidatePath('/admin/vendeurs')
  return { success: 'Vendeur refusé' }
}