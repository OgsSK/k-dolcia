// src/lib/promotions/auto.ts
import 'server-only'
import { createPublicClient } from '@/lib/supabase/public'
import { applyPromoToPrice } from './apply'

export interface AutoPromo {
  id: string
  name: string
  description: string | null
  type: 'percentage' | 'fixed_amount' | 'free_delivery'
  value: number
  scope: 'all' | 'products'
  scope_ids: string[]
  max_discount_amount: number | null
  starts_at: string
  ends_at: string
}

/**
 * Promos auto actives pour UNE boutique donnée.
 * Utilisée par panier, checkout, fiche produit, boutique.
 */
export async function getActiveAutoPromos(
  storeId: string
): Promise<AutoPromo[]> {
  const supabase = createPublicClient()
  const now = new Date().toISOString()
  const { data, error } = await supabase
    .from('promotions')
    .select(
      'id, name, description, type, value, scope, scope_ids, max_discount_amount, starts_at, ends_at'
    )
    .is('code', null)
    .eq('is_active', true)
    .eq('store_id', storeId)
    .lte('starts_at', now)
    .gte('ends_at', now)

  if (error) {
    console.error('[auto-promo] fetch failed:', error)
    return []
  }
  return ((data ?? []) as any[]).map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    type: p.type,
    value: Number(p.value),
    scope: p.scope,
    scope_ids: p.scope_ids ?? [],
    max_discount_amount:
      p.max_discount_amount != null ? Number(p.max_discount_amount) : null,
    starts_at: p.starts_at,
    ends_at: p.ends_at,
  }))
}

/**
 * Toutes les promos auto actives, groupées par store_id.
 * Utilisée par les pages multi-boutiques (catégories, recherche, home).
 */
export async function getAllActiveAutoPromos(): Promise<
  Map<string, AutoPromo[]>
> {
  const supabase = createPublicClient()
  const now = new Date().toISOString()
  const { data, error } = await supabase
    .from('promotions')
    .select(
      'id, name, description, type, value, scope, scope_ids, max_discount_amount, store_id, starts_at, ends_at'
    )
    .is('code', null)
    .eq('is_active', true)
    .not('store_id', 'is', null)
    .lte('starts_at', now)
    .gte('ends_at', now)

  if (error || !data) {
    if (error) console.error('[auto-promo] fetch all failed:', error)
    return new Map()
  }

  const map = new Map<string, AutoPromo[]>()
  for (const p of data as any[]) {
    if (!p.store_id) continue
    const arr = map.get(p.store_id) ?? []
    arr.push({
      id: p.id,
      name: p.name,
      description: p.description,
      type: p.type,
      value: Number(p.value),
      scope: p.scope,
      scope_ids: p.scope_ids ?? [],
      max_discount_amount:
        p.max_discount_amount != null ? Number(p.max_discount_amount) : null,
      starts_at: p.starts_at,
      ends_at: p.ends_at,
    })
    map.set(p.store_id, arr)
  }
  return map
}

export interface EffectivePrice {
  original: number
  final: number
  discount: number
  applied_promo: {
    id: string
    name: string
    label: string
    type: AutoPromo['type']
    value: number
    max_discount_amount: number | null
  } | null
}

/**
 * Calcule le prix effectif d'un produit selon les promos auto actives.
 * - Appliqué sur le prix passé (base_price sur cartes, ou prix catalogue avec options sur fiche/panier).
 * - Si plusieurs promos matchent → la plus avantageuse gagne.
 * - `free_delivery` ignoré ici (s'applique aux frais, pas au prix produit).
 */
export function computeEffectivePrice(
  productId: string,
  price: number,
  promos: AutoPromo[]
): EffectivePrice {
  const safePrice = Math.max(0, Number(price) || 0)

  const matching = promos.filter((p) => {
    if (p.type === 'free_delivery') return false
    if (p.scope === 'all') return true
    if (p.scope === 'products') return p.scope_ids.includes(productId)
    return false
  })

  let bestDiscount = 0
  let bestPromo: AutoPromo | null = null

  for (const promo of matching) {
    const { discount } = applyPromoToPrice(safePrice, promo)
    if (discount > bestDiscount) {
      bestDiscount = discount
      bestPromo = promo
    }
  }

  const final = Math.max(0, safePrice - bestDiscount)
  let label = ''
  if (bestPromo) {
    if (bestPromo.type === 'percentage') label = `-${bestPromo.value}%`
    else if (bestPromo.type === 'fixed_amount')
      label = `-${Math.floor(bestPromo.value).toLocaleString('fr-FR')} F`
  }

  return {
    original: safePrice,
    final,
    discount: bestDiscount,
    applied_promo: bestPromo
      ? {
          id: bestPromo.id,
          name: bestPromo.name,
          label,
          type: bestPromo.type,
          value: bestPromo.value,
          max_discount_amount: bestPromo.max_discount_amount,
        }
      : null,
  }
}

export interface CartLineInput {
  productId: string
  basePrice: number
  unitPriceWithOptions: number
  quantity: number
}

export interface CartAutoTotals {
  subtotalOriginal: number
  subtotalFinal: number
  totalDiscount: number
  lines: Array<{
    productId: string
    unitPriceOriginal: number
    unitPriceFinal: number
    lineTotalOriginal: number
    lineTotalFinal: number
    lineDiscount: number
    applied_promo: EffectivePrice['applied_promo']
  }>
  promos_summary: Array<{
    promoId: string
    name: string
    label: string
    total_discount: number
  }>
}

export function computeCartAutoDiscounts(
  lines: CartLineInput[],
  promos: AutoPromo[]
): CartAutoTotals {
  const computed = lines.map((l) => {
    const catalogueUnitPrice = Math.max(
      0,
      Number(l.unitPriceWithOptions || l.basePrice) || 0
    )
    const eff = computeEffectivePrice(l.productId, catalogueUnitPrice, promos)
    const unitFinal = eff.final
    const lineOriginal = catalogueUnitPrice * l.quantity
    const lineFinal = unitFinal * l.quantity

    return {
      productId: l.productId,
      unitPriceOriginal: catalogueUnitPrice,
      unitPriceFinal: unitFinal,
      lineTotalOriginal: lineOriginal,
      lineTotalFinal: lineFinal,
      lineDiscount: lineOriginal - lineFinal,
      applied_promo: eff.applied_promo,
    }
  })

  const subtotalOriginal = computed.reduce((s, c) => s + c.lineTotalOriginal, 0)
  const subtotalFinal = computed.reduce((s, c) => s + c.lineTotalFinal, 0)
  const totalDiscount = subtotalOriginal - subtotalFinal

  const summaryMap = new Map<
    string,
    { promoId: string; name: string; label: string; total_discount: number }
  >()
  for (const c of computed) {
    if (!c.applied_promo) continue
    const existing = summaryMap.get(c.applied_promo.id)
    if (existing) existing.total_discount += c.lineDiscount
    else
      summaryMap.set(c.applied_promo.id, {
        promoId: c.applied_promo.id,
        name: c.applied_promo.name,
        label: c.applied_promo.label,
        total_discount: c.lineDiscount,
      })
  }

  return {
    subtotalOriginal,
    subtotalFinal,
    totalDiscount,
    lines: computed,
    promos_summary: Array.from(summaryMap.values()),
  }
}