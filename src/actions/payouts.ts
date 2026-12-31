'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'
import {
  payoutCreatedTemplate,
  payoutPaidTemplate,
} from '@/lib/email/templates'

export type PayoutState = { error: string } | { success: true } | null

async function requireAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const { data: profile } = await supabase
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

  return { supabase, user } as const
}

const payoutSchema = z.object({
  seller_id: z.string().uuid(),
  amount: z.coerce.number().min(1, 'Montant requis'),
  method: z.string().min(2, 'Méthode requise').max(50),
  reference: z.string().max(200).optional(),
  period_start: z.string().optional(),
  period_end: z.string().optional(),
  notes: z.string().max(500).optional(),
})

export async function createPayoutAction(
  input: unknown
): Promise<PayoutState> {
  refresh()
  const parsed = payoutSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user } = ctx

  const { data: payout, error } = await supabase
    .from('payouts')
    .insert({
      seller_id: parsed.data.seller_id,
      amount: parsed.data.amount,
      method: parsed.data.method,
      reference: parsed.data.reference || null,
      period_start: parsed.data.period_start || null,
      period_end: parsed.data.period_end || null,
      notes: parsed.data.notes || null,
      status: 'pending',
      processed_by: user.id,
    })
    .select('id')
    .single()

  if (error || !payout) return { error: 'Erreur lors de la création' }

  // Notifier le vendeur (in-app + email)
  try {
    const admin = createAdminClient()
    const { data: seller } = await admin
      .from('seller_profiles')
      .select('user_id')
      .eq('id', parsed.data.seller_id)
      .single()

    if (seller?.user_id) {
      const tpl = payoutCreatedTemplate({
        amount: parsed.data.amount,
        method: parsed.data.method,
      })

      await notifyAndEmail({
        userId: seller.user_id,
        type: 'payout_created',
        title: 'Versement initié',
        body: `Un versement de ${parsed.data.amount.toLocaleString('fr-FR')} FCFA a été initié.`,
        data: { href: '/vendeur/finances', payout_id: payout.id },
        email: tpl,
      })
    }
  } catch (err) {
    console.error('[payouts] notify create failed:', err)
  }

  revalidatePath('/admin/payouts')
  revalidatePath('/vendeur/finances')
  return { success: true }
}

export async function markPayoutPaidAction(
  id: string
): Promise<PayoutState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase, user } = ctx

  const { data: payout } = await supabase
    .from('payouts')
    .select('seller_id, amount, status')
    .eq('id', id)
    .maybeSingle()

  if (!payout) return { error: 'Versement introuvable' }
  if (payout.status === 'paid') return { error: 'Déjà versé' }

  const { error } = await supabase
    .from('payouts')
    .update({
      status: 'paid',
      processed_at: new Date().toISOString(),
      processed_by: user.id,
    })
    .eq('id', id)

  if (error) return { error: 'Erreur' }

  // Notifier le vendeur
  try {
    const admin = createAdminClient()
    const { data: seller } = await admin
      .from('seller_profiles')
      .select('user_id')
      .eq('id', payout.seller_id)
      .single()

    if (seller?.user_id) {
      const tpl = payoutPaidTemplate({ amount: payout.amount })

      await notifyAndEmail({
        userId: seller.user_id,
        type: 'payout_paid',
        title: 'Versement effectué ✅',
        body: `Vous avez reçu ${payout.amount.toLocaleString('fr-FR')} FCFA.`,
        data: { href: '/vendeur/finances', payout_id: id },
        email: tpl,
      })
    }
  } catch (err) {
    console.error('[payouts] notify paid failed:', err)
  }

  revalidatePath('/admin/payouts')
  revalidatePath('/vendeur/finances')
  return { success: true }
}

export async function deletePayoutAction(id: string): Promise<PayoutState> {
  refresh()
  const ctx = await requireAdmin()
  if ('error' in ctx) return { error: ctx.error }
  const { supabase } = ctx

  const { data: payout } = await supabase
    .from('payouts')
    .select('status')
    .eq('id', id)
    .maybeSingle()

  if (!payout) return { error: 'Versement introuvable' }
  if (payout.status !== 'pending') {
    return { error: 'Seuls les versements en attente peuvent être supprimés' }
  }

  const { error } = await supabase.from('payouts').delete().eq('id', id)

  if (error) return { error: 'Erreur' }

  revalidatePath('/admin/payouts')
  return { success: true }
}