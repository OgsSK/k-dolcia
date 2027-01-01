// src/actions/seller.ts

'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export type SellerState = { error: string } | null

const activityTypes = [
  'particulier',
  'patissier_independant',
  'patisserie',
  'boulangerie',
  'glacier',
  'chocolatier',
  'salon_de_the',
  'cafe',
  'boutique_specialisee',
  'evenementiel',
  'autre',
] as const

const sellerSignupSchema = z.object({
  businessName: z.string().min(2).max(100),
  activityType: z.enum(activityTypes),
  description: z
    .string()
    .min(20, 'Description trop courte (20 caractères minimum)')
    .max(2000),
  contactPhone: z
    .string()
    .regex(/^\+?[0-9\s]{8,20}$/, 'Téléphone invalide'),
  storeName: z.string().min(2).max(100),
  storeCity: z.string().min(2).max(100),
  storeDistrict: z.string().min(2).max(100),
  storeLandmark: z.string().max(200).optional(),
  acceptTerms: z.literal('on', {
    errorMap: () => ({ message: 'Vous devez accepter les conditions' }),
  }),
})

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

// ========================================================================
// Helper : créer / mettre à jour / restaurer la boutique liée à la candidature
// ========================================================================
async function ensureStoreForApplication(
  admin: ReturnType<typeof createAdminClient>,
  sellerId: string,
  data: {
    storeName: string
    description: string
    phone: string
    city: string
    district: string
    landmark?: string
  }
): Promise<{ error: string } | { storeId: string }> {
  const commonFields = {
    name: data.storeName,
    description: data.description,
    phone: data.phone,
    city: data.city,
    district: data.district,
    landmark: data.landmark ?? null,
    is_active: true,
    moderation_status: 'pending' as const,
  }

  // 1) Boutique active existante ? (cas re-application sur profil rejected/draft)
  const { data: activeStore } = await admin
    .from('stores')
    .select('id')
    .eq('seller_id', sellerId)
    .is('deleted_at', null)
    .maybeSingle()

  if (activeStore) {
    const { error } = await admin
      .from('stores')
      .update(commonFields)
      .eq('id', activeStore.id)
    if (error) {
      console.error('[seller] update store failed:', error)
      return { error: 'Erreur lors de la mise à jour de la boutique' }
    }
    return { storeId: activeStore.id }
  }

  // 2) Boutique soft-deleted à restaurer ? (cas réactivation après suppression)
  const { data: deletedStore } = await admin
    .from('stores')
    .select('id')
    .eq('seller_id', sellerId)
    .not('deleted_at', 'is', null)
    .order('deleted_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (deletedStore) {
    const { error } = await admin
      .from('stores')
      .update({
        ...commonFields,
        deleted_at: null,
        deletion_reason: null,
        is_manually_closed: true,
        manually_closed_reason: 'Boutique restaurée, à rouvrir',
        manually_closed_until: null,
      })
      .eq('id', deletedStore.id)
    if (error) {
      console.error('[seller] restore store failed:', error)
      return { error: 'Erreur lors de la restauration de la boutique' }
    }
    return { storeId: deletedStore.id }
  }

  // 3) Aucune boutique → en créer une nouvelle
  const slug = `${slugify(data.storeName)}-${sellerId.slice(0, 6)}`
  const { data: newStore, error } = await admin
    .from('stores')
    .insert({
      seller_id: sellerId,
      slug,
      ...commonFields,
      accepts_pickup: true,
    })
    .select('id')
    .single()

  if (error || !newStore) {
    console.error('[seller] create store failed:', error)
    return { error: 'Erreur lors de la création de la boutique' }
  }
  return { storeId: newStore.id }
}

// ========================================================================
// Server action principale
// ========================================================================
export async function submitSellerApplication(
  _prev: SellerState,
  formData: FormData
): Promise<SellerState> {
  const parsed = sellerSignupSchema.safeParse({
    businessName: formData.get('businessName'),
    activityType: formData.get('activityType'),
    description: formData.get('description'),
    contactPhone: formData.get('contactPhone'),
    storeName: formData.get('storeName'),
    storeCity: formData.get('storeCity'),
    storeDistrict: formData.get('storeDistrict'),
    storeLandmark: formData.get('storeLandmark') || undefined,
    acceptTerms: formData.get('acceptTerms'),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Session expirée, reconnectez-vous' }

  const admin = createAdminClient()

  const { data: existing } = await admin
    .from('seller_profiles')
    .select('id, status, deleted_at, user_id, rejected_reason')
    .eq('user_id', user.id)
    .maybeSingle()

  // Sécurité : si trouvé, doit appartenir à ce user
  if (existing && existing.user_id !== user.id) {
    return { error: 'Erreur inattendue. Reconnectez-vous.' }
  }

  // ========================================================================
  // Cas 1 : profil existant ET non supprimé
  // ========================================================================
  if (existing && !existing.deleted_at) {
    // 1a) Déjà vendeur approuvé
    if (existing.status === 'approved') {
      return { error: 'Vous êtes déjà vendeur' }
    }

    // 1b) Candidature en cours d'examen
    if (
      existing.status === 'submitted' ||
      existing.status === 'under_review' ||
      existing.status === 'info_requested'
    ) {
      return {
        error:
          "Votre candidature est en cours d'examen. Vous recevrez une notification dès qu'une décision sera prise.",
      }
    }

    // 1c) Compte suspendu ou désactivé (action admin requise)
    if (existing.status === 'suspended' || existing.status === 'disabled') {
      return {
        error:
          'Votre compte vendeur est suspendu. Contactez notre équipe pour plus d’informations.',
      }
    }

    // 1d) Refusé ou brouillon → NOUVELLE CANDIDATURE
    const previousRejectedReason = existing.rejected_reason

    const { error: sellerError } = await admin
      .from('seller_profiles')
      .update({
        business_name: parsed.data.businessName,
        activity_type: parsed.data.activityType,
        description: parsed.data.description,
        contact_phone: parsed.data.contactPhone,
        status: 'submitted',
        submitted_at: new Date().toISOString(),
        rejected_reason: null,
      })
      .eq('id', existing.id)

    if (sellerError) {
      console.error('[seller] reapplication update failed:', sellerError)
      return { error: 'Erreur lors de la réactivation de votre dossier' }
    }

    const storeResult = await ensureStoreForApplication(admin, existing.id, {
      storeName: parsed.data.storeName,
      description: parsed.data.description,
      phone: parsed.data.contactPhone,
      city: parsed.data.storeCity,
      district: parsed.data.storeDistrict,
      landmark: parsed.data.storeLandmark,
    })

    if ('error' in storeResult) {
      // Rollback : remettre le statut rejected avec l'ancien motif
      await admin
        .from('seller_profiles')
        .update({
          status: 'rejected',
          rejected_reason: previousRejectedReason,
        })
        .eq('id', existing.id)
      return { error: storeResult.error }
    }

    await admin
      .from('user_profiles')
      .update({ role: 'seller' })
      .eq('id', user.id)

    revalidatePath('/', 'layout')
    redirect('/vendeur?submitted=1')
  }

  // ========================================================================
  // Cas 2 : profil downgradé (dernière boutique supprimée) → RÉACTIVATION
  // ========================================================================
  if (existing && existing.deleted_at) {
    const { error: sellerError } = await admin
      .from('seller_profiles')
      .update({
        business_name: parsed.data.businessName,
        activity_type: parsed.data.activityType,
        description: parsed.data.description,
        contact_phone: parsed.data.contactPhone,
        status: 'submitted',
        submitted_at: new Date().toISOString(),
        deleted_at: null,
      })
      .eq('id', existing.id)

    if (sellerError) {
      console.error('[seller] reactivate profile failed:', sellerError)
      return { error: 'Erreur lors de la réactivation du dossier vendeur' }
    }

    const storeResult = await ensureStoreForApplication(admin, existing.id, {
      storeName: parsed.data.storeName,
      description: parsed.data.description,
      phone: parsed.data.contactPhone,
      city: parsed.data.storeCity,
      district: parsed.data.storeDistrict,
      landmark: parsed.data.storeLandmark,
    })

    if ('error' in storeResult) {
      // Rollback : remettre deleted_at
      await admin
        .from('seller_profiles')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', existing.id)
      return { error: storeResult.error }
    }

    await admin
      .from('user_profiles')
      .update({ role: 'seller' })
      .eq('id', user.id)

    revalidatePath('/', 'layout')
    redirect('/vendeur?submitted=1')
  }

  // ========================================================================
  // Cas 3 : pas de profil vendeur → première candidature
  // ========================================================================
  const { data: seller, error: sellerError } = await supabase
    .from('seller_profiles')
    .insert({
      user_id: user.id,
      business_name: parsed.data.businessName,
      activity_type: parsed.data.activityType,
      description: parsed.data.description,
      contact_phone: parsed.data.contactPhone,
      status: 'submitted',
      submitted_at: new Date().toISOString(),
    })
    .select('id')
    .single()

  if (sellerError || !seller) {
    return { error: 'Erreur lors de la création du dossier vendeur' }
  }

  const storeResult = await ensureStoreForApplication(admin, seller.id, {
    storeName: parsed.data.storeName,
    description: parsed.data.description,
    phone: parsed.data.contactPhone,
    city: parsed.data.storeCity,
    district: parsed.data.storeDistrict,
    landmark: parsed.data.storeLandmark,
  })

  if ('error' in storeResult) {
    // Rollback : supprimer le seller_profile créé
    await supabase.from('seller_profiles').delete().eq('id', seller.id)
    return { error: storeResult.error }
  }

  await admin
    .from('user_profiles')
    .update({ role: 'seller' })
    .eq('id', user.id)

  revalidatePath('/', 'layout')
  redirect('/vendeur?submitted=1')
}