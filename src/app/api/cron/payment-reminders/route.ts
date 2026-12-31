// src/app/api/cron/payment-reminders/route.ts

import { NextResponse, connection } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { notifyAndEmail } from '@/lib/email/notify'
import {
  paymentReminderTemplate,
  orderPaymentExpiredTemplate,
} from '@/lib/email/templates'
import { runCommissionBilling } from '@/lib/commission/billing'
import { getProviderLabel } from '@/lib/payment/providers'

export const maxDuration = 60

const REMINDER_HOURS = 6
const EXPIRE_HOURS = 24


export async function GET(request: Request) {
  await connection()

  const authHeader = request.headers.get('authorization')
  const expected = process.env.CRON_SECRET
  // Sans CRON_SECRET, seul l'appel planifié Vercel est accepté
  const isCron = expected
    ? authHeader === `Bearer ${expected}`
    : (request.headers.get('user-agent') ?? '').startsWith('vercel-cron')
  if (!expected) console.warn('[cron] CRON_SECRET non défini')

  let isAdmin = false
  if (!isCron) {
    try {
      const supabase = await createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('role')
          .eq('id', user.id)
          .single()
        isAdmin =
          profile?.role === 'admin' || profile?.role === 'super_admin'
      }
    } catch {
      // silencieux
    }
  }

  if (!isCron && !isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = createAdminClient()
  const now = new Date()
  const reminderCutoff = new Date(
    now.getTime() - REMINDER_HOURS * 60 * 60 * 1000
  )
  const expireCutoff = new Date(
    now.getTime() - EXPIRE_HOURS * 60 * 60 * 1000
  )

  const errors: string[] = []
  let remindersSent = 0
  let ordersCancelled = 0
  let invoicesSent = 0
  let overdueMarked = 0
  let storesHidden = 0

  // ============================================================
  // 1. Rappels paiement H+6
  // ============================================================
  try {
    const { data: toRemind } = await admin
      .from('orders')
      .select(
        `
        id, order_number, client_id, total,
        stores (
          name, mobile_money_number, online_payment_instructions,
          mobile_money_provider, mobile_money_provider_label
        )
      `
      )
      .eq('status', 'awaiting_payment')
      .is('payment_reference', null)
      .is('payment_reminder_sent_at', null)
      .lt('awaiting_payment_since', reminderCutoff.toISOString())

    for (const order of toRemind ?? []) {
      try {
        const store: any = order.stores

        const { data: fresh } = await admin
          .from('orders')
          .select('payment_reference')
          .eq('id', order.id)
          .maybeSingle()

        if (fresh?.payment_reference) continue

        const providerLabel = getProviderLabel(
          store?.mobile_money_provider,
          store?.mobile_money_provider_label
        )

        const tpl = paymentReminderTemplate({
          orderNumber: order.order_number,
          orderId: order.id,
          amount: order.total,
          storeName: store?.name ?? 'la boutique',
          mobileMoneyNumber: store?.mobile_money_number ?? '',
          providerLabel,
          instructions: store?.online_payment_instructions,
        })

        await notifyAndEmail({
          userId: order.client_id,
          type: 'payment_reminder',
          title: '⏰ Paiement toujours en attente',
          body: `Votre commande ${order.order_number} attend toujours votre paiement.`,
          data: {
            href: `/compte/commandes/${order.id}`,
            order_id: order.id,
          },
          email: tpl,
        })

        await admin
          .from('orders')
          .update({ payment_reminder_sent_at: now.toISOString() })
          .eq('id', order.id)

        remindersSent++
      } catch (err) {
        errors.push(`Reminder ${order.id}: ${(err as Error).message}`)
      }
    }
  } catch (err) {
    errors.push(`Reminder batch: ${(err as Error).message}`)
  }

  // ============================================================
  // 2. Expiration H+24
  // ============================================================
  try {
    const { data: toExpire } = await admin
      .from('orders')
      .select(
        `
        id, order_number, client_id, total,
        stores ( name, seller_id )
      `
      )
      .eq('status', 'awaiting_payment')
      .lt('awaiting_payment_since', expireCutoff.toISOString())

    for (const order of toExpire ?? []) {
      try {
        const store: any = order.stores

        const { data: updated } = await admin
          .from('orders')
          .update({
            status: 'cancelled',
            payment_expired_at: now.toISOString(),
            refusal_reason: `Délai de paiement dépassé (${EXPIRE_HOURS}h)`,
          })
          .eq('id', order.id)
          .eq('status', 'awaiting_payment')
          .is('payment_reference', null)
          .select('id')
          .maybeSingle()

        if (!updated) continue

        await admin.from('order_status_history').insert({
          order_id: order.id,
          to_status: 'cancelled',
          notes: `Annulation automatique : délai de paiement dépassé (${EXPIRE_HOURS}h)`,
        })

        const clientTpl = orderPaymentExpiredTemplate({
          orderNumber: order.order_number,
          orderId: order.id,
          amount: order.total,
          storeName: store?.name ?? 'la boutique',
        })

        await notifyAndEmail({
          userId: order.client_id,
          type: 'order_payment_expired',
          title: 'Commande annulée — paiement non reçu',
          body: `Votre commande ${order.order_number} a été annulée automatiquement après ${EXPIRE_HOURS}h sans paiement.`,
          data: {
            href: `/compte/commandes/${order.id}`,
            order_id: order.id,
          },
          email: clientTpl,
        })

        const { data: sellerProfile } = await admin
          .from('seller_profiles')
          .select('user_id')
          .eq('id', store?.seller_id)
          .maybeSingle()

        if (sellerProfile?.user_id) {
          await notifyAndEmail({
            userId: sellerProfile.user_id,
            type: 'order_payment_expired_seller',
            title: 'Commande annulée — paiement non reçu',
            body: `La commande ${order.order_number} a été annulée automatiquement après ${EXPIRE_HOURS}h sans paiement du client.`,
            data: {
              href: `/vendeur/commandes/${order.id}`,
              order_id: order.id,
            },
          })
        }

        ordersCancelled++
      } catch (err) {
        errors.push(`Expiry ${order.id}: ${(err as Error).message}`)
      }
    }
  } catch (err) {
    errors.push(`Expiry batch: ${(err as Error).message}`)
  }

  // ============================================================
  // 3. Commissions : relevé du 1er, rappels, masquage automatique
  // ============================================================
  try {
    const res = await runCommissionBilling(now)
    invoicesSent = res.invoicesSent
    overdueMarked = res.overdueMarked
    storesHidden = res.storesHidden
    errors.push(...res.errors)
  } catch (err) {
    errors.push(`Commission billing batch: ${(err as Error).message}`)
  }

  return NextResponse.json({
    ok: true,
    remindersSent,
    ordersCancelled,
    invoicesSent,
    overdueMarked,
    storesHidden,
    errors,
    timestamp: now.toISOString(),
  })
}