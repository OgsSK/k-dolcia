// src/actions/orders-payment.ts

'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'
import { orderAwaitingPaymentTemplate } from '@/lib/email/templates'
import { getProviderLabel } from '@/lib/payment/providers'

export type PaymentValidationState =
  | { error: string }
  | { success: true }
  | null

const submitReferenceSchema = z.object({
  reference: z
    .string()
    .min(3, 'Référence trop courte')
    .max(120, 'Référence trop longue'),
  senderPhone: z
    .string()
    .regex(/^\+?[0-9\s]{8,20}$/, 'Numéro expéditeur invalide')
    .transform((v) => v.replace(/\s/g, '')),
  senderName: z.string().max(120).optional().or(z.literal('')),
  proofUrl: z.string().url().optional().or(z.literal('')),
})

export async function submitPaymentReferenceAction(
  orderId: string,
  input: unknown
): Promise<PaymentValidationState> {
  refresh()
  const parsed = submitReferenceSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const { data: order } = await supabase
    .from('orders')
    .select(
      `
      id, order_number, status, client_id, payment_method,
      payment_reference, total,
      stores ( seller_id, name )
    `
    )
    .eq('id', orderId)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' }
  if (order.client_id !== user.id) return { error: 'Non autorisé' }
  if (order.status !== 'awaiting_payment') {
    return { error: 'Cette commande n’attend pas de paiement' }
  }

  const admin = createAdminClient()
  const { data: updated, error } = await admin
    .from('orders')
    .update({
      payment_reference: parsed.data.reference.trim(),
      payment_sender_phone: parsed.data.senderPhone,
      payment_sender_name: parsed.data.senderName?.trim() || null,
      payment_proof_url: parsed.data.proofUrl || null,
      payment_status: 'processing',
    })
    .eq('id', orderId)
    .eq('client_id', user.id)
    .select('id')

  if (error) {
    console.error('[orders-payment] submit failed:', error)
    return { error: 'Erreur lors de l’enregistrement' }
  }
  if (!updated || updated.length === 0) {
    console.error(
      '[orders-payment] update affected 0 rows (RLS ou filtre)',
      { orderId, userId: user.id }
    )
    return { error: 'Erreur lors de l’enregistrement' }
  }

  try {
    const store: any = order.stores
    const { data: sellerProfile } = await admin
      .from('seller_profiles')
      .select('user_id')
      .eq('id', store?.seller_id)
      .maybeSingle()

    if (sellerProfile?.user_id) {
      await notifyAndEmail({
        userId: sellerProfile.user_id,
        type: 'payment_reference_submitted',
        title: 'Référence de paiement reçue',
        body: `Le client a soumis une référence pour ${order.order_number}. Vérifiez votre mobile money (montant + numéro + référence) et confirmez.`,
        data: {
          href: `/vendeur/commandes/${order.id}?from=notifications`,
          order_id: order.id,
        },
      })
    }
  } catch (err) {
    console.error('[orders-payment] seller notify failed:', err)
  }

  revalidatePath(`/compte/commandes/${orderId}`)
  revalidatePath('/compte/commandes')
  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/vendeur/commandes')
  revalidatePath('/vendeur/notifications')
  revalidatePath('/vendeur')
  return { success: true }
}

export async function validateOrderPaymentAction(
  orderId: string
): Promise<PaymentValidationState> {
  refresh()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const admin = createAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select(
      'id, order_number, status, store_id, client_id, seller_net_amount, payment_reference'
    )
    .eq('id', orderId)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' }
  if (order.status !== 'awaiting_payment') {
    return { error: 'Cette commande n’est pas en attente de paiement' }
  }
  if (!order.payment_reference) {
    return {
      error:
        'Le client n’a pas encore soumis sa référence de paiement',
    }
  }

  const { data: profile } = await admin
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  const isAdmin =
    profile?.role === 'admin' || profile?.role === 'super_admin'

  let allowed = isAdmin
  if (!allowed) {
    const { data: seller } = await admin
      .from('seller_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle()
    if (seller) {
      const { data: store } = await admin
        .from('stores')
        .select('seller_id')
        .eq('id', order.store_id)
        .maybeSingle()
      allowed = store?.seller_id === seller.id
    }
  }

  if (!allowed) return { error: 'Non autorisé' }

  const { error } = await supabase
    .from('orders')
    .update({
      status: 'accepted',
      payment_status: 'succeeded',
      payment_validated_by: user.id,
      payment_validated_at: new Date().toISOString(),
    })
    .eq('id', orderId)

  if (error) return { error: 'Erreur lors de la validation' }

  await supabase.from('order_status_history').insert({
    order_id: orderId,
    to_status: 'accepted',
    notes: 'Paiement confirmé par la boutique',
  })

  try {
    await notifyAndEmail({
      userId: order.client_id,
      type: 'payment_validated',
      title: 'Paiement validé ✅',
      body: `Votre paiement pour la commande ${order.order_number} a été validé. La boutique prépare votre commande.`,
      data: {
        href: `/compte/commandes/${order.id}`,
        order_id: order.id,
      },
    })
  } catch (err) {
    console.error('[orders-payment] notify failed:', err)
  }

  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/vendeur/commandes')
  revalidatePath(`/compte/commandes/${orderId}`)
  revalidatePath('/compte/commandes')
  revalidatePath('/admin/paiements')
  return { success: true }
}

export async function markPaymentNotReceivedAction(
  orderId: string,
  reason: string
): Promise<PaymentValidationState> {
  refresh()
  if (!reason.trim()) return { error: 'Motif requis' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const admin = createAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select('id, order_number, status, store_id, client_id')
    .eq('id', orderId)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' }
  if (order.status !== 'awaiting_payment') {
    return { error: 'Cette commande n’est pas en attente de paiement' }
  }

  const { data: profile } = await admin
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  const isAdmin =
    profile?.role === 'admin' || profile?.role === 'super_admin'

  let allowed = isAdmin
  if (!allowed) {
    const { data: seller } = await admin
      .from('seller_profiles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle()
    if (seller) {
      const { data: store } = await admin
        .from('stores')
        .select('seller_id')
        .eq('id', order.store_id)
        .maybeSingle()
      allowed = store?.seller_id === seller.id
    }
  }

  if (!allowed) return { error: 'Non autorisé' }

  const { error } = await supabase
    .from('orders')
    .update({
      status: 'cancelled',
      payment_disputed_at: new Date().toISOString(),
      payment_dispute_reason: reason.trim(),
      refusal_reason: 'Paiement non reçu par la boutique',
    })
    .eq('id', orderId)

  if (error) return { error: 'Erreur lors de la mise à jour' }

  await supabase.from('order_status_history').insert({
    order_id: orderId,
    to_status: 'cancelled',
    notes: `Paiement non reçu : ${reason.trim()}`,
  })

  try {
    await notifyAndEmail({
      userId: order.client_id,
      type: 'payment_not_received',
      title: 'Paiement non reçu',
      body: `La boutique n'a pas reçu votre paiement pour ${order.order_number}. Motif : ${reason.trim()}. Si vous avez réellement payé, contactez le support avec votre capture d'écran.`,
      data: {
        href: `/compte/commandes/${order.id}`,
        order_id: order.id,
      },
    })
  } catch (err) {
    console.error('[orders-payment] notify failed:', err)
  }

  revalidatePath(`/vendeur/commandes/${orderId}`)
  revalidatePath('/vendeur/commandes')
  revalidatePath(`/compte/commandes/${orderId}`)
  revalidatePath('/compte/commandes')
  revalidatePath('/admin/paiements')
  return { success: true }
}

export async function resendPaymentInstructionsAction(
  orderId: string
): Promise<PaymentValidationState> {
  refresh()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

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
    return { error: 'Action réservée aux administrateurs' }
  }

  const { data: order } = await admin
    .from('orders')
    .select(
      `
      id, order_number, status, client_id, total,
      stores (
        name, mobile_money_number, online_payment_instructions,
        mobile_money_provider, mobile_money_provider_label
      )
    `
    )
    .eq('id', orderId)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' }
  if (order.status !== 'awaiting_payment') {
    return { error: 'Cette commande n’est pas en attente de paiement' }
  }

  const store: any = order.stores
  const providerLabel = getProviderLabel(
    store?.mobile_money_provider,
    store?.mobile_money_provider_label
  )

  const tpl = orderAwaitingPaymentTemplate({
    orderNumber: order.order_number,
    orderId: order.id,
    amount: order.total,
    storeName: store?.name ?? 'la boutique',
    mobileMoneyNumber: store?.mobile_money_number ?? '',
    providerLabel,
    instructions: store?.online_payment_instructions,
  })

  try {
    await notifyAndEmail({
      userId: order.client_id,
      type: 'payment_instructions_resent',
      title: 'Rappel — instructions de paiement',
      body: `Rappel des instructions pour la commande ${order.order_number}.`,
      data: {
        href: `/compte/commandes/${order.id}`,
        order_id: order.id,
      },
      email: tpl,
    })
  } catch (err) {
    console.error('[orders-payment] resend failed:', err)
    return { error: "Impossible d'envoyer le rappel" }
  }

  return { success: true }
}