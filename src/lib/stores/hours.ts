// src/lib/stores/hours.ts

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface DaySchedule {
  closed: boolean
  open: string // "08:00"
  close: string // "20:00"
}

export type BusinessHours = Partial<Record<DayKey, DaySchedule>>

export const DAY_ORDER: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

export const DAY_LABELS: Record<DayKey, string> = {
  mon: 'Lundi',
  tue: 'Mardi',
  wed: 'Mercredi',
  thu: 'Jeudi',
  fri: 'Vendredi',
  sat: 'Samedi',
  sun: 'Dimanche',
}

export const DEFAULT_DAY: DaySchedule = {
  closed: false,
  open: '08:00',
  close: '20:00',
}

/** Retourne le jour + minutes actuelles dans le fuseau Bamako (UTC+0) */
function getBamakoNow(date = new Date()): { day: DayKey; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Bamako',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date)

  const weekdayMap: Record<string, DayKey> = {
    Mon: 'mon',
    Tue: 'tue',
    Wed: 'wed',
    Thu: 'thu',
    Fri: 'fri',
    Sat: 'sat',
    Sun: 'sun',
  }

  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon'
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0')
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0')

  return {
    day: weekdayMap[weekday] ?? 'mon',
    minutes: hour * 60 + minute,
  }
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export interface StoreOpenStatus {
  isOpen: boolean
  label: string
  detail: string
}

/**
 * Calcule si la boutique est ouverte.
 * Règles :
 * 1. Si is_open === false → fermée manuellement par le vendeur
 * 2. Si business_hours vide → considérée ouverte (si is_open = true)
 * 3. Si open === close (ex: 08:00 - 08:00) → Ouvert 24h/24
 * 4. Sinon on vérifie le jour + créneau actuel (fuseau Bamako)
 */
export function computeStoreStatus(
  store: {
    is_open?: boolean | null
    business_hours?: BusinessHours | null
    status_note?: string | null
  },
  now = new Date()
): StoreOpenStatus {
  if (store.is_open === false) {
    return {
      isOpen: false,
      label: 'Fermé temporairement',
      detail:
        store.status_note ||
        'La boutique ne prend pas de commandes pour le moment.',
    }
  }

  const hours = store.business_hours ?? {}
  const hasAnySchedule = DAY_ORDER.some((d) => hours[d])
  if (!hasAnySchedule) {
    return {
      isOpen: true,
      label: 'Ouvert',
      detail: 'La boutique accepte les commandes.',
    }
  }

  const { day, minutes } = getBamakoNow(now)
  const today = hours[day]

  if (!today || today.closed) {
    const next = findNextOpenDay(hours, day)
    return {
      isOpen: false,
      label: "Fermé aujourd'hui",
      detail: next
        ? `Réouverture ${next.label.toLowerCase()} à ${next.open}`
        : 'Horaires non définis.',
    }
  }

  const openMin = toMinutes(today.open)
  const closeMin = toMinutes(today.close)

  // Cas 08:00 → 08:00 : convention 24h/24
  if (openMin === closeMin) {
    return {
      isOpen: true,
      label: 'Ouvert',
      detail: 'Ouvert 24h/24',
    }
  }

  const inRange =
    closeMin > openMin
      ? minutes >= openMin && minutes < closeMin
      : minutes >= openMin || minutes < closeMin // passage minuit

  if (inRange) {
    return {
      isOpen: true,
      label: 'Ouvert',
      detail: `Ouvert jusqu'à ${today.close}`,
    }
  }

  if (minutes < openMin) {
    return {
      isOpen: false,
      label: 'Fermé',
      detail: `Ouvre aujourd'hui à ${today.open}`,
    }
  }

  const next = findNextOpenDay(hours, day)
  return {
    isOpen: false,
    label: 'Fermé',
    detail: next ? `Ouvre ${next.label.toLowerCase()} à ${next.open}` : 'Fermé',
  }
}

function findNextOpenDay(
  hours: BusinessHours,
  currentDay: DayKey
): { label: string; open: string } | null {
  const startIdx = DAY_ORDER.indexOf(currentDay)
  for (let i = 1; i <= 7; i++) {
    const key = DAY_ORDER[(startIdx + i) % 7]
    const day = hours[key]
    if (day && !day.closed) {
      return { label: DAY_LABELS[key], open: day.open }
    }
  }
  return null
}

export function formatTodayHours(
  hours: BusinessHours | null | undefined
): string {
  if (!hours) return ''
  const { day } = getBamakoNow()
  const today = hours[day]
  if (!today || today.closed) return 'Fermé aujourd’hui'
  return `${today.open} – ${today.close}`
}