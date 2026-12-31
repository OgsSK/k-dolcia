/**
 * Textes utilisateur liés au paiement.
 * Centralisés pour faciliter le passage à un agrégateur plus tard.
 */
export const PAYMENT_COPY = {
  // Labels méthodes
  labels: {
    cash_on_delivery: 'Paiement à la livraison',
    online_transfer: 'Paiement mobile (transfert)',
    orange_money: 'Orange Money',
    moov_money: 'Moov Money',
    wave: 'Wave',
    bank_transfer: 'Virement bancaire',
    cash: 'Espèces',
    other: 'Autre',
  },

  // Descriptions courtes
  descriptions: {
    cash_on_delivery:
      'Vous payez en main propre au moment de la livraison ou du retrait.',
    online_transfer:
      'Vous recevrez les instructions de paiement après acceptation de la commande par la boutique.',
  },

  // Messages checkout
  checkout: {
    choice_title: 'Comment souhaitez-vous payer ?',
    pay_after_acceptance:
      'Le paiement ne sera demandé qu’après acceptation de votre commande par la boutique.',
  },

  // Instructions après acceptation
  instructions: {
    title: 'Instructions de paiement',
    intro:
      'Votre commande a été acceptée. Merci de transférer le montant ci-dessous au numéro marchand de la boutique, puis de coller votre référence de transaction.',
    amount: 'Montant à transférer',
    recipient: 'Numéro marchand',
    reference_hint:
      'Indiquez la référence {orderNumber} dans le motif du transfert.',
    paste_reference: 'Collez ici la référence de votre transaction',
    submit: 'Envoyer la référence',
    submitted: 'Référence enregistrée. En attente de validation par la boutique.',
    pending: 'Votre paiement est en cours de vérification.',
    validated: 'Paiement validé. Votre commande passe en préparation.',
    rejected:
      'Le paiement n’a pas pu être validé. Contactez la boutique ou soumettez une nouvelle référence.',
  },

  // Statuts affichés
  statuses: {
    awaiting_payment: 'En attente de paiement',
    pending: 'En attente de validation',
    succeeded: 'Payé',
    failed: 'Échec',
    refunded: 'Remboursé',
  },
} as const

export type PaymentCopy = typeof PAYMENT_COPY