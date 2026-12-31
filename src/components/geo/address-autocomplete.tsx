// src/components/geo/address-autocomplete.tsx

'use client'

import { useEffect, useRef, useState } from 'react'
import { MapPin, Loader2, X, Check } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { searchAddressAction, type GeoResult } from '@/actions/geocoding'

interface Props {
  label?: string
  placeholder?: string
  /** Mode contrôlé : passez value + onChange */
  value?: string
  onChange?: (text: string) => void
  /** Mode non contrôlé : passez defaultValue */
  defaultValue?: string
  defaultLatitude?: number | null
  defaultLongitude?: number | null
  onSelect: (res: GeoResult | null) => void
  className?: string
  required?: boolean
  id?: string
  /** Affiche le hint « Position enregistrée · lat, lng » */
  showCoordinates?: boolean
}

export function AddressAutocomplete({
  label = 'Adresse',
  placeholder = 'Ex : Hamdallaye, Rue 405, Bamako…',
  value,
  onChange,
  defaultValue = '',
  defaultLatitude,
  defaultLongitude,
  onSelect,
  className,
  required,
  id,
  showCoordinates = true,
}: Props) {
  const isControlled = value !== undefined
  const [internalQ, setInternalQ] = useState(defaultValue)
  const q = isControlled ? value ?? '' : internalQ

  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<GeoResult[]>([])

  const initialLabel = value ?? defaultValue ?? ''
  const [selected, setSelected] = useState<GeoResult | null>(
    defaultLatitude != null && defaultLongitude != null && initialLabel
      ? {
          label: initialLabel,
          latitude: defaultLatitude,
          longitude: defaultLongitude,
          placeId: null,
        }
      : null
  )

  const rootRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    const trimmed = q.trim()
    if (selected && selected.label === trimmed) {
      setResults([])
      return
    }
    if (trimmed.length < 3) {
      setResults([])
      setLoading(false)
      return
    }
    setLoading(true)
    debounceRef.current = setTimeout(async () => {
      const res = await searchAddressAction({ query: trimmed })
      if ('results' in res) {
        setResults(res.results)
      } else {
        setResults([])
      }
      setLoading(false)
      setOpen(true)
    }, 500)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [q, selected])

  useEffect(() => {
    if (!open) return
    function onDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  function handleInput(next: string) {
    if (isControlled) {
      onChange?.(next)
    } else {
      setInternalQ(next)
    }
    if (selected) {
      setSelected(null)
      onSelect(null)
    }
  }

  function pick(r: GeoResult) {
    setSelected(r)
    setOpen(false)
    setResults([])
    if (isControlled) {
      onChange?.(r.label)
    } else {
      setInternalQ(r.label)
    }
    onSelect(r)
  }

  function clear() {
    setSelected(null)
    if (isControlled) {
      onChange?.('')
    } else {
      setInternalQ('')
    }
    setResults([])
    onSelect(null)
  }

  return (
    <div className={cn('space-y-1.5', className)} ref={rootRef}>
      {label && <Label htmlFor={id}>{label}</Label>}
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <Input
          id={id}
          value={q}
          onChange={(e) => handleInput(e.target.value)}
          onFocus={() => {
            if (results.length > 0) setOpen(true)
          }}
          placeholder={placeholder}
          required={required && !selected}
          autoComplete="off"
          className="pl-9 pr-9"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {loading && <Loader2 className="h-4 w-4 animate-spin text-ink-400" />}
          {selected && !loading && (
            <Check className="h-4 w-4 text-success-600" />
          )}
          {q && !loading && (
            <button
              type="button"
              onClick={clear}
              className="flex h-6 w-6 items-center justify-center rounded-full text-ink-400 hover:bg-cream-100"
              aria-label="Effacer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {open && results.length > 0 && (
          <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-lg border border-cream-300 bg-white shadow-lg">
            <ul className="max-h-72 overflow-y-auto py-1">
              {results.map((r, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => pick(r)}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-cream-100 flex items-start gap-2"
                  >
                    <MapPin className="h-3.5 w-3.5 text-berry-600 shrink-0 mt-0.5" />
                    <span className="text-ink-700 line-clamp-2">{r.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {showCoordinates && selected && (
        <p className="text-xs text-success-600">
          Position enregistrée · {selected.latitude.toFixed(5)},{' '}
          {selected.longitude.toFixed(5)}
        </p>
      )}
    </div>
  )
}