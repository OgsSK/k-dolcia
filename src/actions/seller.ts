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
  description: z.string().min(20, 'Description trop courte (20 caractères minimum)').max(2000),
  contactPhone: z.string().regex(/^\+?[0-9\s]{8,20}$/, 'Téléphone invalide'),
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

  // Vérifier qu'il n'a pas déjà un profil vendeur
  const { data: existing } = await supabase
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (existing) {
    return { error: 'Vous avez déjà un dossier vendeur en cours' }
  }

  // 1) Créer le seller_profile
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
    return { error: "Erreur lors de la création du dossier vendeur" }
  }

  // 2) Créer la boutique en statut pending
  const slug = `${slugify(parsed.data.storeName)}-${seller.id.slice(0, 6)}`
  const { error: storeError } = await supabase.from('stores').insert({
    seller_id: seller.id,
    name: parsed.data.storeName,
    slug,
    description: parsed.data.description,
    phone: parsed.data.contactPhone,
    city: parsed.data.storeCity,
    district: parsed.data.storeDistrict,
    landmark: parsed.data.storeLandmark,
    is_active: true,
    accepts_pickup: true,
    moderation_status: 'pending',
  })

  if (storeError) {
    // Rollback manuel : supprimer le seller_profile créé
    await supabase.from('seller_profiles').delete().eq('id', seller.id)
    return { error: 'Erreur lors de la création de la boutique' }
  }

  // 3) Passer le rôle utilisateur à 'seller'
  await createAdminClient()
    .from('user_profiles')
    .update({ role: 'seller' })
    .eq('id', user.id)

  revalidatePath('/', 'layout')
  redirect('/vendeur?submitted=1')
}