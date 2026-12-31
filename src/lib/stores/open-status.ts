// src/lib/stores/open-status.ts

export interface BusinessHoursEntry {
  day_of_week: number // 0 = lundi ... 6 = dimanche (ou 1-7 selon ton schéma)
  open_time: string | null // "08:00"
  close_time: string | null // "20:00"
  is_closed: boolean
}

export interface StoreOpenState {
  /** Ouvert maintenant (calculé depuis business_hours + heure Bamako) */
  isOpenNow: boolean
  /** Le vendeur a mis la boutique en pause manuelle */
  isManuallyClosed: boolean
  /** Texte prêt à afficher */
  label: string
  /** Prochaine ouverture si fermé (ex: "lundi à 08:00") */
  nextOpenLabel: string | null
}

/**
 * Calcule l'état "ouvert maintenant" d'une boutique.
 * - `is_open` = interrupteur manuel du vendeur (pause / congés)
 * - `business_hours` = grille horaire hebdomadaire
 * - L'heure de référence est celle de Bamako (Africa/Bamako), pas celle du serveur.
 */
export function getStoreOpenState(
  store: { is_open: boolean; business_hours: BusinessHoursEntry[] | null },
  now: Date = new Date()
): StoreOpenState {
  // 1) Pause manuelle du vendeur → fermé quoi qu'il arrive
  if (!store.is_open) {
    return {
      isOpenNow: false,
      isManuallyClosed: true,
      label: 'Fermé',
      nextOpenLabel: null,
    }
  }

  const hours = store.business_hours
  if (!hours || hours.length === 0) {
    // Pas d'horaires renseignés → on considère ouvert si is_open=true
    return {
      isOpenNow: true,
      isManuallyClosed: false,
      label: 'Ouvert',
      nextOpenLabel: null,
    }
  }

  // 2) Heure actuelle à Bamako
  const bamakoNow = new Date(
    now.toLocaleString('en-US', { timeZone: 'Africa/Bamako' })
  )
  const currentDay = bamakoNow.getDay() === 0 ? 6 : bamakoNow.getDay() - 1 // 0=lundi
  const currentMinutes = bamakoNow.getHours() * 60 + bamakoNow.getMinutes()

  const today = hours.find((h) => h.day_of_week === currentDay)

  if (today && !today.is_closed && today.open_time && today.close_time) {
    const [oh, om] = today.open_time.split(':').map(Number)
    const [ch, cm] = today.close_time.split(':').map(Number)
    const openMin = oh * 60 + om
    const closeMin = ch * 60 + cm

    // Gère les horaires qui passent minuit (ex: 18:00 → 02:00)
    const isOpen =
      closeMin > openMin
        ? currentMinutes >= openMin && currentMinutes < closeMin
        : currentMinutes >= openMin || currentMinutes < closeMin

    if (isOpen) {
      return {
        isOpenNow: true,
        isManuallyClosed: false,
        label: 'Ouvert',
        nextOpenLabel: null,
      }
    }
  }

  // 3) Fermé → calculer la prochaine ouverture
  const nextOpen = findNextOpening(hours, currentDay, currentMinutes)
  return {
    isOpenNow: false,
    isManuallyClosed: false,
    label: 'Fermé',
    nextOpenLabel: nextOpen,
  }
}

function findNextOpening(
  hours: BusinessHoursEntry[],
  currentDay: number,
  currentMinutes: number
): string | null {
  // Cherche le prochain jour (y compris aujourd'hui plus tard)
  for (let offset = 0; offset < 7; offset++) {
    const day = (currentDay + offset) % 7
    const entry = hours.find((h) => h.day_of_week === day)
    if (!entry || entry.is_closed || !entry.open_time) continue

    const [oh, om] = entry.open_time.split(':').map(Number)
    const openMin = oh * 60 + om

    // Si c'est aujourd'hui et que l'ouverture est déjà passée → skip
    if (offset === 0 && openMin <= currentMinutes) continue

    const dayNames = [
      'lundi',
      'mardi',
      'mercredi',
      'jeudi',
      'vendredi',
      'samedi',
      'dimanche',
    ]
    return `${offset === 0 ? "aujourd'hui" : dayNames[day]} à ${entry.open_time}`
  }
  return null
}