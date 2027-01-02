// src/lib/promotions/filters.ts
// Utilitaires purs, client-safe. NE PAS importer '@/lib/promotions/auto'.

export interface PromoBadge {
  final_price: number
  discount_label: string
}

export interface PromoFilterable {
  base_price: number
  promo?: PromoBadge | null
  created_at?: string | null
}

export type ProductSortKey =
  | 'relevance'
  | 'discount'
  | 'price_asc'
  | 'price_desc'
  | 'newest'

export const SORT_LABELS: Record<ProductSortKey, string> = {
  relevance: 'Pertinence',
  discount: 'Plus fortes remises',
  price_asc: 'Prix croissant',
  price_desc: 'Prix décroissant',
  newest: 'Nouveautés',
}

export function hasActivePromo(p: PromoFilterable): boolean {
  if (!p.promo) return false
  const base = Number(p.base_price)
  const final = Number(p.promo.final_price)
  return Number.isFinite(base) && Number.isFinite(final) && final < base
}

export function getDiscountPct(p: PromoFilterable): number {
  if (!p.promo) return 0
  const base = Number(p.base_price)
  const final = Number(p.promo.final_price)
  if (!Number.isFinite(base) || !Number.isFinite(final) || base <= 0) return 0
  if (final >= base) return 0
  return ((base - final) / base) * 100
}

export function getEffectivePrice(p: PromoFilterable): number {
  const base = Number(p.base_price) || 0
  if (p.promo) {
    const final = Number(p.promo.final_price)
    if (Number.isFinite(final) && final < base) return final
  }
  return base
}

export function sortProducts<T extends PromoFilterable>(
  items: T[],
  sort: ProductSortKey
): T[] {
  const arr = [...items]
  switch (sort) {
    case 'discount':
      return arr.sort((a, b) => {
        const d = getDiscountPct(b) - getDiscountPct(a)
        if (d !== 0) return d
        return (b.created_at ?? '').localeCompare(a.created_at ?? '')
      })
    case 'price_asc':
      return arr.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b))
    case 'price_desc':
      return arr.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a))
    case 'newest':
      return arr.sort((a, b) =>
        (b.created_at ?? '').localeCompare(a.created_at ?? '')
      )
    case 'relevance':
    default:
      return arr
  }
}

export function filterByPromo<T extends PromoFilterable>(
  items: T[],
  promoOnly: boolean
): T[] {
  return promoOnly ? items.filter(hasActivePromo) : items
}

export function countPromos(items: PromoFilterable[]): number {
  let n = 0
  for (const it of items) if (hasActivePromo(it)) n++
  return n
}