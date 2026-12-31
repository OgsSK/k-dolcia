export const PROMOTION_TYPE_LABELS: Record<string, string> = {
  percentage: 'Pourcentage (%)',
  fixed_amount: 'Montant fixe (FCFA)',
  free_delivery: 'Livraison gratuite',
}

export const PROMOTION_SCOPE_LABELS: Record<string, string> = {
  all: 'Toute la commande',
  products: 'Produits spécifiques',
  categories: 'Catégories spécifiques',
  delivery: 'Livraison',
}

export type PromotionType = 'percentage' | 'fixed_amount' | 'free_delivery'
export type PromotionScope = 'all' | 'products' | 'categories' | 'delivery'

export interface Promotion {
  id: string
  seller_id: string | null
  store_id: string | null
  code: string | null
  name: string
  description: string | null
  type: PromotionType
  value: number
  min_order_amount: number | null
  max_discount_amount: number | null
  scope: PromotionScope
  scope_ids: string[]
  starts_at: string
  ends_at: string
  max_uses: number | null
  max_uses_per_user: number
  current_uses: number
  is_active: boolean
  created_by: string
  created_at: string
  updated_at: string
}

export interface PromotionCalculation {
  valid: boolean
  reason?: string
  promotion_id?: string
  code?: string
  name?: string
  discount_amount: number
  free_delivery?: boolean
}