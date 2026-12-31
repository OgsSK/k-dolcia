'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createNotification } from '@/lib/notifications'
import { notifyAndEmail } from '@/lib/email/notify'
import { sellerSuspendedTemplate } from '@/lib/email/templates'
import {
  STORE_REPORT_CATEGORIES,
  STORE_REPORT_CATEGORY_LABELS,
  type StoreReportState,
} from '@/lib/store-reports'

// ============================================================
// 1. CLIENT — Signaler une boutique
// ============================================================

const reportSchema = z.object({
  store_id: z.string().uuid(),
  category: z.enum(STORE_REPORT_CATEGORIES),
  reason: z.string().min(10).max(2000),
})

export async function reportStoreAction(
  input: unknown
): Promise<StoreReportState> {
  refresh()
  const parsed = reportSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const admin = createAdminClient()

  const { data: store } = await admin
    .from('stores')
    .select('id, seller_id, name, slug')
    .eq('id', parsed.data.store_id)
    .maybeSingle()

  if (!store) return { error: 'Boutique introuvable' }

  const { data: owner } = await admin
    .from('seller_profiles')
    .select('user_id')
    .eq('id', store.seller_id)
    .maybeSingle()

  if (owner?.user_id === user.id) {
    return { error: 'Vous ne pouvez pas signaler votre propre boutique.' }
  }

  const { data: existing } = await admin
    .from('store_reports')
    .select('id, status')
    .eq('store_id', parsed.data.store_id)
    .eq('reporter_id', user.id)
    .in('status', ['pending', 'reviewed'])
    .maybeSingle()

  if (existing) {
    return {
      error:
        'Vous avez déjà un signalement en cours sur cette boutique. Il sera traité par notre équipe.',
    }
  }

  const { data: report, error } = await admin
    .from('store_reports')
    .insert({
      store_id: parsed.data.store_id,
      reporter_id: user.id,
      category: parsed.data.category,
      reason: parsed.data.reason.trim(),
    })
    .select('id')
    .single()

  if (error || !report) {
    if (error?.code === '23505') {
      return {
        error:
          'Vous avez déjà un signalement en cours sur cette boutique. Il sera traité par notre équipe.',
      }
    }
    console.error('[store-reports] insert failed:', error)
    return { error: "Erreur lors de l'envoi du signalement" }
  }

  try {
    const { data: admins } = await admin
      .from('user_profiles')
      .select('id')
      .in('role', ['admin', 'super_admin'])

    for (const a of admins ?? []) {
      await createNotification({
        userId: a.id,
        type: 'store_reported',
        title: 'Nouveau signalement de boutique',
        body: `Boutique ${store.name} — ${STORE_REPORT_CATEGORY_LABELS[parsed.data.category]}`,
        data: {
          href: `/admin/signalements?status=pending`,
          report_id: report.id,
          store_id: store.id,
        },
      })
    }
  } catch (err) {
    console.error('[store-reports] notify admins failed:', err)
  }

  revalidatePath('/admin/signalements')
  return { success: true, reportId: report.id }
}

// ============================================================
// 2. CLIENT — Lire son signalement ouvert sur une boutique
// ============================================================

export async function getMyOpenStoreReportAction(
  storeId: string
): Promise<{ hasOpen: boolean; status?: string }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { hasOpen: false }

  const { data } = await supabase
    .from('store_reports')
    .select('id, status')
    .eq('store_id', storeId)
    .eq('reporter_id', user.id)
    .in('status', ['pending', 'reviewed'])
    .maybeSingle()

  return data ? { hasOpen: true, status: data.status } : { hasOpen: false }
}

// ============================================================
// 3. ADMIN — Marquer comme vu (pending → reviewed)
// ============================================================

export async function adminMarkStoreReportReviewedAction(
  reportId: string
): Promise<StoreReportState> {
  refresh()
  const parsedId = z.string().uuid().safeParse(reportId)
  if (!parsedId.success) return { error: 'Signalement invalide' }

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
    return { error: 'Non autorisé' }
  }

  const admin = createAdminClient()
  const { data: report } = await admin
    .from('store_reports')
    .select('id, status')
    .eq('id', reportId)
    .maybeSingle()

  if (!report) return { error: 'Signalement introuvable' }
  if (report.status !== 'pending') {
    return { error: 'Ce signalement a déjà été traité.' }
  }

  const { error } = await admin
    .from('store_reports')
    .update({
      status: 'reviewed',
      seen_at: new Date().toISOString(),
      seen_by: user.id,
    })
    .eq('id', reportId)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  revalidatePath('/admin/signalements')
  return { success: true }
}

// ============================================================
// 4. ADMIN — Résoudre un signalement (avec ou sans suspension)
// ============================================================

const resolveSchema = z.object({
  reportId: z.string().uuid(),
  decision: z.enum(['resolved', 'dismissed']),
  suspend_store: z.boolean().optional(),
  suspension_reason: z.string().max(1000).optional(),
  note: z.string().max(2000).optional(),
})

export async function adminResolveStoreReportAction(
  input: unknown
): Promise<StoreReportState> {
  refresh()
  const parsed = resolveSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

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
    return { error: 'Non autorisé' }
  }

  const admin = createAdminClient()
  const { data: report } = await admin
    .from('store_reports')
    .select('id, status, store_id')
    .eq('id', parsed.data.reportId)
    .maybeSingle()

  if (!report) return { error: 'Signalement introuvable' }
  if (!['pending', 'reviewed'].includes(report.status)) {
    return { error: 'Ce signalement a déjà été traité.' }
  }

  // ==========================================================
  // Suspension de la boutique si demandée
  // (aligné sur suspendSellerAction : mêmes colonnes sur stores + seller_profiles)
  // ==========================================================
  if (parsed.data.decision === 'resolved' && parsed.data.suspend_store) {
    const { data: store } = await admin
      .from('stores')
      .select('seller_id, name')
      .eq('id', report.store_id)
      .maybeSingle()

    if (store?.seller_id) {
      const suspensionReason =
        parsed.data.suspension_reason?.trim() ||
        `Suspendue suite à un signalement (${parsed.data.reportId})`

      const now = new Date().toISOString()

      // 1) stores — mêmes colonnes que suspendSellerAction
      const { error: storeError } = await admin
        .from('stores')
        .update({
          is_active: false,
          is_open: false,
          moderation_status: 'suspended',
          status_note: suspensionReason,
        })
        .eq('id', report.store_id)

      if (storeError) {
        console.error('[store-reports] suspend store failed:', storeError)
      }

      // 2) seller_profiles — mêmes colonnes que suspendSellerAction
      const { error: sellerError } = await admin
        .from('seller_profiles')
        .update({
          status: 'suspended',
          suspension_reason: suspensionReason,
          suspended_at: now,
          suspended_by: user.id,
        })
        .eq('id', store.seller_id)

      if (sellerError) {
        console.error('[store-reports] suspend seller failed:', sellerError)
      }

      // 3) Notifier le vendeur (in-app + email)
      try {
        const { data: seller } = await admin
          .from('seller_profiles')
          .select('user_id')
          .eq('id', store.seller_id)
          .maybeSingle()

        if (seller?.user_id) {
          const tpl = sellerSuspendedTemplate({
            businessName: store.name ?? 'votre boutique',
            reason: suspensionReason,
          })

          await notifyAndEmail({
            userId: seller.user_id,
            type: 'store_suspended',
            title: 'Boutique suspendue',
            body: `Votre boutique ${store.name} a été suspendue suite à un signalement. Motif : ${suspensionReason}`,
            data: {
              href: '/vendeur',
              store_id: report.store_id,
              report_id: parsed.data.reportId,
            },
            email: tpl,
          })
        }
      } catch (err) {
        console.error('[store-reports] notify seller failed:', err)
      }
    }
  }

  // Mise à jour du signalement
  const { error } = await admin
    .from('store_reports')
    .update({
      status: parsed.data.decision,
      resolved_at: new Date().toISOString(),
      resolved_by: user.id,
      resolution_note: parsed.data.note?.trim() || null,
    })
    .eq('id', parsed.data.reportId)

  if (error) return { error: 'Erreur lors de la résolution' }

  revalidatePath('/admin/signalements')
  revalidatePath('/admin/vendeurs')
  revalidatePath('/boutiques')
  return { success: true }
}

// ============================================================
// 5. ADMIN — Supprimer un signalement déjà traité
// ============================================================

export async function adminDeleteStoreReportAction(
  reportId: string
): Promise<StoreReportState> {
  refresh()
  const parsedId = z.string().uuid().safeParse(reportId)
  if (!parsedId.success) return { error: 'Signalement invalide' }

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
    return { error: 'Non autorisé' }
  }

  const admin = createAdminClient()
  const { data: report } = await admin
    .from('store_reports')
    .select('id, status')
    .eq('id', reportId)
    .maybeSingle()

  if (!report) return { error: 'Signalement introuvable' }

  if (!['resolved', 'dismissed'].includes(report.status)) {
    return {
      error:
        'Vous devez d’abord traiter ce signalement avant de pouvoir le supprimer.',
    }
  }

  const { error } = await admin
    .from('store_reports')
    .delete()
    .eq('id', reportId)

  if (error) return { error: 'Erreur lors de la suppression' }

  revalidatePath('/admin/signalements')
  return { success: true }
}

// ============================================================
// 6. ADMIN — Purger les anciens signalements traités
// ============================================================

const purgeSchema = z.object({
  olderThanDays: z.coerce.number().int().min(1).max(365).default(30),
})

export async function adminPurgeResolvedStoreReportsAction(
  input: unknown
): Promise<{ success: true; deleted: number } | { error: string }> {
  refresh()
  const parsed = purgeSchema.safeParse(input ?? {})
  if (!parsed.success) return { error: parsed.error.issues[0].message }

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
    return { error: 'Non autorisé' }
  }

  const admin = createAdminClient()
  const cutoff = new Date(
    Date.now() - parsed.data.olderThanDays * 86400000
  ).toISOString()

  const { data: toDelete, error: selectError } = await admin
    .from('store_reports')
    .select('id')
    .in('status', ['resolved', 'dismissed'])
    .lt('resolved_at', cutoff)

  if (selectError) return { error: 'Erreur de lecture' }

  const ids = (toDelete ?? []).map((r) => r.id)
  if (ids.length === 0) return { success: true, deleted: 0 }

  const { error } = await admin.from('store_reports').delete().in('id', ids)

  if (error) return { error: 'Erreur lors de la purge' }

  revalidatePath('/admin/signalements')
  return { success: true, deleted: ids.length }
}