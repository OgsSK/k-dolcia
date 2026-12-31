import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'

export interface SellerCommissionBalance {
  revenue: number
  commission_due: number
  commission_refunded: number
  commission_net: number
  commission_paid: number
  balance_due: number
}

export async function getSellerCommissionBalance(
  sellerId: string
): Promise<SellerCommissionBalance> {
  const admin = createAdminClient()

  const { data: stores } = await admin
    .from('stores')
    .select('id')
    .eq('seller_id', sellerId)

  const storeIds = (stores ?? []).map((s: any) => s.id)

  if (storeIds.length === 0) {
    return {
      revenue: 0,
      commission_due: 0,
      commission_refunded: 0,
      commission_net: 0,
      commission_paid: 0,
      balance_due: 0,
    }
  }

  const { data: orders } = await admin
    .from('orders')
    .select('id, subtotal, commission_amount')
    .in('store_id', storeIds)
    .in('status', ['completed', 'delivered'])

  const orderIds = (orders ?? []).map((o: any) => o.id)
  const revenue = (orders ?? []).reduce(
    (s: number, o: any) => s + Number(o.subtotal ?? 0),
    0
  )
  const commissionDue = (orders ?? []).reduce(
    (s: number, o: any) => s + Number(o.commission_amount ?? 0),
    0
  )

  let commissionRefunded = 0
  if (orderIds.length > 0) {
    const { data: refunds } = await admin
      .from('refunds')
      .select('commission_refunded')
      .in('order_id', orderIds)
      .eq('status', 'completed')

    commissionRefunded = (refunds ?? []).reduce(
      (s: number, r: any) => s + Number(r.commission_refunded ?? 0),
      0
    )
  }

  let commissionPaid = 0
  try {
    const { data: payments, error } = await admin
      .from('commission_payments')
      .select('amount')
      .eq('seller_id', sellerId)
      .eq('status', 'confirmed')

    if (!error) {
      commissionPaid = (payments ?? []).reduce(
        (s: number, p: any) => s + Number(p.amount ?? 0),
        0
      )
    }
  } catch {
    // table absente → 0
  }

  const commissionNet = commissionDue - commissionRefunded
  const balanceDue = commissionNet - commissionPaid

  return {
    revenue,
    commission_due: commissionDue,
    commission_refunded: commissionRefunded,
    commission_net: commissionNet,
    commission_paid: commissionPaid,
    balance_due: balanceDue,
  }
}

// ============================================================
// NOUVEAU : statut commission (overdue, pending, cycle)
// ============================================================

export interface SellerCommissionStatus {
  balance_due: number
  is_overdue: boolean
  days_overdue: number
  is_pending: boolean
  cycle_started_at: string | null
  invoice_sent_at: string | null
  overdue_since: string | null
  days_until_invoice: number | null
}

export async function getSellerCommissionStatus(
  sellerId: string
): Promise<SellerCommissionStatus> {
  const admin = createAdminClient()

  const { data: seller } = await admin
    .from('seller_profiles')
    .select(
      'commission_cycle_started_at, commission_invoice_sent_at, commission_overdue_since'
    )
    .eq('id', sellerId)
    .single()

  const balance = await getSellerCommissionBalance(sellerId)

  if (balance.balance_due <= 0) {
    return {
      balance_due: 0,
      is_overdue: false,
      days_overdue: 0,
      is_pending: false,
      cycle_started_at: seller?.commission_cycle_started_at ?? null,
      invoice_sent_at: seller?.commission_invoice_sent_at ?? null,
      overdue_since: seller?.commission_overdue_since ?? null,
      days_until_invoice: null,
    }
  }

  const { count: pendingCount } = await admin
    .from('commission_payments')
    .select('id', { count: 'exact', head: true })
    .eq('seller_id', sellerId)
    .eq('status', 'pending')

  const isPending = (pendingCount ?? 0) > 0
  const isOverdue =
    !isPending && Boolean(seller?.commission_overdue_since)

  let daysOverdue = 0
  if (isOverdue && seller?.commission_overdue_since) {
    daysOverdue = Math.floor(
      (Date.now() - new Date(seller.commission_overdue_since).getTime()) /
        (1000 * 60 * 60 * 24)
    )
  }

  let daysUntilInvoice: number | null = null
  if (
    !seller?.commission_invoice_sent_at &&
    seller?.commission_cycle_started_at
  ) {
    const cycleStart = new Date(seller.commission_cycle_started_at)
    const daysSince = Math.floor(
      (Date.now() - cycleStart.getTime()) / (1000 * 60 * 60 * 24)
    )
    daysUntilInvoice = Math.max(0, 30 - daysSince)
  }

  return {
    balance_due: balance.balance_due,
    is_overdue: isOverdue,
    days_overdue: daysOverdue,
    is_pending: isPending,
    cycle_started_at: seller?.commission_cycle_started_at ?? null,
    invoice_sent_at: seller?.commission_invoice_sent_at ?? null,
    overdue_since: seller?.commission_overdue_since ?? null,
    days_until_invoice: daysUntilInvoice,
  }
}