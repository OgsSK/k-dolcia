'use server'

import { refresh, revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'
import {
  sellerApprovedTemplate,
  sellerRefusedTemplate,
  sellerSuspendedTemplate,
  sellerReactivatedTemplate,
} from '@/lib/email/templates'

export type AdminActionState = { error?: string; success?: string } | null

// ============================================================
// HELPER — revalide listing + détail boutique + pages admin
// ============================================================

async function revalidateStorePages(sellerId: string) {
  const admin = createAdminClient()
  const { data: store } = await admin
    .from('stores')
    .select('slug')
    .eq('seller_id', sellerId)
    .maybeSingle()

  revalidatePath('/admin/vendeurs')
  revalidatePath('/admin/signalements')
  revalidatePath('/boutiques')
  revalidatePath('/vendeur')
  if (store?.slug) revalidatePath(`/boutiques/${store.slug}`)
}

// ============================================================
// APPROUVER UN VENDEUR
// ============================================================

export async function approveSellerAction(
  sellerId: string
): Promise<AdminActionState> {
  refresh()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    return { error: 'Action réservée aux administrateurs' }
  }

  const admin = createAdminClient()
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('user_id, business_name, status')
    .eq('id', sellerId)
    .single()

  if (!seller) return { error: 'Vendeur introuvable' }
  if (seller.status !== 'submitted' && seller.status !== 'under_review') {
    return { error: 'Ce vendeur a déjà été traité' }
  }

  const { error: sellerError } = await admin
    .from('seller_profiles')
    .update({
      status: 'approved',
      approved_at: new Date().toISOString(),
      approved_by: user.id,
    })
    .eq('id', sellerId)

  if (sellerError) {
    console.error('[admin] approve seller failed:', sellerError)
    return { error: "Erreur lors de l'approbation" }
  }

  const { error: storeError } = await admin
    .from('stores')
    .update({
      moderation_status: 'approved',
      is_active: true,
      is_open: true,
      status_note: null,
    })
    .eq('seller_id', sellerId)

  if (storeError) {
    console.error('[admin] approve store failed:', storeError)
  }

  try {
    const tpl = sellerApprovedTemplate({ businessName: seller.business_name })
    await notifyAndEmail({
      userId: seller.user_id,
      type: 'seller_approved',
      title: 'Compte vendeur approuvé',
      body: `Votre boutique "${seller.business_name}" est active. Ajoutez vos produits pour commencer à vendre.`,
      data: { href: '/vendeur', seller_id: sellerId },
      email: tpl,
    })
  } catch (err) {
    console.error('[admin] notify failed:', err)
  }

  await revalidateStorePages(sellerId)
  return { success: 'Vendeur approuvé' }
}

// ============================================================
// REFUSER UN VENDEUR
// ============================================================

export async function rejectSellerAction(
  sellerId: string,
  reason: string
): Promise<AdminActionState> {
  refresh()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    return { error: 'Action réservée aux administrateurs' }
  }

  const admin = createAdminClient()
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('user_id, business_name')
    .eq('id', sellerId)
    .single()

  if (!seller) return { error: 'Vendeur introuvable' }

  const { error } = await admin
    .from('seller_profiles')
    .update({
      status: 'rejected',
      rejected_reason: reason,
    })
    .eq('id', sellerId)

  if (error) {
    console.error('[admin] reject seller failed:', error)
    return { error: 'Erreur lors du refus' }
  }

  try {
    const tpl = sellerRefusedTemplate({
      businessName: seller.business_name,
      reason,
    })
    await notifyAndEmail({
      userId: seller.user_id,
      type: 'seller_refused',
      title: 'Candidature refusée',
      body: `Votre dossier n'a pas été retenu : ${reason}`,
      data: { href: '/vendeur', seller_id: sellerId },
      email: tpl,
    })
  } catch (err) {
    console.error('[admin] notify failed:', err)
  }

  await revalidateStorePages(sellerId)
  return { success: 'Vendeur refusé' }
}

// ============================================================
// SUSPENDRE UN VENDEUR
// ============================================================

export async function suspendSellerAction(
  sellerId: string,
  reason: string
): Promise<AdminActionState> {
  if (!reason.trim()) return { error: 'Motif requis' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    return { error: 'Action réservée aux administrateurs' }
  }

  const admin = createAdminClient()
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('user_id, business_name, status')
    .eq('id', sellerId)
    .single()

  if (!seller) return { error: 'Vendeur introuvable' }
  if (seller.status === 'suspended') {
    return { error: 'Ce vendeur est déjà suspendu' }
  }

  const now = new Date().toISOString()
  const cleanReason = reason.trim()

  // 1) seller_profiles
  const { error: sellerError } = await admin
    .from('seller_profiles')
    .update({
      status: 'suspended',
      suspension_reason: cleanReason,
      suspended_at: now,
      suspended_by: user.id,
    })
    .eq('id', sellerId)

  if (sellerError) {
    console.error('[admin] suspend seller failed:', sellerError)
    return { error: 'Erreur lors de la suspension' }
  }

  // 2) stores — normalisé : is_active + is_open + moderation_status + status_note
  const { error: storeError } = await admin
    .from('stores')
    .update({
      is_active: false,
      is_open: false,
      moderation_status: 'suspended',
      status_note: cleanReason,
    })
    .eq('seller_id', sellerId)

  if (storeError) {
    console.error('[admin] suspend store failed:', storeError)
  }

  // 3) Notification + email vendeur
  try {
    const tpl = sellerSuspendedTemplate({
      businessName: seller.business_name,
      reason: cleanReason,
    })
    await notifyAndEmail({
      userId: seller.user_id,
      type: 'seller_suspended',
      title: 'Compte vendeur suspendu',
      body: `Votre boutique "${seller.business_name}" a été suspendue : ${cleanReason}`,
      data: { href: '/vendeur', seller_id: sellerId },
      email: tpl,
    })
  } catch (err) {
    console.error('[admin] notify failed:', err)
  }

  await revalidateStorePages(sellerId)
  return { success: 'Vendeur suspendu' }
}

// ============================================================
// RÉACTIVER UN VENDEUR
// (UNE SEULE déclaration — c'est celle-ci qui fait foi)
// ============================================================

export async function reactivateSellerAction(
  sellerId: string
): Promise<AdminActionState> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    return { error: 'Action réservée aux administrateurs' }
  }

  const admin = createAdminClient()
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('user_id, business_name, status')
    .eq('id', sellerId)
    .single()

  if (!seller) return { error: 'Vendeur introuvable' }
  if (seller.status !== 'suspended') {
    return { error: "Ce vendeur n'est pas suspendu" }
  }

  // 1) seller_profiles
  const { error: sellerError } = await admin
    .from('seller_profiles')
    .update({
      status: 'approved',
      suspension_reason: null,
      suspended_at: null,
      suspended_by: null,
    })
    .eq('id', sellerId)

  if (sellerError) {
    console.error('[admin] reactivate seller failed:', sellerError)
    return { error: 'Erreur lors de la réactivation' }
  }

  // 2) stores — normalisé : on remet TOUT à l'état actif
  const { error: storeError } = await admin
    .from('stores')
    .update({
      is_active: true,
      is_open: true,
      moderation_status: 'approved',
      status_note: null,
    })
    .eq('seller_id', sellerId)

  if (storeError) {
    console.error('[admin] reactivate store failed:', storeError)
  }

  // 3) Notification + email vendeur
  try {
    const tpl = sellerReactivatedTemplate({
      businessName: seller.business_name,
    })
    await notifyAndEmail({
      userId: seller.user_id,
      type: 'seller_reactivated',
      title: 'Compte vendeur réactivé',
      body: `Votre boutique "${seller.business_name}" est de nouveau active.`,
      data: { href: '/vendeur', seller_id: sellerId },
      email: tpl,
    })
  } catch (err) {
    console.error('[admin] notify failed:', err)
  }

  await revalidateStorePages(sellerId)
  return { success: 'Vendeur réactivé' }
}