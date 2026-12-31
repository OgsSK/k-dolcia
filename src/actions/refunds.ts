'use server'

import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'
import { REFUND_CATEGORY_LABELS } from '@/lib/refunds'
import {
  refundApprovedTemplate,
  refundCompletedTemplate,
  refundInfoRequestedTemplate,
  refundRejectedTemplate,
  refundRequestedTemplate,
} from '@/lib/email/templates'

export type RefundState =
  | { error: string }
  | { success: true; refundId?: string }
  | null

// ============================================================
// HELPERS
// ============================================================

async function getRefundContext(refundId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' } as const

  const admin = createAdminClient()
  const { data: refund } = await admin
    .from('refunds')
    .select(
      `
      *,
      orders (
        id, order_number, client_id, store_id, total, subtotal, discount_amount, commission_amount,
        stores ( id, seller_id, name )
      )
    `
    )
    .eq('id', refundId)
    .maybeSingle()

  if (!refund) return { error: 'Demande introuvable' } as const

  const order: any = refund.orders
  const store: any = order?.stores

  // Déterminer le rôle
  const { data: profile } = await admin
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  const isAdmin =
    profile?.role === 'admin' || profile?.role === 'super_admin'

  let isSeller = false
  if (store?.seller_id) {
    const { data: seller } = await admin
      .from('seller_profiles')
      .select('id, user_id')
      .eq('id', store.seller_id)
      .maybeSingle()
    isSeller = seller?.user_id === user.id
  }

  const isClient = order?.client_id === user.id

  return {
    supabase,
    admin,
    user,
    refund,
    order,
    store,
    isAdmin,
    isSeller,
    isClient,
  } as const
}

function roleOf(ctx: { isAdmin: boolean; isSeller: boolean; isClient: boolean }): 'admin' | 'seller' | 'client' | null {
  if (ctx.isAdmin) return 'admin'
  if (ctx.isSeller) return 'seller'
  if (ctx.isClient) return 'client'
  return null
}

// ============================================================
// 1. CLIENT — Demande de remboursement
// ============================================================

// Pièces jointes : uniquement des fichiers de notre propre stockage
const ATTACHMENT_PREFIX = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/refund-attachments/`
const attachmentUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith(ATTACHMENT_PREFIX) && !u.includes('..'), 'Pièce jointe invalide')

const requestSchema = z.object({
  orderId: z.string().uuid(),
  amount: z.number().min(0),
  category: z.string().min(1),
  reason: z.string().min(10, 'Décrivez le problème (10 caractères minimum)').max(2000),
  attachments: z.array(attachmentUrl).max(5).optional(),
})

export async function requestRefundAction(
  input: unknown
): Promise<RefundState> {
  refresh()
  const parsed = requestSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Non authentifié' }

  const admin = createAdminClient()
  const { data: order } = await admin
    .from('orders')
    .select(
      `
      id, order_number, client_id, store_id, total, status,
      stores ( seller_id, name )
    `
    )
    .eq('id', parsed.data.orderId)
    .eq('client_id', user.id)
    .maybeSingle()

  if (!order) return { error: 'Commande introuvable' }
  if (!['completed', 'delivered', 'refused', 'cancelled'].includes(order.status)) {
    return {
      error:
        "Vous ne pouvez demander un remboursement que sur une commande terminée, refusée ou annulée.",
    }
  }

  // Vérifier qu'il n'y a pas déjà une demande active
  const { data: existing } = await admin
    .from('refunds')
    .select('id, status')
    .eq('order_id', order.id)
    .in('status', [
      'pending',
      'info_requested',
      'info_provided',
      'approved',
      'processing',
      'escalated',
    ])
    .maybeSingle()

  if (existing) {
    return {
      error:
        'Une demande de remboursement est déjà en cours pour cette commande.',
    }
  }

  // Vérifier que le montant ne dépasse pas le total
  if (parsed.data.amount > order.total) {
    return {
      error: 'Le montant demandé ne peut pas dépasser le total de la commande.',
    }
  }

  const refundType =
    parsed.data.amount >= order.total ? 'total' : 'partial'

  const { data: refund, error } = await admin
    .from('refunds')
    .insert({
      order_id: order.id,
      initiated_by: user.id,        // ✅ corrigé (était client_id)
      amount: parsed.data.amount,
      requested_amount: parsed.data.amount,
      category: parsed.data.category,
      reason: parsed.data.reason.trim(),
      status: 'pending',
      refund_type: refundType,
    })
    .select('id')
    .single()

  if (error || !refund) {
    console.error('[refunds] insert failed:', error)
    return { error: "Erreur lors de l'enregistrement" }
  }

  // Message initial (pour l'historique du thread)
  await admin.from('refund_messages').insert({
    refund_id: refund.id,
    author_id: user.id,
    author_role: 'client',
    message: parsed.data.reason.trim(),
    attachments: parsed.data.attachments ?? [],
  })

  // Notifier le vendeur
  const store: any = order.stores
  try {
    const { data: sellerProfile } = await admin
      .from('seller_profiles')
      .select('user_id')
      .eq('id', store?.seller_id)
      .maybeSingle()

    if (sellerProfile?.user_id) {
      const tpl = refundRequestedTemplate({
        orderNumber: order.order_number,
        orderId: order.id,
        amount: parsed.data.amount,
        category:
          REFUND_CATEGORY_LABELS[parsed.data.category] ??
          parsed.data.category,
        reason: parsed.data.reason.trim(),
      })

      await notifyAndEmail({
        userId: sellerProfile.user_id,
        type: 'refund_requested',
        title: 'Nouvelle demande de remboursement',
        body: `Commande ${order.order_number} · ${parsed.data.amount.toLocaleString('fr-FR')} FCFA demandés.`,
        data: {
          href: `/vendeur/commandes/${order.id}`,
          order_id: order.id,
          refund_id: refund.id,
        },
        email: tpl,
      })
    }
  } catch (err) {
    console.error('[refunds] notify seller failed:', err)
  }

  revalidatePath(`/compte/commandes/${order.id}`)
  revalidatePath(`/vendeur/commandes/${order.id}`)
  revalidatePath('/admin/remboursements')
  return { success: true, refundId: refund.id }
}

// ============================================================
// 2. MESSAGE (client, vendeur, admin)
// ============================================================

const messageSchema = z.object({
  refundId: z.string().uuid(),
  message: z.string().min(1, 'Message requis').max(2000),
  attachments: z.array(attachmentUrl).max(5).optional(),
})

export async function sendRefundMessageAction(
  input: unknown
): Promise<RefundState> {
  refresh()
  const parsed = messageSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await getRefundContext(parsed.data.refundId)
  if ('error' in ctx) return { error: ctx.error }
  const { admin, user, refund, order, isAdmin, isSeller, isClient } = ctx

  const role = roleOf({ isAdmin, isSeller, isClient })
  if (!role) return { error: 'Non autorisé' }

  const { error } = await admin.from('refund_messages').insert({
    refund_id: refund.id,
    author_id: user.id,
    author_role: role,
    message: parsed.data.message.trim(),
    attachments: parsed.data.attachments ?? [],
  })

  if (error) {
    console.error('[refunds] message insert failed:', error)
    return { error: "Erreur lors de l'envoi" }
  }

  // Si c'était une demande d'info en attente et que c'est le client qui répond
  if (
    role === 'client' &&
    refund.status === 'info_requested'
  ) {
    await admin
      .from('refunds')
      .update({ status: 'info_provided' })
      .eq('id', refund.id)
  }

  revalidatePath(`/compte/commandes/${order.id}`)
  revalidatePath(`/vendeur/commandes/${order.id}`)
  revalidatePath('/admin/remboursements')
  return { success: true }
}

// ============================================================
// 3. VENDEUR — Demander plus d'infos au client
// ============================================================

const requestInfoSchema = z.object({
  refundId: z.string().uuid(),
  message: z.string().min(5, 'Message requis').max(2000),
})

export async function requestRefundInfoAction(
  input: unknown
): Promise<RefundState> {
  refresh()
  const parsed = requestInfoSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await getRefundContext(parsed.data.refundId)
  if ('error' in ctx) return { error: ctx.error }
  const { admin, user, refund, order, isSeller, isAdmin } = ctx

  if (!isSeller && !isAdmin) {
    return { error: 'Non autorisé' }
  }

  if (refund.status !== 'pending') {
    return {
      error: 'Vous ne pouvez demander des infos que sur une demande en attente.',
    }
  }

  // Message dans le thread
  await admin.from('refund_messages').insert({
    refund_id: refund.id,
    author_id: user.id,
    author_role: isSeller ? 'seller' : 'admin',
    message: parsed.data.message.trim(),
    attachments: [],
  })

  await admin
    .from('refunds')
    .update({
      status: 'info_requested',
      info_requested_at: new Date().toISOString(),
      info_requested_by: user.id,
    })
    .eq('id', refund.id)

  // Notifier le client
  try {
    const tpl = refundInfoRequestedTemplate({
      orderNumber: order.order_number,
      orderId: order.id,
      message: parsed.data.message.trim(),
    })

    await notifyAndEmail({
      userId: order.client_id,
      type: 'refund_info_requested',
      title: "La boutique demande des informations",
      body: `Concernant votre demande de remboursement sur la commande ${order.order_number}.`,
      data: {
        href: `/compte/commandes/${order.id}`,
        order_id: order.id,
        refund_id: refund.id,
      },
      email: tpl,
    })
  } catch (err) {
    console.error('[refunds] notify client failed:', err)
  }

  revalidatePath(`/vendeur/commandes/${order.id}`)
  revalidatePath(`/compte/commandes/${order.id}`)
  return { success: true }
}

// ============================================================
// 4. VENDEUR — Décision (approuver total/partiel ou refuser)
// ============================================================

const decisionSchema = z
  .object({
    refundId: z.string().uuid(),
    action: z.enum(['approve', 'reject']),
    approvedAmount: z.number().min(0).optional(),
    reason: z.string().max(1000).optional(),
  })
  .refine(
    (data) => {
      if (data.action === 'approve') return typeof data.approvedAmount === 'number'
      return Boolean(data.reason?.trim())
    },
    {
      message: 'Montant ou motif requis selon la décision',
      path: ['action'],
    }
  )

export async function decideRefundAction(
  input: unknown
): Promise<RefundState> {
  refresh()
  const parsed = decisionSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await getRefundContext(parsed.data.refundId)
  if ('error' in ctx) return { error: ctx.error }
  const { admin, user, refund, order, isSeller, isAdmin, store } = ctx

  if (!isSeller && !isAdmin) {
    return { error: 'Non autorisé' }
  }

  if (!['pending', 'info_provided'].includes(refund.status)) {
    return {
      error:
        'Cette demande ne peut plus être décidée (déjà traitée ou en attente de réponse).',
    }
  }

  const decisionRole = isSeller ? 'seller' : 'admin'

  if (parsed.data.action === 'approve') {
    const approvedAmount = parsed.data.approvedAmount ?? refund.requested_amount
    if (approvedAmount < 0) return { error: 'Montant invalide' }
    if (approvedAmount > order.total) {
      return {
        error: 'Le montant approuvé ne peut pas dépasser le total de la commande.',
      }
    }

    const refundType =
      approvedAmount >= order.total ? 'total' : 'partial'

    await admin
      .from('refunds')
      .update({
        status: 'approved',
        approved_amount: approvedAmount,
        refund_type: refundType,
        decision_by: user.id,
        decision_at: new Date().toISOString(),
      })
      .eq('id', refund.id)

    // Message dans le thread
    await admin.from('refund_messages').insert({
      refund_id: refund.id,
      author_id: user.id,
      author_role: decisionRole,
      message: `Remboursement approuvé pour ${approvedAmount.toLocaleString('fr-FR')} FCFA.`,
      attachments: [],
    })

    // Notifier le client avec les instructions
    try {
      const tpl = refundApprovedTemplate({
        orderNumber: order.order_number,
        orderId: order.id,
        amount: approvedAmount,
        storeName: store?.name ?? 'la boutique',
      })

      await notifyAndEmail({
        userId: order.client_id,
        type: 'refund_approved',
        title: 'Remboursement approuvé',
        body: `Votre remboursement de ${approvedAmount.toLocaleString('fr-FR')} FCFA a été approuvé. La boutique va effectuer le transfert.`,
        data: {
          href: `/compte/commandes/${order.id}`,
          order_id: order.id,
          refund_id: refund.id,
        },
        email: tpl,
      })
    } catch (err) {
      console.error('[refunds] notify client failed:', err)
    }
  } else {
    // Reject
    const reason = parsed.data.reason?.trim() ?? ''
    if (!reason) return { error: 'Motif de refus requis' }

    await admin
      .from('refunds')
      .update({
        status: 'rejected',
        refusal_reason: reason,
        decision_by: user.id,
        decision_at: new Date().toISOString(),
        decision_reason: reason,
      })
      .eq('id', refund.id)

    await admin.from('refund_messages').insert({
      refund_id: refund.id,
      author_id: user.id,
      author_role: decisionRole,
      message: `Remboursement refusé : ${reason}`,
      attachments: [],
    })

    try {
      const tpl = refundRejectedTemplate({
        orderNumber: order.order_number,
        orderId: order.id,
        reason,
      })

      await notifyAndEmail({
        userId: order.client_id,
        type: 'refund_rejected',
        title: 'Demande de remboursement refusée',
        body: `Motif : ${reason}`,
        data: {
          href: `/compte/commandes/${order.id}`,
          order_id: order.id,
          refund_id: refund.id,
        },
        email: tpl,
      })
    } catch (err) {
      console.error('[refunds] notify client failed:', err)
    }
  }

  revalidatePath(`/vendeur/commandes/${order.id}`)
  revalidatePath(`/compte/commandes/${order.id}`)
  revalidatePath('/admin/remboursements')
  return { success: true }
}

// ============================================================
// 5. VENDEUR — Marquer comme effectué (avec référence)
// ============================================================

const completeSchema = z.object({
  refundId: z.string().uuid(),
  refundReference: z.string().min(3, 'Référence de transaction requise').max(120),
})

export async function markRefundCompletedAction(
  input: unknown
): Promise<RefundState> {
  refresh()
  const parsed = completeSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await getRefundContext(parsed.data.refundId)
  if ('error' in ctx) return { error: ctx.error }
  const { admin, user, refund, order, isSeller, isAdmin } = ctx

  if (!isSeller && !isAdmin) {
    return { error: 'Non autorisé' }
  }

  if (refund.status !== 'approved') {
    return {
      error:
        "Vous ne pouvez marquer comme effectué qu'une demande approuvée.",
    }
  }

  // Commission annulée au prorata de la part produits remboursée
  // (les frais de livraison ne portent pas de commission)
  const approvedAmount = Number(refund.approved_amount ?? 0)
  const commissionOrder = Number(order.commission_amount ?? 0)
  const commissionBase =
    Number(order.subtotal ?? 0) - Number(order.discount_amount ?? 0)
  const commissionRefunded =
    commissionBase > 0
      ? Math.min(
          commissionOrder,
          Math.round((Math.min(approvedAmount, commissionBase) / commissionBase) * commissionOrder)
        )
      : 0

  await admin
    .from('refunds')
    .update({
      status: 'completed',
      refund_reference: parsed.data.refundReference.trim(),
      completed_by: user.id,
      completed_at: new Date().toISOString(),
      processed_at: new Date().toISOString(),
      commission_refunded: commissionRefunded,
    })
    .eq('id', refund.id)

  await admin.from('refund_messages').insert({
    refund_id: refund.id,
    author_id: user.id,
    author_role: isSeller ? 'seller' : 'admin',
    message: `Remboursement effectué. Référence : ${parsed.data.refundReference.trim()}`,
    attachments: [],
  })

  // Notifier le client
  try {
    const tpl = refundCompletedTemplate({
      orderNumber: order.order_number,
      orderId: order.id,
      amount: approvedAmount,
      refundReference: parsed.data.refundReference.trim(),
    })

    await notifyAndEmail({
      userId: order.client_id,
      type: 'refund_completed',
      title: 'Remboursement effectué ✅',
      body: `Le remboursement de ${approvedAmount.toLocaleString('fr-FR')} FCFA a été effectué. Référence : ${parsed.data.refundReference.trim()}.`,
      data: {
        href: `/compte/commandes/${order.id}`,
        order_id: order.id,
        refund_id: refund.id,
      },
      email: tpl,
    })
  } catch (err) {
    console.error('[refunds] notify client failed:', err)
  }

  revalidatePath(`/vendeur/commandes/${order.id}`)
  revalidatePath(`/compte/commandes/${order.id}`)
  revalidatePath('/admin/remboursements')
  return { success: true }
}

// ============================================================
// 6. CLIENT — Escalade au support (si refus injustifié)
// ============================================================

const escalateSchema = z.object({
  refundId: z.string().uuid(),
  reason: z.string().min(10, 'Expliquez pourquoi vous contestez').max(2000),
})

export async function escalateRefundAction(
  input: unknown
): Promise<RefundState> {
  refresh()
  const parsed = escalateSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await getRefundContext(parsed.data.refundId)
  if ('error' in ctx) return { error: ctx.error }
  const { admin, user, refund, order, isClient } = ctx

  if (!isClient) return { error: 'Non autorisé' }

  if (refund.status !== 'rejected') {
    return {
      error: 'Vous ne pouvez escalader qu’un remboursement refusé.',
    }
  }

  await admin
    .from('refunds')
    .update({
      status: 'escalated',
      escalated_at: new Date().toISOString(),
      escalation_reason: parsed.data.reason.trim(),
    })
    .eq('id', refund.id)

  await admin.from('refund_messages').insert({
    refund_id: refund.id,
    author_id: user.id,
    author_role: 'client',
    message: `Contestation : ${parsed.data.reason.trim()}`,
    attachments: [],
  })

  // Notifier les admins (via in-app à tous les admins)
  try {
    const { data: admins } = await admin
      .from('user_profiles')
      .select('id')
      .in('role', ['admin', 'super_admin'])

    for (const a of admins ?? []) {
      await notifyAndEmail({
        userId: a.id,
        type: 'refund_escalated',
        title: 'Litige de remboursement à trancher',
        body: `Le client conteste le refus sur la commande ${order.order_number}.`,
        data: {
          href: `/admin/remboursements`,
          order_id: order.id,
          refund_id: refund.id,
        },
      })
    }
  } catch (err) {
    console.error('[refunds] notify admins failed:', err)
  }

  revalidatePath(`/compte/commandes/${order.id}`)
  revalidatePath(`/vendeur/commandes/${order.id}`)
  revalidatePath('/admin/remboursements')
  return { success: true }
}

// ============================================================
// 7. ADMIN — Résolution manuelle d'un litige
// ============================================================

const adminResolveSchema = z.object({
  refundId: z.string().uuid(),
  decision: z.enum(['force_refund', 'confirm_reject']),
  amount: z.number().min(0).optional(),
  note: z.string().min(5).max(2000),
})

export async function adminResolveRefundAction(
  input: unknown
): Promise<RefundState> {
  refresh()
  const parsed = adminResolveSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const ctx = await getRefundContext(parsed.data.refundId)
  if ('error' in ctx) return { error: ctx.error }
  const { admin, user, refund, order, isAdmin } = ctx

  if (!isAdmin) return { error: 'Action réservée aux administrateurs' }

  if (refund.status !== 'escalated') {
    return {
      error: 'Seuls les remboursements escaladés peuvent être tranchés.',
    }
  }

  if (parsed.data.decision === 'force_refund') {
    const amount = parsed.data.amount ?? refund.requested_amount ?? 0
    const refundType = amount >= order.total ? 'total' : 'partial'

    await admin
      .from('refunds')
      .update({
        status: 'approved',
        approved_amount: amount,
        refund_type: refundType,
        decision_by: user.id,
        decision_at: new Date().toISOString(),
        decision_reason: `Forcé par admin : ${parsed.data.note.trim()}`,
      })
      .eq('id', refund.id)

    await admin.from('refund_messages').insert({
      refund_id: refund.id,
      author_id: user.id,
      author_role: 'admin',
      message: `Support : remboursement forcé pour ${amount.toLocaleString('fr-FR')} FCFA. ${parsed.data.note.trim()}`,
      attachments: [],
    })

    try {
      const tpl = refundApprovedTemplate({
        orderNumber: order.order_number,
        orderId: order.id,
        amount,
        storeName: 'la boutique',
      })
      await notifyAndEmail({
        userId: order.client_id,
        type: 'refund_approved',
        title: 'Remboursement approuvé par le support',
        body: `Le support a tranché en votre faveur : ${amount.toLocaleString('fr-FR')} FCFA approuvés.`,
        data: {
          href: `/compte/commandes/${order.id}`,
          order_id: order.id,
          refund_id: refund.id,
        },
        email: tpl,
      })
    } catch (err) {
      console.error('[refunds] notify client failed:', err)
    }
  } else {
    // confirm_reject
    await admin
      .from('refunds')
      .update({
        status: 'rejected',
        decision_by: user.id,
        decision_at: new Date().toISOString(),
        decision_reason: `Confirmé par admin : ${parsed.data.note.trim()}`,
      })
      .eq('id', refund.id)

    await admin.from('refund_messages').insert({
      refund_id: refund.id,
      author_id: user.id,
      author_role: 'admin',
      message: `Support : refus confirmé. ${parsed.data.note.trim()}`,
      attachments: [],
    })

    try {
      await notifyAndEmail({
        userId: order.client_id,
        type: 'refund_rejected',
        title: 'Refus confirmé par le support',
        body: `Après examen, le refus de votre demande de remboursement est confirmé. ${parsed.data.note.trim()}`,
        data: {
          href: `/compte/commandes/${order.id}`,
          order_id: order.id,
          refund_id: refund.id,
        },
      })
    } catch (err) {
      console.error('[refunds] notify client failed:', err)
    }
  }

  revalidatePath(`/compte/commandes/${order.id}`)
  revalidatePath(`/vendeur/commandes/${order.id}`)
  revalidatePath('/admin/remboursements')
  return { success: true }
}