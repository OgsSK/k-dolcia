import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAndEmail } from '@/lib/email/notify'
import {
  commissionInvoiceTemplate,
  commissionReminderTemplate,
} from '@/lib/email/templates'
import { getSellerCommissionBalance } from '@/lib/seller/balance'
import {
  COMMISSION_RULES,
  addDays,
  daysBetween,
  fcfa,
  formatDay,
  monthStart,
  periodKey,
  periodLabel,
  previousPeriodKey,
} from './config'
import { clearCommissionCycle, hideSellerStores, showSellerStores } from './visibility'

async function notifyAdmins(title: string, body: string, href: string) {
  const admin = createAdminClient()
  const { data: admins } = await admin
    .from('user_profiles')
    .select('id')
    .in('role', ['admin', 'super_admin'])
  for (const a of admins ?? []) {
    await notifyAndEmail({ userId: a.id, type: 'commission_admin', title, body, data: { href } }).catch(
      () => {}
    )
  }
}

// Exécuté une fois par jour (cron). Idempotent : relancer le même jour ne renvoie rien.
export async function runCommissionBilling(now: Date = new Date()) {
  const admin = createAdminClient()
  const errors: string[] = []
  let invoicesSent = 0
  let overdueMarked = 0
  let storesHidden = 0

  const thisPeriod = periodKey(now)
  const billedPeriod = previousPeriodKey(now)

  const { data: sellers } = await admin
    .from('seller_profiles')
    .select(
      `id, user_id, business_name,
       commission_invoice_period, commission_due_at,
       commission_overdue_since, commission_last_reminder_at, commission_pre_reminder_at,
       stores ( commission_suspended_at, commission_suspended_mode )`
    )
    .eq('status', 'approved')

  for (const s of sellers ?? []) {
    try {
      const balance = await getSellerCommissionBalance(s.id, now)
      const stores: any[] = (s as any).stores ?? []
      const autoHidden = stores.some(
        (st) => st.commission_suspended_at && st.commission_suspended_mode === 'auto'
      )

      // Rien de facturé à payer → cycle remis à zéro, boutique ré-affichée si masquée automatiquement
      if (balance.due_now <= 0) {
        if (s.commission_due_at || s.commission_overdue_since) await clearCommissionCycle(s.id)
        if (autoHidden) await showSellerStores(s.id)
        continue
      }

      // 1) Facture du mois (une seule par mois)
      if (s.commission_invoice_period !== thisPeriod) {
        const normalDue = addDays(monthStart(now), COMMISSION_RULES.paymentDays)
        const minDue = addDays(now, 3)
        // Une ancienne dette impayée garde son échéance d'origine
        const dueAt = s.commission_due_at
          ? new Date(s.commission_due_at)
          : normalDue > minDue
            ? normalDue
            : minDue

        await admin
          .from('seller_profiles')
          .update({
            commission_invoice_period: thisPeriod,
            commission_invoice_amount: balance.due_now,
            commission_invoice_sent_at: now.toISOString(),
            commission_due_at: dueAt.toISOString(),
            commission_pre_reminder_at: null,
          })
          .eq('id', s.id)

        await notifyAndEmail({
          userId: s.user_id,
          type: 'commission_invoice',
          title: `Commission de ${periodLabel(billedPeriod)} : ${fcfa(balance.due_now)}`,
          body: `À régler avant le ${formatDay(dueAt)} par Orange Money, puis déclarez votre paiement.`,
          data: { href: '/vendeur/finances' },
          email: commissionInvoiceTemplate({
            businessName: s.business_name,
            amount: balance.due_now,
            periodLabel: periodLabel(billedPeriod),
            dueDate: formatDay(dueAt),
          }),
        })
        invoicesSent++
        continue
      }

      const dueAt = new Date(s.commission_due_at!)
      const suspendAt = addDays(dueAt, COMMISSION_RULES.suspendAfterDueDays)

      // Paiement déclaré en attente de validation → on n'insiste pas
      if (balance.pending_count > 0) continue

      // 2) Rappel avant échéance
      if (now < dueAt) {
        const daysLeft = Math.ceil((dueAt.getTime() - now.getTime()) / 86400000)
        if (daysLeft <= COMMISSION_RULES.preReminderDays && !s.commission_pre_reminder_at) {
          await notifyAndEmail({
            userId: s.user_id,
            type: 'commission_pre_reminder',
            title: 'Rappel : commission à régler',
            body: `${fcfa(balance.due_now)} à régler avant le ${formatDay(dueAt)}.`,
            data: { href: '/vendeur/finances' },
            email: commissionReminderTemplate({
              businessName: s.business_name,
              amount: balance.due_now,
              dueDate: formatDay(dueAt),
              suspendDate: formatDay(suspendAt),
              overdue: false,
            }),
          })
          await admin
            .from('seller_profiles')
            .update({ commission_pre_reminder_at: now.toISOString() })
            .eq('id', s.id)
        }
        continue
      }

      // 3) Masquage automatique
      if (now >= suspendAt) {
        if (await hideSellerStores(s.id, 'auto', balance.due_now)) {
          storesHidden++
          await notifyAdmins(
            'Boutique masquée pour impayé',
            `${s.business_name} — ${fcfa(balance.due_now)} non réglés.`,
            '/admin/commissions?tab=overdue'
          )
        }
        continue
      }

      // 4) En retard : premier signalement puis rappel tous les N jours
      const lastReminder = s.commission_last_reminder_at
        ? new Date(s.commission_last_reminder_at)
        : null
      const firstOverdue = !s.commission_overdue_since
      if (
        firstOverdue ||
        !lastReminder ||
        daysBetween(lastReminder, now) >= COMMISSION_RULES.reminderIntervalDays
      ) {
        await notifyAndEmail({
          userId: s.user_id,
          type: 'commission_overdue_reminder',
          title: '⏰ Commission en retard',
          body: `${fcfa(balance.due_now)} non réglés. Votre boutique sera masquée le ${formatDay(suspendAt)}.`,
          data: { href: '/vendeur/finances' },
          email: commissionReminderTemplate({
            businessName: s.business_name,
            amount: balance.due_now,
            dueDate: formatDay(dueAt),
            suspendDate: formatDay(suspendAt),
            overdue: true,
          }),
        })
        await admin
          .from('seller_profiles')
          .update({
            commission_overdue_since: s.commission_overdue_since ?? dueAt.toISOString(),
            commission_last_reminder_at: now.toISOString(),
          })
          .eq('id', s.id)

        if (firstOverdue) {
          overdueMarked++
          await notifyAdmins(
            'Commission en retard',
            `${s.business_name} — ${fcfa(balance.due_now)} en retard.`,
            '/admin/commissions?tab=overdue'
          )
        }
      }
    } catch (err) {
      errors.push(`Commission ${s.id}: ${(err as Error).message}`)
    }
  }

  return { invoicesSent, overdueMarked, storesHidden, errors }
}
