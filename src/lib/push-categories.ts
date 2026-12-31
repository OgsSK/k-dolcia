// Catégories de notifications push que chaque utilisateur peut couper

export const PUSH_CATEGORIES = [
  { key: 'push_orders', label: 'Commandes', hint: 'Nouvelles commandes, confirmations, changements de statut' },
  { key: 'push_delivery', label: 'Livraisons', hint: 'Livreur assigné, en route, code de livraison' },
  { key: 'push_payments', label: 'Paiements', hint: 'Paiements, remboursements, commission' },
  { key: 'push_reminders', label: 'Rappels', hint: 'Commandes en attente, échéances, relances' },
  { key: 'push_promos', label: 'Promos et nouveautés', hint: 'Offres et nouveautés K’Dolcia' },
] as const

export type PushCategory = (typeof PUSH_CATEGORIES)[number]['key']

// null = notification de compte/sécurité, toujours envoyée
export function categoryForType(type: string): PushCategory | null {
  const t = type.toLowerCase()
  if (t.includes('reminder') || t.includes('overdue') || t.includes('expir')) return 'push_reminders'
  if (t.includes('promo') || t.includes('marketing') || t.includes('announcement')) return 'push_promos'
  if (t.includes('deliver') || t.includes('driver') || t.includes('assign') || t.includes('otp') || t.includes('pickup')) return 'push_delivery'
  if (t.includes('payment') || t.includes('refund') || t.includes('commission') || t.includes('payout')) return 'push_payments'
  if (t.startsWith('order') || t.includes('review') || t.includes('dispute')) return 'push_orders'
  return null
}

// Types qui méritent une alerte forte (vibration longue, reste affichée)
export function isUrgentType(type: string) {
  return type === 'order_created' || type === 'order_pending_reminder' || type === 'order_assigned'
}
