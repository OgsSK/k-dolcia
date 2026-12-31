'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { X, RotateCcw } from 'lucide-react'

const LABELS: Record<string, string> = {
  availability: 'Disponibilité',
  mode: 'Récupération',
  sort: 'Tri',
}

const VALUE_LABELS: Record<string, Record<string, string>> = {
  availability: {
    available: 'Disponible',
    on_reservation: 'Sur réservation',
  },
  mode: {
    pickup: 'Retrait',
    delivery: 'Livraison',
  },
  sort: {
    newest: 'Plus récents',
    price_asc: 'Prix ↑',
    price_desc: 'Prix ↓',
  },
}

export function ActiveFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const minPrice = searchParams.get('min_price')
  const maxPrice = searchParams.get('max_price')
  const availability = searchParams.get('availability')
  const mode = searchParams.get('mode')
  const sort = searchParams.get('sort')

  const chips: { key: string; label: string; onRemove: () => void }[] = []

  function removeParam(key: string) {
    const params = new URLSearchParams(searchParams.toString())
    params.delete(key)
    const qs = params.toString()
    router.push(qs ? `/recherche?${qs}` : '/recherche')
  }

  if (minPrice || maxPrice) {
    const label =
      minPrice && maxPrice
        ? `${Number(minPrice).toLocaleString('fr-FR')} – ${Number(maxPrice).toLocaleString('fr-FR')} F`
        : minPrice
        ? `≥ ${Number(minPrice).toLocaleString('fr-FR')} F`
        : `≤ ${Number(maxPrice).toLocaleString('fr-FR')} F`

    chips.push({
      key: 'price',
      label,
      onRemove: () => {
        const params = new URLSearchParams(searchParams.toString())
        params.delete('min_price')
        params.delete('max_price')
        const qs = params.toString()
        router.push(qs ? `/recherche?${qs}` : '/recherche')
      },
    })
  }

  if (availability && availability !== 'all') {
    chips.push({
      key: 'availability',
      label: VALUE_LABELS.availability[availability] ?? availability,
      onRemove: () => removeParam('availability'),
    })
  }

  if (mode && mode !== 'all') {
    chips.push({
      key: 'mode',
      label: VALUE_LABELS.mode[mode] ?? mode,
      onRemove: () => removeParam('mode'),
    })
  }

  if (sort && sort !== 'relevant') {
    chips.push({
      key: 'sort',
      label: VALUE_LABELS.sort[sort] ?? sort,
      onRemove: () => removeParam('sort'),
    })
  }

  if (chips.length === 0) return null

  function clearAll() {
    const q = searchParams.get('q')
    router.push(q ? `/recherche?q=${encodeURIComponent(q)}` : '/recherche')
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          className="inline-flex items-center gap-1.5 rounded-full bg-berry-50 border border-berry-200 px-3 py-1.5 text-xs font-medium text-berry-700 hover:bg-berry-100 transition-colors"
        >
          {chip.label}
          <X className="h-3 w-3" />
        </button>
      ))}
      {chips.length > 1 && (
        <button
          type="button"
          onClick={clearAll}
          className="inline-flex items-center gap-1 text-xs font-medium text-ink-500 hover:text-berry-600 transition-colors px-2"
        >
          <RotateCcw className="h-3 w-3" />
          Tout effacer
        </button>
      )}
    </div>
  )
}