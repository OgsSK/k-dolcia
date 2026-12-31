'use client'

import { useEffect, useOptimistic, useState, useTransition } from 'react'
import { PUSH_CATEGORIES, type PushCategory } from '@/lib/push-categories'
import {
  getPushPreferencesAction,
  setPushPreferenceAction,
  type PushPrefs,
} from '@/actions/notification-preferences'

function Toggle({ on, onChange, label, id }: { on: boolean; onChange: () => void; label: string; id: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      data-testid={`push-pref-toggle-${id}`}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? 'bg-berry-600' : 'bg-cream-300'}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`}
      />
    </button>
  )
}

// Choix des notifications push reçues, par catégorie
export function PushPreferences() {
  const [prefs, setPrefs] = useState<PushPrefs | null>(null)
  const [optimistic, setOptimistic] = useOptimistic(prefs)
  const [, startTransition] = useTransition()

  useEffect(() => {
    getPushPreferencesAction().then(setPrefs)
  }, [])

  if (!optimistic) return null

  const flip = (key: PushCategory) => {
    const value = !optimistic[key]
    startTransition(async () => {
      setOptimistic({ ...optimistic, [key]: value })
      const res = await setPushPreferenceAction(key, value)
      if ('success' in res) setPrefs((p) => (p ? { ...p, [key]: value } : p))
    })
  }

  return (
    <section className="rounded-xl border border-cream-300 bg-white p-4" data-testid="push-preferences">
      <p className="text-sm font-medium text-ink-900">Je veux recevoir en push</p>
      <p className="text-xs text-ink-500 mt-0.5">
        Les alertes de compte et de sécurité restent toujours envoyées.
      </p>
      <ul className="mt-3 divide-y divide-cream-200">
        {PUSH_CATEGORIES.map((c) => (
          <li key={c.key} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm text-ink-900">{c.label}</p>
              <p className="text-xs text-ink-500">{c.hint}</p>
            </div>
            <Toggle id={c.key} label={c.label} on={optimistic[c.key]} onChange={() => flip(c.key)} />
          </li>
        ))}
      </ul>
    </section>
  )
}
