// src/app/api/cron/payment-reminders/route.ts

import { NextResponse, connection } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { notifyAndEmail } from '@/lib/email/notify'
import {
  paymentReminderTemplate,
  orderPaymentExpiredTemplate,
  commissionInvoiceTemplate,
  commissionOverdueReminderTemplate,
} from '@/lib/email/templates'
import { getSellerCommissionBalance } from '@/lib/seller/balance'
import { getProviderLabel } from '@/lib/payment/providers'

export const maxDuration = 60

const REMINDER_HOURS = 6
const EXPIRE_HOURS = 24

const DAYS_BEFORE_INVOICE = 30
const DAYS_BEFORE_OVERDUE = 5
const DAYS_BETWEEN_REMINDERS = 7

export async function GET(request: Request) {
  await connection()

  const authHeader = request.headers.get('authorization')
  const expected = process.env.CRON_SECRET
  const isCron = !expected || authHeader === `Bearer ${expected}`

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
  // 3. Facturation commission mensuelle
  // ============================================================
  try {
    const { data: sellers } = await admin
      .from('seller_profiles')
      .select(
        `
        id, user_id, business_name, approved_at,
        commission_cycle_started_at,
        commission_invoice_sent_at,
        commission_overdue_since,
        commission_last_reminder_at
      `
      )
      .eq('status', 'approved')

    for (const seller of sellers ?? []) {
      try {
        const balance = await getSellerCommissionBalance(seller.id)

        if (balance.balance_due <= 0) {
          if (
            seller.commission_cycle_started_at ||
            seller.commission_invoice_sent_at ||
            seller.commission_overdue_since ||
            seller.commission_last_reminder_at
          ) {
            await admin
              .from('seller_profiles')
              .update({
                commission_cycle_started_at: null,
                commission_invoice_sent_at: null,
                commission_overdue_since: null,
                commission_last_reminder_at: null,
              })
              .eq('id', seller.id)
          }
          continue
        }

        if (!seller.commission_cycle_started_at) {
          await admin
            .from('seller_profiles')
            .update({
              commission_cycle_started_at: now.toISOString(),
            })
            .eq('id', seller.id)
          continue
        }

        const { count: pendingCount } = await admin
          .from('commission_payments')
          .select('id', { count: 'exact', head: true })
          .eq('seller_id', seller.id)
          .eq('status', 'pending')

        if ((pendingCount ?? 0) > 0) continue

        if (!seller.commission_invoice_sent_at) {
          const cycleStart = new Date(seller.commission_cycle_started_at)
          const daysSinceCycle = Math.floor(
            (now.getTime() - cycleStart.getTime()) / (1000 * 60 * 60 * 24)
          )

          if (daysSinceCycle >= DAYS_BEFORE_INVOICE) {
            const tpl = commissionInvoiceTemplate({
              businessName: seller.business_name,
              amount: balance.balance_due,
            })

            await notifyAndEmail({
              userId: seller.user_id,
              type: 'commission_invoice',
              title: '💼 Commission à régler',
              body: `Votre commission K'Dolcia de ${balance.balance_due.toLocaleString('fr-FR')} FCFA est due. Délai : 5 jours.`,
              data: { href: '/vendeur/finances' },
              email: tpl,
            })

            await admin
              .from('seller_profiles')
              .update({
                commission_invoice_sent_at: now.toISOString(),
              })
              .eq('id', seller.id)

            invoicesSent++
          }
          continue
        }

        const invoiceDate = new Date(seller.commission_invoice_sent_at)
        const daysSinceInvoice = Math.floor(
          (now.getTime() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24)
        )

        if (daysSinceInvoice < DAYS_BEFORE_OVERDUE) continue

        if (!seller.commission_overdue_since) {
          await admin
            .from('seller_profiles')
            .update({
              commission_overdue_since: now.toISOString(),
            })
            .eq('id', seller.id)

          const { data: admins } = await admin
            .from('user_profiles')
            .select('id')
            .in('role', ['admin', 'super_admin'])

          for (const a of admins ?? []) {
            await notifyAndEmail({
              userId: a.id,
              type: 'commission_overdue',
              title: 'Commission en retard',
              body: `${seller.business_name} — ${balance.balance_due.toLocaleString('fr-FR')} FCFA en retard.`,
              data: {
                href: '/admin/commissions?tab=overdue',
              },
            })
          }

          overdueMarked++
          continue
        }

        const lastReminder = seller.commission_last_reminder_at
          ? new Date(seller.commission_last_reminder_at)
          : new Date(seller.commission_overdue_since)

        const daysSinceReminder = Math.floor(
          (now.getTime() - lastReminder.getTime()) / (1000 * 60 * 60 * 24)
        )

        if (daysSinceReminder >= DAYS_BETWEEN_REMINDERS) {
          const daysOverdue = Math.floor(
            (now.getTime() -
              new Date(seller.commission_overdue_since).getTime()) /
              (1000 * 60 * 60 * 24)
          )

          const tpl = commissionOverdueReminderTemplate({
            businessName: seller.business_name,
            amount: balance.balance_due,
            daysOverdue,
          })

          await notifyAndEmail({
            userId: seller.user_id,
            type: 'commission_overdue_reminder',
            title: '⏰ Commission toujours en retard',
            body: `${balance.balance_due.toLocaleString('fr-FR')} FCFA en retard depuis ${daysOverdue} jour${daysOverdue > 1 ? 's' : ''}.`,
            data: { href: '/vendeur/finances' },
            email: tpl,
          })

          await admin
            .from('seller_profiles')
            .update({
              commission_last_reminder_at: now.toISOString(),
            })
            .eq('id', seller.id)
        }
      } catch (err) {
        errors.push(
          `Commission billing ${seller.id}: ${(err as Error).message}`
        )
      }
    }
  } catch (err) {
    errors.push(`Commission billing batch: ${(err as Error).message}`)
  }

  return NextResponse.json({
    ok: true,
    remindersSent,
    ordersCancelled,
    invoicesSent,
    overdueMarked,
    errors,
    timestamp: now.toISOString(),
  })
}