// Règles du modèle économique (facturation mensuelle des commissions)

export const COMMISSION_PAYMENT = {
  provider: 'Orange Money',
  number: '+223 94 61 41 47',
  holder: "K'Dolcia",
}

export const COMMISSION_RULES = {
  // Facture émise le 1er du mois pour les commandes livrées le mois précédent
  paymentDays: 7, // à payer avant le 8
  preReminderDays: 2, // rappel 2 jours avant l'échéance
  reminderIntervalDays: 3, // rappels en retard tous les 3 jours
  suspendAfterDueDays: 7, // boutique masquée 7 jours après l'échéance (le 15)
}

// Statuts de commande non finalisés : la commission peut encore être recalculée
export const OPEN_ORDER_STATUSES = [
  'awaiting_payment',
  'pending_confirmation',
  'accepted',
  'preparing',
  'ready_for_pickup',
  'awaiting_delivery',
  'in_delivery',
] as const

const DAY = 24 * 60 * 60 * 1000

export function addDays(d: Date, days: number) {
  return new Date(d.getTime() + days * DAY)
}

export function daysBetween(from: Date, to: Date) {
  return Math.floor((to.getTime() - from.getTime()) / DAY)
}

// Mali = UTC toute l'année
export function monthStart(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))
}

export function nextMonthStart(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))
}

export function periodKey(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export function periodLabel(key: string) {
  const [y, m] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function previousPeriodKey(now: Date) {
  return periodKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)))
}

export function formatDay(d: Date | string) {
  const date = new Date(d)
  const month = date.toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' })
  const day = date.getUTCDate()
  return `${day === 1 ? '1er' : day} ${month}`
}

export function fcfa(n: number) {
  return `${Math.round(n).toLocaleString('fr-FR')} FCFA`
}
