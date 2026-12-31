import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { COMMISSION_RULES, addDays, daysBetween, monthStart } from '@/lib/commission/config'

export interface SellerCommissionBalance {
  revenue: number
  commission_due: number
  commission_refunded: number
  commission_net: number
  commission_paid: number
  balance_due: number
  // Montant facturé (mois précédents) restant à payer
  due_now: number
  // Commission nette du mois en cours (facturée le 1er du mois prochain)
  current_month: number
  pending_amount: number
  pending_count: number
}

export async function getSellerCommissionBalance(
  sellerId: string,
  now: Date = new Date()
): Promise<SellerCommissionBalance> {
  const admin = createAdminClient()
  const { data, error } = await admin
    .rpc('commission_seller_summary', {
      p_seller: sellerId,
      p_cutoff: monthStart(now).toISOString(),
    })
    .single()

  if (error) console.error('[balance] summary failed:', error)
  const r: any = data ?? {}
  const n = (k: string) => Number(r[k] ?? 0)

  const billedNet = n('billed_commission') - n('billed_refunded')
  const currentNet = n('current_commission') - n('current_refunded')
  const paid = n('paid')
  const commissionNet = billedNet + currentNet
  const total = commissionNet - paid

  return {
    revenue: n('billed_revenue') + n('current_revenue'),
    commission_due: n('billed_commission') + n('current_commission'),
    commission_refunded: n('billed_refunded') + n('current_refunded'),
    commission_net: commissionNet,
    commission_paid: paid,
    balance_due: Math.max(0, total),
    due_now: Math.max(0, billedNet - paid),
    // Un trop-perçu éventuel vient en déduction du mois en cours
    current_month: Math.max(0, Math.min(currentNet, total)),
    pending_amount: n('pending'),
    pending_count: n('pending_count'),
  }
}

export type CommissionState =
  | 'exempt'
  | 'clear'
  | 'invoiced'
  | 'overdue'
  | 'suspended'

export interface SellerCommissionStatus extends SellerCommissionBalance {
  state: CommissionState
  exempt: boolean
  suspended: boolean
  suspended_mode: 'auto' | 'manual' | null
  is_overdue: boolean
  is_pending: boolean
  days_overdue: number
  invoice_period: string | null
  invoice_amount: number | null
  due_at: string | null
  suspend_at: string | null
  overdue_since: string | null
}

export async function getSellerCommissionStatus(
  sellerId: string,
  now: Date = new Date()
): Promise<SellerCommissionStatus> {
  const admin = createAdminClient()

  const [{ data: seller }, { data: stores }, balance] = await Promise.all([
    admin
      .from('seller_profiles')
      .select(
        'commission_invoice_period, commission_invoice_amount, commission_due_at, commission_overdue_since'
      )
      .eq('id', sellerId)
      .single(),
    admin
      .from('stores')
      .select('commission_exempt, commission_suspended_at, commission_suspended_mode')
      .eq('seller_id', sellerId),
    getSellerCommissionBalance(sellerId, now),
  ])

  const list = stores ?? []
  const exempt = list.length > 0 && list.every((s: any) => s.commission_exempt)
  const suspendedStore: any = list.find((s: any) => s.commission_suspended_at)
  const dueAt = seller?.commission_due_at ? new Date(seller.commission_due_at) : null
  const hasInvoice = balance.due_now > 0 && Boolean(dueAt)
  const isOverdue = hasInvoice && dueAt!.getTime() < now.getTime()

  let state: CommissionState = 'clear'
  if (suspendedStore) state = 'suspended'
  else if (isOverdue) state = 'overdue'
  else if (hasInvoice) state = 'invoiced'
  else if (exempt && balance.balance_due <= 0) state = 'exempt'

  return {
    ...balance,
    state,
    exempt,
    suspended: Boolean(suspendedStore),
    suspended_mode: suspendedStore?.commission_suspended_mode ?? null,
    is_overdue: isOverdue,
    is_pending: balance.pending_count > 0,
    days_overdue: isOverdue ? Math.max(1, daysBetween(dueAt!, now)) : 0,
    invoice_period: hasInvoice ? seller?.commission_invoice_period ?? null : null,
    invoice_amount: hasInvoice ? balance.due_now : null,
    due_at: hasInvoice ? dueAt!.toISOString() : null,
    suspend_at: hasInvoice
      ? addDays(dueAt!, COMMISSION_RULES.suspendAfterDueDays).toISOString()
      : null,
    overdue_since: isOverdue ? dueAt!.toISOString() : null,
  }
}
