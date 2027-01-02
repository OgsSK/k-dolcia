// src/lib/promotions/apply.ts

export interface PromoRule {
  id?: string
  name?: string
  type: 'percentage' | 'fixed_amount' | 'free_delivery' | string
  value: number
  max_discount_amount?: number | null
  label?: string | null
  discount_label?: string | null
}

export interface AppliedPrice {
  final: number
  discount: number
}

export function applyPromoToPrice(
  price: number,
  promo?: PromoRule | null
): AppliedPrice {
  const safePrice = Math.max(0, Number(price) || 0)
  if (!promo || safePrice <= 0) {
    return { final: safePrice, discount: 0 }
  }

  if (promo.type === 'free_delivery') {
    return { final: safePrice, discount: 0 }
  }

  const value = Number(promo.value) || 0
  let discount = 0

  if (promo.type === 'percentage') {
    discount = Math.floor((safePrice * value) / 100)
  } else if (promo.type === 'fixed_amount') {
    discount = Math.floor(value)
  } else if (/percent|pourcent/i.test(String(promo.type))) {
    discount = Math.floor((safePrice * value) / 100)
  } else {
    discount = Math.floor(value)
  }

  if (promo.max_discount_amount != null) {
    const cap = Number(promo.max_discount_amount)
    if (Number.isFinite(cap) && cap >= 0) {
      discount = Math.min(discount, Math.floor(cap))
    }
  }

  discount = Math.max(0, Math.min(discount, safePrice))
  return { final: safePrice - discount, discount }
}