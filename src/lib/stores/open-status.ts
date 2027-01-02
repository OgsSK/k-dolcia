// src/lib/stores/open-status.ts

import {
  computeStoreStatus,
  type BusinessHours,
  type DayKey,
} from './hours'

export interface BusinessHoursEntry {
  day_of_week: number
  open_time: string | null
  close_time: string | null
  is_closed: boolean
}

export interface StoreOpenState {
  isOpenNow: boolean
  isManuallyClosed: boolean
  label: string
  nextOpenLabel: string | null
}

const DAY_KEYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

export function getStoreOpenState(
  store: {
    is_open: boolean
    business_hours: BusinessHoursEntry[] | BusinessHours | null
  },
  now: Date = new Date()
): StoreOpenState {
  if (!store.is_open) {
    return {
      isOpenNow: false,
      isManuallyClosed: true,
      label: 'Fermé',
      nextOpenLabel: null,
    }
  }

  let hoursObj: BusinessHours | null = null

  if (Array.isArray(store.business_hours)) {
    hoursObj = {}
    for (const entry of store.business_hours) {
      const idx =
        entry.day_of_week >= 1 && entry.day_of_week <= 7
          ? entry.day_of_week - 1
          : entry.day_of_week
      const key = DAY_KEYS[idx]
      if (!key) continue
      if (entry.is_closed || !entry.open_time || !entry.close_time) {
        hoursObj[key] = { closed: true, open: '00:00', close: '00:00' }
      } else {
        hoursObj[key] = {
          closed: false,
          open: entry.open_time.slice(0, 5),
          close: entry.close_time.slice(0, 5),
        }
      }
    }
  } else if (store.business_hours) {
    hoursObj = store.business_hours
  }

  const status = computeStoreStatus(
    { is_open: store.is_open, business_hours: hoursObj },
    now
  )

  return {
    isOpenNow: status.isOpen,
    isManuallyClosed: false,
    label: status.isOpen ? 'Ouvert' : 'Fermé',
    nextOpenLabel: status.isOpen ? null : status.detail,
  }
}