'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'

export type CommissionPaymentState =
  | { error: string }
  | { success: true }
  | null

// ============================================================
// VENDEUR — Déclarer un règlement
// ============================================================

const schema = z.object({
  amount: z.number().positive('Montant invalide'),
  method: z.enum([
    'orange_money',
    'moov_money',
    'wave',
    'bank_transfer',
    'cash',
    'other',
  ]),
  reference: z.string().min(3, 'Référence requise').max(120),
  notes: z.string().max(500).optional().or(z.literal('')),
})

export async function submitCommissionPaymentFormAction(
  _prev: CommissionPaymentState,
  formData: FormData
): Promise<CommissionPaymentState> {
  const parsed = schema.safeParse({
    amount: Number(formData.get('amount')),
    method: String(formData.get('method') ?? ''),
    reference: String(formData.get('reference') ?? ''),
    notes: String(formData.get('notes') ?? ''),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const admin = createAdminClient()
  const { data: seller } = await admin
    .from('seller_profiles')
    .select('id, status')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!seller || seller.status !== 'approved') {
    return { error: 'Compte vendeur non actif' }
  }

  const { error } = await admin.from('commission_payments').insert({
    seller_id: seller.id,
    amount: parsed.data.amount,
    method: parsed.data.method,
    reference: parsed.data.reference.trim(),
    notes: parsed.data.notes?.trim() || null,
    status: 'pending',
    created_by: user.id,
  })

  if (error) {
    console.error('[commission-payments] insert failed:', error)
    return { error: "Erreur lors de l'enregistrement" }
  }

  revalidatePath('/vendeur/finances')
  revalidatePath('/admin/commissions')
  return { success: true }
}

// ============================================================
// ADMIN — Confirmer un paiement
// ============================================================

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (
    !profile ||
    (profile.role !== 'admin' && profile.role !== 'super_admin')
  ) {
    return { error: 'Action réservée aux administrateurs' } as const
  }

  return { admin, user } as const
}

export async function confirmCommissionPaymentAction(
  paymentId: string
): Promise<CommissionPaymentState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { admin, user } = ctx

  const { data: payment } = await admin
    .from('commission_payments')
    .select(
      `
      id, amount, status, reference, method, seller_id, created_by,
      seller_profiles ( business_name )
    `
    )
    .eq('id', paymentId)
    .maybeSingle()

  if (!payment) return { error: 'Paiement introuvable' }
  if (payment.status !== 'pending') {
    return { error: 'Ce paiement a déjà été traité' }
  }

  const { error } = await admin
    .from('commission_payments')
    .update({
      status: 'confirmed',
      confirmed_by: user.id,
      confirmed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', paymentId)

  if (error) {
    console.error('[commission-payments] confirm failed:', error)
    return { error: 'Erreur lors de la confirmation' }
  }

  // Notifier le vendeur
  try {
    await notifyAndEmail({
      userId: payment.created_by,
      type: 'commission_payment_confirmed',
      title: 'Règlement de commission confirmé ✅',
      body: `Votre paiement de ${payment.amount.toLocaleString('fr-FR')} FCFA a été confirmé. Votre solde a été mis à jour.`,
      data: {
        href: '/vendeur/finances',
        payment_id: payment.id,
      },
    })
  } catch (err) {
    console.error('[commission-payments] notify failed:', err)
  }

  revalidatePath('/admin/commissions')
  revalidatePath('/vendeur/finances')
  return { success: true }
}

// ============================================================
// ADMIN — Rejeter un paiement
// ============================================================

export async function rejectCommissionPaymentAction(
  paymentId: string,
  reason: string
): Promise<CommissionPaymentState> {
  refresh()
  if (!reason.trim()) return { error: 'Motif requis' }

  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { admin, user } = ctx

  const { data: payment } = await admin
    .from('commission_payments')
    .select('id, amount, status, created_by')
    .eq('id', paymentId)
    .maybeSingle()

  if (!payment) return { error: 'Paiement introuvable' }
  if (payment.status !== 'pending') {
    return { error: 'Ce paiement a déjà été traité' }
  }

  const { error } = await admin
    .from('commission_payments')
    .update({
      status: 'rejected',
      confirmed_by: user.id,
      confirmed_at: new Date().toISOString(),
      rejection_reason: reason.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', paymentId)

  if (error) {
    console.error('[commission-payments] reject failed:', error)
    return { error: 'Erreur lors du rejet' }
  }

  try {
    await notifyAndEmail({
      userId: payment.created_by,
      type: 'commission_payment_rejected',
      title: 'Règlement de commission rejeté',
      body: `Votre paiement de ${payment.amount.toLocaleString('fr-FR')} FCFA n'a pas pu être validé : ${reason.trim()}`,
      data: {
        href: '/vendeur/finances',
        payment_id: payment.id,
      },
    })
  } catch (err) {
    console.error('[commission-payments] notify failed:', err)
  }

  revalidatePath('/admin/commissions')
  revalidatePath('/vendeur/finances')
  return { success: true }
}