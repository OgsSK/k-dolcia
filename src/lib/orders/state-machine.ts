export type OrderStatus =
  | 'pending_confirmation'
  | 'awaiting_payment'
  | 'accepted'
  | 'preparing'
  | 'ready_for_pickup'
  | 'awaiting_delivery'
  | 'in_delivery'
  | 'delivered'
  | 'completed'
  | 'refused'
  | 'cancelled'
  | 'refund_in_progress'
  | 'refunded'

export type DeliveryMode =
  | 'click_and_collect'
  | 'seller_delivery'
  | 'partner_delivery'

/**
 * Calcule le prochain statut logique à partir du statut actuel + mode.
 * Retourne null si l'état est terminal ou géré à part (pending_confirmation, awaiting_payment).
 */
export function getNextStatus(
  current: OrderStatus,
  deliveryMode: DeliveryMode
): OrderStatus | null {
  switch (current) {
    case 'accepted':
      return 'preparing'
    case 'preparing':
      return deliveryMode === 'click_and_collect'
        ? 'ready_for_pickup'
        : 'awaiting_delivery'
    case 'ready_for_pickup':
      return 'completed'
    case 'awaiting_delivery':
      return 'in_delivery'
    case 'in_delivery':
      return 'completed'
    case 'delivered':
      // legacy : si une commande est encore en delivered, on la clôture
      return 'completed'
    default:
      return null
  }
}

/** Label du bouton "prochaine étape" à afficher au vendeur */
export function getNextActionLabel(
  current: OrderStatus,
  deliveryMode: DeliveryMode
): string | null {
  switch (current) {
    case 'accepted':
      return 'Démarrer la préparation'
    case 'preparing':
      return deliveryMode === 'click_and_collect'
        ? 'Marquer prête (retrait)'
        : 'Marquer prête à livrer'
    case 'ready_for_pickup':
      return 'Client a récupéré la commande'
    case 'awaiting_delivery':
      return 'Démarrer la livraison'
    case 'in_delivery':
      return 'Marquer livrée'
    case 'delivered':
      return 'Clôturer la commande'
    default:
      return null
  }
}

/** Message envoyé au client lors du passage à un nouvel état */
export function getClientNotification(
  toStatus: OrderStatus,
  orderNumber: string
): string | null {
  const map: Partial<Record<OrderStatus, string>> = {
    accepted: `Votre commande ${orderNumber} a été acceptée par la boutique.`,
    preparing: `Votre commande ${orderNumber} est en préparation.`,
    ready_for_pickup: `Votre commande ${orderNumber} est prête à être récupérée en boutique.`,
    awaiting_delivery: `Votre commande ${orderNumber} est prête, en attente du livreur.`,
    in_delivery: `Votre commande ${orderNumber} est en cours de livraison.`,
    completed: `Votre commande ${orderNumber} a été livrée. Bon appétit !`,
  }
  return map[toStatus] ?? null
}

/** Statuts qui permettent encore au client d'annuler */
export const CLIENT_CANCELLABLE_STATUSES: OrderStatus[] = [
  'pending_confirmation',
  'awaiting_payment',
  'accepted',
]

/** Statuts à partir desquels une demande de remboursement est possible */
export const REFUND_ELIGIBLE_STATUSES: OrderStatus[] = [
  'completed',
  'delivered',
  'refused',
  'cancelled',
]