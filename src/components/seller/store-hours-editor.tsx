'use client'

import { Button } from '@/components/ui/button'
import {
  DAY_LABELS,
  DAY_ORDER,
  DEFAULT_DAY,
  type BusinessHours,
  type DayKey,
} from '@/lib/stores/hours'

interface Props {
  value: BusinessHours
  onChange: (next: BusinessHours) => void
}

export function StoreHoursEditor({ value, onChange }: Props) {
  function updateDay(day: DayKey, patch: Partial<BusinessHours[DayKey]>) {
    const current = value[day] ?? DEFAULT_DAY
    onChange({
      ...value,
      [day]: { ...current, ...patch },
    })
  }

  function copyMondayToAll() {
    const mon = value.mon ?? DEFAULT_DAY
    const next: BusinessHours = {}
    for (const d of DAY_ORDER) next[d] = { ...mon }
    onChange(next)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-500">
          Définissez vos horaires d&apos;ouverture (heure de Bamako).
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={copyMondayToAll}
        >
          Appliquer lundi à tous
        </Button>
      </div>

      <div className="space-y-2">
        {DAY_ORDER.map((day) => {
          const sched = value[day] ?? DEFAULT_DAY
          return (
            <div
              key={day}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-cream-300 bg-white px-3 py-2"
            >
              <span className="w-24 text-sm font-medium text-ink-900">
                {DAY_LABELS[day]}
              </span>

              <label className="inline-flex items-center gap-2 text-sm text-ink-600">
                <input
                  type="checkbox"
                  checked={sched.closed}
                  onChange={(e) =>
                    updateDay(day, { closed: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-ink-300 text-berry-600"
                />
                Fermé
              </label>

              {!sched.closed && (
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={sched.open}
                    onChange={(e) => updateDay(day, { open: e.target.value })}
                    className="h-9 rounded-md border border-cream-300 bg-white px-2 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-berry-500"
                  />
                  <span className="text-ink-400">–</span>
                  <input
                    type="time"
                    value={sched.close}
                    onChange={(e) => updateDay(day, { close: e.target.value })}
                    className="h-9 rounded-md border border-cream-300 bg-white px-2 text-sm text-ink-900 focus:outline-none focus:ring-2 focus:ring-berry-500"
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}