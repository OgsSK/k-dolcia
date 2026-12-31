'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useEffect } from 'react'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface SearchFiltersProps {
  onApplied?: () => void
}

const AVAILABILITY_OPTIONS = [
  { value: 'all', label: 'Toutes' },
  { value: 'available', label: 'Disponible' },
  { value: 'on_reservation', label: 'Sur réservation' },
]

const MODE_OPTIONS = [
  { value: 'all', label: 'Tous' },
  { value: 'pickup', label: 'Retrait en boutique' },
  { value: 'delivery', label: 'Livraison' },
]

const SORT_OPTIONS = [
  { value: 'relevant', label: 'Pertinence' },
  { value: 'newest', label: 'Plus récents' },
  { value: 'price_asc', label: 'Prix croissant' },
  { value: 'price_desc', label: 'Prix décroissant' },
]

export function SearchFilters({ onApplied }: SearchFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [minPrice, setMinPrice] = useState(searchParams.get('min_price') ?? '')
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') ?? '')

  // Sync local state if URL changes externally
  useEffect(() => {
    setMinPrice(searchParams.get('min_price') ?? '')
    setMaxPrice(searchParams.get('max_price') ?? '')
  }, [searchParams])

  function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString())
    if (!value || value === 'all') {
      params.delete(key)
    } else {
      params.set(key, value)
    }
    const qs = params.toString()
    router.push(qs ? `/recherche?${qs}` : '/recherche')
    onApplied?.()
  }

  function applyPrice() {
    const params = new URLSearchParams(searchParams.toString())
    if (minPrice) params.set('min_price', minPrice)
    else params.delete('min_price')
    if (maxPrice) params.set('max_price', maxPrice)
    else params.delete('max_price')
    const qs = params.toString()
    router.push(qs ? `/recherche?${qs}` : '/recherche')
    onApplied?.()
  }

  function resetAll() {
    const q = searchParams.get('q')
    router.push(q ? `/recherche?q=${encodeURIComponent(q)}` : '/recherche')
    onApplied?.()
  }

  const currentAvailability = searchParams.get('availability') ?? 'all'
  const currentMode = searchParams.get('mode') ?? 'all'
  const currentSort = searchParams.get('sort') ?? 'relevant'

  const hasActiveFilters =
    !!minPrice ||
    !!maxPrice ||
    currentAvailability !== 'all' ||
    currentMode !== 'all' ||
    currentSort !== 'relevant'

  return (
    <div className="space-y-6">
      {/* Reset header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-ink-500" />
          <h2 className="text-sm font-semibold text-ink-900">Filtres</h2>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAll}
            className="text-xs font-medium text-berry-600 hover:text-berry-700 inline-flex items-center gap-1"
          >
            <RotateCcw className="h-3 w-3" />
            Réinitialiser
          </button>
        )}
      </div>

      {/* Prix */}
      <div>
        <Label className="text-xs uppercase tracking-wider text-ink-400 mb-2 block">
          Prix (FCFA)
        </Label>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            inputMode="numeric"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            onBlur={applyPrice}
            className="h-9"
          />
          <span className="text-ink-400 text-sm shrink-0">–</span>
          <Input
            type="number"
            inputMode="numeric"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            onBlur={applyPrice}
            className="h-9"
          />
        </div>
      </div>

      {/* Disponibilité */}
      <div>
        <Label className="text-xs uppercase tracking-wider text-ink-400 mb-2 block">
          Disponibilité
        </Label>
        <div className="space-y-1.5">
          {AVAILABILITY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => updateParam('availability', opt.value)}
              className={cn(
                'w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors',
                currentAvailability === opt.value
                  ? 'bg-berry-50 text-berry-700'
                  : 'text-ink-700 hover:bg-cream-100'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mode de récupération */}
      <div>
        <Label className="text-xs uppercase tracking-wider text-ink-400 mb-2 block">
          Mode de récupération
        </Label>
        <div className="space-y-1.5">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => updateParam('mode', opt.value)}
              className={cn(
                'w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors',
                currentMode === opt.value
                  ? 'bg-berry-50 text-berry-700'
                  : 'text-ink-700 hover:bg-cream-100'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tri */}
      <div>
        <Label className="text-xs uppercase tracking-wider text-ink-400 mb-2 block">
          Trier par
        </Label>
        <div className="space-y-1.5">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => updateParam('sort', opt.value)}
              className={cn(
                'w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors',
                currentSort === opt.value
                  ? 'bg-berry-50 text-berry-700'
                  : 'text-ink-700 hover:bg-cream-100'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}