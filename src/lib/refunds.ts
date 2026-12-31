// src/lib/refunds.ts
// ⚠️ Ce fichier n'a PAS de 'use server'

export const REFUND_CATEGORY_LABELS: Record<string, string> = {
  order_not_delivered: 'Commande non livrée',
  missing_item: 'Produit manquant',
  damaged_product: 'Produit endommagé',
  wrong_product: 'Erreur de produit',
  quality: 'Qualité insuffisante',
  late: 'Retard important',
  other: 'Autre',
}

export type RefundCategory = keyof typeof REFUND_CATEGORY_LABELS

export const REFUND_STATUS_LABELS: Record<string, string> = {
  pending: "En attente de la boutique",
  info_requested: "En attente d'informations",
  info_provided: "Informations fournies",
  approved: 'Remboursement approuvé',
  processing: 'En cours de traitement',
  completed: 'Remboursement effectué',
  rejected: 'Refusée',
  escalated: 'Escaladée au support',
}

export const REFUND_STATUS_VARIANTS: Record<
  string,
  'warning' | 'info' | 'success' | 'danger' | 'default'
> = {
  pending: 'warning',
  info_requested: 'info',
  info_provided: 'warning',
  approved: 'info',
  processing: 'info',
  completed: 'success',
  rejected: 'danger',
  escalated: 'danger',
}

export type RefundStatus =
  | 'pending'
  | 'info_requested'
  | 'info_provided'
  | 'approved'
  | 'processing'
  | 'completed'
  | 'rejected'
  | 'escalated'

export type RefundType = 'total' | 'partial'

export type AuthorRole = 'client' | 'seller' | 'admin'

/** Statuts qui permettent encore à la boutique d'agir */
export const SELLER_ACTIONABLE_STATUSES: RefundStatus[] = [
  'pending',
  'info_provided',
]

/** Statuts qui permettent au client d'escalader */
export const CLIENT_ESCALATABLE_STATUSES: RefundStatus[] = [
  'rejected',
]

/** Statuts qui permettent au client de confirmer/contester la réception */
export const CLIENT_COMPLETION_CHECK_STATUSES: RefundStatus[] = [
  'completed',
]