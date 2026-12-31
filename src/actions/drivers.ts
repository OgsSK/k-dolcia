// src/actions/drivers.ts

'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  buildInvitationUrl,
  buildInviteExpiry,
  generateInviteToken,
  INVITATION_TTL_DAYS,
} from '@/lib/drivers/invitation'
import { sendRawEmail } from '@/lib/email/raw'

export type DriverActionState =
  | { error: string }
  | { success: true }
  | { success: true; invitation_url?: string }
  | null

// ============================================================
// HELPERS
// ============================================================

async function getSellerStore() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const { data: sp } = await supabase
    .from('seller_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!sp) return { error: 'Profil vendeur introuvable' } as const

  const { data: store } = await supabase
    .from('stores')
    .select('id, name')
    .eq('seller_id', sp.id)
    .maybeSingle()
  if (!store) return { error: 'Boutique introuvable' } as const

  return { supabase, user, store } as const
}

async function sendInvitationEmail(params: {
  to: string
  storeName: string
  driverName: string | null
  inviteToken: string
}) {
  const { driverInvitationTemplate } = await import('@/lib/email/templates')

  const { subject, html } = driverInvitationTemplate({
    storeName: params.storeName,
    driverName: params.driverName,
    inviteToken: params.inviteToken,
    ttlDays: INVITATION_TTL_DAYS,
  })

  return sendRawEmail({
    to: params.to,
    subject,
    html,
  })
}

// ============================================================
// INVITER UN LIVREUR
// ============================================================

const inviteSchema = z.object({
  email: z
    .string()
    .email('Email invalide')
    .transform((v) => v.toLowerCase().trim()),
  full_name: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
})

export async function inviteDriverAction(
  input: unknown
): Promise<DriverActionState> {
  refresh()
  const parsed = inviteSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }
  const { email, full_name, phone } = parsed.data

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user, store } = ctx

  const token = generateInviteToken()
  const expiresAt = buildInviteExpiry()

  // Existe déjà (même email, même boutique) ?
  const { data: existing } = await supabase
    .from('drivers')
    .select('id, is_active, invite_token, invite_expires_at, full_name, phone')
    .eq('store_id', store.id)
    .eq('email', email)
    .maybeSingle()

  if (existing?.is_active) {
    return { error: 'Cette personne est déjà livreur de votre boutique.' }
  }

  let driverId: string

  if (existing) {
    // Invitation en attente ou expirée → on régénère le token
    const { error } = await supabase
      .from('drivers')
      .update({
        invite_token: token,
        invite_expires_at: expiresAt,
        invited_at: new Date().toISOString(),
        full_name: full_name ?? existing.full_name,
        phone: phone ?? existing.phone,
      })
      .eq('id', existing.id)
    if (error) {
      console.error('[drivers] update invitation failed:', error)
      return { error: 'Erreur lors du renvoi de l’invitation' }
    }
    driverId = existing.id
  } else {
    const { data, error } = await supabase
      .from('drivers')
      .insert({
        store_id: store.id,
        email,
        full_name: full_name ?? null,
        phone: phone ?? null,
        invite_token: token,
        invite_expires_at: expiresAt,
        created_by: user.id,
      })
      .select('id')
      .single()

    if (error || !data) {
      console.error('[drivers] insert failed:', error)
      return { error: 'Erreur lors de la création du livreur' }
    }
    driverId = data.id
  }

  const emailRes = await sendInvitationEmail({
    to: email,
    storeName: store.name,
    driverName: full_name ?? null,
    inviteToken: token,
  })

  // URL absolue du lien d'activation, pour fallback copier-coller (WhatsApp)
  const inviteUrl = buildInvitationUrl(token)

  revalidatePath('/vendeur/livreurs')

  if ('error' in emailRes) {
    // Email KO mais le driver est créé → on renvoie l'URL pour que le vendeur
    // puisse la copier manuellement (fallback WhatsApp)
    return {
      success: true,
      invitation_url: inviteUrl,
    }
  }

  return { success: true, invitation_url: inviteUrl }
}

// ============================================================
// RENVOYER L'INVITATION
// ============================================================

const driverIdSchema = z.object({ driverId: z.string().uuid() })

export async function resendDriverInvitationAction(
  input: unknown
): Promise<DriverActionState> {
  refresh()
  const parsed = driverIdSchema.safeParse(input)
  if (!parsed.success) return { error: 'Requête invalide' }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { data: driver } = await supabase
    .from('drivers')
    .select('id, email, full_name, is_active')
    .eq('id', parsed.data.driverId)
    .eq('store_id', store.id)
    .maybeSingle()

  if (!driver) return { error: 'Livreur introuvable' }
  if (driver.is_active) return { error: 'Ce livreur est déjà activé' }

  const token = generateInviteToken()
  const expiresAt = buildInviteExpiry()

  const { error } = await supabase
    .from('drivers')
    .update({
      invite_token: token,
      invite_expires_at: expiresAt,
      invited_at: new Date().toISOString(),
    })
    .eq('id', driver.id)

  if (error) return { error: 'Erreur lors du renvoi' }

  await sendInvitationEmail({
    to: driver.email,
    storeName: store.name,
    driverName: driver.full_name,
    inviteToken: token,
  })

  const inviteUrl = buildInvitationUrl(token)

  revalidatePath('/vendeur/livreurs')
  return { success: true, invitation_url: inviteUrl }
}

// ============================================================
// SUSPENDRE / RÉACTIVER
// ============================================================

export async function suspendDriverAction(
  input: unknown
): Promise<DriverActionState> {
  refresh()
  const parsed = driverIdSchema.safeParse(input)
  if (!parsed.success) return { error: 'Requête invalide' }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user, store } = ctx

  const { error } = await supabase
    .from('drivers')
    .update({
      is_suspended: true,
      suspended_at: new Date().toISOString(),
      suspended_by: user.id,
    })
    .eq('id', parsed.data.driverId)
    .eq('store_id', store.id)
    .eq('is_active', true)

  if (error) return { error: 'Erreur lors de la suspension' }
  revalidatePath('/vendeur/livreurs')
  return { success: true }
}

export async function reactivateDriverAction(
  input: unknown
): Promise<DriverActionState> {
  refresh()
  const parsed = driverIdSchema.safeParse(input)
  if (!parsed.success) return { error: 'Requête invalide' }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { error } = await supabase
    .from('drivers')
    .update({
      is_suspended: false,
      suspended_at: null,
      suspended_by: null,
    })
    .eq('id', parsed.data.driverId)
    .eq('store_id', store.id)

  if (error) return { error: 'Erreur lors de la réactivation' }
  revalidatePath('/vendeur/livreurs')
  return { success: true }
}

// ============================================================
// SUPPRIMER (seulement si aucune commande en cours)
// ============================================================

export async function deleteDriverAction(
  input: unknown
): Promise<DriverActionState> {
  refresh()
  const parsed = driverIdSchema.safeParse(input)
  if (!parsed.success) return { error: 'Requête invalide' }

  const ctx = await getSellerStore()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, store } = ctx

  const { data: driver } = await supabase
    .from('drivers')
    .select('id, is_active')
    .eq('id', parsed.data.driverId)
    .eq('store_id', store.id)
    .maybeSingle()

  if (!driver) return { error: 'Livreur introuvable' }
  if (!driver.is_active) {
    // Invitation en attente → suppression directe OK
    const { error } = await supabase
      .from('drivers')
      .delete()
      .eq('id', driver.id)
    if (error) return { error: 'Erreur lors de la suppression' }
    revalidatePath('/vendeur/livreurs')
    return { success: true }
  }

  // Livreur actif : on bloque s'il a des commandes en cours
  const { count } = await supabase
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('driver_id', driver.id)
    .in('status', [
      'accepted',
      'preparing',
      'ready_for_pickup',
      'awaiting_delivery',
      'in_delivery',
    ])

  if ((count ?? 0) > 0) {
    return {
      error:
        'Ce livreur a des commandes en cours. Suspendez-le plutôt, ou attendez la fin des livraisons.',
    }
  }

  const { error } = await supabase.from('drivers').delete().eq('id', driver.id)
  if (error) return { error: 'Erreur lors de la suppression' }
  revalidatePath('/vendeur/livreurs')
  return { success: true }
}

// ============================================================
// ACCEPTER UNE INVITATION (public — pas d'auth requise)
// ============================================================

const acceptSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, 'Mot de passe : 8 caractères minimum'),
})

export async function acceptDriverInvitationAction(
  input: unknown
): Promise<DriverActionState> {
  refresh()
  const parsed = acceptSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const admin = createAdminClient()

  const { data: driver } = await admin
    .from('drivers')
    .select('id, email, full_name, invite_token, invite_expires_at, is_active')
    .eq('invite_token', parsed.data.token)
    .maybeSingle()

  if (!driver) return { error: 'Lien d’invitation invalide ou déjà utilisé.' }
  if (driver.is_active) return { error: 'Ce compte est déjà activé.' }
  if (
    driver.invite_expires_at &&
    new Date(driver.invite_expires_at).getTime() < Date.now()
  ) {
    return {
      error:
        'Lien expiré. Demandez à la boutique de renvoyer une invitation.',
    }
  }

  // Créer l'utilisateur auth (email déjà confirmé, on a vérifié le token)
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: driver.email,
    password: parsed.data.password,
    email_confirm: true,
  })

  if (createErr || !created.user) {
    const msg = createErr?.message ?? ''
    if (/already|exists|registered/i.test(msg)) {
      return {
        error:
          'Un compte existe déjà avec cet email. Connectez-vous puis rouvrez le lien d’invitation.',
      }
    }
    console.error('[drivers] createUser failed:', createErr)
    return { error: 'Erreur lors de la création du compte.' }
  }

  // Lier le driver à l'utilisateur + activer
  const { error: linkErr } = await admin
    .from('drivers')
    .update({
      user_id: created.user.id,
      is_active: true,
      activated_at: new Date().toISOString(),
      invite_token: null,
      invite_expires_at: null,
    })
    .eq('id', driver.id)

  if (linkErr) {
    console.error('[drivers] link failed:', linkErr)
    return { error: 'Erreur lors de l’activation du compte.' }
  }

  // Connexion automatique
  const supabase = await createClient()
  await supabase.auth.signInWithPassword({
    email: driver.email,
    password: parsed.data.password,
  })

  return { success: true }
}

// ============================================================
// PROFIL & MOT DE PASSE LIVREUR (self-service)
// ============================================================

export async function updateDriverProfileAction(
  input: unknown
): Promise<DriverActionState> {
  refresh()
  const schema = z.object({
    full_name: z.string().trim().max(120).optional().nullable(),
    phone: z.string().trim().max(30).optional().nullable(),
  })
  const parsed = schema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { error } = await supabase
    .from('drivers')
    .update({
      full_name: parsed.data.full_name ?? null,
      phone: parsed.data.phone ?? null,
    })
    .eq('user_id', user.id)

  if (error) {
    console.error('[drivers] update profile failed:', error)
    return { error: 'Erreur lors de la mise à jour' }
  }

  revalidatePath('/livreur')
  revalidatePath('/livreur/compte')
  return { success: true }
}

export async function changeDriverPasswordAction(
  input: unknown
): Promise<DriverActionState> {
  refresh()
  const schema = z.object({
    password: z.string().min(8, '8 caractères minimum'),
  })
  const parsed = schema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  })

  if (error) {
    console.error('[drivers] password update failed:', error)
    return { error: error.message || 'Erreur lors du changement de mot de passe' }
  }

  return { success: true }
}