'use server'

import { refresh, revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'
import {
  clientSuspendedTemplate,
  clientReactivatedTemplate,
} from '@/lib/email/templates'

export type AdminClientActionState = { error?: string; success?: string } | null

// ============================================================
// HELPER — vérifie que l'appelant est admin (via RLS, côté auth)
// ============================================================

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' as const }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    return { error: 'Action réservée aux administrateurs' as const }
  }

  return { user }
}

// ============================================================
// SUSPENDRE UN CLIENT
// ============================================================

export async function suspendClientAction(
  clientId: string,
  reason: string
): Promise<AdminClientActionState> {
  refresh()
  if (!reason.trim()) return { error: 'Motif requis' }

  const auth = await requireAdmin()
  if ('error' in auth) return { error: auth.error }
  const { user } = auth

  const admin = createAdminClient()

  // Récupérer la cible + vérifier que c'est bien un client
  const { data: target } = await admin
    .from('user_profiles')
    .select('id, role, email, first_name, last_name, suspended_at')
    .eq('id', clientId)
    .single()

  if (!target) return { error: 'Utilisateur introuvable' }
  if (target.role !== 'client') {
    return { error: 'Seuls les comptes clients peuvent être suspendus ici' }
  }
  if (target.suspended_at) {
    return { error: 'Ce client est déjà suspendu' }
  }

  const now = new Date().toISOString()
  const cleanReason = reason.trim()

  const { error: updateError } = await admin
    .from('user_profiles')
    .update({
      suspended_at: now,
      suspended_by: user.id,
      suspension_reason: cleanReason,
    })
    .eq('id', clientId)

  if (updateError) {
    console.error('[admin-clients] suspend failed:', updateError)
    return { error: 'Erreur lors de la suspension' }
  }

  const displayName =
    [target.first_name, target.last_name].filter(Boolean).join(' ') ||
    target.email ||
    'Client'

  try {
    const tpl = clientSuspendedTemplate({
      clientName: displayName,
      reason: cleanReason,
    })
    await notifyAndEmail({
      userId: clientId,
      type: 'client_suspended',
      title: 'Compte suspendu',
      body: `Votre compte a été suspendu : ${cleanReason}`,
      data: { href: '/compte', client_id: clientId },
      email: tpl,
    })
  } catch (err) {
    console.error('[admin-clients] notify failed:', err)
  }

  revalidatePath('/admin/clients')
  revalidatePath(`/admin/clients/${clientId}`)
  return { success: 'Client suspendu' }
}

// ============================================================
// RÉACTIVER UN CLIENT
// ============================================================

export async function reactivateClientAction(
  clientId: string
): Promise<AdminClientActionState> {
  refresh()
  const auth = await requireAdmin()
  if ('error' in auth) return { error: auth.error }

  const admin = createAdminClient()

  const { data: target } = await admin
    .from('user_profiles')
    .select('id, role, email, first_name, last_name, suspended_at')
    .eq('id', clientId)
    .single()

  if (!target) return { error: 'Utilisateur introuvable' }
  if (target.role !== 'client') {
    return { error: 'Seuls les comptes clients peuvent être réactivés ici' }
  }
  if (!target.suspended_at) {
    return { error: "Ce client n'est pas suspendu" }
  }

  const { error: updateError } = await admin
    .from('user_profiles')
    .update({
      suspended_at: null,
      suspended_by: null,
      suspension_reason: null,
    })
    .eq('id', clientId)

  if (updateError) {
    console.error('[admin-clients] reactivate failed:', updateError)
    return { error: 'Erreur lors de la réactivation' }
  }

  const displayName =
    [target.first_name, target.last_name].filter(Boolean).join(' ') ||
    target.email ||
    'Client'

  try {
    const tpl = clientReactivatedTemplate({ clientName: displayName })
    await notifyAndEmail({
      userId: clientId,
      type: 'client_reactivated',
      title: 'Compte réactivé',
      body: "Votre compte a été réactivé. Vous pouvez de nouveau passer commande.",
      data: { href: '/compte', client_id: clientId },
      email: tpl,
    })
  } catch (err) {
    console.error('[admin-clients] notify failed:', err)
  }

  revalidatePath('/admin/clients')
  revalidatePath(`/admin/clients/${clientId}`)
  return { success: 'Client réactivé' }
}

// ============================================================
// HELPERS RÉUTILISABLES
// ============================================================

/**
 * À appeler dans createOrderAction (et éventuellement au login)
 * pour bloquer les clients suspendus.
 */
export async function assertClientNotSuspended(userId: string) {
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('suspended_at, suspension_reason')
    .eq('id', userId)
    .single()

  if (!profile) return { error: 'Compte introuvable' }
  if (profile.suspended_at) {
    return {
      error:
        "Votre compte est suspendu. Contactez le support pour plus d'informations.",
    }
  }
  return null
}