import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { OPEN_ORDER_STATUSES } from './config'

export interface CommissionRate {
  rate: number
  isPromo: boolean
}

// Taux par défaut de la plateforme (réglé dans Admin > Paramètres)
export async function getDefaultCommissionRate(): Promise<number> {
  const admin = createAdminClient()
  const { data: ps } = await admin
    .from('platform_settings')
    .select('value')
    .eq('key', 'default_commission_rate')
    .maybeSingle()
  const r = Number((ps?.value as { rate?: unknown } | null)?.rate)
  return Number.isFinite(r) ? r : 10
}

// Priorité : boutique gratuite > taux de la boutique > offre vendeur datée > taux par défaut
export async function getCommissionRate(
  sellerId: string,
  storeExempt: boolean,
  storeRate: number | null = null
): Promise<CommissionRate> {
  if (storeExempt) return { rate: 0, isPromo: true }
  if (storeRate !== null && storeRate !== undefined) {
    return { rate: Number(storeRate), isPromo: false }
  }

  const admin = createAdminClient()
  const { data: settings } = await admin
    .from('commission_settings')
    .select('rate, is_promotional, starts_at, ends_at')
    .eq('is_active', true)
    .eq('seller_id', sellerId)

  const now = new Date()
  const sellerSpecific = (settings ?? []).find((s: any) => {
    if (s.starts_at && new Date(s.starts_at) > now) return false
    if (s.ends_at && new Date(s.ends_at) < now) return false
    return true
  })
  if (sellerSpecific) {
    return { rate: Number(sellerSpecific.rate), isPromo: !!sellerSpecific.is_promotional }
  }

  return { rate: await getDefaultCommissionRate(), isPromo: false }
}

export function computeCommission(base: number, rate: number) {
  const amount = Math.round(Math.max(0, base) * (rate / 100))
  return { amount, sellerNet: base - amount }
}

// Recalcule la commission des commandes pas encore livrées d'une boutique
export async function recomputeOpenOrdersCommission(storeId: string) {
  const admin = createAdminClient()
  const { data: store } = await admin
    .from('stores')
    .select('seller_id, commission_exempt, commission_rate')
    .eq('id', storeId)
    .single()
  if (!store) return 0

  const rate = await getCommissionRate(
    store.seller_id,
    store.commission_exempt,
    store.commission_rate
  )

  const { data: orders } = await admin
    .from('orders')
    .select('id, subtotal, discount_amount')
    .eq('store_id', storeId)
    .in('status', [...OPEN_ORDER_STATUSES])

  for (const o of orders ?? []) {
    const base = Number(o.subtotal ?? 0) - Number(o.discount_amount ?? 0)
    const { amount, sellerNet } = computeCommission(base, rate.rate)
    await admin
      .from('orders')
      .update({
        commission_rate: rate.rate,
        commission_amount: amount,
        seller_net_amount: sellerNet,
      })
      .eq('id', o.id)
    await admin
      .from('commissions')
      .update({
        commission_rate: rate.rate,
        commission_amount: amount,
        is_promotional: rate.isPromo,
      })
      .eq('order_id', o.id)
  }
  return orders?.length ?? 0
}

export async function recomputeAllOpenOrdersCommission() {
  const admin = createAdminClient()
  const { data: stores } = await admin.from('stores').select('id')
  let n = 0
  for (const s of stores ?? []) n += await recomputeOpenOrdersCommission(s.id)
  return n
}
