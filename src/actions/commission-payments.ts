// src/actions/commission-payments.ts
'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'
import { requireAdmin } from '@/lib/commission/admin-guard'
import {
  clearCommissionCycle,
  showSellerStores,
} from '@/lib/commission/visibility'
import { getSellerCommissionBalance } from '@/lib/seller/balance'
import { fcfa } from '@/lib/commission/config'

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
  reference: z
    .string()
    .trim()
    .min(4, 'Référence de transaction requise')
    .max(120),
  payer_name: z
    .string()
    .trim()
    .min(2, 'Nom de la personne qui a payé requis')
    .max(120),
  payer_phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s]{6,19}$/, 'Numéro utilisé pour payer invalide'),
  notes: z.string().max(500).optional().or(z.literal('')),
  proof_path: z.string().max(300).optional().or(z.literal('')),
})

export async function submitCommissionPaymentFormAction(
  _prev: CommissionPaymentState,
  formData: FormData
): Promise<CommissionPaymentState> {
  // ✅ Cohérence avec les autres actions : signale au client router de
  //    re-fetch la route à la fin de l'action.
  refresh()

  const parsed = schema.safeParse({
    amount: Number(formData.get('amount')),
    method: String(formData.get('method') ?? ''),
    reference: String(formData.get('reference') ?? ''),
    payer_name: String(formData.get('payer_name') ?? ''),
    payer_phone: String(formData.get('payer_phone') ?? ''),
    notes: String(formData.get('notes') ?? ''),
    proof_path: String(formData.get('proof_path') ?? ''),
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

  // Même référence déjà déclarée → doublon
  const { count: dup } = await admin
    .from('commission_payments')
    .select('id', { count: 'exact', head: true })
    .eq('seller_id', seller.id)
    .ilike('reference', parsed.data.reference)
    .in('status', ['pending', 'confirmed'])
  if ((dup ?? 0) > 0) {
    return { error: 'Cette référence a déjà été déclarée.' }
  }

  const { data: inserted, error } = await admin
    .from('commission_payments')
    .insert({
      seller_id: seller.id,
      amount: Math.round(parsed.data.amount),
      method: parsed.data.method,
      reference: parsed.data.reference,
      payer_name: parsed.data.payer_name,
      payer_phone: parsed.data.payer_phone,
      // La capture doit être dans le dossier du vendeur connecté
      proof_path: parsed.data.proof_path?.startsWith(`${user.id}/`)
        ? parsed.data.proof_path
        : null,
      notes: parsed.data.notes?.trim() || null,
      status: 'pending',
      created_by: user.id,
    })
    .select('id')
    .single()

  if (error || !inserted) {
    console.error('[commission-payments] insert failed:', error)
    return { error: "Erreur lors de l'enregistrement" }
  }

  // Prévenir les admins qu'un paiement attend validation
  const { data: admins } = await admin
    .from('user_profiles')
    .select('id')
    .in('role', ['admin', 'super_admin'])
  for (const a of admins ?? []) {
    await notifyAndEmail({
      userId: a.id,
      type: 'commission_payment_submitted',
      title: 'Paiement de commission à valider',
      body: `${fcfa(parsed.data.amount)} déclaré (réf. ${parsed.data.reference}).`,
      data: {
        href: '/admin/commissions?tab=pending',
        payment_id: inserted.id,
      },
    }).catch(() => {})
  }

  revalidatePath('/vendeur/finances')
  revalidatePath('/admin/commissions')
  return { success: true }
}

// ============================================================
// ADMIN — Confirmer un paiement
// ============================================================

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
      id, amount, status, reference, method, seller_id, created_by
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
    .eq('status', 'pending')

  if (error) {
    console.error('[commission-payments] confirm failed:', error)
    return { error: 'Erreur lors de la confirmation' }
  }

  // Dette facturée soldée → fin des relances et boutique de nouveau visible
  const balance = await getSellerCommissionBalance(payment.seller_id)
  if (balance.due_now <= 0) {
    await clearCommissionCycle(payment.seller_id)
    await showSellerStores(payment.seller_id)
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

  // Invalidation large (layout) + explicite pour les 2 pages clés
  revalidatePath('/', 'layout')
  revalidatePath('/vendeur/finances')
  revalidatePath('/vendeur')
  revalidatePath('/admin/commissions')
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
    .eq('status', 'pending')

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
  revalidatePath('/vendeur')
  return { success: true }
}